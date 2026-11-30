import { t, languages } from './i18n.mjs';
import { weekdays } from './interpret.mjs';

const paths = {
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
  volume: '<path d="M3 9v6h4l5 4V5L7 9H3Zm13 0a4 4 0 0 1 0 6m2.6-9a8 8 0 0 1 0 12"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18 13 13 0 0 1 0-18Z"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  building: '<path d="M4 21h16M6 21V5h12v16M9 9h1m4 0h1m-6 4h1m4 0h1m-4 8v-4h2v4"/>',
  shield: '<path d="M12 22s7-3 7-10V6l-7-3-7 3v6c0 7 7 10 7 10Z"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  users: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m2-16a3 3 0 0 1 0 6m1 3a4 4 0 0 1 3 4v3"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-4m-6 8 6 4"/>',
  link: '<path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2m3 5a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2"/>',
  note: '<path d="M5 3h10l4 4v14H5zM15 3v5h4M8 12h8m-8 4h8"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v3M3 7v11a2 2 0 0 0 2 2h15V8H5a2 2 0 0 1-2-1Zm17 4h-5v5h5m-3-2.5h.1"/>',
  message: '<path d="M20 16a2 2 0 0 1-2 2H8l-4 3V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10ZM8 9h8m-8 4h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  heart: '<path d="M20 8a4 4 0 0 0-8-1 4 4 0 0 0-8 1c0 4 8 9 8 9s8-5 8-9Z"/>',
  play: '<path d="m8 5 12 7-12 7V5Z"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  hand: '<path d="M10 13V4.5a1.5 1.5 0 0 1 3 0V11a1.5 1.5 0 0 1 3 .1V12a1.5 1.5 0 0 1 3 .1V13a1.5 1.5 0 0 1 3 .1V17a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.6-2.1L6 15.7a1.6 1.6 0 0 1 2.4-2L10 15"/>'
};

export const ico = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ''}</svg>`;
export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const button = (id, label, options = {}) => `<button type="${options.submit ? 'submit' : 'button'}" class="button ${options.cls ?? ''}" data-action="${id}"${options.value !== undefined ? ' data-value="' + escape(options.value) + '"' : ''}${options.disabled ? ' disabled' : ''}>${options.icon ? ico(options.icon) : ''}${escape(label)}</button>`;
export const notice = (text, type = '') => text ? `<p class="note ${type}" role="${type === 'error' ? 'alert' : 'status'}">${escape(text)}</p>` : '';
export const status = (text, kind = '', glyph = '') => `<span class="status ${kind}">${glyph ? ico(glyph) : ''}${escape(text)}</span>`;
export const currency = (value, lang = 'en') => value === 'unknown' ? t('unknown', lang)
  : new Intl.NumberFormat(languages[lang]?.[1] ?? 'en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: Number.isInteger(value) ? 0 : 2 }).format(value);
export const localDate = (value, lang = 'en') => value === 'unknown' ? t('unknown', lang)
  : value ? new Intl.DateTimeFormat(languages[lang]?.[1] ?? 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(value)) : '';
export const fields = ['amount', 'hours', 'workplace', 'start', 'payday', 'overtime', 'deductions'];
export const freeTextTerms = ['workplace', 'overtime', 'deductions'];
export const agreementRevision = agreement => agreement?.revision ?? agreement?.at;

export function needsAgreementTranslation(agreement, code) {
  return Boolean(agreement && agreement.language !== code && freeTextTerms.some(key =>
    agreement.terms[key] && !['unknown', 'none', 'notExplained'].includes(agreement.terms[key]) &&
    !(code === 'en' && agreement.terms.english?.[key])));
}

export function currentAgreementTranslation(agreement, code, translation) {
  if (agreement && translation?.revision === agreementRevision(agreement) && translation?.language === code) return translation;
  return null;
}
export const localTerm = (key, value, lang, english, source = lang) => {
  if (['unknown', 'none', 'notExplained', 'full', 'partial', ...weekdays].includes(value)) return t(value, lang);
  if (key === 'amount') return currency(value, lang);
  if (['date', 'start'].includes(key)) return localDate(value, lang);
  if (key === 'hours') return new Intl.NumberFormat(languages[lang]?.[1] ?? 'en-IN').format(value);
  if (lang === 'en' && source !== 'en') return english || `${t('translationMissing', lang)} (${value})`;
  return value;
};

const agreementTerm = (terms, key, code, source, translated) =>
  translated?.[key] ?? localTerm(key, terms[key], code, terms.english?.[key], source);

export const termsList = (terms, lang, source = lang, translated) => `<dl class="terms">${fields.map(key =>
  `<dt>${escape(t(key, lang))}</dt><dd>${escape(agreementTerm(terms, key, lang, source, translated))}</dd>`).join('')}</dl>`;

export function termSpeech(terms, code, source, employer = false, translated) {
  const read = key => agreementTerm(terms, key, code, source, translated);
  const remainder = (employer && code === 'ta' ? ['workplace', 'start', 'overtime', 'deductions'] : fields)
    .map(key => {
      const value = String(read(key));
      return `${t(key, code)}. ${value}${/[.!?।]$/.test(value) ? '' : '.'}`;
    }).join(' ');
  if (employer && code === 'ta' && typeof terms.hours === 'number' && typeof terms.amount === 'number') {
    return `${remainder} ${read('hours')} மணி நேரத்துக்கு ${terms.amount} ரூபாய். சம்பளம் ${read('payday')}. சரியா?`;
  }
  return remainder + (employer ? ' ' + t('employerQuestion', code) : '');
}

export function audioList(recordings, lang) {
  return (recordings ?? []).map((audio, index) => `<div class="record-audio"><audio controls preload="none" aria-label="${escape(t('recording', lang))} ${index + 1}" src="data:audio/wav;base64,${escape(audio)}"></audio></div>`).join('');
}
