CREATE TABLE public.checklist_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  method text NOT NULL UNIQUE,
  name text NOT NULL,
  title text NOT NULL,
  col_labels jsonb NOT NULL DEFAULT '{"stt":"STT","content":"Nội dung","number":"Số văn bản","date":"Ngày","note":"Ghi chú"}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_templates TO authenticated;
GRANT ALL ON public.checklist_templates TO service_role;
ALTER TABLE public.checklist_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY checklist_templates_read ON public.checklist_templates FOR SELECT TO authenticated USING (private.can_tender(auth.uid()));
CREATE POLICY checklist_templates_insert ON public.checklist_templates FOR INSERT TO authenticated WITH CHECK (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin'));
CREATE POLICY checklist_templates_update ON public.checklist_templates FOR UPDATE TO authenticated USING (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin')) WITH CHECK (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin'));
CREATE POLICY checklist_templates_delete ON public.checklist_templates FOR DELETE TO authenticated USING (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin'));
CREATE TRIGGER checklist_templates_updated_at BEFORE UPDATE ON public.checklist_templates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.checklist_template_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.checklist_templates(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('section','item')),
  sort_order integer NOT NULL,
  label text NOT NULL,
  number_key text,
  date_key text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (template_id, sort_order)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_template_items TO authenticated;
GRANT ALL ON public.checklist_template_items TO service_role;
ALTER TABLE public.checklist_template_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY checklist_template_items_read ON public.checklist_template_items FOR SELECT TO authenticated USING (private.can_tender(auth.uid()));
CREATE POLICY checklist_template_items_insert ON public.checklist_template_items FOR INSERT TO authenticated WITH CHECK (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin'));
CREATE POLICY checklist_template_items_update ON public.checklist_template_items FOR UPDATE TO authenticated USING (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin')) WITH CHECK (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin'));
CREATE POLICY checklist_template_items_delete ON public.checklist_template_items FOR DELETE TO authenticated USING (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin'));
CREATE TRIGGER checklist_template_items_updated_at BEFORE UPDATE ON public.checklist_template_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX checklist_template_items_template_order_idx ON public.checklist_template_items(template_id, sort_order);

CREATE TABLE public.tender_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tender_id uuid NOT NULL UNIQUE REFERENCES public.tenders(id) ON DELETE CASCADE,
  template_id uuid NOT NULL REFERENCES public.checklist_templates(id),
  method text NOT NULL,
  title text NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tender_checklists TO authenticated;
GRANT ALL ON public.tender_checklists TO service_role;
ALTER TABLE public.tender_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY tender_checklists_read ON public.tender_checklists FOR SELECT TO authenticated USING (private.can_tender(auth.uid()));
CREATE POLICY tender_checklists_insert ON public.tender_checklists FOR INSERT TO authenticated WITH CHECK (private.can_tender(auth.uid()) AND private.can_write(auth.uid()));
CREATE POLICY tender_checklists_update ON public.tender_checklists FOR UPDATE TO authenticated USING (private.can_tender(auth.uid()) AND private.can_write(auth.uid())) WITH CHECK (private.can_tender(auth.uid()) AND private.can_write(auth.uid()));
CREATE POLICY tender_checklists_delete ON public.tender_checklists FOR DELETE TO authenticated USING (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin'));
CREATE TRIGGER tender_checklists_updated_at BEFORE UPDATE ON public.tender_checklists FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX tender_checklists_template_idx ON public.tender_checklists(template_id);

CREATE TABLE public.tender_checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id uuid NOT NULL REFERENCES public.tender_checklists(id) ON DELETE CASCADE,
  template_item_id uuid REFERENCES public.checklist_template_items(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('section','item')),
  sort_order integer NOT NULL,
  label text NOT NULL,
  doc_number text NOT NULL DEFAULT '',
  doc_date date,
  note text NOT NULL DEFAULT '',
  auto_number boolean NOT NULL DEFAULT false,
  auto_date boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  UNIQUE (checklist_id, sort_order)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tender_checklist_items TO authenticated;
GRANT ALL ON public.tender_checklist_items TO service_role;
ALTER TABLE public.tender_checklist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tender_checklist_items_read ON public.tender_checklist_items FOR SELECT TO authenticated USING (private.can_tender(auth.uid()));
CREATE POLICY tender_checklist_items_insert ON public.tender_checklist_items FOR INSERT TO authenticated WITH CHECK (private.can_tender(auth.uid()) AND private.can_write(auth.uid()));
CREATE POLICY tender_checklist_items_update ON public.tender_checklist_items FOR UPDATE TO authenticated USING (private.can_tender(auth.uid()) AND private.can_write(auth.uid())) WITH CHECK (private.can_tender(auth.uid()) AND private.can_write(auth.uid()));
CREATE POLICY tender_checklist_items_delete ON public.tender_checklist_items FOR DELETE TO authenticated USING (private.can_tender(auth.uid()) AND private.has_role(auth.uid(), 'admin'));
CREATE TRIGGER tender_checklist_items_updated_at BEFORE UPDATE ON public.tender_checklist_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX tender_checklist_items_checklist_order_idx ON public.tender_checklist_items(checklist_id, sort_order);
CREATE INDEX tender_checklist_items_template_item_idx ON public.tender_checklist_items(template_item_id);

INSERT INTO public.checklist_templates (method,name,title,col_labels)
VALUES
('chao_hang_canh_tranh_thong_thuong','Checklist Chào hàng cạnh tranh thông thường','CHECK LIST ĐỐI VỚI TRIỂN KHAI CHÀO HÀNG CẠNH TRANH THÔNG THƯỜNG','{"stt":"STT","content":"Nội dung","number":"Số công văn","date":"Ngày","note":"Ghi chú"}'::jsonb),
('dam_phan_truc_tiep','Checklist Đàm phán giá','QUẢN LÝ VĂN BẢN GÓI THẦU ĐÀM PHÁN GIÁ','{"stt":"TT","content":"Nội dung công văn","number":"Số văn bản","date":"Ngày/tháng","note":"Ghi chú"}'::jsonb)
ON CONFLICT (method) DO NOTHING;

WITH seed(method,rows) AS (
VALUES
('chao_hang_canh_tranh_thong_thuong','[
{"sort_order":1,"kind":"section","label":"CÔNG VĂN TRƯỚC ĐẤU THẦU"},
{"sort_order":2,"kind":"item","label":"CV xin chủ trương, phạm vi công việc và dự toán được duyệt","number_key":"Numb_CVCT","date_key":"Date_CVCT"},
{"sort_order":3,"kind":"item","label":"Phạm vi công việc","number_key":"Numb_SOW","date_key":"Date_SOW"},
{"sort_order":4,"kind":"item","label":"QĐ phê duyệt dự toán","number_key":"Numb_DToan","date_key":"Date_DToan"},
{"sort_order":5,"kind":"section","label":"CÔNG VĂN TRONG ĐẤU THẦU"},
{"sort_order":6,"kind":"item","label":"Thành lập TCG","number_key":"Numb_TCG","date_key":"Date_TCG"},
{"sort_order":7,"kind":"item","label":"Trình KH LCNT, HSMT","number_key":"Numb_totrinh_KH","date_key":"Date_totrinh_KH"},
{"sort_order":8,"kind":"item","label":"Báo cáo thẩm định KH LCNT, HSMT","number_key":"Numb_thamdinh_KH","date_key":"Date_thamdinh_KH"},
{"sort_order":9,"kind":"item","label":"QĐ phê duyệt KH LCNT, HSMT","number_key":"Numb_QD_KH","date_key":"Date_QD_KH"},
{"sort_order":10,"kind":"item","label":"- Đăng tải thông tin về KHLCNT (tối đa 07 ngày làm việc)"},
{"sort_order":11,"kind":"item","label":"Phát hành HSMT (Thời gian chuẩn bị HSDT tối thiểu 10 ngày)"},
{"sort_order":12,"kind":"item","label":"BB đóng thầu"},
{"sort_order":13,"kind":"item","label":"BB mở thầu – BB cam kết"},
{"sort_order":14,"kind":"item","label":"Đánh giá HSĐX"},
{"sort_order":15,"kind":"item","label":"Cv mời thương thảo HĐ","number_key":"CV_moi_TTHD","date_key":"Date_CV_moi_TTHD"},
{"sort_order":16,"kind":"item","label":"Thương thảo HĐ (Đ 30, 31 NĐ)","number_key":"Numb_BBTT","date_key":"Date_BBTT"},
{"sort_order":17,"kind":"item","label":"Lập Bc kết quả lựa chọn NT và Đề nghị thẩm định (Gửi B.TMĐT)","number_key":"Numb_Totrinh_KQ","date_key":"Date_Totrinh_KQ"},
{"sort_order":18,"kind":"item","label":"Thẩm định KQLCNT","number_key":"Numb_Thamdinh_KQ","date_key":"Date_Thamdinh_KQ"},
{"sort_order":19,"kind":"item","label":"Phê duyệt kết quả LCNT"},
{"sort_order":20,"kind":"item","label":"Thông báo kết quả LCNT"},
{"sort_order":21,"kind":"item","label":"- Đăng tải thông tin về kết quả LCNT (trong vòng 07 ngày làm việc)"},
{"sort_order":22,"kind":"item","label":"- Thông báo kết quả LCNT cho các NT tham dự (Trong vòng 05 ngày làm việc)"},
{"sort_order":23,"kind":"section","label":"GIAO KẾT HỢP ĐỒNG"},
{"sort_order":24,"kind":"item","label":"Giấy ủy quyền","number_key":"UQ_photong","date_key":"Date_UQ_Photong"},
{"sort_order":25,"kind":"item","label":"Hợp đồng","number_key":"contract","date_key":"contract"},
{"sort_order":26,"kind":"section","label":"QUYẾT TOÁN THANH LÝ HỢP ĐỒNG"},
{"sort_order":27,"kind":"item","label":"Biên bản nghiệm thu khối lượng dịch vụ đã thực hiện"},
{"sort_order":28,"kind":"item","label":"Biên bản thanh lý Hợp đồng"},
{"sort_order":29,"kind":"section","label":"HỒ SƠ THANH TOÁN"},
{"sort_order":30,"kind":"item","label":"Giấy đề nghị thanh toán","date_key":"payment_request"},
{"sort_order":31,"kind":"item","label":"Hóa đơn VAT"},
{"sort_order":32,"kind":"item","label":"Đơn đề nghị miễn bảo lãnh thực hiện HĐ (nếu có)"}
]'::jsonb),
('dam_phan_truc_tiep','[
{"sort_order":1,"kind":"section","label":"CÔNG VĂN TRƯỚC ĐẤU THẦU"},
{"sort_order":2,"kind":"item","label":"Công văn chủ trương","number_key":"Numb_CVCT","date_key":"Date_CVCT"},
{"sort_order":3,"kind":"item","label":"Thư mời tham gia chào giá"},
{"sort_order":4,"kind":"item","label":"Ủy quyền","number_key":"UQ_photong","date_key":"Date_UQ_Photong"},
{"sort_order":5,"kind":"item","label":"Quyết định phê duyệt Dự toán","number_key":"Numb_DToan","date_key":"Date_DToan"},
{"sort_order":6,"kind":"item","label":"LCNT"},
{"sort_order":7,"kind":"item","label":"Tờ trình số phê duyệt KHLCNT, HSYC","number_key":"Numb_totrinh_KH","date_key":"Date_totrinh_KH"},
{"sort_order":8,"kind":"item","label":"QĐ phê duyệt KHLCNT, HSYC","number_key":"Numb_QD_KH","date_key":"Date_QD_KH"},
{"sort_order":9,"kind":"section","label":"CÔNG VĂN TRONG ĐẤU THẦU"},
{"sort_order":10,"kind":"item","label":"Công văn tham gia đàm phán giá. Hồ sơ yêu cầu đàm phán giá"},
{"sort_order":11,"kind":"item","label":"Nhà thầu nộp BG"},
{"sort_order":12,"kind":"item","label":"Cv làm rõ nhà thầu"},
{"sort_order":13,"kind":"item","label":"Biên bản đánh giá năng lực","number_key":"Numb_danhgia","date_key":"Date_danhgia"},
{"sort_order":14,"kind":"item","label":"CV mời đàm phán giá trực tiếp","number_key":"CV_moi_DPGTT","date_key":"Date_CV_moi_DPGTT"},
{"sort_order":15,"kind":"item","label":"Biên bản đàm phán giá trực tiếp","number_key":"Numb_DPG","date_key":"Date_DPG"},
{"sort_order":16,"kind":"item","label":"Biên bản thương thảo Hợp đồng - Dự thảo Hợp đồng","number_key":"Numb_BBTT","date_key":"Date_BBTT"},
{"sort_order":17,"kind":"item","label":"Tờ trình kết quả lựa chọn nhà thầu","number_key":"Numb_Totrinh_KQ","date_key":"Date_Totrinh_KQ"},
{"sort_order":18,"kind":"item","label":"QĐ phê duyệt kết quả lựa chọn nhà thầu gói thầu"},
{"sort_order":19,"kind":"section","label":"GIAO KẾT HỢP ĐỒNG"},
{"sort_order":20,"kind":"item","label":"Thông báo KQLCNT"},
{"sort_order":21,"kind":"item","label":"Hợp đồng","number_key":"contract","date_key":"contract"},
{"sort_order":22,"kind":"section","label":"QUẢN LÝ HỢP ĐỒNG"},
{"sort_order":23,"kind":"item","label":"Biên bản nghiệm thu"},
{"sort_order":24,"kind":"item","label":"Biên bản thanh lý hợp đồng"},
{"sort_order":25,"kind":"section","label":"HỒ SƠ THANH TOÁN"},
{"sort_order":26,"kind":"item","label":"Đề nghị thanh toán","date_key":"payment_request"}
]'::jsonb)
)
INSERT INTO public.checklist_template_items (template_id,kind,sort_order,label,number_key,date_key)
SELECT t.id,r.kind,r.sort_order,r.label,r.number_key,r.date_key
FROM seed s
JOIN public.checklist_templates t ON t.method=s.method
CROSS JOIN LATERAL jsonb_to_recordset(s.rows) AS r(sort_order integer,kind text,label text,number_key text,date_key text)
ON CONFLICT (template_id,sort_order) DO NOTHING;