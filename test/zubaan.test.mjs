import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../server/api.mjs';
import { localeCoverage } from '../public/i18n.mjs';
import { amount, dateFrom, hours, intent, weekday } from '../public/interpret.mjs';
import { termSpeech } from '../public/view.mjs';
import { screenFactory } from '../public/screens.mjs';

const terms = {
  amount: 700, hours: 8, workplace: 'तिरुप्पुर गारमेंट यूनिट', start: '2026-11-16',
  payday: 'monday', overtime: 'unknown', deductions: 'unknown'
};

function room() {
  let row;
  const store = {
    read: () => row,
    write(version, document) {
      if (version !== (row?.version ?? 0)) return false;
      row = { version: version + 1, document };
      return true;
    }
  };
  return async (role, values) => {
    const request = new Request('https://demo.test/api/ux12v31/' + role, values ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values)
    } : {});
    const response = await api(request, store);
    return { status: response.status, ...(await response.json()) };
  };
}

test('missed amounts preserve the weekday and the correction yields 500', () => {
  const date = new Date('2026-11-23T10:00:00+05:30');
  const unclear = 'Monday वाली shift के…';
  assert.equal(amount(unclear), null);
  assert.equal(dateFrom(unclear, date), '2026-11-23');
  assert.equal(amount('Monday वाली shift के पाँच हजार मिले।'), 5000);
  assert.equal(amount('पाँच सौ रुपये।', true), 500);
  assert.equal(amount('पाँच सौ मिले।'), 500);
  assert.equal(amount('आठ घंटे की शिफ्ट के सात सौ रुपये।'), 700);
  assert.equal(hours('आठ घंटे की शिफ्ट के सात सौ रुपये।'), 8);
  assert.equal(weekday('Monday कर दीजिए।'), 'monday');
  assert.equal(intent('मैं सिलाई करती हूँ।', ['caseworker', 'employer', 'worker']), 'worker');
  assert.match(termSpeech({ ...terms, hours: 9, amount: 842, payday: 'friday' }, 'ta', 'hi', true), /9 மணி நேரத்துக்கு 842 ரூபாய்\. சம்பளம் வெள்ளி/u);
  assert.equal(amount('Nine hours for eight hundred and forty-two rupees.'), 842);
  assert.equal(amount('9 घंटे के ९३७.५० रुपये।'), 937.5);
  assert.equal(amount('सात सौ पचास रुपये।'), 750);
  assert.equal(amount('₹845 or ₹910'), null);
});

test('all nine locales cover the same interface keys', () => {
  assert.deepEqual(Object.values(localeCoverage()), Array.from({ length: 9 }, () => []));
});

test('role suggestions recognise the worker, employer and query operator', () => {
  const choices = ['caseworker', 'employer', 'worker'];
  assert.equal(intent('I work at Tiruppur Worker Support', choices), 'worker');
  assert.equal(intent('আমি সেলাই করি', choices), 'worker');
  assert.equal(intent('আমি শ্রমিকদের কাজ দিই', choices), 'employer');
  assert.equal(intent('I am the query operator', choices), 'caseworker');
  assert.equal(intent('I help workers resolve problems at work.', choices), 'caseworker');
});

test('a returning worker can access every role and enter their own terms without keys', () => {
  const screen = screenFactory({ lang: 'en', role: 'worker', screen: 'worker', savedRole: 'worker', voiceError: 'keyNotSet' });
  assert.match(screen.roleNavigation(), /href="\/ux12v31\/worker" aria-current="page"/u);
  assert.match(screen.roleNavigation(), /href="\/ux12v31\/employer"/u);
  assert.match(screen.roleNavigation(), /href="\/ux12v31\/caseworker"/u);
  assert.match(screen.views.landing(), /Join demo organisation/u);
  assert.match(screen.views.landing(), /Resume demo/u);
  assert.match(screen.views.worker(), /Wispr key not set/u);
  assert.match(screen.views.worker(), /name="reply"/u);
  assert.doesNotMatch(screen.views.worker(), /data-action="sample"/u);
  assert.doesNotMatch(screen.views.worker(), /data-action="mic"/u);
});

function voiceRequest(body) {
  return new Request('https://demo.test/api/voice', body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : {});
}

function waveClip(samples = 2) {
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16_000, 24);
  wav.writeUInt32LE(32_000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples * 2, 40);
  wav.writeInt16LE(1000, 44);
  return wav.toString('base64');
}

test('voice status ignores placeholders and gives a configured Wispr key priority', async () => {
  const template = {
    WISPR_API_KEY: '<PASTE_YOUR_WISPR_API_KEY_HERE>',
    SARVAM_API_KEY: '<PASTE_YOUR_SARVAM_API_KEY_HERE>'
  };
  assert.deepEqual(await (await api(voiceRequest(), null, template)).json(), { live: false, error: 'keyNotSet' });
  const keylessUpload = await api(voiceRequest({}), null, template);
  assert.equal(keylessUpload.status, 503);
  assert.deepEqual(await keylessUpload.json(), { error: 'keyNotSet' });
  const fallback = { ...template, SARVAM_API_KEY: 'sarvam-test-key' };
  assert.deepEqual(await (await api(voiceRequest(), null, fallback)).json(), { live: true, provider: 'sarvam' });
  const both = { ...fallback, WISPR_API_KEY: 'wispr-test-key' };
  assert.deepEqual(await (await api(voiceRequest(), null, both)).json(), { live: true, provider: 'wispr' });
});

test('Sarvam receives only consented WAV audio and its transcript goes to the same review flow', async t => {
  const env = { SARVAM_API_KEY: 'sarvam-test-key' };
  const audio = waveClip();
  const body = { audio, language: 'or', consent: true, provider: 'sarvam' };
  let creditsAvailable = true;
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.sarvam.ai/speech-to-text');
    const request = new Request(url, options);
    assert.equal(request.method, 'POST');
    assert.equal(request.headers.get('api-subscription-key'), 'sarvam-test-key');
    const form = await request.formData();
    assert.equal(form.get('model'), 'saaras:v4');
    assert.equal(form.get('mode'), 'transcribe');
    assert.equal(form.get('language_code'), 'od-IN');
    const file = form.get('file');
    assert.equal(file.type, 'audio/wav');
    assert.equal(Buffer.from(await file.arrayBuffer()).toString('base64'), audio);
    return creditsAvailable ? Response.json({ transcript: '  ମଜୁରି ୮୭୫ ଟଙ୍କା।  ' })
      : Response.json({ error: { code: 'insufficient_quota_error' } }, { status: 402 });
  });

  const missingConsent = await api(voiceRequest({ ...body, consent: false }), null, env);
  assert.equal(missingConsent.status, 422);
  const changedProvider = await api(voiceRequest({ ...body, provider: 'wispr' }), null, env);
  assert.equal(changedProvider.status, 409);
  const tooLong = await api(voiceRequest({ ...body, audio: waveClip(30 * 16_000 + 1) }), null, env);
  assert.equal(tooLong.status, 422);
  assert.equal(fetch.mock.callCount(), 0);

  const success = await api(voiceRequest(body), null, env);
  assert.equal(success.status, 200);
  assert.deepEqual(await success.json(), { text: 'ମଜୁରି ୮୭୫ ଟଙ୍କା।' });
  creditsAvailable = false;
  const exhausted = await api(voiceRequest(body), null, env);
  assert.equal(exhausted.status, 402);
  assert.deepEqual(await exhausted.json(), { error: 'voiceCredits' });
  const screen = screenFactory({ lang: 'en', role: 'worker', screen: 'worker', voiceProvider: 'sarvam' });
  assert.match(screen.views.consent(), /sends the clip to Sarvam AI/u);
  assert.match(screen.views.worker(), /data-action="mic"/u);
});

test('approved caseworker snapshot shows agreed pay, reported pay, and difference', async () => {
  const request = room();
  const saved = await request('worker', { action: 'agreement', terms, requested: false, language: 'hi' });
  assert.equal((await request('employer')).agreement, null);
  assert.equal((await request('caseworker')).share, null);

  const pending = await request('worker', {
    action: 'agreement', terms, previousRevision: saved.agreement.revision, requested: true, language: 'hi'
  });
  assert.equal((await request('employer')).agreement.terms.payday, 'monday');
  const disputed = await request('employer', {
    action: 'employer', agreementRevision: pending.agreement.revision, terms: { ...terms, amount: 600 }, language: 'ta'
  });
  assert.equal(disputed.employer.accepted, false);
  assert.equal(disputed.agreement.terms.amount, 700);
  assert.equal(disputed.employer.terms.amount, 600);

  const accepted = await request('employer', { action: 'employer', agreementRevision: pending.agreement.revision, terms, language: 'ta' });
  assert.equal(accepted.employer.accepted, true);
  const payment = await request('worker', {
    action: 'payment', amount: 500, date: '2026-11-23', shift: 'full', reason: 'notExplained', expectedAgreed: 700, language: 'hi'
  });
  const worker = await request('worker', {
    action: 'report', kind: 'harassment', date: '2026-11-23', place: 'Workplace', who: 'Supervisor',
    details: 'Private report', language: 'en'
  });
  const reportId = worker.reports[0].id;
  const paymentId = payment.payments[0].id;
  assert.equal((await request('caseworker')).share, null);
  assert.equal(Object.hasOwn(await request('employer'), 'reports'), false);
  assert.equal(Object.hasOwn(await request('employer'), 'payments'), false);
  assert.equal((await request('caseworker', { action: 'share' })).status, 403);
  const payload = {
    action: 'share', approved: true, entries: ['agreement', paymentId, reportId], recordings: [], callback: false, sourceVersion: worker.version
  };
  assert.equal((await request('worker', payload)).error, 'sensitive');
  assert.equal((await request('caseworker')).share, null);
  assert.equal((await request('worker', { ...payload, entries: ['agreement', paymentId] })).status, 200);
  const { share } = await request('caseworker');
  assert.equal(share.items.length, 2);
  assert.equal(share.callback, false);
  const [agreement, received] = share.items;
  assert.equal(agreement.employer.accepted, true);
  assert.equal(received.agreed, 700);
  assert.equal(received.amount, 500);
  assert.equal(received.difference, 200);
  assert.equal(share.items.some(item => item.id === reportId), false);

  await request('worker', { action: 'revoke' });
  assert.equal((await request('caseworker')).share, null);
});

test('a recorded correction cannot accept an outdated agreement', async () => {
  const request = room();
  const first = await request('worker', { action: 'agreement', requested: true, terms });
  const next = await request('worker', {
    action: 'agreement', requested: true, terms: { ...terms, payday: 'friday' }, previousRevision: first.agreement.revision
  });
  assert.equal(next.status, 200);
  const old = await request('employer', { action: 'employer', agreementRevision: first.agreement.revision, terms });
  assert.equal(old.status, 409);
  assert.equal((await request('employer')).employer, null);
});
