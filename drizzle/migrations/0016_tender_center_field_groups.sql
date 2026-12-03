CREATE TABLE public.tender_center_field_group (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  method text NOT NULL,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tender_center_field_group TO authenticated;
GRANT ALL ON public.tender_center_field_group TO service_role;
ALTER TABLE public.tender_center_field_group ENABLE ROW LEVEL SECURITY;
CREATE POLICY group_read ON public.tender_center_field_group FOR SELECT TO authenticated USING (private.can_tender(auth.uid()));
CREATE POLICY group_insert ON public.tender_center_field_group FOR INSERT TO authenticated WITH CHECK (private.can_tender(auth.uid()) AND private.can_write(auth.uid()));
CREATE POLICY group_update ON public.tender_center_field_group FOR UPDATE TO authenticated USING (private.can_tender(auth.uid()) AND private.can_write(auth.uid())) WITH CHECK (private.can_tender(auth.uid()) AND private.can_write(auth.uid()));
CREATE POLICY group_delete ON public.tender_center_field_group FOR DELETE TO authenticated USING (private.can_tender(auth.uid()) AND private.can_write(auth.uid()));
ALTER TABLE public.tender_center_field_order ADD COLUMN group_id uuid REFERENCES public.tender_center_field_group(id) ON DELETE SET NULL;