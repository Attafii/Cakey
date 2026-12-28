// Local-only full-stack smoke test with a disposable PostgreSQL/WASM fixture.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [pgPath, browserPath, chromiumExe] = process.argv.slice(2);
if (!pgPath || !browserPath) throw new Error('Pass pglite/dist/index.js and the playwright JS entry path; optionally a Chrome executable.');
const { PGlite } = await import(pathToFileURL(resolve(pgPath)).href);
const { chromium } = await import(pathToFileURL(resolve(browserPath)).href);
const db = new PGlite();
const appOrigin = 'http://127.0.0.1:3194';
const productionMode = process.env.CAKEY_TEST_NEXT_MODE === 'start';
// Simulate verified ingress only within the isolated loopback test server.
const fixtureIngress = productionMode ? { 'x-vercel-forwarded-for': '127.0.0.1' } : {};
const mockOrigin = 'http://127.0.0.1:3195';
const draftKey = 'cakey-studio-state';
const fixtureMessage = 'Synthetic recipient message. Keep it private before scheduled reveal.';
const assertNoGiftData = (body) => assert.doesNotMatch(body, /Synthetic recipient message|Fixture recipient|topperImage|share_token_hash/);
let child;
let browser;
const mock = createServer(async (req, res) => {
  const url = new URL(req.url, mockOrigin);
  const json = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(data === null ? undefined : JSON.stringify(data));
  };
  async function body() {
    let text = '';
    for await (const chunk of req) text += String(chunk);
    return JSON.parse(text);
  }
  try {
    if (req.headers.apikey !== 'isolated-cakey-fixture-key') return json(401, { message: 'Fixture only' });
    if (url.pathname === '/rest/v1/rpc/consume_cakey_quota') {
      const { p_scope, p_client_hash } = await body();
      const { rows } = await db.query('select public.consume_cakey_quota($1, $2) as allowed', [p_scope, p_client_hash]);
      return json(200, rows[0].allowed);
    }
    if (url.pathname !== '/rest/v1/cake_configs') return json(404, { message: 'Fixture route missing' });
    if (req.method === 'POST') {
      const gift = await body();
      await db.query('insert into public.cake_configs (id, slug, config, scheduled_for, released_at, share_token_hash) values ($1,$2,$3,$4,$5,$6)',
        [gift.id, gift.slug, JSON.stringify(gift.config), gift.scheduled_for, gift.released_at, gift.share_token_hash]);
      return json(201, null);
    }
    if (req.method === 'GET') {
      const hash = url.searchParams.get('share_token_hash');
      const column = hash?.startsWith('eq.') ? 'share_token_hash' : url.searchParams.has('id') ? 'id' : 'slug';
      const filter = url.searchParams.get(column);
      if (!filter?.startsWith('eq.')) return json(400, { message: 'Fixture missing filter' });
      const rows = (await db.query(`select config, scheduled_for from public.cake_configs where ${column}=$1 ${column === 'share_token_hash' ? '' : 'and share_token_hash is null'}`, [filter.slice(3)])).rows;
      return json(200, rows);
    }
    return json(404, { message: 'Fixture route missing' });
  } catch {
    return json(500, { message: 'Fixture failure' });
  }
});

try {
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  for (const filename of ['0001_create_cake_configs.sql', '0002_add_slug_and_schedule.sql', '0003_private_gift_links.sql']) {
    await db.exec(await readFile(new URL('../supabase/migrations/' + filename, import.meta.url), 'utf8'));
  }
  await new Promise((ok, fail) => mock.listen(3195, '127.0.0.1', ok).once('error', fail));
  let log = '';
  child = spawn(process.execPath, ['node_modules/next/dist/bin/next', productionMode ? 'start' : 'dev', '--hostname', '127.0.0.1', '--port', '3194'], {
    env: {
      ...process.env,
      VERCEL: productionMode ? '1' : '', VERCEL_ENV: '', SUPABASE_URL: mockOrigin,
      NEXT_PUBLIC_SUPABASE_URL: '', SUPABASE_SERVICE_ROLE_KEY: 'isolated-cakey-fixture-key',
      CAKEY_LOCAL_FIXTURES: '1', CAKEY_RATE_KEY: 'fixture-only-non-deployed-quota-key-123',
      NEXT_PUBLIC_SITE_URL: appOrigin, NEXT_TELEMETRY_DISABLED: '1'
    },
    windowsHide: true
  });
  for (const output of [child.stdout, child.stderr]) output.on('data', (chunk) => { log = (log + String(chunk)).slice(-5000); });
  for (let attempt = 0; ; attempt++) {
    if (child.exitCode !== null || attempt === 100) throw new Error('Local server failed: ' + log);
    try {
      if ((await fetch(appOrigin + '/api/cakes/process-due', { signal: AbortSignal.timeout(5000) })).status === 410) break;
    } catch {}
    await new Promise((done) => setTimeout(done, 700));
  }
  browser = await chromium.launch({ headless: true, ...(chromiumExe ? { executablePath: chromiumExe } : {}) });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, extraHTTPHeaders: fixtureIngress, acceptDownloads: true });
  const page = await context.newPage();
  // Guide the fixture clock from well before release to already due, without client-clock trust.
  const future = new Date(Date.now() + 3600_000).toISOString();
  const max = await fetch(appOrigin + '/api/cakes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...fixtureIngress },
    body: JSON.stringify({ config: { cakeName: 'Fixture recipient', message: fixtureMessage, sceneStyle: 'fireworks', bannerScale: 1.5, celebrationFx: 'fireworks' }, scheduledRevealAt: future })
  });
  assert.equal(max.status, 201);
  const { shareUrl } = await max.json();
  assert.match(shareUrl, /^\/g_[A-Za-z0-9_-]{32}$/);
  const endpoint = appOrigin + '/api/cakes' + shareUrl;
  const closed = await fetch(endpoint, { method: 'POST', headers: fixtureIngress });
  assert.equal(closed.status, 423);
  assertNoGiftData(await closed.text());
  const html = await fetch(appOrigin + shareUrl);
  assert.equal(html.status, 200);
  assert.match(html.headers.get('x-robots-tag') ?? '', /noindex/);
  assert.match(html.headers.get('cache-control') ?? '', /no-store/);
  assertNoGiftData(await html.text());

  const draft = JSON.stringify({ state: { config: { cakeName: 'Synthetic sender draft' } }, version: 0 });
  await context.addInitScript(([key, value]) => localStorage.setItem(key, value), [draftKey, draft]);
  await page.goto(appOrigin + shareUrl);
  await page.getByText('Not quite time yet').waitFor();
  assertNoGiftData(await page.locator('main').innerText());
  assert.equal(await page.getByRole('button', { name: /tap to blow/i }).count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Download keepsake' }).count(), 0);
  await db.query("update public.cake_configs set scheduled_for=now()-interval '1 second'");
  await page.reload();
  await page.getByRole('button', { name: /tap to blow/i }).waitFor();
  await page.locator('[data-scene-style="fireworks"]').waitFor();
  const ready = await (await fetch(endpoint, { headers: fixtureIngress })).json();
  assert.equal(ready.config.sceneStyle, 'fireworks');
  assert.equal(ready.config.bannerScale, 1.5);
  assert.equal(ready.config.celebrationFx, 'fireworks');
  assert.equal(await page.getByText(fixtureMessage, { exact: true }).count(), 0);
  assert.equal(await page.getByRole('button', {name:'Download keepsake'}).count(),0);
  await page.getByRole('button', { name: /tap to blow/i }).click();
  await page.getByText(fixtureMessage, { exact: true }).waitFor();
  await page.locator('[data-scene-style="fireworks"]').waitFor();
  const saved = page.waitForEvent('download');
  await page.getByRole('button', {name:'Download keepsake'}).click();
  const download = await saved;
  assert.equal(download.suggestedFilename(),'cakey-keepsake.png');
  const png = await readFile(await download.path());
  assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(png.readUInt32BE(16),1080); assert.equal(png.readUInt32BE(20),1350);
  assert(png.length>2000);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), draftKey), draft);
  console.log('PASS: loopback app + synthetic PostgreSQL browser gift, no pre-reveal leaks, successful tap and bounded local keepsake, sender draft unchanged.');
} finally {
  if (browser) await browser.close();
  if (child?.pid && child.exitCode === null) {
    if (process.platform === 'win32') spawnSync('taskkill.exe', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true });
    else child.kill('SIGTERM');
  }
  await new Promise((done) => mock.close(done));
  await db.close();
}