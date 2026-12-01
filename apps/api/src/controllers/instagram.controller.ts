import type { Request, Response } from "express";
import { metaOAuthService } from "../services/meta-oauth.service.js";
import { instagramAccountService } from "../services/instagram-account.service.js";

export class InstagramController {
  /**
   * GET /api/instagram/connect
   * Generates the Meta Unified Login OAuth URL with CSRF protection.
   */
  async getConnectUrl(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { url, state } = metaOAuthService.getAuthorizationUrl(user.id);

      res.status(200).json({
        success: true,
        authUrl: url,
        state,
        configId: metaOAuthService.getLoginConfigId(),
        redirectUri: metaOAuthService.getRedirectUri(),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to generate Instagram authorization URL",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * GET /api/instagram/authorize
   * Direct browser redirect to Meta Unified Login OAuth dialog.
   */
  async authorizeRedirect(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { url } = metaOAuthService.getAuthorizationUrl(user.id);
      res.redirect(url);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to redirect to Instagram authorization",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * GET /api/instagram/callback
   * Public callback endpoint invoked by Meta/Instagram upon user authorization.
   */
  async handleCallback(req: Request, res: Response): Promise<void> {
    try {
      const { code, state, error, error_description } = req.query;

      if (error) {
        res.status(400).json({
          success: false,
          error: "Instagram authorization was declined or encountered an error",
          details: error_description || error,
        });
        return;
      }

      if (!code || typeof code !== "string" || !state || typeof state !== "string") {
        res.status(400).json({
          success: false,
          error: "Missing required 'code' or 'state' parameters in OAuth callback",
        });
        return;
      }

      const result = await instagramAccountService.handleOAuthCallback(code, state);

      // For browser requests (e.g. user completing OAuth in browser), redirect to frontend dashboard
      if (process.env.NODE_ENV !== "test" && req.headers.accept?.includes("text/html")) {
        const frontendUrl =
          process.env.FRONTEND_URL || "http://localhost:3000/dashboard?connected=true";
        res.redirect(frontendUrl);
        return;
      }

      // Return clean response with redacted credentials
      res.status(200).json({
        success: true,
        message: "Instagram account connected successfully",
        data: result.accounts,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: "Failed to process Instagram authorization callback",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * POST /api/instagram/accounts/:id/refresh
   * Refreshes a 60-day long-lived access token before expiration.
   */
  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing account ID" });
        return;
      }

      const updated = await instagramAccountService.refreshToken(user.id, id);

      res.status(200).json({
        success: true,
        message: "Instagram access token refreshed successfully",
        data: updated,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: "Failed to refresh Instagram access token",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * GET /api/instagram/accounts
   * Lists all connected Instagram accounts for the authenticated user.
   */
  async listAccounts(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const accounts = await instagramAccountService.listAccounts(user.id);

      res.status(200).json({
        success: true,
        count: accounts.length,
        data: accounts,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to retrieve connected Instagram accounts",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * DELETE /api/instagram/accounts/:id
   * Disconnects an Instagram account belonging to the user.
   */
  async disconnectAccount(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing account ID" });
        return;
      }

      const deleted = await instagramAccountService.disconnectAccount(user.id, id);

      if (!deleted) {
        res.status(404).json({
          success: false,
          error: "Instagram account not found or not owned by authenticated user",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Instagram account disconnected successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to disconnect Instagram account",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * POST /api/instagram/accounts/:id/reconnect
   * Generates a reconnection authorization URL for an existing account.
   */
  async reconnectAccount(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing account ID" });
        return;
      }

      const reconnectData = await instagramAccountService.getReconnectUrl(user.id, id);

      if (!reconnectData) {
        res.status(404).json({
          success: false,
          error: "Instagram account not found or not owned by authenticated user",
        });
        return;
      }

      res.status(200).json({
        success: true,
        authUrl: reconnectData.authUrl,
        state: reconnectData.state,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: "Failed to generate reconnection authorization URL",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * POST /api/instagram/accounts/:id/subscribe-webhooks
   * Retries subscribing the connected Instagram account to webhooks at the account level.
   */
  async retryWebhookSubscription(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing account ID" });
        return;
      }

      const result = await instagramAccountService.retryWebhookSubscription(user.id, id);

      if (!result.success) {
        res.status(502).json({
          success: false,
          error: "Failed to subscribe account to Instagram webhooks",
          details: result.error,
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Account-level webhook subscription succeeded",
        data: result.account,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: "Failed to retry webhook subscription",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * GET /api/instagram/accounts/:id/media
   * Lists recent Instagram posts and reels for the authenticated user's connected account.
   */
  async listAccountMedia(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        res.status(401).json({ success: false, error: "Unauthorized" });
        return;
      }

      const { id } = req.params;
      if (!id || typeof id !== "string") {
        res.status(400).json({ success: false, error: "Missing account ID" });
        return;
      }

      const { limit, after } = req.query;
      const parsedLimit =
        typeof limit === "string" && limit.trim() ? Number.parseInt(limit, 10) : undefined;
      if (parsedLimit !== undefined && Number.isNaN(parsedLimit)) {
        res.status(400).json({ success: false, error: "Invalid limit parameter" });
        return;
      }

      const result = await instagramAccountService.listAccountMedia(user.id, id, {
        limit: parsedLimit,
        after: typeof after === "string" && after.trim() ? after.trim() : undefined,
      });

      res.status(200).json({
        success: true,
        count: result.items.length,
        nextCursor: result.nextCursor,
        data: result.items,
      });
    } catch (error: any) {
      const status = typeof error?.statusCode === "number" ? error.statusCode : 500;
      res.status(status).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to load Instagram media",
      });
    }
  }
}

export const instagramController = new InstagramController();
