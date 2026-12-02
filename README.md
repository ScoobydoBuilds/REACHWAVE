# Reachwave (`looply`)

> **Turn Instagram comments into instant, automated DM conversations.**

Reachwave is a full-stack Instagram Comment-to-DM automation platform built with Next.js, Express, Prisma, PostgreSQL, Clerk, and the official Meta Graph API. Creators and brands connect their Instagram Professional account, configure keyword triggers for Reels or posts, and automatically send private DM links (plus optional public comment replies) the moment viewers comment.

---

## How It Works

### 1. User Flow
1. **Connect your Instagram:** Link an Instagram Creator or Business account via Meta Unified Login (AES-256-GCM encrypted token storage + automatic webhook subscription).
2. **Pick a Post or Reel:** Target a specific Reel/post from your live media feed or apply a rule across all posts (`ALL_POSTS`).
3. **Write a DM or Use Preset + Link:** Customize your DM message (with `{{username}}` personalization), attach an optional clickable CTA button (`dmCtaLabel` + `dmCtaUrl`), and optionally add a public comment reply.
4. **Users Comment:** Viewers leave comments matching your trigger rules (`EXACT`, `CONTAINS_WORD`, `CONTAINS_SUBSTRING`, or `ANY_COMMENT`).
5. **Instant DM Sent (No Double DMs):** Meta delivers the real-time comment webhook to the backend rule engine, which picks the highest-priority matching rule, checks anti-spam locks, and dispatches one private DM reply.
6. **Track in Dashboard:** Monitor every processed comment, skip reason, failure, and delivered DM (`SUCCESS`, `SKIPPED`, `FAILED`, `ELIGIBLE`) in the live Activity view—and dry-run any rule beforehand with the built-in Rule Simulator.

### 2. Architecture & Webhook Pipeline

```mermaid
flowchart LR
  User["Instagram Viewer\n(Comments Keyword)"] -->|"Real-time Webhook"| Meta["Meta Graph API"]
  Meta -->|"POST /api/webhooks/instagram"| API["Express API\n(:5000)"]
  API -->|"Rule Priority & Matching\nSelf-Skip / Exclude Words"| Engine["Automation Engine"]
  Engine -->|"CommentReplyLock &\nCooldown Check"| DB[("PostgreSQL\nvia Prisma 7")]
  Engine -->|"1x Private DM +\nOptional CTA / Public Reply"| Meta
  Web["Next.js Web App & Dashboard\n(:3000)"] <-->|"Clerk Auth + REST API"| API
```

---

## Key Features

- **Flexible Keyword Triggers:** Supports `CONTAINS_WORD`, `EXACT`, `CONTAINS_SUBSTRING`, and `ANY_COMMENT`, plus `excludeKeywords`, case-sensitivity toggles, and rule priority ordering.
- **Post & Reel Targeting:** Target your entire account (`ALL_POSTS`) or visually pick specific posts/Reels (`SPECIFIC_POSTS`) fetched directly via your connected Instagram account.
- **No Double DMs Safeguards:**
  - **Atomic Lock (`CommentReplyLock`):** Database-level lock per `commentId` ensures duplicate Meta webhook deliveries or overlapping rules only send **1 DM** per comment. Definite 4xx failures release the lock for retry; uncertain network timeouts retain it to prevent double replies.
  - **Per-User Cooldown (`userCooldownMinutes`):** Prevents repeatedly DMing the same commenter (`1` minute up to `43,200` minutes / 30 days) after a successful delivery.
  - **Self-Skip (`SELF_COMMENT`):** Automatically ignores comments made by the connected Instagram account owner so pinned comments or author replies don't trigger self-DMs.
- **Rule Simulator (`POST /api/automations/simulate`):** Test sample comments, commenter handles, and post IDs against all configured rules before going live.
- **Security & Authentication:**
  - Google SSO authentication powered by **Clerk** (`@clerk/nextjs` + `@clerk/express`) and **Svix** webhook verification.
  - Long-lived Instagram OAuth tokens encrypted at rest using **AES-256-GCM** (`TOKEN_ENCRYPTION_KEY`) and never exposed to the browser.

---

## Monorepo Structure

```text
looply/
├── apps/
│   ├── web/            # Next.js 16 frontend, marketing site, Clerk auth UI & Creator Dashboard (:3000)
│   ├── api/            # Express 5 backend, Prisma 7 PostgreSQL models, rule engine & Meta webhooks (:5000)
│   └── docs/           # Turborepo starter docs app
├── packages/
│   ├── ui/             # Shared React component library (@repo/ui)
│   ├── eslint-config/  # Shared ESLint configurations
│   └── typescript-config/ # Shared tsconfig presets
├── package.json        # Root pnpm + Turborepo workspace scripts
└── turbo.json          # Turborepo task pipeline
```

---

## Tech Stack

- **Frontend (`apps/web`):** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, Clerk (`@clerk/nextjs`), Lucide Icons, Lenis, Three.js
- **Backend (`apps/api`):** Express 5, Node.js (`>=24`), TypeScript, Prisma 7 (`@prisma/client` + `@prisma/adapter-pg`), PostgreSQL, Zod, Svix, Clerk (`@clerk/express`)
- **Tooling:** pnpm (`11.25.0`), Turborepo (`^2.11.13`), ESLint, Prettier

---

## Backend API Endpoints (`apps/api`)

| Prefix / Route | Auth | Purpose |
| --- | --- | --- |
| `GET /health` | Public | API health & uptime check |
| `GET /api/automations` | Clerk | List automation rules |
| `POST /api/automations` | Clerk | Create automation rule |
| `GET / PATCH / DELETE /api/automations/:id` | Clerk | Inspect, update, or delete a rule |
| `PATCH /api/automations/:id/status` | Clerk | Enable or pause a rule |
| `POST /api/automations/simulate` | Clerk | Dry-run comment matching & DM preview |
| `GET /api/instagram/connect` & `/authorize` | Clerk | Start Instagram OAuth login flow |
| `GET /api/instagram/callback` | OAuth State | Exchange token, encrypt, and subscribe webhooks |
| `GET /api/instagram/accounts` | Clerk | List connected Instagram accounts |
| `GET /api/instagram/accounts/:id/media` | Clerk | Fetch recent Reels/Posts for visual targeting |
| `POST /api/instagram/accounts/:id/refresh` | Clerk | Refresh long-lived Instagram access token |
| `POST /api/instagram/accounts/:id/subscribe-webhooks` | Clerk | Retry comment webhook subscription |
| `DELETE /api/instagram/accounts/:id` | Clerk | Disconnect account & revoke rules |
| `GET /api/activity` | Clerk | Filterable execution logs & delivery stats |
| `POST /api/webhooks` | Svix | Clerk user sync webhook |
| `GET & POST /api/webhooks/instagram` | Meta Verify / HMAC | Meta webhook verification & real-time comment events |

---

## Local Development Setup

### Prerequisites
- **Node.js** `>= 24`
- **pnpm** (`corepack enable` or `npm install -g pnpm`)
- **PostgreSQL** database
- A **Clerk** application (Google OAuth enabled) and a **Meta / Instagram App** (for live OAuth & webhooks)

### 1. Install Dependencies
```sh
pnpm install
```

### 2. Configure Environment Variables

Create **`apps/web/.env.local`**:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

Create **`apps/api/.env`** (see `apps/api/.env.example`):
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://username:password@localhost:5432/looply_dev

# Clerk
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SIGNING_SECRET=whsec_...

# Meta / Instagram Business Login
META_APP_ID=...
META_APP_SECRET=...
META_LOGIN_CONFIG_ID=...
META_REDIRECT_URI=https://your-domain.com/api/instagram/callback
META_GRAPH_API_VERSION=v27.0
META_WEBHOOK_VERIFY_TOKEN=...
INSTAGRAM_SUBSCRIBED_FIELDS=comments

# 32-byte key for AES-256-GCM access token encryption
TOKEN_ENCRYPTION_KEY=...
```

### 3. Setup Database & Run Apps
```sh
# Generate Prisma client & run migrations from apps/api
pnpm --filter api exec prisma migrate dev --config prisma7.config.ts

# Start all workspace dev servers (web on :3000, api on :5000)
pnpm dev
```

Or run them individually:
```sh
pnpm --filter api dev
pnpm --filter web dev
```

---

## Testing & Quality Checks

```sh
# Backend test suite (rule engine, locks, webhooks, activity, media & simulation)
pnpm --filter api test

# Frontend TypeScript & ESLint checks
pnpm --filter web check-types
pnpm --filter web lint

# Full monorepo build
pnpm build
```
