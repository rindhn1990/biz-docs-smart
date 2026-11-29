import { it } from 'node:test';
import assert from 'node:assert/strict';
import { runRegionSync } from './region-sync-runner.ts';
import { fixedRegionGroup, planRegionFields } from './region-sync-values.ts';

const method = 'dam_phan_truc_tiep';
// Read-only snapshot of the 14 latest regions in 10_QD_KQLCNT, 29 November 2026.
const latest = [
 ['Ban_Chuyen_mon', 'Ban_CM', 'Ban chuyên môn'],
 ['Date_totrinh_KQ', 'Date_Totrinh_KQ', 'Date Tờ trình KQ'],
 ['Num_totrinh_KQ', 'Numb_Totrinh_KQ', 'Tờ trình KQLCNT'],
 ['Text_Giatrungthau', 'Gia_goi_thau_text', 'Text_Giá trúng thầu'],
 ['Thue_VAT', 'Thue_VAT', 'Thue VAT'],
 ['Num_Dutoan', 'Numb_DToan', 'Số Quyết định dự toán'],
 ['Date_Dutoan', 'Date_DToan', 'Ngày QĐ dự toán'],
 ['Num_KHLCNT', 'Numb_QD_KH', 'QĐ phê duyệt KHLCNT'],
 ['Date_QD_KHLCNT', 'Date_QD_KH', '01/11/2027'],
 ['Ten_Goi_thau', 'Ten_goi_thau', 'TEN GOI THAU'],
 ['Gia_trungthau', 'Gia_trungthau_numb', '2.398.809.600'],
 ['LoaiHD', 'Loai_HD', 'LoaiHD'],
 ['Time_Thuchien_HD', null, 'Time Thuchien HD'],
 ['Sign_PhoTong', 'Sign_Photong', 'Người ký (Phó tổng)'],
].map(([placeholder, source_field, label]) => ({template_id:'decision', placeholder, source_field, label, value:null}));
const existingKeys = ['Thue_VAT', 'Numb_DToan', 'Date_DToan', 'Numb_QD_KH', 'Date_QD_KH', 'Gia_trungthau_numb', 'Time_Thuchien_HD'];
const existing = existingKeys.map((field_key, index) => ({document_id:'matching', field_key, field_group:'Khác', sort_order:index + 1, value:'Giữ nguyên'}));

it('14 latest decision regions add Ban_CM and the two result submission fields only', () => {
 const additions = planRegionFields(latest, [{id:'matching', tender_id:'t', method}], existing, new Map(), method);
 assert.deepEqual(additions.map(row => row.field_key), ['Ban_CM', 'Date_Totrinh_KQ', 'Numb_Totrinh_KQ']);
 assert.ok(additions.every(row => row.value === null));
 assert.equal(existing[0].value, 'Giữ nguyên');
});
for (const key of ['Loai_HD', 'Date_CVCT', 'Gia_goi_thau_text', 'Date_UQ_Photong']) {
 it(`${key} belongs to a fixed group and never creates a document field`, () => {
  assert.ok(fixedRegionGroup(key));
  assert.deepEqual(planRegionFields([{template_id:'decision', placeholder:key, source_field:null, value:null}], [{id:'matching', tender_id:'t', method}], [], new Map(), method), []);
 });
}
it('sync entry reads only valid linked documents, inserts no example values, and rerunning creates nothing', async () => {
 const saved = [...existing]; const visited = []; let inserted = 0;
 const adapters = {
  documents: async selectedMethod => { assert.equal(selectedMethod, method); return [{id:'matching', tender_id:'t', method}, {id:'unlinked', tender_id:null, method}, {id:'other', tender_id:'t2', method:'other'}]; },
  fields: async id => { visited.push(id); return saved; },
  insert: async additions => { inserted += additions.length; saved.push(...additions); },
 };
 const messages = await runRegionSync('decision', method, latest.map(row => ({...row, value:'EXAMPLE MUST NOT SYNC'})), new Map(), adapters);
 assert.equal(inserted, 3); assert.deepEqual(visited, ['matching']);
 assert.ok(messages.some(message => message.includes('bổ sung 3 trường trống')));
 await runRegionSync('decision', method, latest, new Map(), adapters);
 assert.equal(inserted, 3); assert.deepEqual(saved.slice(0, existing.length), existing);
});
it('sync handles differently cased symbols and existing effective sources without duplicates', async () => {
 let additions;
 await runRegionSync('decision', method, latest, new Map(), {
  documents: async () => [{id:'matching', tender_id:'t', method}],
  fields: async () => [{document_id:'matching', field_key:'bAn_cM', field_group:'Khác', sort_order:1}],
  insert: async rows => { additions = rows; },
 }, ['BAN_CHUYEN_MON', 'DATE_TOTRINH_KQ']);
 assert.deepEqual(additions.map(row => row.field_key), ['Date_Totrinh_KQ']);
});
it('an unclassified template performs no document reads or writes', async () => {
 const forbidden = async () => { throw new Error('must not read or write'); };
 const messages = await runRegionSync('decision', null, latest, new Map(), {documents:forbidden, fields:forbidden, insert:forbidden});
 assert.ok(messages.at(-1).includes('Mẫu chưa chọn hình thức'));
});
it('a failed insert is surfaced, never reported as successful synchronization', async () => {
 await assert.rejects(runRegionSync('decision', method, latest, new Map(), {
  documents: async () => [{id:'matching', tender_id:'t', method}],
  fields: async () => [], insert: async () => { throw new Error('insert denied'); },
 }), /insert denied/);
});