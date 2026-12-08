ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS amount_paid numeric(12, 2) NOT NULL DEFAULT 0;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'Unpaid';

UPDATE public.orders AS orders
SET amount_paid = COALESCE(payments.total_paid, 0)
FROM (
  SELECT order_id, SUM(amount_paid) AS total_paid
  FROM public.payments
  GROUP BY order_id
) AS payments
WHERE orders.order_id = payments.order_id;

UPDATE public.orders
SET payment_status = CASE
  WHEN amount_paid >= COALESCE(total_amount, 0) AND COALESCE(total_amount, 0) > 0 THEN 'Paid'
  WHEN amount_paid > 0 THEN 'Partial'
  ELSE 'Unpaid'
END;
