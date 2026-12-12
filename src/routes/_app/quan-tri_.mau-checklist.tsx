import { createFileRoute } from '@tanstack/react-router';
import { ChecklistTemplateManager } from '@/components/ChecklistTemplateManager';
import { DEFAULT_METHOD, TENDER_METHODS } from '@/lib/methods';

export const Route = createFileRoute('/_app/quan-tri_/mau-checklist')({
  validateSearch: (search: Record<string, unknown>): { method?: string } =>
    typeof search['method'] === 'string' && TENDER_METHODS.some(item => item.value === search['method']) ? { method: search['method'] } : {},
  head: () => ({ meta: [
    { title: 'Mẫu checklist văn bản — OfficeFlow' },
    { name: 'description', content: 'Quản trị mẫu checklist văn bản theo hình thức lựa chọn nhà thầu, tiêu đề, các giai đoạn và khóa dữ liệu tự lấy.' },
    { property: 'og:title', content: 'Mẫu checklist văn bản — OfficeFlow' },
    { property: 'og:description', content: 'Thiết lập và nhân bản mẫu checklist riêng cho từng hình thức lựa chọn nhà thầu trong OfficeFlow.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: ChecklistTemplatesPage,
});

function ChecklistTemplatesPage() {
  const { method } = Route.useSearch();
  return <ChecklistTemplateManager initialMethod={method ?? DEFAULT_METHOD} />;
}