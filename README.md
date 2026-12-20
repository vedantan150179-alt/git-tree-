# Gift Tree

A time-locked holiday message web app built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Three.js**, and **Supabase (PostgreSQL + Row Level Security)**.

Create a personalized 3D Nordic spruce tree with a title and an unlock date, share its short link with friends and family, and watch wrapped gift boxes appear on and around the tree. Before the unlock date, **gift messages and sender names never leave the server**. After the unlock date, boxes glow and open with a 3D lid-pop animation to reveal every message.

---

## Visual Theme

Designed with its own **Nordic Twilight & Champagne** palette:
- Deep midnight-indigo studio stage (`#0F1627` → `#1D2A45`) with drifting winter stardust
- Warm alabaster snow drawers (`#FBF7F0`), deep navy active states (`#1A2742`), cranberry rose actions (`#C24152`), and champagne-gold accents (`#DFBE76`)
- Editorial `Fraunces` italic serif display type paired with `Plus Jakarta Sans`

---

## Security & Anti-Leak Architecture

1. **Separated database tables (`supabase/schema.sql`)**:
   - `public.trees` — tree title, share slug, unlock timestamp, and visual appearance
   - `public.gifts` — public wrapped-box appearance only (**no `message` or `sender_name` column**)
   - `public.gift_messages` — secret `sender_name` and `message` (max 500 chars), linked via composite FK `(gift_id, tree_id)` so a message can never be mismatched to another tree
   - `public.rate_limits` — private atomic rate-limit buckets accessible only to `service_role`

2. **Row Level Security (`FORCE ROW LEVEL SECURITY` on every table)**:
   - `trees` and `gifts` deny direct `anon`/`authenticated` `SELECT` so strangers cannot list or scrape all users' tree links. Reads use least-privilege `SECURITY DEFINER` RPCs (`get_tree_by_slug`, `get_tree_gifts`).
   - `gift_messages` grants `SELECT` only when `public.is_tree_unlocked(tree_id)` evaluates to `true` (`trees.unlock_at <= now()`).
   - No `INSERT` / `UPDATE` / `DELETE` policies exist for `anon` or `authenticated`. All writes go through validated Next.js API routes using `SUPABASE_SERVICE_ROLE_KEY`.

3. **Server-side defense in depth**:
   - `GET /api/trees/[slug]`, `GET /api/trees/[slug]/gifts/[giftId]`, and `/t/[slug]` run with `force-dynamic` and `Cache-Control: no-store`.
   - When locked, the server **never queries `gift_messages`** and returns strictly `LockedGiftDTO` objects.
   - When unlocked, the server queries `gift_messages` through the **`anon` key client**, so Postgres RLS independently enforces the unlock timestamp.

4. **Spam & abuse protection**:
   - Hidden **honeypot** field (`website`) on both tree creation and gift submission forms (silently returns `202` without writing to the database).
   - Atomic Postgres **rate limiting** (`check_rate_limit` RPC) using HMAC-SHA256 hashed IP keys (raw IPs are never stored):
     - `POST /api/trees`: **5 trees / hour / IP**
     - `POST /api/trees/[slug]/gifts`: **10 gifts / 15 min / IP** and **40 gifts / hour / tree**
   - Strict Zod validation + Postgres `CHECK` constraints (message 1–500 chars, optional sender name ≤ 60 chars, title 1–80 chars, max 120 gifts per tree).

---

## Project Structure

- `supabase/schema.sql` — Tables, indexes, constraints, RLS policies, and atomic RPC functions
- `src/app/page.tsx` — Landing page with interactive 3D tree
- `src/app/create/page.tsx` — Direct tree creation route
- `src/app/t/[slug]/page.tsx` — Shareable tree page (dynamic, never cached)
- `src/app/t/[slug]/opengraph-image.tsx` — Dynamic Open Graph link preview card
- `src/app/api/trees/route.ts` — `POST /api/trees`
- `src/app/api/trees/[slug]/route.ts` — `GET /api/trees/[slug]`
- `src/app/api/trees/[slug]/gifts/route.ts` — `POST /api/trees/[slug]/gifts`
- `src/app/api/trees/[slug]/gifts/[giftId]/route.ts` — `GET /api/trees/[slug]/gifts/[giftId]`
- `src/components/three/` — Procedural Three.js faceted star-whorl Nordic spruce, floating woodland/star-blanket island, glowing lanterns, Moravian starburst topper, ribboned gift boxes, textures, and SVG fallback
- `src/lib/supabase/` — Lazy public (`anon`) and server-only admin (`service_role`) clients

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a Supabase project at [supabase.com](https://supabase.com), open **SQL Editor**, paste the entire contents of `supabase/schema.sql`, and click **Run**.

3. Copy `.env.example` to `.env.local` and fill in your credentials from **Supabase → Project Settings → API**:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   RATE_LIMIT_SALT=generate-a-long-random-string
   ```
   > **Tip:** Generate `RATE_LIMIT_SALT` with `openssl rand -hex 32`. Never expose `SUPABASE_SERVICE_ROLE_KEY` with a `NEXT_PUBLIC_` prefix.

4. Start the dev server:
   ```bash
   npm run dev
   ```

> **Preview without Supabase (optional, local only):** If you want to click around the UI before creating a Supabase project, set `GIFT_TREE_LOCAL_STORE=true` in `.env.local`. This stores data in a gitignored `.local-store.json` file with the same validation, honeypot, rate-limit, and time-lock rules. It is automatically disabled on Vercel (`VERCEL=1`).

---

## Verifying Row Level Security in Supabase

After creating a tree whose unlock date is in the future and leaving a gift on it, run this snippet in the **Supabase SQL Editor**:

```sql
begin;
  set local role anon;
  -- Must return 0 rows while unlock_at > now():
  select * from public.gift_messages;
  -- Must raise permission denied (blocks scraping everyone's trees):
  -- select * from public.trees;
rollback;
```

Once a tree's `unlock_at` timestamp is in the past, the same `select * from public.gift_messages;` returns only that unlocked tree's messages.

---

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket (`.env.local` is already gitignored).
2. Go to [vercel.com/new](https://vercel.com/new) and import your repository.
3. Framework Preset will auto-detect **Next.js**. Keep the default build command (`npm run build`).
4. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RATE_LIMIT_SALT` (unique random string, e.g. from `openssl rand -hex 32`)
   - `UNIVERSAL_OWNER_UNLOCK_CODE` *(optional, server-only secret code that lets verified tree owners open gifts strictly on **December 25** and **December 31** — never prefix with `NEXT_PUBLIC_`)*
   - `UNLOCK_TIMEZONE` *(optional IANA timezone for Dec 25 / Dec 31 and automatic Dec 26 seasonal switch, defaults to `Asia/Kolkata`)*
   - `SEASON_OVERRIDE` *(optional — omit in production so the site runs Christmas mode through Dec 25 and automatically flips to New Year 2027 mode on Dec 26 with no redeploy; set `new-year` only to preview early)*
   - `NEXT_PUBLIC_SITE_URL` (your final Vercel URL, e.g. `https://gift-tree.vercel.app`, with no trailing slash — update after the first deploy if needed and redeploy)
   - Do **not** set `GIFT_TREE_LOCAL_STORE` in production.
5. Click **Deploy**.
6. Once live, open your deployment URL, create a tree with a future date and one with a past date, leave gifts on both, and share the link via WhatsApp/Messages to confirm the rich Open Graph preview card renders.

### Optional Production Upgrade
For even stronger bot protection on viral links, you can add Cloudflare Turnstile or Upstash Redis rate limiting at the edge in front of `POST /api/trees/[slug]/gifts`.
