-- Upgrade deliveries.delivery_date from date to timestamptz so full date & time are stored
ALTER TABLE public.deliveries
  ALTER COLUMN delivery_date TYPE timestamptz
  USING COALESCE(created_at, delivery_date::timestamptz);

NOTIFY pgrst, 'reload schema';
