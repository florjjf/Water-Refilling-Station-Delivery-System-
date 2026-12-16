-- AguaVita v3.0: Staff sub-roles, soft-delete customers, flexible payments + change (sukli),
-- live GPS tracking, rider starting money shifts, per-gallon payroll, audit logs, and yearly plan.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS staff_role TEXT;

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_by UUID,
  ADD COLUMN IF NOT EXISTS delivery_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS delivery_lng DOUBLE PRECISION;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS credit_approved BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS delivery_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS delivery_lng DOUBLE PRECISION;

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'Cash',
  ADD COLUMN IF NOT EXISTS tendered_amount NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS change_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS receipt_number TEXT,
  ADD COLUMN IF NOT EXISTS recorded_by UUID;

ALTER TABLE public.riders
  ADD COLUMN IF NOT EXISTS current_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS current_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ;

ALTER TABLE public.deliveries
  ADD COLUMN IF NOT EXISTS gallons_delivered INTEGER;

ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS per_gallon_rate NUMERIC(10, 2) NOT NULL DEFAULT 5.00,
  ADD COLUMN IF NOT EXISTS payroll_period_default TEXT NOT NULL DEFAULT 'weekly',
  ADD COLUMN IF NOT EXISTS business_starting_money NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subscription_plan TEXT NOT NULL DEFAULT 'Yearly',
  ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT 'Active',
  ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '1 year');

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

CREATE INDEX IF NOT EXISTS idx_customers_deleted_at ON public.customers(deleted_at);
CREATE INDEX IF NOT EXISTS idx_rider_shifts_rider_date ON public.rider_shifts(rider_id, shift_date DESC);
CREATE INDEX IF NOT EXISTS idx_payroll_rider_period ON public.payroll_records(rider_id, period_start DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

ALTER TABLE public.rider_shifts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_records DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs DISABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.rider_shifts TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.payroll_records TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.audit_logs TO postgres, anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
