-- AguaVita: Google Auth, 4-Digit Password Reset, and Unique Order QR Verification
-- Run this in your Supabase Dashboard -> SQL Editor.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS google_id text,
  ADD COLUMN IF NOT EXISTS reset_code_hash text,
  ADD COLUMN IF NOT EXISTS reset_code_expires_at timestamptz;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS qr_token text,
  ADD COLUMN IF NOT EXISTS qr_verified_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_qr_token ON public.orders (qr_token) WHERE qr_token IS NOT NULL;

NOTIFY pgrst, 'reload schema';
