import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { api } from '../server/api.mjs';
import { tursoStore } from '../server/turso.mjs';

test('Turso store persists demo reports and translations across server instances', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'zubaan-turso-'));
  const url = pathToFileURL(join(directory, 'demo.sqlite')).href;
  const client = createClient({ url });
  const nextClient = createClient({ url });
  t.after(async () => {
    client.close();
    nextClient.close();
    await rm(directory, { recursive: true, force: true });
  });

  const endpoint = 'https://demo.test/api/ux12v31/worker';
  const store = tursoStore(client);
  const saved = await api(new Request(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'report', kind: 'otherConcern', details: 'No drinking water in the fictional workshop.',
      place: 'Demo workshop', date: '2026-11-30', who: 'unknown', language: 'en'
    })
  }), store);
  assert.equal(saved.status, 200);
  const record = await saved.json();
  await store.cacheTranslation('demo-key', 'Rendered once');

  const restarted = tursoStore(nextClient);
  assert.deepEqual(await (await api(new Request(endpoint), restarted)).json(), record);
  assert.equal(await restarted.readTranslation('demo-key'), 'Rendered once');
  await restarted.cacheTranslation('demo-key', 'Duplicate');
  assert.equal(await store.readTranslation('demo-key'), 'Rendered once');
  assert.equal(await restarted.write(0, '{}'), false);
});
