# Local Setup Guide for Collaborators (`dev` branch)

This guide contains safe environment templates (without production DB or Meta secrets) so you can run the full frontend, dashboard, automations, Rule Simulator, and backend locally.

---

## 1. Prerequisites
- **Node.js `>= 24`** (install Node 24 LTS from `nodejs.org` or `winget install OpenJS.NodeJS.LTS`)
- **pnpm**: `npm install -g pnpm`
- A free **PostgreSQL** database on [Supabase](https://supabase.com) *(create your own free project—do not use production `DATABASE_URL`)*
- **Clerk Dev Keys** (`pk_test_...` and `sk_test_...` — either sent to you privately in DM, or from your own free [Clerk](https://clerk.com) dev app)

---

## 2. Where to Put Each `.env` File

### File 1 → Save at `apps/web/.env.local`
*(Create a new file named `.env.local` inside the `apps/web/` folder)*

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/dashboard

# Paste your dev Clerk keys (shared privately or from your own Clerk app)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_PASTE_HERE
CLERK_SECRET_KEY=sk_test_PASTE_HERE
```

---

### File 2 → Save at `apps/api/.env`
*(Create a new file named `.env` inside the `apps/api/` folder)*

```env
PORT=5000
NODE_ENV=development

# Paste YOUR OWN Supabase Postgres connection string here
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@YOUR_SUPABASE_HOST:5432/postgres

# Paste the same dev Clerk keys used in apps/web/.env.local
CLERK_PUBLISHABLE_KEY=pk_test_PASTE_HERE
CLERK_SECRET_KEY=sk_test_PASTE_HERE
CLERK_WEBHOOK_SIGNING_SECRET=whsec_local_dev_placeholder_only

# Safe local placeholders (dashboard, rules & Rule Simulator work without live Meta keys)
META_APP_ID=local_dev_placeholder
META_APP_SECRET=local_dev_placeholder_secret
META_LOGIN_CONFIG_ID=local_dev_placeholder_config
META_REDIRECT_URI=http://localhost:5000/api/instagram/callback
META_GRAPH_API_VERSION=v27.0
META_WEBHOOK_VERIFY_TOKEN=local_dev_verify_token
INSTAGRAM_SUBSCRIBED_FIELDS=comments

# Local encryption key (32+ chars)
TOKEN_ENCRYPTION_KEY=local_dev_32_byte_encryption_key_1234
```

---

## 3. Run Database Setup & Start Both Servers

Run these commands from the **root `looply/` folder**:

```sh
# 1. Make sure you're on the dev branch
git fetch origin
git checkout dev

# 2. Install packages
pnpm install

# 3. Generate Prisma client & create tables in your Supabase DB
pnpm --filter api exec prisma migrate dev --config prisma7.config.ts

# 4. Start frontend (:3000) and backend (:5000) together
pnpm dev
```

Open **`http://localhost:3000`** in your browser.

---

## 4. Saving & Pushing Your Work
```sh
git status
# Stage only the specific files you changed (avoid `git add .` so local secrets or scratch files are never staged)
git add apps/web/... apps/api/...
git commit -m "describe your change"
git push origin dev
```

> Never commit `.env` or `.env.local` files to Git (`.gitignore` already ignores them).
