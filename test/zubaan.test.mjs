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

test('a returning worker can access every role and enter their own terms without Wispr', () => {
  const screen = screenFactory({ lang: 'en', role: 'worker', screen: 'worker', savedRole: 'worker', live: false, voiceError: 'keyNotSet' });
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
