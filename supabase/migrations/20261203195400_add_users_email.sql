ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS email text;

CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique_idx
ON public.users (lower(email))
WHERE email IS NOT NULL;
