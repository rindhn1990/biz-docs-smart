import { it } from 'node:test';
import assert from 'node:assert/strict';
import { DOMParser } from '@xmldom/xmldom';
import PizZip from 'pizzip';
import ExcelJS from 'exceljs';
import { createChecklistDocxBlob, createChecklistXlsxBlob, checklistFileName } from './checklist-export.ts';
import { DEFAULT_CHECKLIST_LABELS } from './checklist.ts';

const checklist = { id: 'c', title: 'CHECKLIST KIỂM THỬ', method: 'dam_phan_truc_tiep' };
const rows = [
  { id: 's', kind: 'section', label: 'CÔNG VĂN TRƯỚC ĐẤU THẦU', sort_order: 1 },
  { id: 'i', kind: 'item', label: 'Công văn chủ trương', sort_order: 2, doc_number: '12/CV', doc_date: '2026-12-12', note: 'Đã kiểm tra' },
  { id: 's2', kind: 'section', label: 'HỒ SƠ THANH TOÁN', sort_order: 3 },
  { id: 'i2', kind: 'item', label: 'Đề nghị thanh toán', sort_order: 4, doc_number: '', doc_date: null, note: '' },
];
it('opens the generated Word package and verifies row counts, merged cells and displayed date', async () => {
  const blob = await createChecklistDocxBlob(checklist, 'Gói kiểm thử', DEFAULT_CHECKLIST_LABELS, rows);
  const zip = new PizZip(await blob.arrayBuffer());
  const xml = zip.file('word/document.xml')?.asText();
  assert.ok(xml);
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  assert.equal(doc.getElementsByTagName('w:tr').length, rows.length + 3);
  const spans = [...doc.getElementsByTagName('w:gridSpan')].map(node => node.getAttribute('w:val'));
  assert.deepEqual(spans, ['5', '5', '4', '4']);
  const text = [...doc.getElementsByTagName('w:t')].map(node => node.textContent).join('|');
  assert.ok(text.includes('CHECKLIST KIỂM THỬ'));
  assert.ok(text.includes('12/12/2026'));
  assert.ok(text.includes('12/CV'));
  const page = doc.getElementsByTagName('w:pgSz')[0];
  const widths = [...doc.getElementsByTagName('w:gridCol')].map(node => Number(node.getAttribute('w:w')));
  assert.ok(Number(page.getAttribute('w:w')) >= widths.reduce((a, b) => a + b, 0) + 2268);
});
it('reopens the generated Excel file and verifies true dates, title, merges and all document rows', async () => {
  const blob = await createChecklistXlsxBlob(checklist, 'Gói kiểm thử', DEFAULT_CHECKLIST_LABELS, rows, new Date('2026-12-12T16:00:00Z'));
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await blob.arrayBuffer());
  const sheet = workbook.getWorksheet('Checklist');
  assert.ok(sheet);
  assert.equal(sheet.rowCount, rows.length + 5);
  assert.equal(sheet.getCell('A2').value, checklist.title);
  assert.ok(sheet.getCell('E2').isMerged);
  assert.ok(sheet.getCell('E6').isMerged);
  assert.equal(sheet.getCell('A6').value, 'I');
  assert.equal(sheet.getCell('A8').value, 'II');
  assert.equal(sheet.getCell('A9').value, 1);
  const date = sheet.getCell('D7').value;
  assert.ok(date instanceof Date);
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 11);
  assert.equal(date.getDate(), 12);
  assert.equal(sheet.getCell('D7').numFmt, 'dd/mm/yyyy');
  assert.equal(sheet.getCell('D9').value, null);
  assert.equal(sheet.getCell('C7').value, '12/CV');
});
it('exports matching safe filenames with the requested extension', () => {
  const date = new Date('2026-12-12T16:00:00Z');
  const word = checklistFileName('Gói / thử:*', 'docx', date);
  const excel = checklistFileName('Gói / thử:*', 'xlsx', date);
  assert.equal(word.replace(/\.docx$/, '.xlsx'), excel);
  assert.ok(!/[\/:*?"<>|]/.test(word));
  assert.ok(word.startsWith('Checklist_'));
});