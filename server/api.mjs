import { LANGUAGES, ROLES, ROOM, applyJob, readJob, viewJob } from './domain.mjs';

const WISPR = 'https://platform-api.wisprflow.ai/api/v1/dash/api';
const SARVAM = 'https://api.sarvam.ai/speech-to-text';
const SARVAM_TRANSLATE = 'https://api.sarvam.ai/translate';
const MAX_BODY = 3_000_000;
const SARVAM_MAX_WAV_BYTES = 44 + 30 * 16_000 * 2;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function sarvamKey(env) {
  const key = env.SARVAM_API_KEY?.trim();
  return key && key !== '<PASTE_YOUR_SARVAM_API_KEY_HERE>' ? key : '';
}

const sarvamLocale = language => language === 'or' ? 'od-IN' : language + '-IN';

function voiceProvider(env) {
  const wispr = env.WISPR_API_KEY?.trim();
  if (wispr && wispr !== '<PASTE_YOUR_WISPR_API_KEY_HERE>') return { name: 'wispr', key: wispr };
  const sarvam = sarvamKey(env);
  if (sarvam) return { name: 'sarvam', key: sarvam };
  return null;
}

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

function validWave(encoded, maxBytes = Infinity) {
  if (typeof encoded !== 'string' || encoded.length > 1_400_000 || encoded.length < 64 ||
    encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
  try {
    const header = Uint8Array.from(atob(encoded.slice(0, 60)), char => char.charCodeAt(0));
    const view = new DataView(header.buffer);
    const length = encoded.length * 3 / 4 - (encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0);
    if (length > maxBytes) return false;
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

async function transcribeVoice(provider, { audio, language }) {
  const signal = AbortSignal.timeout(30_000);
  try {
    let upstream;
    if (provider.name === 'sarvam') {
      const wave = Uint8Array.from(atob(audio), char => char.charCodeAt(0));
      const form = new FormData();
      form.set('file', new Blob([wave], { type: 'audio/wav' }), 'recording.wav');
      form.set('model', 'saaras:v4');
      form.set('mode', 'transcribe');
      form.set('language_code', sarvamLocale(language));
      upstream = await fetch(SARVAM, {
        method: 'POST', headers: { 'api-subscription-key': provider.key }, body: form, signal
      });
    } else {
      upstream = await fetch(WISPR, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + provider.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audio,
          language: language === 'en' ? ['en'] : [language, 'en'],
          context: { app: { type: 'other' } }
        }),
        signal
      });
    }
    if (!upstream.ok) {
      await upstream.body?.cancel();
      if (upstream.status === 401 || upstream.status === 403) return json({ error: 'keyRejected' }, 502);
      if (upstream.status === 402) return json({ error: 'voiceCredits' }, 402);
      if (upstream.status === 429) return json({ error: 'rate' }, 429);
      return json({ error: 'voiceFailed' }, 502);
    }
    const result = await upstream.json();
    const transcript = provider.name === 'sarvam' ? result?.transcript : result?.text;
    if (typeof transcript !== 'string') return json({ error: 'voiceFailed' }, 502);
    const text = transcript.trim();
    return text ? json({ text }) : json({ error: 'silence' }, 422);
  } catch (error) {
    if (error.name === 'TimeoutError') return json({ error: 'voiceTimeout' }, 504);
    return json({ error: 'voiceFailed' }, 502);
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

async function translateAgreement(request, store, env, agreement, { agreementRevision, language }) {
  if (!agreement?.requested) return json({ error: 'forbidden' }, 403);
  const revision = agreement.revision ?? agreement.at;
  if (agreementRevision !== revision) return json({ error: 'conflict' }, 409);
  if (!LANGUAGES.includes(language)) return json({ error: 'invalid' }, 422);
  const source = agreement.language;
  const terms = agreement.terms;
  const fields = source === language ? [] : ['workplace', 'overtime', 'deductions'].filter(field =>
    terms[field] && !['none', 'unknown', 'notExplained'].includes(terms[field]) &&
    !(language === 'en' && terms.english?.[field]));
  if (!fields.length) return json({ revision, language, terms: {} });
  const key = sarvamKey(env);
  if (!key) return json({ error: 'keyNotSet' }, 503);
  if (!allowed('translate:' + (request.headers.get('CF-Connecting-IP') ?? 'local'))) return json({ error: 'rate' }, 429);
  const signal = AbortSignal.timeout(10_000);
  try {
    const translated = await Promise.all(fields.map(async field => {
      const response = await fetch(SARVAM_TRANSLATE, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'api-subscription-key': key },
        body: JSON.stringify({
          input: terms[field], source_language_code: sarvamLocale(source), target_language_code: sarvamLocale(language),
          model: 'sarvam-translate:v1'
        }),
        signal
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error('translation failed');
      }
      const { translated_text: text } = await response.json();
      if (typeof text !== 'string' || !text.trim() || text.length > 2_000) throw new Error('invalid translation');
      return [field, text.trim()];
    }));
    const current = readJob(await store.read()).agreement;
    if (!current?.requested || (current.revision ?? current.at) !== revision) return json({ error: 'conflict' }, 409);
    return json({ revision, language, terms: Object.fromEntries(translated) });
  } catch {
    return json({ error: 'translationFailed' }, 502);
  }
}

export async function api(request, store, env = {}) {
  const route = new URL(request.url);
  if (!route.pathname.startsWith('/api/')) return null;
  if (request.method === 'POST' && request.headers.has('Origin') && request.headers.get('Origin') !== route.origin) return json({ error: 'forbidden' }, 403);
  try {
    if (route.pathname === '/api/voice') {
      const provider = voiceProvider(env);
      if (request.method === 'GET') {
        return provider ? json({ live: true, provider: provider.name }) : json({ live: false, error: 'keyNotSet' });
      }
      if (request.method !== 'POST') return json({ error: 'forbidden' }, 405);
      if (!provider) return json({ error: 'keyNotSet' }, 503);
      const body = await input(request);
      if (body.consent !== true || !LANGUAGES.includes(body.language) ||
        !validWave(body.audio, provider.name === 'sarvam' ? SARVAM_MAX_WAV_BYTES : Infinity)) return json({ error: 'invalid' }, 422);
      // Older clients could only consent to Wispr. A recording must go to the provider named at consent.
      if ((body.provider ?? 'wispr') !== provider.name) return json({ error: 'voiceProviderChanged' }, 409);
      if (!allowed(request.headers.get('CF-Connecting-IP') ?? 'local')) return json({ error: 'rate' }, 429);
      return transcribeVoice(provider, body);
    }
    const [, , room, role, extra] = route.pathname.split('/');
    if (extra !== undefined || room !== ROOM || !ROLES.includes(role)) return json({ error: 'notFound' }, 404);
    if (request.method === 'GET') return json(viewJob(readJob(await store.read()), role));
    if (request.method !== 'POST') return json({ error: 'forbidden' }, 405);
    if (role === 'caseworker') return json({ error: 'forbidden' }, 403);
    const body = await input(request);
    const job = readJob(await store.read());
    if (role === 'employer' && body.action === 'translateAgreement') return translateAgreement(request, store, env, job.agreement, body);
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
