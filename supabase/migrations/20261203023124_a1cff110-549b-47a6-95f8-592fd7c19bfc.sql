ALTER TABLE public.programs ADD COLUMN IF NOT EXISTS panchayath_id uuid REFERENCES public.panchayaths(id) ON DELETE SET NULL;
ALTER TABLE public.stalls ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
ALTER TABLE public.billing_transactions ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
ALTER TABLE public.stall_enquiries ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
ALTER TABLE public.customer_registrations ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
ALTER TABLE public.food_coupon_bookings ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
ALTER TABLE public.registrations ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_stalls_program_id ON public.stalls(program_id);
CREATE INDEX IF NOT EXISTS idx_billing_transactions_program_id ON public.billing_transactions(program_id);
CREATE INDEX IF NOT EXISTS idx_stall_enquiries_program_id ON public.stall_enquiries(program_id);
CREATE INDEX IF NOT EXISTS idx_customer_registrations_program_id ON public.customer_registrations(program_id);
CREATE INDEX IF NOT EXISTS idx_food_coupon_bookings_program_id ON public.food_coupon_bookings(program_id);
CREATE INDEX IF NOT EXISTS idx_registrations_program_id ON public.registrations(program_id);
CREATE INDEX IF NOT EXISTS idx_payments_program_id ON public.payments(program_id);
CREATE INDEX IF NOT EXISTS idx_team_members_program_id ON public.team_members(program_id);

WITH target_panchayaths AS (
  SELECT id, name
  FROM public.panchayaths
  WHERE lower(name) IN ('edappatta', 'thrikkalangodu', 'pandikkad', 'thuvoor', 'karuvarakkund')
), dated_records AS (
  SELECT p.id AS panchayath_id, s.created_at FROM public.stalls s JOIN target_panchayaths p ON p.id = s.panchayath_id
  UNION ALL SELECT p.id, e.created_at FROM public.stall_enquiries e JOIN target_panchayaths p ON p.id = e.panchayath_id
  UNION ALL SELECT p.id, c.created_at FROM public.customer_registrations c JOIN target_panchayaths p ON p.id = c.panchayath_id
  UNION ALL SELECT p.id, f.created_at FROM public.food_coupon_bookings f JOIN target_panchayaths p ON p.id = f.panchayath_id
  UNION ALL SELECT p.id, r.created_at FROM public.registrations r JOIN target_panchayaths p ON p.id = r.panchayath_id
), first_dates AS (
  SELECT panchayath_id, min(created_at)::date AS first_date
  FROM dated_records
  GROUP BY panchayath_id
)
INSERT INTO public.programs (name, description, date, start_time, end_time, venue, location_details, panchayath_id)
SELECT
  'Samrambhaka Mela - ' || p.name,
  'Historical program workspace for ' || p.name || '.',
  COALESCE(fd.first_date, current_date),
  time '09:00',
  time '17:00',
  p.name,
  p.name,
  p.id
FROM target_panchayaths p
LEFT JOIN first_dates fd ON fd.panchayath_id = p.id
WHERE NOT EXISTS (
  SELECT 1 FROM public.programs existing
  WHERE existing.panchayath_id = p.id
     OR existing.name = 'Samrambhaka Mela - ' || p.name
);

UPDATE public.stalls s
SET program_id = pr.id
FROM public.programs pr
WHERE pr.panchayath_id = s.panchayath_id
  AND s.program_id IS NULL;

UPDATE public.billing_transactions b
SET program_id = s.program_id
FROM public.stalls s
WHERE b.stall_id = s.id
  AND b.program_id IS NULL
  AND s.program_id IS NOT NULL;

UPDATE public.stall_enquiries e
SET program_id = pr.id
FROM public.programs pr
WHERE pr.panchayath_id = e.panchayath_id
  AND e.program_id IS NULL;

UPDATE public.customer_registrations c
SET program_id = pr.id
FROM public.programs pr
WHERE pr.panchayath_id = c.panchayath_id
  AND c.program_id IS NULL;

UPDATE public.food_coupon_bookings f
SET program_id = pr.id
FROM public.programs pr
WHERE pr.panchayath_id = f.panchayath_id
  AND f.program_id IS NULL;

UPDATE public.registrations r
SET program_id = pr.id
FROM public.programs pr
WHERE pr.panchayath_id = r.panchayath_id
  AND r.program_id IS NULL;

UPDATE public.payments pay
SET program_id = s.program_id
FROM public.stalls s
WHERE pay.stall_id = s.id
  AND pay.program_id IS NULL
  AND s.program_id IS NOT NULL;