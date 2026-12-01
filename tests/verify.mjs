import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { MODS, SUBS } from '../public/assets/js/registry.js';
import { SERVICES, SERVICE_TO_MODULE } from '../public/assets/js/icons.js';
import { createServer, PUBLIC_DIR } from '../scripts/dev-server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

test('registry contains all 96 unique modules and valid submodule parents', () => {
  assert.equal(MODS.length, 96);
  const ids = new Set(MODS.map((m) => m['Module ID']));
  assert.equal(ids.size, 96);

  assert.equal(SUBS.length, 222);
  for (const sub of SUBS) {
    assert.ok(ids.has(sub.Parent), `Missing parent module ${sub.Parent} for ${sub['Reference ID']}`);
  }
});

test('service mappings point to valid module numbers', () => {
  for (const [key, modNum] of Object.entries(SERVICE_TO_MODULE)) {
    assert.ok(SERVICES[key], `Unknown service key ${key}`);
    assert.ok(modNum >= 1 && modNum <= MODS.length, `Invalid module number ${modNum} for ${key}`);
  }
});

test('public/index.html loads structured assets cleanly', async () => {
  const html = await readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf-8');
  assert.match(html, /<title>AQSA DEEN/);
  assert.match(html, /href="\/assets\/css\/styles\.css"/);
  assert.match(html, /src="\/assets\/js\/app\.js"/);
  assert.doesNotMatch(html, /AQSA_DEEN\.1\.html/);
});

test('HTTP server serves index.html at / and blocks directory listing & dotfiles', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.match(homeRes.headers.get('content-type'), /text\/html/);
    const homeBody = await homeRes.text();
    assert.match(homeBody, /AQSA DEEN/);
    assert.doesNotMatch(homeBody, /Directory listing for/);

    const cssRes = await fetch(`${baseUrl}/assets/css/styles.css`);
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type'), /text\/css/);

    const jsRes = await fetch(`${baseUrl}/assets/js/app.js`);
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type'), /javascript/);

    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok');

    const gitRes = await fetch(`${baseUrl}/.git/HEAD`);
    assert.equal(gitRes.status, 403);

    const traversalRes = await fetch(`${baseUrl}/../package.json`);
    assert.ok(traversalRes.status === 403 || traversalRes.status === 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
