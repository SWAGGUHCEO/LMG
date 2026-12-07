# Lemon Music Group — Dual-Mode Creative Ecosystem & Event Ticketing Platform

Production-grade **Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion + Supabase + Stripe Connect Express** platform combining:

- **MODE A (`01 // STUDIO`)**: High-Ticket Creative Direction, Executive Production & Brand Psychology — featuring Interactive Case Files, a 3-Click Brand Diagnostic Machine, Variable Reward Psychology Terminal, and Supabase-backed Studio Inquiries.
- **MODE B (`02 // LIVE TICKETS`)**: **"Connect the World"** Event Ticketing Platform — streetwear-grade Event Drop pages (`/events/[slug]`), Live Instant Ticket Previewer, Stripe Connect Express payouts ($1.00/ticket or 2% platform fee via `application_fee_amount`), QR pass generation (`qrcode`), Organizer Dashboard (`/dashboard`), and Mobile Door QR Check-In Scanner (`/dashboard/checkin/[eventId]`).
- **Psychological Retention Engine**: Zeigarnik Exploration HUD (`SYSTEM EXPLORED: 0% → 100%`) unlocking a 3-Minute Brand Psychology Cheatcode + Priority Inquiry Access + 0% Fee on First 25 Event Tickets, plus optional native **Web Audio API** synth clicks (`SFX: OFF / ON`).

---

## 0€ Upfront Free-Tier Infrastructure Setup

### 1. Local Development
```bash
npm install
cp .env.local.example .env.local
npm run dev
```
> **Note:** Even before filling in `.env.local`, the app runs cleanly in **Demo Preview Mode** so you can explore both cartridges, test Event Drops, generate preview QR tickets, and test the Door Scanner immediately.

---

### 2. Supabase (Free Tier — Database, Auth & Storage)
1. Create a free project at https://supabase.com/dashboard.
2. Open **SQL Editor** → paste and run the entire [`supabase/schema.sql`](./supabase/schema.sql) file.
   - Provisions tables: `profiles`, `studio_inquiries`, `events`, `ticket_tiers`, `orders`, `tickets`.
   - Configures Row-Level Security (RLS) policies, auto-profile trigger, atomic `increment_tier_sold` RPC, and the `event-covers` public Storage bucket.
3. Enable **Authentication → Providers**:
   - **Email** (enabled by default).
   - **Google** (add your Google OAuth Client ID/Secret and set Redirect URL to `https://YOUR_PROJECT.supabase.co/auth/v1/callback`).
4. Under **Authentication → URL Configuration**, add:
   - Site URL: `https://lemonmusicgroup.com` (or `http://localhost:3000` locally)
   - Redirect URLs: `http://localhost:3000/auth/callback`, `https://lemonmusicgroup.com/auth/callback`
5. Copy **Project URL**, **anon public key**, and **service_role key** into `.env.local`.

---

### 3. Stripe Connect Express (0€ Monthly Fee — Pay-As-You-Sell)
1. Create a Stripe account at https://dashboard.stripe.com and enable **Connect → Express Accounts**.
2. Add your Stripe **Publishable Key** (`pk_...`) and **Secret Key** (`sk_...`) to `.env.local`.
3. Choose your platform fee mode in `.env.local`:
   - `LEMON_PLATFORM_FEE_MODE=flat` → **$1.00 flat fee per ticket** (default)
   - `LEMON_PLATFORM_FEE_MODE=percent` → **2% per ticket**
4. Set up the **Stripe Webhook**:
   - **Local testing**:
     ```bash
     stripe listen --forward-to localhost:3000/api/stripe/webhook
     ```
   - **Production (Vercel)**: Add webhook endpoint `https://lemonmusicgroup.com/api/stripe/webhook` listening for `checkout.session.completed`, then copy the signing secret (`whsec_...`) to `STRIPE_WEBHOOK_SECRET`.

---

### 4. Deploy to Vercel (Free Hobby Tier)
1. Push this directory to a GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Add all variables from `.env.local.example` under **Project Settings → Environment Variables** (setting `NEXT_PUBLIC_SITE_URL=https://lemonmusicgroup.com`).
4. Attach your custom domain **`lemonmusicgroup.com`** under **Project Settings → Domains** (point DNS `A` record to `76.76.21.21` and `CNAME` `www` to `cname.vercel-dns.com`).
