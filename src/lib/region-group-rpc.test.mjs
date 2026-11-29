import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { regionGroupChanges, scopeRegionTemplates } from './region-directory.ts';

it('actual metadata RPC atomically applies a group and rolls back all edits on a stale version', async () => {
 const db = new PGlite();
 try {
  // All records, roles and auth stubs below exist only in isolated in-memory PostgreSQL.
  await db.exec(`CREATE SCHEMA auth; CREATE SCHEMA private;
   CREATE ROLE anon; CREATE ROLE authenticated;
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-0000-0000-000000000099'::uuid $$;
   CREATE FUNCTION private.is_active_user(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
   CREATE FUNCTION private.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.admin',true) = 'yes' $$;
   SET test.admin='yes';
   CREATE TABLE public.template_mappings(id uuid PRIMARY KEY,template_id uuid NOT NULL,placeholder text,label text,source_field text,date_format text,value text,updated_by uuid,updated_at timestamptz NOT NULL);
   INSERT INTO public.template_mappings VALUES
    ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011','nhathau_1','A','old',null,'example A',null,'2026-11-17T00:00:00Z'),
    ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000012','NHATHAU_1','B','other',null,'example B',null,'2026-11-17T00:00:00Z'),
    ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000013','nhathau_1','outside','unchanged',null,null,null,'2026-11-17T00:00:00Z');`);
  await db.exec(await readFile(new URL('../../drizzle/migrations/0011_region_group_metadata_only.sql', import.meta.url), 'utf8'));
  const templates = ['11','12','13'].map((suffix,index) => ({id:`00000000-0000-0000-0000-0000000000${suffix}`, module:'tender', method:index === 2 ? 'other' : 'dam_phan_truc_tiep'}));
  const read = async () => (await db.query('SELECT *, updated_at::text AS updated_at FROM public.template_mappings ORDER BY id')).rows;
  const before = await read();
  const changes = regionGroupChanges(before, scopeRegionTemplates(templates, 'tender', 'dam_phan_truc_tiep'), 'Nhathau_1', {label:'Nhà thầu', source_field:'NT_ten', date_format:'slash', value:'guidance'});
  const result = await db.query('SELECT public.update_template_region_group($1::jsonb) AS count', [JSON.stringify(changes)]);
  assert.equal(result.rows[0].count, 2);
  const saved = await read();
  assert.deepEqual(saved.map(row => row.source_field), ['NT_ten','NT_ten','unchanged']);
  assert.deepEqual(saved.map(row => row.placeholder), before.map(row => row.placeholder));
  assert.equal(saved[0].date_format, 'slash'); assert.equal(saved[1].value, 'guidance');
  await db.exec("UPDATE public.template_mappings SET updated_at='2026-11-18T00:00:00Z' WHERE id='00000000-0000-0000-0000-000000000002'");
  const concurrent = await read();
  await assert.rejects(db.query('SELECT public.update_template_region_group($1::jsonb)', [JSON.stringify(changes.map(change => ({...change,label:'should roll back'})))]), /Vùng đã thay đổi/);
  assert.deepEqual(await read(), concurrent);
  await db.exec("SET test.admin='no'");
  await assert.rejects(db.query('SELECT public.update_template_region_group($1::jsonb)', [JSON.stringify(changes)]), /Chỉ quản trị viên/);
  assert.deepEqual(await read(), concurrent);
 } finally { await db.close(); }
});