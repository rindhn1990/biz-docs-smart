import { it } from 'node:test';
import assert from 'node:assert/strict';
import { sortCenterFields, centerOrderRows, centerMoveOrder } from './tender-center.ts';
it('saved normalized fields precede new default fields and missing keys are ignored',()=>{
 const fields=[{key:'Ban_CM'},{key:'Num_totrinh_KQ'},{key:'New'}];
 const rows=[{method:'a',field_key:'numtotrinhkq',sort_order:1},{method:'a',field_key:'deleted',sort_order:2}];
 assert.deepEqual(sortCenterFields(fields,rows,'a').map(f=>f.key),['Num_totrinh_KQ','Ban_CM','New']);
 assert.deepEqual(fields.map(f=>f.key),['Ban_CM','Num_totrinh_KQ','New']);
});
it('upsert rows use normalized keys and continuous positions, isolated by method',()=>{
 const a=centerOrderRows('dam_phan_truc_tiep',['B','A','a'],'user');
 const b=centerOrderRows('chi_dinh_thau_rut_gon',['A','B'],null);
 assert.deepEqual(a.map(r=>[r.field_key,r.sort_order]),[['b',1],['a',2]]);
 const fields=[{key:'A'},{key:'B'}];
 assert.deepEqual(sortCenterFields(fields,[...a,...b],'dam_phan_truc_tiep').map(f=>f.key),['B','A']);
 assert.deepEqual(sortCenterFields(fields,[...a,...b],'chi_dinh_thau_rut_gon').map(f=>f.key),['A','B']);
 assert.equal(a[0].updated_by,'user');
});
it('keeps the destination group when mixed-case Word fields are normalized for saving',()=>{
 const fields=[{key:'Num_dutoan'},{key:'Date_dutoan'},{key:'Ten_goi_thau'}];
 const rows=centerMoveOrder('dam_phan_truc_tiep',fields,[], 'Num_dutoan',null,'group-khlcnt','user');
 assert.equal(rows.find(row=>row.field_key==='numdutoan')?.group_id,'group-khlcnt');
 assert.equal(rows.find(row=>row.field_key==='datedutoan')?.group_id,null);
 const next=centerMoveOrder('dam_phan_truc_tiep',fields,rows,'Date_dutoan',null,'group-khlcnt','user');
 assert.equal(next.find(row=>row.field_key==='numdutoan')?.group_id,'group-khlcnt');
 assert.equal(next.find(row=>row.field_key==='datedutoan')?.group_id,'group-khlcnt');
});
it('preserves existing group memberships while reordering another mixed-case field',()=>{
 const fields=[{key:'Num_dutoan'},{key:'Date_dutoan'},{key:'Ten_goi_thau'}];
 const existing=[{field_key:'numdutoan',group_id:'group-khlcnt'},{field_key:'datedutoan',group_id:'group-khlcnt'}];
 const rows=centerMoveOrder('dam_phan_truc_tiep',fields,existing,'Ten_goi_thau','Num_dutoan',null,'user');
 assert.deepEqual(rows.map(row=>[row.field_key,row.group_id]),[
  ['tengoithau',null],['numdutoan','group-khlcnt'],['datedutoan','group-khlcnt'],
 ]);
});
it('drop after target places field right after it', () => {
  const f = ['a','b','c','d'].map(key => ({ key }));
  const before = centerMoveOrder('m', f, [], 'd', 'b', null, null).map(r => r.field_key);
  const after = centerMoveOrder('m', f, [], 'a', 'c', null, null, true).map(r => r.field_key);
  assert.deepEqual(before, ['a','d','b','c']);
  assert.deepEqual(after, ['b','c','a','d']);
});
