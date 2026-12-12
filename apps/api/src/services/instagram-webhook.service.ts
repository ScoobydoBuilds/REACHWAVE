import crypto from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { decryptToken } from "../lib/crypto.js";
import { normalizeComment } from "../engine/normalizer.js";
import { mapPrismaRuleToEngineRule } from "../engine/rule-mapper.js";
import { PrismaExecutionHistoryStore } from "../engine/prisma-history.js";
import { processCommentAutomation } from "../engine/engine.js";
import { renderAutomationTemplate } from "../engine/template.js";
import { metaOAuthService } from "./meta-oauth.service.js";

/**
 * Validates Meta's X-Hub-Signature-256 header using timing-safe HMAC-SHA256 comparison.
 */
export function verifyMetaSignature(
  rawBody: Buffer | string,
  signatureHeader: string | undefined,
  appSecret: string
): boolean {
  if (!signatureHeader || !appSecret) {
    return false;
  }

  // Header format: sha256=<hash>
  const parts = signatureHeader.split("=");
  if (parts.length !== 2 || parts[0] !== "sha256") {
    return false;
  }

  const providedHash = parts[1];
  const expectedHash = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");

  const providedBuf = Buffer.from(providedHash, "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export interface ProcessWebhookResult {
  processedComments: number;
  results: Array<{
    commentId: string;
    status: string;
    ruleId?: string;
    skipReason?: string;
  }>;
}

export class InstagramWebhookService {
  /**
   * Verifies Meta's subscription challenge for GET /api/webhooks/instagram.
   */
  verifySubscriptionChallenge(
    mode: string | undefined,
    verifyToken: string | undefined,
    challenge: string | undefined
  ): { isValid: boolean; challenge?: string } {
    const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN;

    if (!expectedToken || !mode || !verifyToken || challenge === undefined) {
      return { isValid: false };
    }

    const expectedDigest = crypto.createHash("sha256").update(expectedToken, "utf8").digest();
    const providedDigest = crypto.createHash("sha256").update(verifyToken, "utf8").digest();

    if (mode === "subscribe" && crypto.timingSafeEqual(providedDigest, expectedDigest)) {
      return { isValid: true, challenge };
    }

    return { isValid: false };
  }

  /**
   * Processes Meta Instagram webhook payload (comment events).
   * Enforces account resolution, tenant isolation, rule matching,
   * private reply execution, and atomic CommentReplyLock lifecycle.
   */
  async processWebhookPayload(payload: any): Promise<ProcessWebhookResult> {
    if (!payload || payload.object !== "instagram" || !Array.isArray(payload.entry)) {
      return { processedComments: 0, results: [] };
    }

    const historyStore = new PrismaExecutionHistoryStore(prisma);
    const results: ProcessWebhookResult["results"] = [];
    let processedComments = 0;

    const [pauseSetting, blockedDomainRows] = await Promise.all([
      prisma.systemSetting.findUnique({
        where: { key: "pauseOutboundDms" },
        select: { value: true },
      }),
      prisma.blockedDomain.findMany({
        select: { domain: true },
      }),
    ]);
    const isOutboundPaused = pauseSetting?.value === "true";
    const normalizedBlockedDomains = blockedDomainRows
      .map((r) => r.domain.trim().toLowerCase().replace(/^\.+|\.+$/g, ""))
      .filter(Boolean);

    const isCtaUrlBlocked = (ctaUrl?: string | null): boolean => {
      if (!ctaUrl || !ctaUrl.trim() || normalizedBlockedDomains.length === 0) {
        return false;
      }
      try {
        const host = new URL(ctaUrl.trim()).hostname.toLowerCase().replace(/\.$/, "");
        return normalizedBlockedDomains.some(
          (blocked) => host === blocked || host.endsWith(`.${blocked}`)
        );
      } catch {
        return true;
      }
    };

    for (const entry of payload.entry) {
      if (!entry.id) {
        continue;
      }

      // Support both entry.changes array and direct entry.field / entry.value (Instagram Login format)
      const changesList: Array<{ field?: string; value?: any }> = [];
      if (Array.isArray(entry.changes) && entry.changes.length > 0) {
        changesList.push(...entry.changes);
      } else if (entry.field && entry.value) {
        changesList.push({ field: entry.field, value: entry.value });
      }

      if (changesList.length === 0) {
        continue;
      }

      // 1. Resolve connected Instagram account by Meta Scoped Account ID (entry.id)
      const account = await prisma.instagramAccount.findUnique({
        where: { instagramId: entry.id },
        include: {
          user: {
            select: { isSuspended: true },
          },
        },
      });

      if (!account || !account.isActive || account.user?.isSuspended) {
        continue;
      }

      // 2. Fetch active automation rules for this Instagram account (Enforces Tenant Isolation)
      const dbRules = await prisma.automationRule.findMany({
        where: {
          instagramAccountId: account.id,
          isActive: true,
        },
      });

      if (dbRules.length === 0) {
        continue;
      }

      const engineRules = dbRules.map(mapPrismaRuleToEngineRule);

      // 3. Process changes (standard comments only; live comment automation is disabled)
      for (const change of changesList) {
        if (change.field !== "comments" || !change.value) {
          continue;
        }

        try {
          // Normalize standard comment data using the engine normalizer
          const normalizedComment = normalizeComment(change.value, account.id, {
            isLiveComment: false,
            eventType: "comments",
            accountOwnerInstagramId: account.instagramId,
          });

          // Evaluate through automation engine
          let evaluationResult;
          try {
            evaluationResult = await processCommentAutomation(
              normalizedComment,
              engineRules,
              {
                historyStore,
                autoRecordExecution: true,
              }
            );
          } catch (autoErr: any) {
            if (autoErr?.code === "DUPLICATE_COMMENT" || autoErr?.message === "DUPLICATE_COMMENT") {
              processedComments++;
              results.push({
                commentId: normalizedComment.commentId,
                status: "SKIPPED",
                skipReason: "DUPLICATE_COMMENT",
              });
              continue;
            }
            throw autoErr;
          }

          if (evaluationResult.executionStatus === "ELIGIBLE" && evaluationResult.selectedRule) {
            // Global admin emergency kill switch: halt outbound Meta Send API calls
            if (isOutboundPaused) {
              await prisma.automationExecution.updateMany({
                where: {
                  commentId: normalizedComment.commentId,
                  automationRuleId: evaluationResult.selectedRule.id,
                },
                data: {
                  status: "SKIPPED",
                  skipReason: "OUTBOUND_DMS_PAUSED",
                },
              });
              await prisma.commentReplyLock.deleteMany({
                where: { commentId: normalizedComment.commentId },
              });
              processedComments++;
              results.push({
                commentId: normalizedComment.commentId,
                status: "SKIPPED",
                ruleId: evaluationResult.selectedRule.id,
                skipReason: "OUTBOUND_DMS_PAUSED",
              });
              continue;
            }

            // Retroactive domain blocklist guard for rules created before a domain was blocked
            if (isCtaUrlBlocked(evaluationResult.selectedRule.action.dmCtaUrl)) {
              await prisma.automationExecution.updateMany({
                where: {
                  commentId: normalizedComment.commentId,
                  automationRuleId: evaluationResult.selectedRule.id,
                },
                data: {
                  status: "SKIPPED",
                  skipReason: "BLOCKED_CTA_DOMAIN",
                },
              });
              await prisma.commentReplyLock.deleteMany({
                where: { commentId: normalizedComment.commentId },
              });
              processedComments++;
              results.push({
                commentId: normalizedComment.commentId,
                status: "SKIPPED",
                ruleId: evaluationResult.selectedRule.id,
                skipReason: "BLOCKED_CTA_DOMAIN",
              });
              continue;
            }

            // Verify access token exists
            if (!account.accessTokenEncrypted) {
              console.error(
                `[Instagram Webhook] Missing access token for account @${account.username}`
              );
              await prisma.automationExecution.updateMany({
                where: {
                  commentId: normalizedComment.commentId,
                  automationRuleId: evaluationResult.selectedRule.id,
                },
                data: {
                  status: "FAILED",
                  skipReason: "MISSING_ACCESS_TOKEN",
                },
              });
              await prisma.commentReplyLock.deleteMany({
                where: { commentId: normalizedComment.commentId },
              });
              processedComments++;
              results.push({
                commentId: normalizedComment.commentId,
                status: "FAILED",
                ruleId: evaluationResult.selectedRule.id,
                skipReason: "MISSING_ACCESS_TOKEN",
              });
              continue;
            }

            // 1. Handle decryptToken() failures explicitly
            let plainToken: string;
            try {
              plainToken = decryptToken(account.accessTokenEncrypted);
            } catch (decryptErr: any) {
              const errorMessage = `Failed to decrypt access token: ${decryptErr?.message || "Decryption error"}`;
              console.error(
                `[Instagram Webhook] ${errorMessage} for account @${account.username}`
              );

              // Since no Meta request was sent, mark execution FAILED, release lock safely, include error in webhook results
              await prisma.automationExecution.updateMany({
                where: {
                  commentId: normalizedComment.commentId,
                  automationRuleId: evaluationResult.selectedRule.id,
                },
                data: {
                  status: "FAILED",
                  skipReason: errorMessage,
                },
              });

              await prisma.commentReplyLock.deleteMany({
                where: { commentId: normalizedComment.commentId },
              });

              processedComments++;
              results.push({
                commentId: normalizedComment.commentId,
                status: "FAILED",
                ruleId: evaluationResult.selectedRule.id,
                skipReason: errorMessage,
              });
              continue;
            }

            try {
              const { dmMessageTemplate, dmCtaLabel, dmCtaUrl, publicReplyTemplate } =
                evaluationResult.selectedRule.action;
              const renderedMessage = renderAutomationTemplate(dmMessageTemplate, {
                username: normalizedComment.commenterUsername,
              });

              const replyResult = await metaOAuthService.sendPrivateReply(
                account.instagramId,
                plainToken,
                {
                  commentId: normalizedComment.commentId,
                  messageText: renderedMessage,
                  ctaButton:
                    dmCtaLabel && dmCtaUrl
                      ? { label: dmCtaLabel, url: dmCtaUrl }
                      : undefined,
                  commentCreatedAt: normalizedComment.timestamp,
                }
              );

              // 2. Persist Meta's message_id in AutomationExecution on successful delivery
              if (replyResult?.messageId) {
                await prisma.automationExecution.updateMany({
                  where: {
                    commentId: normalizedComment.commentId,
                    automationRuleId: evaluationResult.selectedRule.id,
                  },
                  data: {
                    status: "SUCCESS",
                    messageId: replyResult.messageId,
                  },
                });

                // Best-effort public comment reply — errors are caught & logged so private DM success is never disrupted
                if (publicReplyTemplate && publicReplyTemplate.trim()) {
                  const renderedPublicReply = renderAutomationTemplate(publicReplyTemplate, {
                    username: normalizedComment.commenterUsername,
                  }).trim();

                  if (renderedPublicReply) {
                    try {
                      await metaOAuthService.sendPublicCommentReply(
                        normalizedComment.commentId,
                        plainToken,
                        renderedPublicReply
                      );
                    } catch (pubErr) {
                      console.error(
                        `[Instagram Webhook] Best-effort public comment reply failed for comment ${normalizedComment.commentId}:`,
                        pubErr instanceof Error ? pubErr.message : "Unknown error"
                      );
                    }
                  }
                }

                processedComments++;
                results.push({
                  commentId: normalizedComment.commentId,
                  status: "SUCCESS",
                  ruleId: evaluationResult.selectedRule.id,
                });
              } else {
                // Unexpected response missing message_id: treated as uncertain delivery
                await prisma.automationExecution.updateMany({
                  where: {
                    commentId: normalizedComment.commentId,
                    automationRuleId: evaluationResult.selectedRule.id,
                  },
                  data: {
                    status: "FAILED",
                    skipReason: "UNCERTAIN_DELIVERY: Missing message_id from Meta response",
                  },
                });

                processedComments++;
                results.push({
                  commentId: normalizedComment.commentId,
                  status: "FAILED",
                  ruleId: evaluationResult.selectedRule.id,
                  skipReason: "UNCERTAIN_DELIVERY",
                });
              }
            } catch (sendErr: any) {
              if (sendErr?.isRateLimit) {
                // 3. HTTP 429 / Rate Limit: Transient failure, NOT an ordinary permanent 4xx failure
                // Release lock so it can be retried once the rate limit clears
                await prisma.commentReplyLock.deleteMany({
                  where: { commentId: normalizedComment.commentId },
                });

                await prisma.automationExecution.updateMany({
                  where: {
                    commentId: normalizedComment.commentId,
                    automationRuleId: evaluationResult.selectedRule.id,
                  },
                  data: {
                    status: "FAILED",
                    skipReason: `RATE_LIMITED: ${sendErr.message}`,
                  },
                });

                processedComments++;
                results.push({
                  commentId: normalizedComment.commentId,
                  status: "FAILED",
                  ruleId: evaluationResult.selectedRule.id,
                  skipReason: "RATE_LIMITED",
                });

                console.warn(
                  `[Instagram Webhook] Rate limited (HTTP 429) dispatching private reply for comment ${normalizedComment.commentId}: ${sendErr.message}. Lock released.`
                );
              } else if (sendErr?.isDefiniteFailure) {
                // Definite failure (Meta 4xx rejection or pre-send validation failure).
                // Release CommentReplyLock so subsequent comment delivery or retry can be re-evaluated.
                await prisma.commentReplyLock.deleteMany({
                  where: { commentId: normalizedComment.commentId },
                });

                await prisma.automationExecution.updateMany({
                  where: {
                    commentId: normalizedComment.commentId,
                    automationRuleId: evaluationResult.selectedRule.id,
                  },
                  data: {
                    status: "FAILED",
                    skipReason: sendErr.message,
                  },
                });

                processedComments++;
                results.push({
                  commentId: normalizedComment.commentId,
                  status: "FAILED",
                  ruleId: evaluationResult.selectedRule.id,
                  skipReason: sendErr.message,
                });

                console.warn(
                  `[Instagram Webhook] Definite failure sending private reply for comment ${normalizedComment.commentId}: ${sendErr.message}. Lock released.`
                );
              } else {
                // Uncertain delivery (network timeout, connection drop, or Meta 5xx).
                // RETAIN CommentReplyLock to prevent duplicate DMs on retry!
                await prisma.automationExecution.updateMany({
                  where: {
                    commentId: normalizedComment.commentId,
                    automationRuleId: evaluationResult.selectedRule.id,
                  },
                  data: {
                    status: "FAILED",
                    skipReason: `UNCERTAIN_DELIVERY: ${sendErr?.message || "Unknown error"}`,
                  },
                });

                processedComments++;
                results.push({
                  commentId: normalizedComment.commentId,
                  status: "FAILED",
                  ruleId: evaluationResult.selectedRule.id,
                  skipReason: "UNCERTAIN_DELIVERY",
                });

                console.error(
                  `[Instagram Webhook] Uncertain delivery for comment ${normalizedComment.commentId}: ${sendErr?.message}. Lock RETAINED to prevent duplicate DMs.`
                );
              }
            }
          } else {
            // Comment was skipped (e.g. DUPLICATE_COMMENT, COOLDOWN_ACTIVE, NO_RULES_MATCHED, etc.)
            processedComments++;
            results.push({
              commentId: normalizedComment.commentId,
              status: evaluationResult.executionStatus,
              ruleId: evaluationResult.selectedRule?.id,
              skipReason: evaluationResult.skipReason,
            });
          }
        } catch (commentErr: any) {
          console.error(
            `[Instagram Webhook] Error processing comment on account ${entry.id}:`,
            commentErr.message
          );
        }
      }
    }

    return { processedComments, results };
  }
}

export const instagramWebhookService = new InstagramWebhookService();
