-- AguaVita: Rider QR Scan Attribution
-- Run this in your Supabase Dashboard -> SQL Editor.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS qr_verified_by_rider_id bigint REFERENCES public.riders(rider_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS qr_action text;

NOTIFY pgrst, 'reload schema';
