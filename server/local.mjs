import { createServer } from 'node:http';
import { createSecureServer } from 'node:http2';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { api } from './api.mjs';
import { ROOM } from './domain.mjs';

const root = new URL('../', import.meta.url);
const database = process.env.ZUBAAN_DB || fileURLToPath(new URL('.zubaan/demo.sqlite', root));
if (database !== ':memory:') mkdirSync(dirname(database), { recursive: true });
const db = new DatabaseSync(database);
const migrations = new URL('drizzle/', root);
for (const migration of readdirSync(migrations).filter(name => /^\d+_.+\.sql$/.test(name)).sort()) {
  db.exec(readFileSync(new URL(migration, migrations), 'utf8'));
}
const read = db.prepare('SELECT version, document FROM demo_job WHERE id = ?');
const insert = db.prepare('INSERT OR IGNORE INTO demo_job (id, version, document) VALUES (?, 1, ?)');
const update = db.prepare('UPDATE demo_job SET version = version + 1, document = ? WHERE id = ? AND version = ?');
const readTranslation = db.prepare('SELECT translation FROM term_translation WHERE cache_key = ?');
const cacheTranslation = db.prepare('INSERT OR IGNORE INTO term_translation (cache_key, translation) VALUES (?, ?)');
const store = {
  read: () => read.get(ROOM),
  write: (version, document) => (version ? update.run(document, ROOM, version) : insert.run(ROOM, document)).changes === 1,
  readTranslation: key => readTranslation.get(key)?.translation,
  cacheTranslation: (key, translation) => cacheTranslation.run(key, translation)
};
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const secure = Boolean(process.env.ZUBAAN_TLS_CERT && process.env.ZUBAAN_TLS_KEY);

async function serve(incoming, outgoing) {
  try {
    const origin = (secure ? 'https://' : 'http://') + (incoming.headers[':authority'] ?? incoming.headers.host);
    const url = new URL(incoming.url, origin);
    const request = new Request(url, {
      method: incoming.method,
      headers: new Headers(Object.entries(incoming.headers).filter(([key]) => !key.startsWith(':'))),
      ...(incoming.method === 'POST' ? { body: Readable.toWeb(incoming), duplex: 'half' } : {})
    });
    let response = await api(request, store, process.env);
    if (!response) {
      const path = /^\/(?:ux12v31(?:\/(?:worker|employer|caseworker|query-operator))?\/?)?$/.test(url.pathname) ? '/index.html' : url.pathname;
      const file = new URL('public' + path, root);
      const mime = types[extname(path)];
      if (!mime || !file.href.startsWith(new URL('public/', root).href)) throw new Error('Missing static asset');
      const data = await readFile(file);
      const range = /^bytes=(\d+)-(\d*)$/.exec(incoming.headers.range ?? '');
      const headers = { 'Content-Type': mime, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
      if (mime.startsWith('audio/')) headers['Accept-Ranges'] = 'bytes';
      if (range && mime.startsWith('audio/')) {
        const start = Number(range[1]);
        const end = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
        response = start <= end
          ? new Response(data.subarray(start, end + 1), { status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${data.length}` } })
          : new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${data.length}` } });
      } else {
        response = new Response(data, { headers });
      }
    }
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (incoming.method === 'HEAD' || !response.body) outgoing.end();
    else Readable.fromWeb(response.body).pipe(outgoing);
  } catch {
    outgoing.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    outgoing.end('Zubaan — 404');
  }
}

const server = secure ? createSecureServer({
  cert: readFileSync(process.env.ZUBAAN_TLS_CERT), key: readFileSync(process.env.ZUBAAN_TLS_KEY), allowHTTP1: true
}, serve) : createServer(serve);
const port = Number(process.env.PORT || 4173);
server.listen(port, process.env.HOST || '0.0.0.0', () => console.log(`Zubaan · ${secure ? 'https' : 'http'}://localhost:${server.address().port}`));
