import { it } from 'node:test';
import assert from 'node:assert/strict';
import { autoFillChecklistRows, checklistProgress, copyChecklistTemplate, normalizeChecklistDate, numberChecklistRows, reorderChecklistRows, romanNumber } from './checklist.ts';

const row = (id, kind = 'item', extra = {}) => ({ id, checklist_id: 'check', template_item_id: 'template-item', kind, sort_order: 1, label: id, doc_number: '', doc_date: null, note: '', auto_number: false, auto_date: false, updated_at: 'now', updated_by: null, ...extra });
const template = { id: 'template-item', template_id: 'template', kind: 'item', label: 'Văn bản', sort_order: 1, number_key: 'Numb_CVCT', date_key: 'Date_CVCT' };

it('normalizes valid Vietnamese and ISO dates, rejecting impossible dates', () => {
  assert.equal(normalizeChecklistDate('ngày 02 tháng 03 năm 2026'), '2026-03-02');
  assert.equal(normalizeChecklistDate('2/3/2026'), '2026-03-02');
  assert.equal(normalizeChecklistDate('2026-03-02T12:00:00Z'), '2026-03-02');
  assert.equal(normalizeChecklistDate('31/02/2026'), null);
  assert.equal(normalizeChecklistDate(''), null);
});
it('numbers sections I–V and restarts document numbering in each section', () => {
  const rows = Array.from({ length: 5 }, (_, i) => [row(`s${i}`, 'section'), row(`i${i}`)]).flat().map((r, i) => ({ ...r, sort_order: i + 1 }));
  assert.deepEqual(numberChecklistRows(rows).map(r => r.number), ['I', '1', 'II', '1', 'III', '1', 'IV', '1', 'V', '1']);
  assert.equal(romanNumber(21), 'XXI');
});
it('moves a single row to the requested position while preserving all other order', () => {
  const rows = ['a', 'b', 'c', 'd'].map((id, i) => row(id, 'item', { sort_order: i + 1 }));
  assert.deepEqual(reorderChecklistRows(rows, 'd', 1).map(r => r.id), ['a', 'd', 'b', 'c']);
  assert.deepEqual(reorderChecklistRows(rows, 'a', 2).map(r => r.sort_order), [1, 2, 3, 4]);
  assert.deepEqual(rows.map(r => r.id), ['a', 'b', 'c', 'd']);
});
it('copies only the chosen template without bringing any document numbers or dates', () => {
  const copied = copyChecklistTemplate('template', 'check', [template, { ...template, id: 'other', template_id: 'other' }], 'writer');
  assert.equal(copied.length, 1);
  assert.equal(copied[0].doc_number, '');
  assert.equal(copied[0].doc_date, null);
  assert.equal(copied[0].template_item_id, 'template-item');
});
it('fills only blank number/date cells and marks their provenance', () => {
  const values = { numb_cvct: '123/CV', date_cvct: '2/3/2026' };
  const result = autoFillChecklistRows([row('blank'), row('manual', 'item', { doc_number: 'TAY', doc_date: '2025-01-01' })], [template], values, [], []);
  assert.equal(result.filled, 2);
  assert.equal(result.rows[0].doc_number, '123/CV');
  assert.equal(result.rows[0].doc_date, '2026-03-02');
  assert.equal(result.rows[0].auto_number, true);
  assert.equal(result.rows[1].doc_number, 'TAY');
  assert.equal(result.rows[1].doc_date, '2025-01-01');
});
it('keeps captured source keys when the original template is later edited or deleted', () => {
  const captured = row('captured', 'item', { number_key: 'OLD', date_key: null, template_item_id: null });
  const result = autoFillChecklistRows([captured], [{ ...template, number_key: 'NEW' }], { OLD: 'original', NEW: 'changed' }, [], []);
  assert.equal(result.rows[0].doc_number, 'original');
});
it('leaves unparseable dates blank and reports the corresponding document', () => {
  const result = autoFillChecklistRows([row('bad')], [template], { Date_CVCT: '31/02/2026' }, [], []);
  assert.equal(result.rows[0].doc_date, null);
  assert.deepEqual(result.invalidDates, ['Văn bản']);
});
it('uses the latest payment request date and does not guess a date for multiple contracts', () => {
  const result = autoFillChecklistRows([row('contracts', 'item', { number_key: 'contract', date_key: 'contract' }), row('payment', 'item', { number_key: null, date_key: 'payment_request' })], [], {}, [{ id: '1', contract_number: 'H1', sign_date: '2026-01-01' }, { id: '2', contract_number: 'H2', sign_date: '2026-02-01' }], [{ request_date: '2026-02-02' }, { request_date: '2026-03-01' }]);
  assert.equal(result.rows[0].doc_number, 'H1; H2');
  assert.equal(result.rows[0].doc_date, null);
  assert.equal(result.rows[0].note, '2 hợp đồng');
  assert.equal(result.rows[1].doc_date, '2026-03-01');
});
it('counts only document rows with a number or date, not section headings', () => {
  assert.deepEqual(checklistProgress([row('section', 'section'), row('blank'), row('number', 'item', { doc_number: '1' }), row('date', 'item', { doc_date: '2026-01-01' })]), { done: 2, total: 3 });
});