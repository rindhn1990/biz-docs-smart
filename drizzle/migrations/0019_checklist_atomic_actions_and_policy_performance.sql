CREATE OR REPLACE FUNCTION public.create_tender_checklist(_tender_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_method text;
  v_template public.checklist_templates%ROWTYPE;
  v_checklist_id uuid;
BEGIN
  IF NOT private.can_tender(auth.uid()) OR NOT private.can_write(auth.uid()) THEN
    RAISE EXCEPTION 'Bạn không có quyền tạo checklist';
  END IF;
  SELECT id INTO v_checklist_id FROM public.tender_checklists WHERE tender_id=_tender_id;
  IF v_checklist_id IS NOT NULL THEN RETURN v_checklist_id; END IF;
  SELECT method INTO v_method FROM public.tenders WHERE id=_tender_id;
  IF v_method IS NULL THEN RAISE EXCEPTION 'Gói thầu chưa chọn hình thức lựa chọn nhà thầu'; END IF;
  SELECT * INTO v_template FROM public.checklist_templates WHERE method=v_method;
  IF v_template.id IS NULL THEN RAISE EXCEPTION 'Hình thức này chưa có mẫu checklist'; END IF;
  INSERT INTO public.tender_checklists (tender_id,template_id,method,title,created_by)
  VALUES (_tender_id,v_template.id,v_method,v_template.title,auth.uid()) RETURNING id INTO v_checklist_id;
  INSERT INTO public.tender_checklist_items (checklist_id,template_item_id,kind,sort_order,label,updated_by)
  SELECT v_checklist_id,id,kind,sort_order,label,auth.uid() FROM public.checklist_template_items WHERE template_id=v_template.id ORDER BY sort_order;
  RETURN v_checklist_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_tender_checklist(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_tender_checklist(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reorder_tender_checklist(_checklist_id uuid, _item_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_count integer;
  v_index integer;
BEGIN
  IF NOT private.can_tender(auth.uid()) OR NOT private.can_write(auth.uid()) THEN
    RAISE EXCEPTION 'Bạn không có quyền sắp xếp checklist';
  END IF;
  SELECT count(*) INTO v_count FROM public.tender_checklist_items WHERE checklist_id=_checklist_id;
  IF v_count <> coalesce(array_length(_item_ids,1),0) OR (SELECT count(*) FROM public.tender_checklist_items WHERE checklist_id=_checklist_id AND id=ANY(_item_ids)) <> v_count THEN
    RAISE EXCEPTION 'Danh sách dòng không khớp checklist, hãy tải lại trước khi sắp xếp';
  END IF;
  UPDATE public.tender_checklist_items SET sort_order=1000000+sort_order WHERE checklist_id=_checklist_id;
  FOR v_index IN 1..coalesce(array_length(_item_ids,1),0) LOOP
    UPDATE public.tender_checklist_items SET sort_order=v_index,updated_by=auth.uid() WHERE checklist_id=_checklist_id AND id=_item_ids[v_index];
  END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.reorder_tender_checklist(uuid,uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reorder_tender_checklist(uuid,uuid[]) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reorder_checklist_template_items(_template_id uuid, _item_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_count integer;
  v_index integer;
BEGIN
  IF NOT private.can_tender(auth.uid()) OR NOT private.has_role(auth.uid(),'admin') THEN
    RAISE EXCEPTION 'Chỉ quản trị viên được sắp xếp mẫu checklist';
  END IF;
  SELECT count(*) INTO v_count FROM public.checklist_template_items WHERE template_id=_template_id;
  IF v_count <> coalesce(array_length(_item_ids,1),0) OR (SELECT count(*) FROM public.checklist_template_items WHERE template_id=_template_id AND id=ANY(_item_ids)) <> v_count THEN
    RAISE EXCEPTION 'Danh sách dòng không khớp mẫu, hãy tải lại trước khi sắp xếp';
  END IF;
  UPDATE public.checklist_template_items SET sort_order=1000000+sort_order WHERE template_id=_template_id;
  FOR v_index IN 1..coalesce(array_length(_item_ids,1),0) LOOP
    UPDATE public.checklist_template_items SET sort_order=v_index WHERE template_id=_template_id AND id=_item_ids[v_index];
  END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.reorder_checklist_template_items(uuid,uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reorder_checklist_template_items(uuid,uuid[]) TO authenticated, service_role;

DROP POLICY checklist_templates_read ON public.checklist_templates;
CREATE POLICY checklist_templates_read ON public.checklist_templates FOR SELECT TO authenticated USING (private.can_tender((select auth.uid())));
DROP POLICY checklist_templates_insert ON public.checklist_templates;
CREATE POLICY checklist_templates_insert ON public.checklist_templates FOR INSERT TO authenticated WITH CHECK (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin'));
DROP POLICY checklist_templates_update ON public.checklist_templates;
CREATE POLICY checklist_templates_update ON public.checklist_templates FOR UPDATE TO authenticated USING (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin')) WITH CHECK (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin'));
DROP POLICY checklist_templates_delete ON public.checklist_templates;
CREATE POLICY checklist_templates_delete ON public.checklist_templates FOR DELETE TO authenticated USING (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin'));
DROP POLICY checklist_template_items_read ON public.checklist_template_items;
CREATE POLICY checklist_template_items_read ON public.checklist_template_items FOR SELECT TO authenticated USING (private.can_tender((select auth.uid())));
DROP POLICY checklist_template_items_insert ON public.checklist_template_items;
CREATE POLICY checklist_template_items_insert ON public.checklist_template_items FOR INSERT TO authenticated WITH CHECK (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin'));
DROP POLICY checklist_template_items_update ON public.checklist_template_items;
CREATE POLICY checklist_template_items_update ON public.checklist_template_items FOR UPDATE TO authenticated USING (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin')) WITH CHECK (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin'));
DROP POLICY checklist_template_items_delete ON public.checklist_template_items;
CREATE POLICY checklist_template_items_delete ON public.checklist_template_items FOR DELETE TO authenticated USING (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin'));
DROP POLICY tender_checklists_read ON public.tender_checklists;
CREATE POLICY tender_checklists_read ON public.tender_checklists FOR SELECT TO authenticated USING (private.can_tender((select auth.uid())));
DROP POLICY tender_checklists_insert ON public.tender_checklists;
CREATE POLICY tender_checklists_insert ON public.tender_checklists FOR INSERT TO authenticated WITH CHECK (private.can_tender((select auth.uid())) AND private.can_write((select auth.uid())));
DROP POLICY tender_checklists_update ON public.tender_checklists;
CREATE POLICY tender_checklists_update ON public.tender_checklists FOR UPDATE TO authenticated USING (private.can_tender((select auth.uid())) AND private.can_write((select auth.uid()))) WITH CHECK (private.can_tender((select auth.uid())) AND private.can_write((select auth.uid())));
DROP POLICY tender_checklists_delete ON public.tender_checklists;
CREATE POLICY tender_checklists_delete ON public.tender_checklists FOR DELETE TO authenticated USING (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin'));
DROP POLICY tender_checklist_items_read ON public.tender_checklist_items;
CREATE POLICY tender_checklist_items_read ON public.tender_checklist_items FOR SELECT TO authenticated USING (private.can_tender((select auth.uid())));
DROP POLICY tender_checklist_items_insert ON public.tender_checklist_items;
CREATE POLICY tender_checklist_items_insert ON public.tender_checklist_items FOR INSERT TO authenticated WITH CHECK (private.can_tender((select auth.uid())) AND private.can_write((select auth.uid())));
DROP POLICY tender_checklist_items_update ON public.tender_checklist_items;
CREATE POLICY tender_checklist_items_update ON public.tender_checklist_items FOR UPDATE TO authenticated USING (private.can_tender((select auth.uid())) AND private.can_write((select auth.uid()))) WITH CHECK (private.can_tender((select auth.uid())) AND private.can_write((select auth.uid())));
DROP POLICY tender_checklist_items_delete ON public.tender_checklist_items;
CREATE POLICY tender_checklist_items_delete ON public.tender_checklist_items FOR DELETE TO authenticated USING (private.can_tender((select auth.uid())) AND private.has_role((select auth.uid()), 'admin'));