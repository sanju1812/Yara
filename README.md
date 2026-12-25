# Yara — Ride Booking & Urban Travel Platform

Full-stack Rapido / Uber-style ride-booking platform organized into `frontend/` (Next.js + React + TypeScript + Tailwind CSS + **Lucide Icons only** + Leaflet Map) and `backend/` (Node.js + Express + TypeScript + JSON persistence + JWT Auth).

## Project Structure

```text
Yara/
├── frontend/                  # Next.js 15 App Router UI (Port 3000)
│   └── src/
│       ├── app/
│       │   ├── page.tsx       # Main Ride Booking Hub & Live Tracking Map
│       │   ├── rides/         # Ride History & Printable Fare Receipts
│       │   ├── wallet/        # Wallet Balance, Top-Up, Offers & Transactions
│       │   ├── captain/       # Driver / Captain Portal (Go Online, Accept Rides)
│       │   └── account/       # Rider Profile, Saved Places & Emergency SOS Contacts
│       ├── components/        # RideMap, BookingPanel, ActiveRidePanel, Navbar, AuthModal
│       ├── context/           # AuthContext (session, active ride, toasts)
│       ├── lib/               # Typed API client & formatting helpers
│       └── types/             # TypeScript domain models
└── backend/                   # Node.js + Express + TypeScript API (Port 5000)
    └── src/
        ├── data/seed.ts       # Vehicle configs, Indian city landmarks, promos, captains
        ├── lib/geo.ts         # Haversine distance, route generator, fare engine
        ├── middleware/auth.ts # JWT authentication middleware
        ├── routes/            # auth, locations, rides, wallet/promos, captain
        ├── store/db.ts        # Persistent JSON database (auto-seeded on boot)
        └── server.ts          # Express server entrypoint
```

## Quick Start

### 1. Start Backend API
```bash
cd backend
npm install
npm run dev
```
Runs on `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### 2. Start Frontend App
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

### Demo & Admin Accounts
- **Admin Portal (`/admin`):**
  - **Email:** `admin@yara.ride`
  - **Password:** `YaraAdmin@2026`
- **Demo Rider:** Click **Continue as Demo Rider (Instant)** in the Sign In modal, or log in with:
  - **Email:** `demo@yara.ride`
  - **Password:** `yara1234`

## Features Included
- Interactive **Leaflet + OpenStreetMap** map (tap to pin pickup/drop, draggable markers, live route curve, nearby captains, animated tracking beacon)
- Location search with curated landmarks + optional live Nominatim geocoding fallback
- Instant fare comparison across **Yara Bike, Auto, Mini, Sedan, XL, and Parcel** with peak surge pricing & promo codes (`FIRSTFREE`, `YARA50`, `BIKE20`, `AUTO25`)
- End-to-end ride lifecycle (`SEARCHING` → `DRIVER_ASSIGNED` → `ARRIVING` → `ARRIVED` → `IN_PROGRESS` → `COMPLETED`) with 4-digit OTP, live simulation, cancel reasons, SOS preview, share trip, and captain rating
- Wallet top-up, automatic wallet deduction on completion, transaction ledger, ride receipts, saved places, emergency contacts, and a live Captain Portal
