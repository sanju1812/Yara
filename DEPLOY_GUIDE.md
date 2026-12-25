# Yara Deployment Guide (Beginner Friendly — From Scratch)

Your code is already pushed to GitHub: **https://github.com/sanju1812/Yara**

Follow these 4 simple parts to take **Yara** live on the internet for free.

---

## Part 1: Deploy Frontend on Vercel (Free — ~3 minutes)

1. Go to **https://vercel.com** and click **Sign Up** → **Continue with GitHub**.
2. Click **Add New… → Project**.
3. Find **`sanju1812/Yara`** and click **Import**.
4. **IMPORTANT:** Next to **Root Directory**, click **Edit**, select **`frontend`**, and click **Continue**.
5. Keep Framework Preset as **Next.js**.
6. Leave Environment Variables blank for now (we will add `NEXT_PUBLIC_API_URL` in Part 4 once the backend is live).
7. Click **Deploy** and wait ~1–2 minutes!
8. Copy your live Vercel URL (e.g. `https://yara-xyz.vercel.app`).

---

## Part 2: Set Up Supabase Database (Free — ~3 minutes)

1. Go to **https://supabase.com** and click **Start your project** → **Continue with GitHub**.
2. Click **New project**:
   - **Name:** `yara-platform`
   - **Database Password:** pick a strong password and save it somewhere safe.
   - **Region:** pick **South Asia (Mumbai)** for the fastest speeds in India.
   - Click **Create new project** (takes ~1–2 minutes).
3. In the left sidebar, click **SQL Editor** → **New query**.
4. Open **`backend/supabase/schema.sql`** in this repo, copy the **entire file**, paste it into the SQL Editor, and click **Run**.
   - You should see: `Success. No rows returned`.
   - This creates all 8 tables (`users`, `emergency_contacts`, `saved_places`, `vehicle_configs`, `captains`, `promos`, `rides`, `wallet_transactions`) and seeds your Admin (`admin@yara.ride` / `YaraAdmin@2026`), Demo Rider (`demo@yara.ride` / `yara1234`), 6 vehicle tiers, 8 captains, and 4 promo codes!
5. Go to **Project Settings → API** and note down:
   - **Project URL** (`https://xxxxxxxx.supabase.co`)
   - **`service_role` key** (keep this secret — **never** commit it to GitHub!)

---

## Part 3: Deploy Backend on Render (Free — ~3 minutes)

1. Go to **https://render.com** and click **Get Started for Free** → **Sign in with GitHub**.
2. Click **New + → Blueprint**.
3. Select your **`sanju1812/Yara`** repository — Render will automatically detect the **`render.yaml`** file we added!
4. When asked for **`CORS_ORIGIN`**, paste your **Vercel URL** from Part 1 (for example: `https://yara-xyz.vercel.app`, with **no trailing slash**).
5. Click **Apply** and wait ~2 minutes for Render to build and start.
6. Copy your live Render URL (e.g. `https://yara-backend.onrender.com`).
7. Test it in your browser: open `https://<your-render-url>/api/health` — you should see `{"status":"ok",...}`!

*(Note: On Render's free plan, the backend sleeps after 15 min of inactivity, so the very first request takes ~30 seconds to wake up.)*

---

## Part 4: Connect Vercel Frontend → Render Backend (~1 minute)

1. Go back to your **Vercel dashboard** → select your **Yara** project → **Settings → Environment Variables**.
2. Add this variable:
   - **Key:** `NEXT_PUBLIC_API_URL`
   - **Value:** `https://<your-render-url>/api` *(replace with your real Render URL, ending in `/api`)*
3. Go to **Deployments** → click the **`⋯`** menu on your latest deployment → **Redeploy**.

**Done!** Your live website works on both laptop and mobile from anywhere in the world!

---

## Logins on the Live Site
- **Admin Portal (`/admin`):** `admin@yara.ride` / `YaraAdmin@2026`
- **Demo Rider:** `demo@yara.ride` / `yara1234`

---

## Optional Next Step: Connect Backend to Supabase Permanently
Right now Render runs with auto-seeded `db.json` (great for demos, resets on redeploy). Once you complete Part 2, add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Render's Environment Variables and ask me to **wire `backend/` to Supabase** — I'll migrate the data layer so every user, ride, wallet top-up, and admin edit is saved permanently in PostgreSQL!
