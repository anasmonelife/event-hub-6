ALTER TABLE public.sales_returns ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
ALTER TABLE public.stall_enquiry_help_requests ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_sales_returns_program_id ON public.sales_returns(program_id);
CREATE INDEX IF NOT EXISTS idx_stall_enquiry_help_requests_program_id ON public.stall_enquiry_help_requests(program_id);
UPDATE public.sales_returns r SET program_id = b.program_id FROM public.billing_transactions b WHERE r.bill_id = b.id AND r.program_id IS NULL AND b.program_id IS NOT NULL;