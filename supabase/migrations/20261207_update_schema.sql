-- AguaVita Water Refilling Station Delivery System
-- Schema update migration to align Supabase tables with backend & frontend features.
-- Run this in your Supabase Dashboard -> SQL Editor.

-- 1. Fix typo on orders.customter_id -> orders.customer_id (if present)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'customter_id'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE public.orders RENAME COLUMN customter_id TO customer_id;
  END IF;
END $$;

-- 2. Add missing columns to orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_number text,
  ADD COLUMN IF NOT EXISTS order_status text NOT NULL DEFAULT 'Pending',
  ADD COLUMN IF NOT EXISTS amount_paid numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'Unpaid',
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

-- 3. Add missing columns to customers
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

-- 4. Add missing columns to deliveries
ALTER TABLE public.deliveries
  ADD COLUMN IF NOT EXISTS delivery_number text,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

-- 5. Add missing columns to container_deposits
ALTER TABLE public.container_deposits
  ADD COLUMN IF NOT EXISTS deposit_number text,
  ADD COLUMN IF NOT EXISTS recorded_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

-- 6. Add missing columns to payments
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'Cash',
  ADD COLUMN IF NOT EXISTS recorded_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

-- 7. Add missing columns to riders
ALTER TABLE public.riders
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- 8. Add missing columns to routers
ALTER TABLE public.routers
  ADD COLUMN IF NOT EXISTS route_code text,
  ADD COLUMN IF NOT EXISTS rider_id bigint REFERENCES public.riders(rider_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- 9. Add missing columns to gallons
ALTER TABLE public.gallons
  ADD COLUMN IF NOT EXISTS low_stock_threshold integer NOT NULL DEFAULT 20;

-- 10. Link users to customer/rider profiles for Citizen & Rider portals
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS customer_id bigint REFERENCES public.customers(customer_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rider_id bigint REFERENCES public.riders(rider_id) ON DELETE SET NULL;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
