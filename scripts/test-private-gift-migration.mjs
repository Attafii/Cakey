// Isolated PostgreSQL/WASM rehearsal. Provide the path to a temporary pglite installation.
// No network, production credentials, or production database is used.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

if (!process.argv[2]) throw new Error('Pass the temporary @electric-sql/pglite/dist/index.js path.');
const { PGlite } = await import(pathToFileURL(resolve(process.argv[2])).href);
const db = new PGlite();
try {
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  const run = async (name) => db.exec(await readFile(new URL('../supabase/migrations/' + name, import.meta.url), 'utf8'));
  await run('0001_create_cake_configs.sql');
  await run('0002_add_slug_and_schedule.sql');
  const oldSchedule = '2030-03-01T12:00:00Z';
  await db.query("insert into public.cake_configs (id, slug, config, scheduled_for) values ('legacy-id','legacy-alias','{\"message\":\"fixture only\"}', $1::timestamptz)", [oldSchedule]);
  const migration = '0003_private_gift_links.sql';
  await run(migration);
  await run(migration); // Applying an already committed migration remains safe.

  for (const role of ['anon', 'authenticated']) {
    const { rows: [r] } = await db.query(`
      select has_table_privilege($1,'public.cake_configs','SELECT') as raw_read,
      has_table_privilege($1,'public.cake_configs','INSERT') as raw_write,
      has_table_privilege($1,'public.cakey_rate_buckets','SELECT') as bucket_read,
      has_function_privilege($1,'public.consume_cakey_quota(text,text)','EXECUTE') as quota_call`, [role]);
    assert.deepEqual(r, { raw_read: false, raw_write: false, bucket_read: false, quota_call: false });
    await db.exec('set role ' + role);
    await assert.rejects(db.query('select id from public.cake_configs'), { code: '42501' });
    await db.exec('reset role');
  }
  await db.exec('set role service_role');
  const { rows: [legacy] } = await db.query("select id, config, scheduled_for, share_token_hash from public.cake_configs where slug='legacy-alias'");
  assert.equal(legacy.id, 'legacy-id');
  assert.deepEqual(legacy.config, { message: 'fixture only' });
  assert.equal(legacy.scheduled_for.toISOString(), new Date(oldSchedule).toISOString());
  assert.equal(legacy.share_token_hash, null);
  await db.query("insert into public.cake_configs (id, slug, config, share_token_hash) values ('new-id', 'new-id', '{}', $1)", ['a'.repeat(64)]);
  await assert.rejects(db.query("insert into public.cake_configs (id, slug, config, share_token_hash) values ('id-2', 'slug-2', '{}', $1)", ['a'.repeat(64)]), { code: '23505' });
  assert.deepEqual((await db.query("select id from public.cake_configs where id='new-id' and share_token_hash is null")).rows, []);
  const call = async (scope, hash) => (await db.query('select public.consume_cakey_quota($1,$2) as allowed', [scope, hash])).rows[0].allowed;
  assert.equal(await call('invalid', 'b'.repeat(64)), false);
  assert.equal(await call('create', 'raw-address-not-stored'), false);
  for (let i = 0; i < 5; i++) assert.equal(await call('create', 'b'.repeat(64)), true);
  for (let i = 0; i < 120; i++) assert.equal(await call('create', 'b'.repeat(64)), false);
  assert.equal(await call('create', 'c'.repeat(64)), true);
  for (let i = 0; i < 60; i++) assert.equal(await call('read', 'b'.repeat(64)), true);
  assert.equal(await call('read', 'b'.repeat(64)), false);
  for (let i = 0; i < 94; i++) {
    assert.equal(await call('create', i.toString(16).padStart(64, '0')), true);
  }
  assert.equal(await call('create', 'd'.repeat(64)), false);
  console.log('PASS: synthetic PostgreSQL migration, legacy preservation, anonymous denial, unique hashes, and durable limits.');
} finally {
  await db.close();
}