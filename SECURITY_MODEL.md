# Security Model: Reachwave (REACHWAVE-INSPECT)

## Exposure
- **Public internet (browser & crawlers)**: `apps/web` marketing/legal pages (`/`, `/docs`, `/privacy`, `/terms`, `/support`, `/.well-known/security.txt`) on Vercel, plus `apps/api` `GET /health` and `GET /api/instagram/callback` on Render.
- **Third-party webhook senders (public internet)**: Clerk/Svix (`POST /api/webhooks`, `POST /api/webhooks/clerk`) and Meta Graph Webhooks (`GET/POST /api/webhooks/instagram`) on Render.
- **Signed-in customers**: `apps/web` `/dashboard/*` and `apps/api` `/api/{instagram,automations,activity,account,support,payments}/*` authenticated via Clerk session JWT (`Authorization: Bearer <token>`).
- **Platform operators (2 allowlisted admins)**: `apps/web` secret route `/<ADMIN_SECRET_PATH>` (fail-closed `404` if unset; direct `/admin` and `/ops-console` always return stealth `404`), same-origin server proxy `/api/admin-proxy/*`, and `apps/api` `/api/admin/*` gated by BOTH Clerk session JWT matching `ADMIN_CLERK_IDS` (with Clerk MFA enforced) AND the `"ajay"` / `"yash"` dual-password `rw_admin_gate` `HttpOnly` cookie / `X-Admin-Gate-Token` HMAC token signed with dedicated `>=32`-char `ADMIN_GATE_COOKIE_SECRET`.
- **Secondary workspace (`apps/docs`)**: Unused Turborepo template workspace; not deployed publicly.

## Assets
- **Instagram OAuth access tokens**: Business Integration System User / long-lived tokens granting DM and comment reply rights on customer Instagram Professional accounts; encrypted at rest in `InstagramAccount.accessTokenEncrypted` with AES-256-GCM (`TOKEN_ENCRYPTION_KEY`).
- **Tenant isolation & customer data**: Users, connected Instagram handles, keyword automation rules, CTA links, DM execution logs (`AutomationExecution`), and support tickets.
- **Billing & plan entitlements**: `User.planTier` (`STARTER` = 1 IG account vs `PRO` = 5 IG accounts), `Subscription` records & `currentPeriodEnd`, Razorpay order/payment settlement integrity (`CREATOR_PRO_AMOUNT_PAISE = 5000`), and `CouponCode` usage limits.
- **Platform secrets**: `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`, `ADMIN_GATE_COOKIE_SECRET`, `ADMIN_SECRET_PATH`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `TOKEN_ENCRYPTION_KEY`, `RAZORPAY_KEY_SECRET`, and `DATABASE_URL`.
- **Availability & Meta compliance**: Outbound DM anti-loop/anti-duplicate guarantees (`CommentReplyLock`), fast webhook acknowledgments, and emergency kill-switches (`pauseOutboundDms`, `maintenanceMode`, `isSuspended`, `BlockedDomain`).

## Actors and trust
| Actor | Starts with | Trusted for |
| --- | --- | --- |
| Anonymous visitor / attacker | Network access to Vercel frontend and Render API | Nothing |
| Instagram commenter | Ability to post arbitrary comment text/usernames on a customer's Instagram posts/Reels (arriving via Meta-signed webhooks) | Nothing (untrusted L1 input reaching rule matcher and reply templates) |
| Signed-in customer (`STARTER` / `PRO`) | Valid Clerk account and Bearer JWT | Reading and mutating only their own `User`, `InstagramAccount`, `AutomationRule`, `AutomationExecution`, `Subscription`, and `SupportTicket` rows within their active plan limits |
| Suspended customer (`isSuspended = true`) | Valid Clerk JWT | Nothing (denied API access with 403 and blocked from automated DMs) |
| Allowlisted Super Admin (`ADMIN_CLERK_IDS`) | Valid Clerk JWT + MFA matching `ADMIN_CLERK_IDS` | Platform administration, support, billing overrides, kill-switches, with all mutations recorded in `AdminAuditLog` |
| External providers (Clerk, Meta, Razorpay, Supabase) | Signed webhooks / OAuth callbacks / TLS API endpoints | Authentic payloads only after cryptographic signature or strict TLS CA verification |

## Trust boundaries
1. **Browser -> Next.js (`apps/web`)**: Untrusted URLs, query parameters (`redirect_url`), and client state crossing into Clerk middleware (`proxy.ts`) and React DOM.
2. **Browser -> Express API (`apps/api`)**: Cross-origin requests from `ALLOWED_ORIGINS` carrying Clerk Bearer JWTs and JSON bodies (`50kb` cap) validated by Zod schemas.
3. **Third-party Webhooks -> Express API (`/api/webhooks/*`)**: Raw JSON bodies (`256kb` cap) crossing from untrusted internet into DB mutations only after Svix (`CLERK_WEBHOOK_SIGNING_SECRET`) or HMAC-SHA256 (`META_APP_SECRET`) verification.
4. **Meta OAuth Redirect -> Express API (`GET /api/instagram/callback`)**: Browser-mediated query parameters (`code`, `state`, `error`) bound to initiating `userId` strictly through HMAC-signed, expiring, single-use `state` persisted in PostgreSQL (`OAuthStateNonce`).
5. **Express API -> PostgreSQL (Supabase Pooler)**: Trusted backend service role connecting over strict TLS (`rejectUnauthorized: true` + CA verification); Supabase PostgREST public access blocked by RLS with zero permissive `anon` policies.
6. **Stored Tenant Rules (L2) + Commenter Input (L1) -> Meta Graph Send API**: Keyword matching, `{{username}}` template rendering, `BlockedDomain` checks, and `CommentReplyLock` idempotency before dispatching outbound DMs/comment replies.

## Invariants
- Every non-admin query or mutation on `InstagramAccount`, `AutomationRule`, `AutomationExecution`, `Subscription`, and `SupportTicket` filters by the authenticated `req.user.id`.
- `InstagramAccount.accessTokenEncrypted` is never returned in any API response or written to logs in plaintext or ciphertext form.
- Every `/api/webhooks/*` POST request verifies its cryptographic signature over the raw request bytes before parsing or acting on its payload.
- Every `/api/admin/*` route and `/<ADMIN_SECRET_PATH>` page fails closed when `ADMIN_SECRET_PATH` (on web), `ADMIN_CLERK_IDS`, or `ADMIN_GATE_COOKIE_SECRET` (`>=32` chars, zero `CLERK_SECRET_KEY` fallback) is unset, and `/api/admin/*` requires BOTH a verified Clerk `userId` in `ADMIN_CLERK_IDS` AND a constant-time verified `X-Admin-Gate-Token` bound to `req.clerkId` (forwarded server-side by `/api/admin-proxy/*` from the `HttpOnly` `rw_admin_gate` cookie).
- Paid `PRO` upgrades require server-verified Razorpay payment (`status === "paid"`, `amount_paid >= 5000`, `currency === "INR"`, `notes.userId === req.user.id`, unique `Subscription.gatewayRef`) or an atomic `100%` `CouponCode` redemption; expired subscriptions automatically revert to `STARTER`.
- Suspended users (`User.isSuspended === true`) cannot invoke authenticated user APIs or trigger outbound automated DMs/replies.
- Test authentication bypass (`x-test-clerk-id`) is unreachable unless both `NODE_ENV === "test"` and `ALLOW_TEST_AUTH_BYPASS === "true"`.

## Wanted
- Cross-tenant data access or mutation (IDOR / broken ownership checks).
- Authentication, admin-allowlist, suspension, or webhook-signature bypasses.
- Payment, subscription expiry, plan-limit, or coupon-redemption business logic flaws.
- Secret/token leakage in git, client bundles (`NEXT_PUBLIC_*`), API responses, or logs.
- Injection, XSS, open redirect, SSRF, ReDoS, or denial-of-service / unbounded resource growth on public or tenant-reachable paths.
- Missing or misconfigured HTTP security headers across deployable web/API surfaces.

## Not wanted
- Self-XSS inside admin-only broadcast banner text where admins are trusted MFA-verified operators (React text-escapes by default).
- Rate-limit bypasses requiring compromise of Vercel/Render's first reverse-proxy hop (`trust proxy = 1` trusts the hosting platform's edge proxy).
- Missing runtime deployment controls on `apps/docs` (unused template, not deployed).

## Validation
- Local test suite: `pnpm --filter api test` against an isolated dev/test database; static builds via `pnpm --filter api build` and `pnpm --filter web build`.

## Outside this repo
- Clerk Dashboard: MFA enforced for both allowlisted `ADMIN_CLERK_IDS` accounts; production domain cutover (`pk_live_` / `sk_live_`) configured outside git.
- DNS records (DNSSEC, SPF, DMARC, CAA) for custom production domain.
- Supabase database role permissions, network restrictions, and backup encryption in Supabase Dashboard.
- Render & Vercel environment variable values and edge DDoS/WAF policies.
