import { LANGUAGES, ROLES, ROOM, applyJob, readJob, viewJob } from './domain.mjs';

const WISPR = 'https://platform-api.wisprflow.ai/api/v1/dash/api';
const KEY_PLACEHOLDER = '<PASTE_YOUR_WISPR_API_KEY_HERE>';
const MAX_BODY = 3_000_000;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function input(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Error('type');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('empty');
  const decoder = new TextDecoder();
  let length = 0;
  let body = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > MAX_BODY) {
      await reader.cancel();
      throw new Error('size');
    }
    body += decoder.decode(value, { stream: true });
  }
  const result = JSON.parse(body + decoder.decode());
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('shape');
  return result;
}

function validWave(encoded) {
  if (typeof encoded !== 'string' || encoded.length > 1_400_000 || encoded.length < 64 ||
    encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
  try {
    const header = Uint8Array.from(atob(encoded.slice(0, 60)), char => char.charCodeAt(0));
    const view = new DataView(header.buffer);
    const length = encoded.length * 3 / 4 - (encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0);
    return view.getUint32(0) === 0x52494646 && view.getUint32(8) === 0x57415645 &&
      view.getUint32(4, true) === length - 8 && view.getUint32(12) === 0x666d7420 &&
      view.getUint32(16, true) === 16 &&
      view.getUint16(20, true) === 1 && view.getUint16(22, true) === 1 &&
      view.getUint32(24, true) === 16000 && view.getUint32(28, true) === 32000 &&
      view.getUint16(32, true) === 2 && view.getUint16(34, true) === 16 &&
      view.getUint32(36) === 0x64617461 && view.getUint32(40, true) === length - 44 &&
      length > 44 && length % 2 === 0;
  } catch {
    return false;
  }
}

const rates = new Map();
function allowed(key) {
  const now = Date.now();
  for (const [ip, item] of rates) if (item.until <= now) rates.delete(ip);
  const item = rates.get(key) ?? { count: 0, until: now + 60_000 };
  if (item.count >= 12) return false;
  item.count += 1;
  rates.set(key, item);
  return true;
}

export async function api(request, store, env = {}) {
  const route = new URL(request.url);
  if (!route.pathname.startsWith('/api/')) return null;
  if (request.method === 'POST' && request.headers.has('Origin') && request.headers.get('Origin') !== route.origin) return json({ error: 'forbidden' }, 403);
  try {
    if (route.pathname === '/api/voice') {
      const key = env.WISPR_API_KEY?.trim();
      const live = Boolean(key && key !== KEY_PLACEHOLDER);
      if (request.method === 'GET') return json({ live, ...(live ? {} : { error: 'keyNotSet' }) });
      if (request.method !== 'POST') return json({ error: 'forbidden' }, 405);
      if (!live) return json({ error: 'keyNotSet' }, 503);
      const body = await input(request);
      if (body.consent !== true || !LANGUAGES.includes(body.language) || !validWave(body.audio)) return json({ error: 'invalid' }, 422);
      if (!allowed(request.headers.get('CF-Connecting-IP') ?? 'local')) return json({ error: 'rate' }, 429);

      try {
        const upstream = await fetch(WISPR, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audio: body.audio,
            language: body.language === 'en' ? ['en'] : [body.language, 'en'],
            context: { app: { type: 'other' } }
          }),
          signal: AbortSignal.timeout(30_000)
        });
        if (!upstream.ok) {
          await upstream.body?.cancel();
          if (upstream.status === 401 || upstream.status === 403) return json({ error: 'keyRejected' }, 502);
          if (upstream.status === 429) return json({ error: 'rate' }, 429);
          return json({ error: 'voiceFailed' }, 502);
        }
        const result = await upstream.json();
        if (typeof result?.text !== 'string') return json({ error: 'voiceFailed' }, 502);
        const text = result.text.trim();
        return text ? json({ text }) : json({ error: 'silence' }, 422);
      } catch (error) {
        if (error.name === 'TimeoutError') return json({ error: 'voiceTimeout' }, 504);
        return json({ error: 'voiceFailed' }, 502);
      }
    }
    const [, , room, role, extra] = route.pathname.split('/');
    if (extra !== undefined || room !== ROOM || !ROLES.includes(role)) return json({ error: 'notFound' }, 404);
    if (request.method === 'GET') return json(viewJob(readJob(await store.read()), role));
    if (request.method !== 'POST') return json({ error: 'forbidden' }, 405);
    if (role === 'caseworker') return json({ error: 'forbidden' }, 403);
    const body = await input(request);
    const job = readJob(await store.read());
    const result = applyJob(job, role, body);
    if (result.code) return json({ error: result.code }, result.status);
    if (!await store.write(result.version, JSON.stringify(result.next))) return json({ error: 'conflict' }, 409);
    return json(viewJob({ ...result.next, version: result.version + 1 }, role));
  } catch (error) {
    if (error instanceof SyntaxError || ['type', 'empty', 'shape', 'size'].includes(error.message)) return json({ error: 'invalid' }, 400);
    console.error('Zubaan request failed', error.name);
    return json({ error: 'unavailable' }, 503);
  }
}

export function d1Store(db) {
  return {
    read: () => db.prepare('SELECT version, document FROM demo_job WHERE id = ?').bind(ROOM).first(),
    async write(version, document) {
      const result = version === 0
        ? await db.prepare('INSERT OR IGNORE INTO demo_job (id, version, document) VALUES (?, 1, ?)').bind(ROOM, document).run()
        : await db.prepare('UPDATE demo_job SET version = version + 1, document = ? WHERE id = ? AND version = ?').bind(document, ROOM, version).run();
      return result.meta.changes === 1;
    }
  };
}
