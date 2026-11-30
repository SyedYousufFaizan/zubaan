import { freeTextTerms } from '../public/translation.mjs';

export const ROOM = 'ux12v31';
export const ROLES = ['worker', 'employer', 'caseworker'];
export const LANGUAGES = ['hi', 'ta', 'bn', 'or', 'te', 'kn', 'mr', 'ml', 'en'];
export const TERM_FIELDS = ['amount', 'hours', 'workplace', 'start', 'payday', 'overtime', 'deductions'];
export const INCIDENTS = ['unpaid', 'forced', 'injury', 'harassment', 'otherConcern'];

const initial = () => ({ agreement: null, employer: null, payments: [], reports: [], share: null });
const clean = (value, max = 500) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const number = (value, max) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max ? value : null;
const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value ? value : '';
const language = value => LANGUAGES.includes(value) ? value : 'en';
const positive = value => value > 0 ? value : null;
const audio = body => body.audioConsent === true && Array.isArray(body.audio)
  ? body.audio.filter(value => typeof value === 'string' && value.length <= 1_400_000 && /^UklGR[A-Za-z0-9+/=]+$/.test(value)).slice(0, 2)
  : [];
const bilingual = (body, key) => ({ original: clean(body[key]), english: clean(body.english?.[key]) });
const terms = body => ({
  amount: body.amount === 'unknown' ? 'unknown' : number(body.amount, 10_000_000),
  hours: body.hours === 'unknown' ? 'unknown' : positive(number(body.hours, 24)),
  workplace: clean(body.workplace),
  start: body.start === 'unknown' ? 'unknown' : date(body.start),
  payday: clean(body.payday),
  overtime: clean(body.overtime),
  deductions: clean(body.deductions),
  english: Object.fromEntries(freeTextTerms.map(key => [key, clean(body.english?.[key])]))
});

export function readJob(row) {
  return row ? { version: row.version, ...JSON.parse(row.document) } : { version: 0, ...initial() };
}

export function viewJob(job, role) {
  if (role === 'worker') return { ...job };
  if (role === 'caseworker') return { version: job.share?.sourceVersion ?? 0, share: job.share };
  const agreement = job.agreement && job.agreement.requested
    ? Object.fromEntries(Object.entries(job.agreement).filter(([key]) => key !== 'audio'))
    : null;
  return { version: agreement ? job.version : 0, agreement, employer: agreement ? job.employer : null };
}

function refusal(code, status = 422) {
  return { code, status };
}

function entry(id, value, withAudio) {
  return { id, ...value, audio: withAudio ? value.audio : [] };
}

export function applyJob(job, role, body) {
  const now = new Date().toISOString();
  const { version, ...next } = job;
  if (role === 'employer') {
    if (body.action !== 'employer' || !job.agreement?.requested) return refusal('forbidden', 403);
    if (body.agreementRevision !== (job.agreement.revision ?? job.agreement.at)) return refusal('conflict', 409);
    const values = terms(body.terms ?? {});
    if (!TERM_FIELDS.every(key => values[key] !== '' && values[key] !== null)) return refusal('invalid');
    const accepted = TERM_FIELDS.every(key => values[key] === job.agreement.terms[key]);
    next.employer = { accepted, terms: values, at: now, language: language(body.language) };
    return { version, next };
  }
  if (role !== 'worker') return refusal('forbidden', 403);
  if (body.action === 'agreement') {
    if ((job.agreement?.revision ?? job.agreement?.at ?? null) !== (body.previousRevision ?? null)) return refusal('conflict', 409);
    const values = terms(body.terms ?? {});
    if (!TERM_FIELDS.every(key => values[key] !== '' && values[key] !== null)) return refusal('invalid');
    next.agreement = { terms: values, at: now, revision: version + 1, requested: body.requested === true, language: language(body.language), audio: audio(body) };
    next.employer = null;
  } else if (body.action === 'payment') {
    const amount = number(body.amount, 10_000_000);
    const day = date(body.date);
    if (amount === null || !day || !['full', 'partial', 'unknown'].includes(body.shift)) return refusal('invalid');
    const rate = job.employer?.accepted && typeof job.agreement.terms.amount === 'number' && body.shift === 'full' ? job.agreement.terms.amount : null;
    if (body.expectedAgreed !== undefined && body.expectedAgreed !== rate) return refusal('conflict', 409);
    const payment = { id: clean(body.id, 80) || crypto.randomUUID(), at: now, revision: version + 1, date: day, amount, shift: body.shift, agreed: rate,
      difference: rate === null ? null : rate - amount, reason: bilingual(body, 'reason'), language: language(body.language), audio: audio(body) };
    if (body.id && !job.payments.some(item => item.id === body.id && (item.revision ?? item.at) === body.previousRevision)) return refusal('conflict', 409);
    next.payments = [...job.payments.filter(item => item.id !== payment.id), payment].sort((a, b) => a.date.localeCompare(b.date));
  } else if (body.action === 'report') {
    const day = body.date === 'unknown' ? 'unknown' : date(body.date);
    if (!INCIDENTS.includes(body.kind) || !day || !clean(body.details) || !clean(body.place) || !clean(body.who)) return refusal('invalid');
    const report = { id: clean(body.id, 80) || crypto.randomUUID(), at: now, revision: version + 1, date: day, kind: body.kind,
      details: bilingual(body, 'details'), place: bilingual(body, 'place'), who: bilingual(body, 'who'),
      language: language(body.language), audio: audio(body) };
    if (body.id && !job.reports.some(item => item.id === body.id && (item.revision ?? item.at) === body.previousRevision)) return refusal('conflict', 409);
    next.reports = [...job.reports.filter(item => item.id !== report.id), report];
  } else if (body.action === 'share') {
    if (body.approved !== true || !Array.isArray(body.entries) || !Array.isArray(body.recordings) || ![true, false].includes(body.callback)) return refusal('invalid');
    if (body.sourceVersion !== version) return refusal('conflict', 409);
    const items = [];
    if (job.agreement && body.entries.includes('agreement')) {
      items.push(entry('agreement', { ...job.agreement, employer: job.employer }, body.recordings.includes('agreement')));
    }
    for (const payment of job.payments.filter(item => body.entries.includes(item.id))) {
      items.push(entry(payment.id, payment, body.recordings.includes(payment.id)));
    }
    const reports = job.reports.filter(item => body.entries.includes(item.id));
    if (reports.length && body.sensitive !== true) return refusal('sensitive');
    for (const report of reports) items.push(entry(report.id, report, body.recordings.includes(report.id)));
    if (!items.length) return refusal('emptyShare');
    next.share = { at: now, sourceVersion: version + 1, primary: language(body.language), callback: body.callback, items };
  } else if (body.action === 'revoke') {
    next.share = null;
  } else {
    return refusal('invalid');
  }
  return { version, next };
}
