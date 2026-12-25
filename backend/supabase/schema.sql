-- ============================================================
-- YARA — Your First Friend in India
-- Supabase PostgreSQL Schema & Initial Seed Data
-- Run this once in: Supabase Dashboard → SQL Editor → New Query → Run
-- ============================================================

-- 1. Users (riders, captains, admins)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'rider' CHECK (role IN ('rider', 'captain', 'admin')),
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.00,
  wallet_balance NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Emergency / SOS Contacts
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Saved Places (Home, Work, etc.)
CREATE TABLE IF NOT EXISTS public.saved_places (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  name TEXT,
  address TEXT NOT NULL,
  city TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Vehicle Fare Configuration (editable from /admin)
CREATE TABLE IF NOT EXISTS public.vehicle_configs (
  type TEXT PRIMARY KEY CHECK (type IN ('bike', 'auto', 'mini', 'sedan', 'xl', 'parcel')),
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  capacity INT NOT NULL,
  base_fare NUMERIC(10,2) NOT NULL,
  per_km NUMERIC(10,2) NOT NULL,
  per_min NUMERIC(10,2) NOT NULL,
  min_fare NUMERIC(10,2) NOT NULL,
  avg_speed_kmh NUMERIC(6,2) NOT NULL,
  eta_base_min INT NOT NULL
);

-- 5. Fleet Captains / Drivers
CREATE TABLE IF NOT EXISTS public.captains (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle_type TEXT NOT NULL REFERENCES public.vehicle_configs(type),
  vehicle_model TEXT NOT NULL,
  vehicle_number TEXT NOT NULL,
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.90,
  trips_count INT NOT NULL DEFAULT 0,
  current_lat DOUBLE PRECISION NOT NULL DEFAULT 12.9716,
  current_lng DOUBLE PRECISION NOT NULL DEFAULT 77.6186,
  is_online BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Promo Codes & Coupons
CREATE TABLE IF NOT EXISTS public.promos (
  code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('flat', 'percent')),
  value NUMERIC(10,2) NOT NULL,
  max_discount NUMERIC(10,2) NOT NULL,
  min_fare NUMERIC(10,2) NOT NULL DEFAULT 0,
  applicable_vehicles TEXT[]
);

-- 7. Rides & Bookings
CREATE TABLE IF NOT EXISTS public.rides (
  id TEXT PRIMARY KEY,
  booking_code TEXT UNIQUE NOT NULL,
  rider_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  rider_name TEXT NOT NULL,
  pickup JSONB NOT NULL,
  drop_location JSONB NOT NULL,
  vehicle_type TEXT NOT NULL,
  vehicle_name TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'wallet', 'upi', 'card')),
  status TEXT NOT NULL CHECK (status IN ('SEARCHING', 'DRIVER_ASSIGNED', 'ARRIVING', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  otp TEXT NOT NULL,
  distance_km NUMERIC(8,2) NOT NULL,
  duration_min INT NOT NULL,
  base_fare NUMERIC(10,2) NOT NULL,
  distance_fare NUMERIC(10,2) NOT NULL,
  time_fare NUMERIC(10,2) NOT NULL,
  surge_multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  discount NUMERIC(10,2) NOT NULL DEFAULT 0,
  promo_code TEXT,
  fare NUMERIC(10,2) NOT NULL,
  scheduled_at TIMESTAMPTZ,
  captain_id TEXT REFERENCES public.captains(id) ON DELETE SET NULL,
  driver_location JSONB,
  driver_eta_min INT,
  route_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  progress_percent INT NOT NULL DEFAULT 0,
  rating INT CHECK (rating BETWEEN 1 AND 5),
  feedback TEXT,
  cancellation_reason TEXT,
  events JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Wallet Transactions Ledger
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('credit', 'debit')),
  amount NUMERIC(10,2) NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Useful Indexes
CREATE INDEX IF NOT EXISTS idx_rides_rider ON public.rides(rider_id);
CREATE INDEX IF NOT EXISTS idx_rides_status ON public.rides(status);
CREATE INDEX IF NOT EXISTS idx_txns_user ON public.wallet_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_places_user ON public.saved_places(user_id);

-- ============================================================
-- Seed Data (safe to re-run — skips existing records)
-- ============================================================

-- Default Admin (admin@yara.ride / YaraAdmin@2026) & Demo Rider (demo@yara.ride / yara1234)
INSERT INTO public.users (id, name, email, phone, password_hash, role, rating, wallet_balance)
VALUES
  ('user-admin-1', 'Yara Admin', 'admin@yara.ride', '+91 90000 00001', '$2a$10$.J93yuTuhMsXIYRWCYKivuskpf6pPijM4ENaX.TTxzE09894JoZLi', 'admin', 5.00, 0.00),
  ('user-demo-1', 'Aarav Mehta', 'demo@yara.ride', '+91 98765 43210', '$2a$10$UVkChYgv52K4wg2qyUByFeaDJ3h1AZWtji2D0I9mz6Fk4gPUNEKL6', 'rider', 4.90, 650.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.emergency_contacts (id, user_id, name, phone)
VALUES
  ('em-1', 'user-demo-1', 'Priya Mehta', '+91 98765 11111')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.saved_places (id, user_id, label, name, address, city, lat, lng)
VALUES
  ('place-home', 'user-demo-1', 'Home', 'Indiranagar 100ft Road', '100 Feet Road, Indiranagar, Bengaluru', 'Bengaluru', 12.9719, 77.6412),
  ('place-work', 'user-demo-1', 'Work', 'Manyata Tech Park', 'Outer Ring Road, Nagawara, Bengaluru', 'Bengaluru', 13.0458, 77.6203)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.vehicle_configs (type, name, tagline, capacity, base_fare, per_km, per_min, min_fare, avg_speed_kmh, eta_base_min)
VALUES
  ('bike', 'Yara Bike', 'Beat traffic fast', 1, 18, 7.5, 1.0, 29, 28, 2),
  ('auto', 'Yara Auto', 'Affordable everyday rides', 3, 30, 13.0, 1.5, 45, 23, 3),
  ('mini', 'Yara Mini', 'Compact AC hatchbacks', 4, 50, 16.0, 2.0, 79, 25, 4),
  ('sedan', 'Yara Sedan', 'Comfortable AC sedans', 4, 70, 19.5, 2.2, 110, 26, 5),
  ('xl', 'Yara XL', 'Spacious SUVs for groups', 6, 110, 25.0, 3.0, 169, 24, 6),
  ('parcel', 'Yara Parcel', 'Instant city package drop', 1, 25, 9.0, 0.8, 39, 27, 4)
ON CONFLICT (type) DO NOTHING;

INSERT INTO public.captains (id, name, phone, vehicle_type, vehicle_model, vehicle_number, rating, trips_count, current_lat, current_lng, is_online)
VALUES
  ('cap-1', 'Arjun Rao', '+91 98450 11223', 'bike', 'Honda Activa 6G', 'KA 03 JP 4821', 4.90, 1420, 12.9762, 77.6341, true),
  ('cap-2', 'Ramesh Kumar', '+91 99001 33445', 'auto', 'Bajaj RE Compact', 'KA 01 AG 7742', 4.80, 2310, 12.9689, 77.6194, true),
  ('cap-3', 'Suresh Nair', '+91 97412 88990', 'mini', 'Maruti Suzuki Swift', 'KA 05 MQ 2019', 4.85, 980, 12.9595, 77.6288, true),
  ('cap-4', 'Vikram Shetty', '+91 96111 55667', 'sedan', 'Honda Amaze', 'KA 04 ND 9054', 4.92, 1755, 12.9815, 77.6122, true),
  ('cap-5', 'Imran Pasha', '+91 98802 66778', 'xl', 'Toyota Innova Crysta', 'KA 02 ZR 3308', 4.95, 840, 12.9441, 77.6305, true),
  ('cap-6', 'Karthik Gowda', '+91 99860 77889', 'parcel', 'TVS Jupiter 125', 'KA 51 HK 6190', 4.87, 1120, 12.9711, 77.6462, true),
  ('cap-7', 'Deepak Sharma', '+91 98444 22110', 'bike', 'TVS Apache RTR 160', 'KA 03 LK 8812', 4.78, 645, 12.9482, 77.6012, true),
  ('cap-8', 'Manjunath B', '+91 97390 44556', 'auto', 'Piaggio Ape City', 'KA 01 BB 5509', 4.82, 1890, 12.9822, 77.5931, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.promos (code, title, description, discount_type, value, max_discount, min_fare, applicable_vehicles)
VALUES
  ('YARA50', 'Flat ₹50 Off', 'Save ₹50 on rides above ₹120', 'flat', 50, 50, 120, NULL),
  ('BIKE20', '20% Off Bike Rides', 'Get 20% off up to ₹40 on Yara Bike', 'percent', 20, 40, 30, ARRAY['bike']),
  ('FIRSTFREE', 'Welcome Bonus 30%', '30% off up to ₹75 on any ride', 'percent', 30, 75, 40, NULL),
  ('AUTO25', 'Flat ₹25 Off Auto', 'Save ₹25 on Yara Auto rides above ₹70', 'flat', 25, 25, 70, ARRAY['auto'])
ON CONFLICT (code) DO NOTHING;

-- Enable Row Level Security (your backend uses the secret service_role key to bypass RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.captains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promos ENABLE ROW LEVEL SECURITY;

-- Public read access for non-sensitive catalog tables
DROP POLICY IF EXISTS "Public can read vehicle configs" ON public.vehicle_configs;
CREATE POLICY "Public can read vehicle configs" ON public.vehicle_configs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can read promos" ON public.promos;
CREATE POLICY "Public can read promos" ON public.promos FOR SELECT USING (true);
