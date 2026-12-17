-- AguaVita v4.0: Multi-Store Marketplace (Shopee / Foodpanda style) in Malaybalay City

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS barangay TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION;

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS barangay TEXT;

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

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(store_id) ON DELETE SET NULL;

ALTER TABLE public.gallons
  ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(store_id) ON DELETE SET NULL;

ALTER TABLE public.riders
  ADD COLUMN IF NOT EXISTS store_id UUID REFERENCES public.stores(store_id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_stores_owner ON public.stores(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_orders_store ON public.orders(store_id);

ALTER TABLE public.stores DISABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.stores TO postgres, anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
