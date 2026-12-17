-- AguaVita Complete Database Sync (Safe & Idempotent: run in Supabase SQL Editor)

-- 1. Users updates (staff sub-roles & Malaybalay location)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS staff_role TEXT,
  ADD COLUMN IF NOT EXISTS barangay TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION;

-- 2. Customers updates (soft-delete + location)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_by UUID,
  ADD COLUMN IF NOT EXISTS barangay TEXT,
  ADD COLUMN IF NOT EXISTS delivery_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS delivery_lng DOUBLE PRECISION;

-- 3. Stores table (Marketplace + BIR ID + E-Wallet QR + 6-digit Master Code)
CREATE TABLE IF NOT EXISTS public.stores (
  store_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  bir_id TEXT,
  ewallet_qr_url TEXT,
  access_code TEXT NOT NULL DEFAULT '123456',
  description TEXT DEFAULT 'Clean, safe drinking water refilling station & delivery.',
  barangay TEXT NOT NULL DEFAULT 'Barangay 10 (Impalambong)',
  address TEXT NOT NULL DEFAULT 'Malaybalay City, Bukidnon',
  lat DOUBLE PRECISION NOT NULL DEFAULT 8.1575,
  lng DOUBLE PRECISION NOT NULL DEFAULT 125.1277,
  contact_number TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS bir_id TEXT,
  ADD COLUMN IF NOT EXISTS ewallet_qr_url TEXT,
  ADD COLUMN IF NOT EXISTS access_code TEXT NOT NULL DEFAULT '123456';

-- 4. Orders, Gallons, Deliveries, Riders, Payments, Settings updates
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(store_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS credit_approved BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS delivery_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS delivery_lng DOUBLE PRECISION;

ALTER TABLE public.gallons
  ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(store_id) ON DELETE SET NULL;

ALTER TABLE public.riders
  ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(store_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS current_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS current_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ;

ALTER TABLE public.deliveries
  ADD COLUMN IF NOT EXISTS gallons_delivered INTEGER;

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'Cash',
  ADD COLUMN IF NOT EXISTS tendered_amount NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS change_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS receipt_number TEXT,
  ADD COLUMN IF NOT EXISTS recorded_by UUID;

ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS per_gallon_rate NUMERIC(10, 2) NOT NULL DEFAULT 5.00,
  ADD COLUMN IF NOT EXISTS payroll_period_default TEXT NOT NULL DEFAULT 'weekly',
  ADD COLUMN IF NOT EXISTS business_starting_money NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subscription_plan TEXT NOT NULL DEFAULT 'Yearly',
  ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'Active',
  ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '1 year');

-- 5. Rider Shifts, Payroll Records & Audit Logs (BIGINT rider_id)
CREATE TABLE IF NOT EXISTS public.rider_shifts (
  shift_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rider_id BIGINT NOT NULL REFERENCES public.riders(rider_id) ON DELETE CASCADE,
  shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
  starting_money NUMERIC(10, 2) NOT NULL DEFAULT 0,
  ending_cash NUMERIC(10, 2),
  status TEXT NOT NULL DEFAULT 'Open',
  notes TEXT,
  set_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payroll_records (
  payroll_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rider_id BIGINT NOT NULL REFERENCES public.riders(rider_id) ON DELETE CASCADE,
  period_type TEXT NOT NULL DEFAULT 'weekly',
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  gallons_delivered INTEGER NOT NULL DEFAULT 0,
  rate_per_gallon NUMERIC(10, 2) NOT NULL DEFAULT 5.00,
  total_earnings NUMERIC(10, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending',
  verified_by UUID,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  actor_id UUID,
  target_id TEXT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Indexes
CREATE INDEX IF NOT EXISTS idx_stores_owner ON public.stores(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_orders_store ON public.orders(store_id);
CREATE INDEX IF NOT EXISTS idx_customers_deleted_at ON public.customers(deleted_at);
CREATE INDEX IF NOT EXISTS idx_rider_shifts_rider_date ON public.rider_shifts(rider_id, shift_date DESC);
CREATE INDEX IF NOT EXISTS idx_payroll_rider_period ON public.payroll_records(rider_id, period_start DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- 7. Permissions & Schema Cache Reload
ALTER TABLE public.stores DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.rider_shifts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_records DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs DISABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.stores TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.rider_shifts TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.payroll_records TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.audit_logs TO postgres, anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
