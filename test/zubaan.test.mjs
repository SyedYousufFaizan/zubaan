import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../server/api.mjs';
import { languages, localeCoverage, t as label } from '../public/i18n.mjs';
import { amount, dateFrom, hours, intent, weekday, declinesConcern } from '../public/interpret.mjs';
import { termSpeech } from '../public/view.mjs';
import { screenFactory } from '../public/screens.mjs';

const terms = {
  amount: 700, hours: 8, workplace: 'तिरुप्पुर गारमेंट यूनिट', start: '2026-11-16',
  payday: 'monday', overtime: 'unknown', deductions: 'unknown'
};

function room(env) {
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
    const response = await api(request, store, env);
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

test('the worker can finish the check-in without a key or save an uncategorized concern privately', async () => {
  for (const code of Object.keys(languages)) assert.equal(declinesConcern(label('checkInDone', code)), true);
  for (const reply of ['No problems.', 'नहीं, कोई परेशानी नहीं है।', 'வேறு சிக்கல் இல்லை.']) {
    assert.equal(declinesConcern(reply), true);
  }
  for (const concern of ['No gloves were provided.', 'पीने का पानी नहीं है।']) {
    assert.equal(declinesConcern(concern), false);
  }
  const screen = screenFactory({ lang: 'hi', role: 'worker', screen: 'workerCheckIn', voiceError: 'keyNotSet' }).views.workerCheckIn();
  assert.match(screen, /काम पर कोई और परेशानी या चिंता/);
  assert.match(screen, /data-action="check-in-concern"/);
  assert.match(screen, /data-action="finish-check-in"/);
  assert.match(screen, /data-form="answer"/);

  const request = room();
  const details = 'पीने का पानी नहीं है।';
  const saved = await request('worker', { action: 'report', kind: 'otherConcern', details, place: 'डेमो मिल',
    date: '2026-11-30', who: 'unknown', language: 'hi' });
  assert.equal(saved.status, 200);
  assert.equal(saved.reports[0].details.original, details);
  assert.equal((await request('caseworker')).share, null);
  assert.equal((await request('employer')).reports, undefined);
});

test('employer reads and hears translated terms while confirmation uses the Hindi original', async t => {
  const request = room({ SARVAM_API_KEY: 'sarvam-test-key' });
  const original = { ...terms, overtime: 'अतिरिक्त घंटे के लिए दोगुना वेतन', deductions: 'खाने के लिए 20 रुपये' };
  const translations = {
    workplace: 'திருப்பூர் ஆடை அலகு', overtime: 'கூடுதல் நேரத்துக்கு இரட்டிப்பு ஊதியம்', deductions: 'உணவுக்கு 20 ரூபாய்'
  };
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.sarvam.ai/translate');
    assert.equal(options.headers['api-subscription-key'], 'sarvam-test-key');
    const body = JSON.parse(options.body);
    assert.equal(body.source_language_code, 'hi-IN');
    assert.equal(body.target_language_code, 'ta-IN');
    assert.equal(body.model, 'sarvam-translate:v1');
    const field = Object.keys(translations).find(key => original[key] === body.input);
    assert.ok(field, 'Only the shared free-text terms are sent');
    return Response.json({ translated_text: translations[field] });
  });

  const draft = await request('worker', { action: 'agreement', terms: original, language: 'hi', requested: false });
  const translate = { action: 'translateAgreement', language: 'ta', agreementRevision: draft.agreement.revision };
  assert.equal((await request('employer', translate)).status, 403);
  const shared = await request('worker', { action: 'agreement', terms: original, language: 'hi', requested: true,
    previousRevision: draft.agreement.revision });
  assert.equal((await request('employer', translate)).status, 409);
  assert.equal(fetch.mock.callCount(), 0);

  const employer = await request('employer');
  const revision = employer.agreement.revision;
  const result = await request('employer', { ...translate, agreementRevision: revision });
  assert.deepEqual(result, { status: 200, revision, language: 'ta', terms: translations });
  assert.equal(fetch.mock.callCount(), 3);
  const spoken = termSpeech(employer.agreement.terms, 'ta', 'hi', true, result.terms);
  const screen = screenFactory({ lang: 'ta', role: 'employer', data: employer, agreementTranslation: { ...result, status: 'ready' } });
  const displayed = screen.views.employer();
  for (const value of Object.values(translations)) {
    assert.ok(displayed.includes(value));
    assert.ok(spoken.includes(value));
  }
  assert.doesNotMatch(spoken, /\p{Script=Devanagari}/u);
  assert.ok(displayed.includes('<details><summary>அசல் ஒப்பந்தம்</summary>'));
  assert.ok(displayed.includes(original.workplace));
  const accepted = await request('employer', { action: 'employer', agreementRevision: revision, terms: employer.agreement.terms, language: 'hi' });
  assert.equal(accepted.employer.accepted, true);
  assert.deepEqual((await request('worker')).agreement, shared.agreement);
});

test('employer still sees the original agreement with translation unavailable or stale', async () => {
  const request = room();
  const saved = await request('worker', { action: 'agreement', terms, language: 'hi', requested: true });
  const revision = saved.agreement.revision;
  const result = await request('employer', { action: 'translateAgreement', language: 'ta', agreementRevision: revision });
  assert.deepEqual(result, { status: 503, error: 'keyNotSet' });
  const data = await request('employer');
  const display = translation => screenFactory({ lang: 'ta', data, agreementTranslation: translation }).views.employer();
  assert.match(display({ revision, language: 'ta', status: 'translationKeyNotSet' }), /Sarvam API விசை/);
  const stale = display({ revision: revision + 1, language: 'ta', status: 'ready', terms: { workplace: 'Stale translation' } });
  assert.ok(stale.includes(terms.workplace));
  assert.doesNotMatch(stale, /Stale translation/);
});

test('spoken and typed calendar dates normalize without guessing missing parts', () => {
  for (const text of ['November one 2026', 'novemebr one 2026', 'Nov. 1st, 2026', 'the first of November 2026',
    'November first two thousand twenty six', 'November first twenty twenty-six', '1 November 2026',
    '1 नवंबर २०२६', '1 11 2026', '01/11/2026', '2026-11-01']) {
    assert.equal(dateFrom(text), '2026-11-01', text);
  }
  assert.equal(dateFrom('November twenty-first, 2026'), '2026-11-21');
  assert.equal(dateFrom('29 February 2028'), '2028-02-29');
  for (const text of ['November one', 'November twenty twenty six', 'February 29 2026', '31 April 2026', '2026-02-30',
    'November 1 or December 2 2026', 'November 1 2026 or 2026-11-03']) {
    assert.equal(dateFrom(text), '', text);
  }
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

test('Kannada voice controls distinguish starting, recording and transcribing', () => {
  const state = { lang: 'kn', role: 'worker', screen: 'worker', voiceProvider: 'sarvam' };
  const { views } = screenFactory(state);
  assert.match(views.worker(), /ರೆಕಾರ್ಡಿಂಗ್ ಪ್ರಾರಂಭಿಸಿ/u);
  state.voiceState = 'openingMic';
  assert.match(views.worker(), /ಮೈಕ್ರೋಫೋನ್ ತೆರೆಯುತ್ತಿದೆ/u);
  assert.doesNotMatch(views.worker(), /voice-recording/u);
  state.voiceState = 'listening';
  assert.match(views.worker(), /ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಿ/u);
  assert.match(views.worker(), /voice-recording">ರೆಕಾರ್ಡಿಂಗ್ ನಡೆಯುತ್ತಿದೆ. ಈಗ ಮಾತನಾಡಿ./u);
  state.voiceState = 'working';
  assert.match(views.worker(), /ಲಿಪ್ಯಂತರವಾಗುತ್ತಿದೆ/u);
  assert.doesNotMatch(views.worker(), /voice-recording/u);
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
