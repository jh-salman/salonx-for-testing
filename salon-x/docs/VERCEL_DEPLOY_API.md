# Vercel Deploy (Backend Only) — Option A

This guide deploys **only the Express/Prisma backend** to Vercel using a **serverless Express handler** (simple + low maintenance).

Scope: `salon-x-app/api/` only. No Expo client deploy.

---

## What this setup uses

- Vercel serverless function entry: `api/index.ts`
- Express app factory: `api/src/app.ts` (no `app.listen()` here)
- Routing: `api/vercel.json` rewrites all requests to the serverless entry
- Prisma: `api/package.json` runs `prisma generate` during deploy install

---

## 1) Vercel Project Settings

1. Vercel Dashboard → **New Project** → pick this repo
2. Make sure **Root Directory** is set to:
   - `api/`
3. Keep framework as auto-detected (Express serverless is fine)

Important: your project should be configured so Vercel is bundling the code inside `salon-x-app/api/`.

---

## 2) Required files (already added in your repo)

### 2.1 Serverless entry (project root)

`api/index.ts`

- Exports a default value (the Express app)
- Does NOT call `app.listen()`

### 2.2 Routing rewrite

`api/vercel.json`

It rewrites:

- `/(.*)` → `/index`

This means all paths like:

- `/health`
- `/api/app-config`
- `/api/calendar/events`

get handled by the same serverless Express function entry.

---

## 3) Prisma / env vars

Go to Vercel Dashboard → Project → Settings → **Environment Variables**.

At minimum you must set:

- `DATABASE_URL`

Your Prisma schema uses:

- `env("DATABASE_URL")`

If `DATABASE_URL` is missing or unreachable from Vercel, the function will crash.

---

## 4) Deploy

From `salon-x-app/api/`:

```bash
vercel --prod
```

If you’re redeploying after changes:

- do another `vercel --prod` run, or redeploy from the Vercel UI

---

## 5) If it crashes (how to find the real error)

The “500 INTERNAL_SERVER_ERROR” page hides the stack trace.

Check:

1. Vercel Dashboard → Deployments → latest deployment
2. Go to **Functions** logs
3. Look for the first real error (typical causes):
   - missing `DATABASE_URL`
   - missing required JSON files for `app-config` (since it reads from `api/data/*.json`)
   - wrong serverless entry being executed (fix is `api/index.ts` + `api/vercel.json`)

If you paste the error stack here, I’ll tell you exactly what to change.

---

## Notes (serverless behavior)

- Do NOT rely on a long-running `app.listen()` in serverless.
- `api/index.ts` must export the handler (Express app), and `api/src/app.ts` should just `return app`.

---

## Repo paths (for quick reference)

- `api/index.ts` (serverless entry)
- `api/src/app.ts` (Express app)
- `api/vercel.json` (rewrites)
- `api/package.json` (Prisma generate on install)
- `api/src/lib/prisma.ts` (PrismaClient)

