import { languages, t, voiceProviderNames } from './i18n.mjs';
import { amount, hours, ambiguousDate, dateFrom, weekday, unknown, none, yes, intent, normalize, weekdays, declinesConcern } from './interpret.mjs';
import { beginRecording, play, speak, stopAudio } from './voice.mjs';
import { fields, currency, localDate, localTerm, termSpeech } from './view.mjs';
import { agreementRevision, currentRoleTranslation, translationFields, translationItems } from './translation.mjs';
import { ROOM, roles, incidents, menu, screenFactory } from './screens.mjs';

const $ = selector => document.querySelector(selector);
function transcriptionPermission(provider, value) {
  if (!provider) return false;
  const key = 'zubaan:transcription:' + provider;
  try {
    if (value) sessionStorage.setItem(key, 'allow');
    return sessionStorage.getItem(key) === 'allow';
  } catch {
    return Boolean(value);
  }
}
function load(key) {
  try { return JSON.parse(localStorage.getItem('zubaan:' + key)); }
  catch { return null; }
}
function keep(key, value) {
  try { localStorage.setItem('zubaan:' + key, JSON.stringify(value)); }
  catch { /* A private browsing session can still use the server-backed demo. */ }
}
function routeRole() {
  const segment = location.pathname.replace(/\/$/, '').split('/')[2];
  if (segment === 'query-operator') return 'caseworker';
  return roles.includes(segment) ? segment : null;
}
function locale(role) {
  const valid = value => value in languages ? value : null;
  return valid(load('lang-' + (role ?? 'setup'))) ?? (role === 'caseworker' ? 'en' : valid(load('lang-setup')) ?? 'en');
}

const usesRoleLanguagePicker = role => role === 'worker' || role === 'employer';
const firstRole = routeRole();
const startsInRoom = location.pathname.replace(/\/$/, '') === ROOM;
const s = {
  lang: locale(firstRole), screen: usesRoleLanguagePicker(firstRole) ? 'roleLanguage' : firstRole ?? (startsInRoom ? 'language' : 'landing'),
  role: firstRole, savedRole: load('last-role'),
  allowed: false,
  voiceInitialized: false, voiceState: '', voiceToken: 0, error: '', detail: '',
  failures: 0, keypad: false, success: '', voiceProvider: null, voiceError: '', data: null, loadError: false,
  answer: null, suggestedRole: null, roleTranslation: null, draft: firstRole === 'worker' ? load('draft-worker') : null,
  historyIndex: 0, invitePlaying: false, pickerCode: null, manualLanguages: false
};
const ui = screenFactory(s);
const l = (key, values) => t(key, s.lang, values);
let pickerRun = 0;
let pickerTimer;
let stopRecording;
let transcriptionRequest;
let readSequence = 0;
let consentReturn = null;
let opener = null;
let fetchSequence = 0;
let savedRevision = -1;

function render({ focus = false } = {}) {
  const active = document.activeElement;
  const previousAction = active?.dataset.action;
  const previousValue = active?.dataset.value;
  const previousId = active?.id;
  const selection = active?.selectionStart;
  const end = active?.selectionEnd;
  const languageOnly = s.screen === 'roleLanguage';
  const header = $('#header');
  const main = $('#main');
  const footer = $('#footer');
  document.documentElement.lang = s.lang;
  header.hidden = footer.hidden = languageOnly;
  header.innerHTML = languageOnly ? '' : ui.header();
  main.classList.toggle('role-language-entry', languageOnly);
  main.innerHTML = ui.roleNavigation() + ui.views[s.screen]();
  footer.innerHTML = languageOnly ? '' : ui.footer();
  if (focus) main.focus({ preventScroll: true });
  else {
    const target = previousId ? document.getElementById(previousId)
      : previousAction ? [...document.querySelectorAll('[data-action]')].find(button => button.dataset.action === previousAction && button.dataset.value === previousValue)
        : null;
    if (target) {
      target.focus({ preventScroll: true });
      if (typeof selection === 'number') target.setSelectionRange?.(selection, end);
    }
  }
}

function announce(text) {
  $('#announcement').textContent = '';
  requestAnimationFrame(() => { $('#announcement').textContent = text; });
}

function stopMedia() {
  s.voiceToken += 1;
  readSequence += 1;
  stopRecording?.(true);
  stopRecording = undefined;
  transcriptionRequest?.abort();
  transcriptionRequest = undefined;
  s.voiceState = '';
  s.invitePlaying = false;
  stopAudio();
}

function resetReply() {
  stopMedia();
  s.answer = null;
  s.failures = 0;
  s.keypad = false;
  s.detail = '';
  s.error = '';
  s.success = '';
}

function exitPicker() {
  pickerRun += 1;
  clearTimeout(pickerTimer);
  s.pickerCode = null;
  stopAudio();
}

function go(screen, clear = true) {
  if (s.screen === 'language' && screen !== 'language') exitPicker();
  if (clear) resetReply();
  s.screen = screen;
  render({ focus: true });
  window.scrollTo(0, 0);
}

async function read(text, code = s.lang, rate = .9, key = '') {
  const token = ++readSequence;
  if (key && await play('/audio/prompt-' + code + '-' + key + '.mp3')) return;
  if (token !== readSequence) return;
  const heard = await speak(text, code, rate);
  if (!heard && token === readSequence) announce(l('ttsUnavailable'));
}

function currentPrompt() {
  const flow = s.flow;
  if (s.screen === 'join') return [l('joinPrompt', { room: l('room') }), 'joinPrompt'];
  if (s.screen === 'consent') return [ui.consentText(), s.voiceProvider === 'sarvam' ? 'explain-sarvam' : 'explain'];
  if (s.screen === 'role') return [l('rolePrompt'), 'rolePrompt'];
  if (s.screen === 'worker') return [l('menuRead'), 'menuRead'];
  if (s.screen === 'workerCheckIn') return [l('workCheckIn'), 'workCheckIn'];
  if (s.screen === 'history') return [l('replayPrompt'), 'replayPrompt'];
  if (s.screen !== 'flow' || !flow) return ['', ''];
  if (flow.stage === 'opening') {
    const key = { job: 'jobPrompt', payment: 'paymentPrompt', problem: 'problemPrompt' }[flow.type];
    return [l(key), key];
  }
  if (flow.stage === 'field') {
    const key = flow.field === 'amount' ? flow.type === 'payment' ? 'paidQ' : 'amountQ'
      : ['details', 'place', 'who'].includes(flow.field) ? flow.field : flow.field + 'Q';
    return [ui.flowPrompt(flow), flow.field === 'reason' ? '' : key];
  }
  if (flow.stage === 'permission') return [l('employerPermission'), 'employerPermission'];
  if (flow.stage === 'correct') return [l('correction'), 'correction'];
  return ['', ''];
}

function readPrompt(rate) {
  const [text, key] = currentPrompt();
  if (text) void read(text, s.lang, rate, rate && rate < .8 ? '' : key);
}

function readTermRecord(terms, code, source, employer = false, translated) {
  void read(termSpeech(terms, code, source, employer, translated), code, .87);
}

function loadRoleTranslation({ retry = false } = {}) {
  const { data, role } = s;
  const language = s.lang;
  if (!translationItems(data, role).some(record => translationFields(record, language).length ||
    (record.employer?.accepted === false && translationFields(record.employer, language).length))) return;
  const existing = currentRoleTranslation(data, role, language, s.roleTranslation);
  if (existing && !retry) return existing.promise;
  const translation = { role, version: data.version, language, status: 'loading' };
  s.roleTranslation = translation;
  translation.promise = (async () => {
    try {
      const response = await fetch('/api' + ROOM + '/' + role, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: role === 'employer' ? 'translateAgreement' : 'translateCaseFile',
          agreementRevision: agreementRevision(data.agreement), sourceVersion: data.version, language
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (result.version !== data.version || result.language !== language) throw new Error('translationFailed');
      translation.items = result.items;
      translation.status = 'ready';
      if (result.error) throw new Error(result.error);
    } catch (error) {
      translation.status = error.message === 'keyNotSet' ? 'translationKeyNotSet' : 'translationFailed';
    }
    if (s.roleTranslation === translation && s.screen === role && !s.voiceState &&
      currentRoleTranslation(s.data, s.role, s.lang, translation)) render();
    return translation.items;
  })();
  return translation.promise;
}

async function readEmployerAgreement() {
  const record = s.data?.agreement;
  if (!record) return;
  const language = s.lang;
  const token = ++readSequence;
  stopAudio();
  const translated = await loadRoleTranslation();
  if (token !== readSequence || s.screen !== 'employer' || language !== s.lang ||
    agreementRevision(record) !== agreementRevision(s.data?.agreement)) return;
  readTermRecord(record.terms, language, record.language, true, translated?.agreement?.fields);
}

function setLanguage(code) {
  if (!Object.hasOwn(languages, code)) return;
  s.lang = code;
  keep('lang-' + (s.role ?? 'setup'), code);
}

function pickerNext(index, run) {
  if (s.screen !== 'language' || run !== pickerRun) return;
  const codes = Object.keys(languages);
  const code = codes[index % codes.length];
  s.pickerCode = code;
  render();
  const complete = async () => {
    const recorded = await play('/audio/language-' + code + '.mp3');
    if (s.screen !== 'language' || run !== pickerRun) return;
    if (!recorded) await speak(languages[code][2], code);
    if (s.screen === 'language' && run === pickerRun) pickerTimer = setTimeout(() => pickerNext(index + 1, run), 5000);
  };
  void complete();
}

function choose(code) {
  exitPicker();
  setLanguage(code);
  s.voiceInitialized = true;
  go('join');
  const token = s.voiceToken;
  void (async () => {
    const confirmation = l('languageSelected', { language: languages[code][0] });
    await read(confirmation, code, .9, 'selected');
    if (s.screen === 'join' && token === s.voiceToken) readPrompt();
  })();
}

function chooseRoleLanguage(code) {
  if (!Object.hasOwn(languages, code)) return;
  setLanguage(code);
  s.voiceInitialized = true;
  if (s.role === 'employer') {
    void loadRoleTranslation();
    go('employer');
    void readEmployerAgreement();
  } else if (s.data?.version === 0 && !s.draft) startFlow('job');
  else {
    go('worker');
    readPrompt();
  }
}

function demoRoom() {
  if (location.pathname === '/') history.pushState({}, '', ROOM);
  go('language');
}

function openRole(role, { keepLocale = true, speakWelcome = false, push = true, languageFirst = false } = {}) {
  if (!roles.includes(role)) return;
  const sameRole = role === s.role;
  const chosen = s.lang;
  s.role = role;
  s.savedRole = role;
  keep('last-role', role);
  setLanguage(keepLocale ? chosen : locale(role));
  if (!sameRole) {
    s.data = null;
    s.roleTranslation = null;
    fetchSequence += 1;
    savedRevision = -1;
  }
  s.loadError = false;
  s.suggestedRole = null;
  s.draft = role === 'worker' ? load('draft-worker') : null;
  s.flow = null;
  if (push && location.pathname !== ROOM + '/' + role) history.pushState({}, '', ROOM + '/' + role);
  const screen = languageFirst && usesRoleLanguagePicker(role) ? 'roleLanguage' : role;
  go(screen);
  void refresh();
  if (speakWelcome && screen === 'worker') readPrompt();
}

async function refresh({ rerender = true } = {}) {
  const role = s.role;
  if (!role) return;
  const number = ++fetchSequence;
  try {
    const response = await fetch('/api' + ROOM + '/' + role, { cache: 'no-store' });
    if (!response.ok) throw new Error('unavailable');
    const data = await response.json();
    if (number !== fetchSequence || s.role !== role) return;
    const changed = s.data?.version !== data.version || s.loadError;
    const initial = s.data === null;
    const oldAgreement = agreementRevision(s.data?.agreement);
    s.data = data;
    s.loadError = false;
    if (s.screen === role) void loadRoleTranslation();
    if (initial && s.screen === 'help') savedRevision = data.version;
    if (rerender && changed && [role, 'history', 'help'].includes(s.screen) && !s.answer && !s.voiceState && !$('#invite-dialog')?.open) render();
    if (s.screen === 'employer' && data.agreement && agreementRevision(data.agreement) !== oldAgreement &&
      (s.voiceInitialized || navigator.userActivation?.hasBeenActive)) {
      void readEmployerAgreement();
    }
  } catch {
    if (number !== fetchSequence || s.role !== role) return;
    const changed = !s.loadError;
    s.loadError = true;
    if (changed && rerender && !s.data && [role, 'help', 'history'].includes(s.screen)) render();
  }
}

async function save(body, successScreen) {
  if (s.saving) return;
  const role = s.role;
  const started = s.screen;
  s.saving = true;
  s.error = '';
  if (body.action === 'share') render();
  try {
    const response = await fetch('/api' + ROOM + '/' + role, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    if (s.role !== role) return;
    fetchSequence += 1;
    s.data = data;
    savedRevision = data.version;
    if (s.screen === started) {
      if (['agreement', 'payment', 'report'].includes(body.action)) clearDraft();
      if (successScreen === 'workerCheckIn') s.flow = null;
      if (successScreen === 'employer') void loadRoleTranslation();
      s.confirmRevoke = false;
      go(successScreen);
      s.success = body.action === 'share' ? 'shared' : 'saved';
      render();
      announce(l(s.success));
      if (successScreen === 'workerCheckIn' && s.voiceInitialized) readPrompt();
    }
  } catch (error) {
    if (s.role !== role) return;
    if (error.message === 'conflict') {
      await refresh({ rerender: false });
      if (body.action === 'share') savedRevision = s.data?.version ?? -1;
      if (body.action === 'payment' && s.flow && !body.id) nextField();
    }
    s.error = safeError(error.message);
    render();
  } finally {
    s.saving = false;
    if (s.screen === 'help') render();
  }
}

function safeError(code) {
  return ['conflict', 'invalid', 'forbidden', 'notFound', 'voiceFailed', 'keyNotSet', 'keyRejected',
    'voiceTimeout', 'voiceCredits', 'rate', 'emptyShare', 'sensitive'].includes(code) ? code : 'unavailable';
}

function startFlow(type, record, { employer = false, concern } = {}) {
  const original = type === 'job' || type === 'employer' ? record?.terms : record;
  const values = type === 'problem' && record
    ? { ...record, ...Object.fromEntries(['details', 'place', 'who'].map(key => [key, record[key].original])),
      english: Object.fromEntries(['details', 'place', 'who'].map(key => [key, record[key].english])) }
    : type === 'payment' && record
      ? { ...record, reason: record.reason?.original, english: { reason: record.reason?.english } }
      : { ...original };
  delete values.audio;
  if (concern?.text) {
    values.details = concern.text;
    values.kind = intent(concern.text, incidents) || 'otherConcern';
  }
  s.flow = {
    type, stage: employer ? 'correct' : record ? 'review' : 'opening', field: '', values,
    lang: record?.language ?? s.lang, audio: [...(record?.audio ?? [])], retain: Boolean(record?.audio?.length),
    previousRevision: record?.revision ?? record?.at ?? (type === 'job' ? (s.data?.agreement?.revision ?? s.data?.agreement?.at) : null) ?? null,
    id: record?.id, requested: Boolean(record?.requested), agreementRevision: employer ? record.revision ?? record.at : undefined,
    agreed: record?.agreed ?? null, difference: record?.difference ?? null, editing: Boolean(record)
  };
  go('flow');
  if (concern) {
    attachAudio(concern.audio);
    return nextField();
  }
  if (s.voiceInitialized) {
    if (s.flow.stage === 'review') readReview();
    else readPrompt();
  }
}

function narrow(field, edit = false) {
  resetReply();
  Object.assign(s.flow, { stage: 'field', field, editing: edit, dateInput: null });
  render({ focus: true });
  if (s.voiceInitialized) readPrompt();
}

function nextField() {
  const flow = s.flow;
  const { type, values } = flow;
  let keys = fields;
  if (type === 'problem') keys = ['details', 'place', 'date', 'who'];
  if (type === 'payment') {
    const job = s.data;
    const rate = job?.employer?.accepted && typeof job.agreement?.terms.amount === 'number' && values.shift === 'full' ? job.agreement.terms.amount : null;
    flow.agreed = rate;
    flow.difference = rate === null || typeof values.amount !== 'number' ? null : rate - values.amount;
    keys = ['amount', 'date', 'shift', ...(flow.difference > 0 ? ['reason'] : [])];
  }
  const key = keys.find(field => values[field] === undefined || values[field] === null || values[field] === '');
  if (key) narrow(key, flow.editing);
  else toReview();
}

function toReview() {
  resetReply();
  s.flow.stage = 'review';
  s.flow.field = '';
  render({ focus: true });
  if (s.voiceInitialized) readReview();
}

function readReview() {
  const flow = s.flow;
  const value = flow.values;
  if (flow.type === 'job' || flow.type === 'employer') {
    readTermRecord(value, s.lang, flow.lang, flow.type === 'employer');
    return;
  }
  if (flow.type === 'payment') {
    const parts = [l('screenReadback'), localDate(value.date, s.lang), l(value.shift), currency(value.amount, s.lang)];
    if (typeof flow.difference === 'number' && flow.difference > 0) parts.push(l('difference'), currency(flow.difference, s.lang), localTerm('reason', value.reason, s.lang));
    void read(parts.join('. '));
    return;
  }
  const parts = [l('screenReadback'), l(value.kind), value.details, value.place, localDate(value.date, s.lang), value.who];
  void read(parts.join('. '));
}

function correctFlow() {
  resetReply();
  s.flow.stage = 'correct';
  s.flow.editing = true;
  render({ focus: true });
  if (s.voiceInitialized) readPrompt();
}

function confirmFlow() {
  const flow = s.flow;
  if (flow.type === 'job') {
    resetReply();
    flow.stage = 'permission';
    render({ focus: true });
    if (s.voiceInitialized) readPrompt();
    return;
  }
  if (flow.type === 'employer') {
    void save({ action: 'employer', terms: flow.values, agreementRevision: flow.agreementRevision, language: flow.lang }, 'employer');
    return;
  }
  void save({
    ...flow.values, action: flow.type === 'payment' ? 'payment' : 'report', previousRevision: flow.previousRevision, id: flow.id,
    language: flow.lang, audioConsent: flow.retain, audio: flow.retain ? flow.audio : [],
    ...(flow.type === 'payment' ? { expectedAgreed: flow.agreed } : {})
  }, flow.type === 'payment' ? 'workerCheckIn' : 'worker');
}

function saveAgreement(requested) {
  const flow = s.flow;
  void save({ action: 'agreement', terms: flow.values, previousRevision: flow.previousRevision, requested, language: flow.lang,
    audioConsent: flow.retain, audio: flow.retain ? flow.audio : [] }, 'workerCheckIn');
}

function finishCheckIn() {
  s.flow = null;
  go('worker');
}

function clearDraft() {
  s.draft = null;
  keep('draft-worker', null);
}

function pauseFlow() {
  if (s.flow && s.role === 'worker') {
    s.draft = { ...s.flow, audio: s.flow.retain ? s.flow.audio : [] };
    keep('draft-worker', s.draft);
    s.flow = null;
    go('worker');
  } else go(s.role ?? 'landing');
}

function employerAccept(terms) {
  const agreement = s.data?.agreement;
  if (!agreement) return;
  void save({ action: 'employer', agreementRevision: agreement.revision ?? agreement.at, terms: terms ?? agreement.terms,
    language: terms ? s.lang : agreement.language }, 'employer');
}

function useField(value) {
  const flow = s.flow;
  const field = flow.field;
  if (flow.type === 'problem' && field === 'details' && !flow.values.kind) {
    flow.values.kind = intent(value, incidents) || 'otherConcern';
  }
  if (flow.values[field] !== value && flow.values.english?.[field]) delete flow.values.english[field];
  flow.values[field] = value;
  nextField();
}

function fieldInput(text) {
  const flow = s.flow;
  const field = flow.field;
  let value = text.trim();
  if (!value) return unclear();
  if (unknown(value)) {
    if (flow.type === 'payment' && ['amount', 'date'].includes(field)) return unclear();
    useField('unknown');
    return;
  }
  if (field === 'amount') {
    value = amount(text, true);
    if (value === null || value < 0 || value > 10_000_000) return unclear();
  } else if (field === 'hours') {
    value = hours(text, true);
    if (value === null || value <= 0 || value > 24) return unclear();
  } else if (field === 'date' || field === 'start') {
    value = dateFrom(text);
    if (!value) return unclear();
  } else if (field === 'payday') {
    if (ambiguousDate(text)) return unclear();
    value = weekday(text) || dateFrom(text) || value;
  } else if (field === 'shift') {
    value = intent(text, ['partial', 'full']) || (yes(text) ? 'full' : '');
    if (!value) return unclear();
  } else if (field === 'workplace' && s.answer?.source && (/[…]|\.\.\.|\?/.test(value) || value.length < 3)) {
    return unclear(l('unclearName', { text: value }));
  } else if (field === 'reason' && (none(value) || /no.{0,20}explain|कोई वजह नहीं|காரணம் சொல்லப்படவில்லை/iu.test(value))) {
    value = 'notExplained';
  } else if (['overtime', 'deductions'].includes(field) && none(value)) {
    value = 'none';
  }
  useField(value);
}

function unclear(detail, silent = false) {
  const prompt = currentPrompt()[0];
  const text = detail || l(silent ? 'silence' : 'unclear');
  s.detail = s.failures >= 1 ? `${text} ${l('fallback')}` : text;
  s.failures += 1;
  s.answer = null;
  render();
  announce(s.detail);
  if (s.voiceInitialized || silent) {
    const repeat = !detail && prompt && s.failures < 2 ? `${s.detail} ${prompt}` : s.detail;
    void read(repeat, s.lang, silent ? .67 : .82);
  }
}

function attachAudio(audio) {
  if (audio && s.flow && s.flow.type !== 'employer') {
    s.flow.audio = [...s.flow.audio.slice(0, 1), audio];
    s.flow.retain = false;
  }
}

function openInput(text) {
  const flow = s.flow;
  const values = flow.values;
  if (flow.type === 'job') {
    values.amount = amount(text);
    values.hours = hours(text);
    if (values.amount === null && values.hours === null && !unknown(text)) {
      unclear();
      return;
    }
    if (unknown(text)) values.amount = 'unknown';
  } else if (flow.type === 'payment') {
    values.amount = amount(text);
    values.date = dateFrom(text);
    if (values.amount === null && !values.date) {
      unclear();
      return;
    }
  } else {
    const kind = intent(text, incidents) || 'otherConcern';
    values.kind = kind;
    if (text.trim() !== l(kind)) values.details = text.trim();
  }
  nextField();
}

function correctionInput(text) {
  const flow = s.flow;
  const payDay = weekday(text);
  const rupees = amount(text);
  const duration = hours(text);
  if (payDay && ['job', 'employer'].includes(flow.type)) {
    flow.field = 'payday';
    useField(payDay);
  } else if (rupees !== null && flow.type !== 'problem') {
    flow.field = 'amount';
    useField(rupees);
  } else if (duration !== null && ['job', 'employer'].includes(flow.type)) {
    flow.field = 'hours';
    useField(duration);
  } else {
    unclear();
  }
}

function applyAnswer(text) {
  const trimmed = text.trim();
  if (!trimmed) return unclear();
  const answer = s.answer;
  if (s.screen === 'flow' && s.flow.stage !== 'review') attachAudio(answer?.audio);
  if (s.screen === 'role') {
    const role = intent(trimmed, ['caseworker', 'employer', 'worker']);
    if (s.suggestedRole && yes(trimmed)) return openRole(s.suggestedRole, { speakWelcome: s.voiceInitialized });
    if (!role) return unclear();
    resetReply();
    s.suggestedRole = role;
    render();
    if (s.voiceInitialized) void read(l('roleSuggested', { role: l(role) }));
    return;
  }
  if (s.screen === 'workerCheckIn') {
    if (declinesConcern(trimmed)) return finishCheckIn();
    const text = yes(trimmed) || intent(trimmed, ['checkInConcern']) ? '' : trimmed;
    return startFlow('problem', null, { concern: { text, audio: text ? answer?.audio : null } });
  }
  if (s.screen === 'worker') {
    const matched = intent(trimmed, Object.keys(menu));
    const wages = amount(trimmed);
    const action = matched || (wages !== null && hours(trimmed) !== null ? 'job'
      : wages !== null && weekday(trimmed) ? 'payment' : intent(trimmed, incidents) ? 'problem' : '');
    if (!action) return unclear();
    doOpen(action);
    if (s.screen === 'flow' && s.flow.stage === 'opening' &&
      (action === 'job' && (wages !== null || hours(trimmed) !== null) ||
       action === 'payment' && (wages !== null || dateFrom(trimmed)) ||
       action === 'problem' && intent(trimmed, incidents))) {
      attachAudio(answer?.audio);
      openInput(trimmed);
    }
    return;
  }
  if (s.screen === 'history') {
    const action = intent(trimmed, ['next', 'repeat', 'correct', 'stop']);
    if (!action) return unclear();
    resetReply();
    if (action === 'next') historyNext();
    if (action === 'repeat') readHistory();
    if (action === 'correct') editHistory(entries()[s.historyIndex]?.id);
    if (action === 'stop') go('worker');
    return;
  }
  if (s.screen === 'employer') {
    if (yes(trimmed)) return employerAccept();
    const newAmount = amount(trimmed, true);
    const day = weekday(trimmed);
    const duration = hours(trimmed);
    if (newAmount === null && !day && duration === null) return unclear();
    startFlow('employer', s.data.agreement, { employer: true });
    if (newAmount !== null) s.flow.values.amount = newAmount;
    if (day) s.flow.values.payday = day;
    if (duration !== null) s.flow.values.hours = duration;
    toReview();
    return;
  }
  if (s.screen !== 'flow' || !s.flow) return;
  if (s.flow.stage === 'opening') {
    openInput(trimmed);
  } else if (s.flow.stage === 'field') {
    fieldInput(trimmed);
  } else if (s.flow.stage === 'correct') {
    correctionInput(trimmed);
  } else if (s.flow.stage === 'review') {
    if (yes(trimmed)) confirmFlow();
    else if (intent(trimmed, ['correct'])) correctFlow();
    else correctionInput(trimmed);
  }
}

async function mic() {
  if (s.voiceState === 'listening') {
    s.voiceState = 'working';
    stopRecording?.();
    render();
    announce(l('working'));
    return;
  }
  const provider = s.voiceProvider;
  if (s.voiceState || !provider) return;
  if (!s.allowed) {
    consentReturn = s.screen;
    go('consent');
    readPrompt();
    return;
  }
  const token = ++s.voiceToken;
  readSequence += 1;
  s.answer = null;
  s.error = '';
  s.detail = '';
  s.voiceState = 'openingMic';
  s.voiceInitialized = true;
  render();
  announce(l('openingMic'));
  try {
    const stop = await beginRecording(result => { void transcript(result, token, provider); }, (level, seconds, quiet) => {
      if (token !== s.voiceToken || s.voiceState !== 'listening') return;
      const meter = $('#mic-level');
      if (meter) meter.value = level;
      const elapsed = $('#mic-elapsed');
      const time = '0:' + String(seconds).padStart(2, '0');
      if (elapsed && elapsed.textContent !== time) elapsed.textContent = time;
      const hint = $('#mic-quiet');
      if (hint) hint.hidden = !quiet;
    });
    if (token !== s.voiceToken) return stop(true);
    stopRecording = stop;
    s.voiceState = 'listening';
    render();
    announce(l('listening'));
  } catch (error) {
    if (token !== s.voiceToken) return;
    s.voiceState = '';
    s.detail = l(error.message === 'voiceFailed' ? 'voiceFailed' : 'micDenied');
    render();
    void read(s.detail);
  }
}

async function transcript(result, token, provider) {
  if (token !== s.voiceToken) return;
  stopRecording = undefined;
  s.voiceState = '';
  if (result.silence) return unclear('', true);
  if (result.error) return unclear(l(result.error));
  s.voiceState = 'working';
  render();
  announce(l('working'));
  const controller = new AbortController();
  transcriptionRequest = controller;
  try {
    const response = await fetch('/api/voice', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audio: result.audio, language: s.lang, consent: true, provider }),
      signal: controller.signal
    });
    const data = await response.json();
    if (token !== s.voiceToken) return;
    s.voiceState = '';
    if (data.error === 'keyNotSet') {
      s.voiceProvider = null;
      s.allowed = false;
      s.voiceError = 'keyNotSet';
      render();
      announce(l(s.voiceError));
      return;
    }
    if (data.error === 'voiceProviderChanged') {
      await loadVoiceStatus(token);
      if (token !== s.voiceToken || !s.voiceProvider) return;
      consentReturn = s.screen;
      go('consent');
      readPrompt();
      return;
    }
    if (data.error === 'silence') return unclear('', true);
    if (!response.ok) return unclear(l(safeError(data.error), { provider: voiceProviderNames[provider] }));
    if (typeof data.text !== 'string' || !data.text.trim()) return unclear('', true);
    s.answer = { text: data.text, source: provider, audio: result.audio };
    previewDate(data.text);
    render();
    announce(l('heard', { text: data.text }));
  } catch {
    if (token !== s.voiceToken) return;
    s.voiceState = '';
    unclear(l('voiceFailed'));
  } finally {
    if (transcriptionRequest === controller) transcriptionRequest = undefined;
  }
}

function entries() {
  const job = s.data;
  if (!job) return [];
  return [...(job.agreement ? [{ ...job.agreement, id: 'agreement' }] : []), ...job.payments, ...job.reports]
    .toSorted((a, b) => (a.date ?? a.at).localeCompare(b.date ?? b.at));
}

function readHistory() {
  resetReply();
  const record = entries()[s.historyIndex];
  render();
  if (!record) return;
  if (record.terms) readTermRecord(record.terms, s.lang, record.language);
  else if (record.kind) void read([localDate(record.date, s.lang), l(record.kind), record.details.original, record.place.original, record.who.original].join('. '));
  else void read([localDate(record.date, s.lang), l('workerReported'), currency(record.amount, s.lang), l(record.shift),
    ...(record.reason.original ? [localTerm('reason', record.reason.original, s.lang)] : [])].join('. '));
}

function historyNext() {
  const length = entries().length;
  if (s.historyIndex + 1 >= length) {
    announce(l('finished'));
    void read(l('finished'), s.lang, .9, 'finished');
  } else {
    s.historyIndex += 1;
    readHistory();
  }
}

function editHistory(id) {
  const record = entries().find(item => item.id === id);
  if (!record) return;
  startFlow(record.terms ? 'job' : record.kind ? 'problem' : 'payment', record);
  correctFlow();
}

function doOpen(name, reportId) {
  if (name === 'history') {
    const index = reportId ? entries().findIndex(item => item.kind && item.id === reportId) : 0;
    if (index < 0) return;
    s.historyIndex = index;
    go('history');
    readHistory();
  } else if (name === 'help') {
    s.sharing = { entries: new Set(), recordings: new Set(), callback: null, sensitive: false };
    s.confirmRevoke = false;
    go('help');
    savedRevision = s.data?.version ?? -1;
  } else if (name === 'job') {
    startFlow(name, s.data?.agreement);
  } else if (['payment', 'problem'].includes(name)) {
    startFlow(name);
  }
}

function goBack() {
  if (s.screen === 'flow') {
    if (s.flow?.stage === 'permission') return toReview();
    if (s.flow?.stage === 'correct' && s.flow.type !== 'employer') return toReview();
    s.flow = null;
    go(s.role);
  } else if (s.screen === 'consent' && consentReturn) {
    go(consentReturn);
    consentReturn = null;
  } else if (s.screen === 'role') go('consent');
  else if (s.screen === 'consent') go('join');
  else if (s.screen === 'join') go('language');
  else if (s.role) go(s.role);
  else home();
}

function home() {
  if (location.pathname !== '/') history.pushState({}, '', '/');
  s.role = null;
  s.data = null;
  s.flow = null;
  fetchSequence += 1;
  go('landing');
}

function showInvite() {
  opener = document.activeElement;
  document.body.insertAdjacentHTML('beforeend', ui.invite());
  const modal = $('#invite-dialog');
  modal.addEventListener('close', () => {
    modal.remove();
    opener?.focus?.();
  }, { once: true });
  modal.showModal();
}

async function copyInvite(path) {
  const link = new URL(path, location.origin).href;
  try {
    await navigator.clipboard.writeText(link);
    $('#invite-status').textContent = l('copied');
  } catch {
    const target = $('#invite-status');
    if (!target) return;
    target.textContent = l('copyFailed') + ' ' + link;
    const range = document.createRange();
    range.selectNodeContents(target);
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
  }
}

async function shareInvite() {
  const url = new URL(ROOM, location.origin).href;
  try {
    const response = await fetch('/audio/invite-hi.mp3');
    if (!response.ok) throw new Error('invite');
    const file = new File([await response.blob()], 'zubaan-invite-hi.mp3', { type: 'audio/mpeg' });
    const payload = { title: 'Zubaan', text: url, files: [file] };
    if (navigator.canShare(payload)) await navigator.share(payload);
    else await navigator.share({ title: 'Zubaan', url });
  } catch (error) {
    if (error.name !== 'AbortError') await copyInvite(ROOM);
  }
}

async function heroAudio() {
  if (s.invitePlaying) {
    stopAudio();
    s.invitePlaying = false;
    render();
    return;
  }
  s.invitePlaying = true;
  const token = s.voiceToken;
  render();
  await play('/audio/invite-hi.mp3');
  if (token === s.voiceToken) {
    s.invitePlaying = false;
    render();
  }
}

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || target.type === 'submit') return;
  const { action, value } = target.dataset;
  if (target.tagName === 'A' && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
  event.preventDefault();
  switch (action) {
    case 'home': home(); break;
    case 'begin': demoRoom(); break;
    case 'resume': openRole(s.savedRole, { keepLocale: false, languageFirst: true }); break;
    case 'back': goBack(); break;
    case 'invite': showInvite(); break;
    case 'close-dialog': $('#invite-dialog').close(); break;
    case 'play-invite': void heroAudio(); break;
    case 'copy': void copyInvite(value); break;
    case 'share-invite': void shareInvite(); break;
    case 'language-speaker': s.pickerCode ? choose(s.pickerCode) : pickerNext(0, ++pickerRun); break;
    case 'select-language': choose(value); break;
    case 'role-language': chooseRoleLanguage(value); break;
    case 'join': go('consent'); if (s.voiceInitialized) readPrompt(); break;
    case 'skip':
    case 'manual': {
      if (s.screen === 'role') { stopMedia(); s.voiceInitialized = false; s.suggestedRole = null; render(); break; }
      const next = consentReturn ?? 'role';
      consentReturn = null;
      if (s.role !== 'worker') s.voiceInitialized = false;
      go(next);
      if (s.role === 'worker' && s.voiceInitialized) readPrompt();
      break;
    }
    case 'allow': {
      if (!s.voiceProvider) break;
      s.allowed = true;
      s.voiceInitialized = true;
      transcriptionPermission(s.voiceProvider, true);
      const next = consentReturn ?? 'role';
      consentReturn = null;
      go(next);
      if (next !== 'role') void mic();
      else readPrompt();
      break;
    }
    case 'confirm-role': openRole(s.suggestedRole, { speakWelcome: s.voiceInitialized }); break;
    case 'pick-role': openRole(value, { speakWelcome: s.voiceInitialized }); break;
    case 'read':
      s.voiceInitialized = true;
      if (value === 'review') readReview();
      else if (value === 'agreement') void readEmployerAgreement();
      else readPrompt();
      break;
    case 'retry-translation': void loadRoleTranslation({ retry: true }); render(); break;
    case 'mic': void mic(); break;
    case 'pause': pauseFlow(); break;
    case 'keypad': s.keypad = true; render(); $('#reply')?.focus(); break;
    case 'open': doOpen(value); break;
    case 'open-report': doOpen('history', value); break;
    case 'continue-draft': s.flow = structuredClone(s.draft); go('flow'); if (s.voiceInitialized) readPrompt(); break;
    case 'manual-entry': nextField(); break;
    case 'value':
      if (s.flow.stage === 'opening' && s.flow.type === 'problem') { s.flow.values.kind = value; nextField(); }
      else useField(value);
      break;
    case 'correct': correctFlow(); break;
    case 'return-review': toReview(); break;
    case 'edit-field': narrow(value, true); break;
    case 'confirm': confirmFlow(); break;
    case 'save-agreement': saveAgreement(value === 'yes'); break;
    case 'check-in-concern': startFlow('problem', null, { concern: {} }); break;
    case 'finish-check-in': finishCheckIn(); break;
    case 'accept-employer': employerAccept(); break;
    case 'counter-employer': startFlow('employer', s.data.agreement, { employer: true }); break;
    case 'history-next': historyNext(); break;
    case 'history-repeat': readHistory(); break;
    case 'history-edit': editHistory(value); break;
    case 'history-stop': go('worker'); break;
    case 'revoke': s.confirmRevoke = true; render(); break;
    case 'cancel-revoke': s.confirmRevoke = false; render(); break;
    case 'confirm-revoke': void save({ action: 'revoke' }, 'help'); break;
    case 'refresh': void refresh(); break;
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  const type = form.dataset.form;
  if (!type) return;
  event.preventDefault();
  const data = new FormData(form);
  if (type === 'answer') {
    const reply = data.get('reply') ?? '';
    if (!s.voiceState) applyAnswer(reply);
    return;
  }
  if (type === 'date') return fieldInput(data.get('date') ?? '');
  if (type !== 'share') return;
  const callback = data.get('callback');
  if (!callback) { s.error = 'invalid'; render(); return; }
  const entries = data.getAll('entries');
  if (!entries.length) { s.error = 'emptyShare'; render(); return; }
  void save({ action: 'share', approved: true, entries, recordings: data.getAll('recordings'), callback: callback === 'yes',
    sensitive: data.get('sensitive') === 'yes', language: s.lang, sourceVersion: savedRevision }, 'help');
});

function previewDate(text) {
  const flow = s.flow;
  if (s.screen !== 'flow' || flow?.stage !== 'field' || !['start', 'date'].includes(flow.field)) return;
  const date = dateFrom(text);
  flow.dateInput = date;
  const picker = $('#date-field');
  if (picker) picker.value = date;
}

document.addEventListener('input', event => {
  const field = event.target;
  if (field.id === 'reply') {
    s.answer = { ...s.answer, text: field.value };
    previewDate(field.value);
  }
  if (field.id === 'date-field' && s.flow) s.flow.dateInput = field.value;
  if (field.dataset.english && s.flow) s.flow.values.english = { ...s.flow.values.english, [field.dataset.english]: field.value };
});

document.addEventListener('change', event => {
  const control = event.target;
  if (control.id === 'language') {
    if (s.screen === 'language') return choose(control.value);
    stopMedia();
    setLanguage(control.value);
    if (s.screen === s.role) void loadRoleTranslation();
    render();
  }
  if (control.name === 'retain' && s.flow) s.flow.retain = control.checked;
  if (control.closest('[data-form="share"]') && s.sharing) {
    const form = new FormData(control.form);
    s.sharing = { entries: new Set(form.getAll('entries')), recordings: new Set(form.getAll('recordings')),
      callback: form.get('callback'), sensitive: form.get('sensitive') === 'yes' };
    for (const input of control.form.querySelectorAll('[name="recordings"]')) {
      input.disabled = !s.sharing.entries.has(input.value);
      if (input.disabled) { input.checked = false; s.sharing.recordings.delete(input.value); }
    }
  }
});

document.addEventListener('toggle', event => {
  if (s.screen === 'language' && event.target.tagName === 'DETAILS') s.manualLanguages = event.target.open;
}, true);

window.addEventListener('popstate', () => {
  const role = routeRole();
  if (role) openRole(role, { keepLocale: false, push: false, languageFirst: true });
  else if (location.pathname === ROOM) {
    s.role = null;
    s.data = null;
    go('language');
  } else home();
});

render();
if (firstRole) {
  s.savedRole = firstRole;
  keep('last-role', firstRole);
}
async function loadVoiceStatus(token) {
  let provider = null;
  let error = 'unavailable';
  try {
    const response = await fetch('/api/voice', { cache: 'no-store' });
    if (!response.ok) throw new Error('unavailable');
    const status = await response.json();
    const name = status.provider ?? 'wispr';
    if (status.live === true && Object.hasOwn(voiceProviderNames, name)) provider = name;
    if (status.error === 'keyNotSet') error = 'keyNotSet';
  } catch { /* The typed flow remains available if the voice status cannot be read. */ }
  if (token !== undefined && token !== s.voiceToken) return;
  if (s.voiceProvider !== provider) s.allowed = transcriptionPermission(provider);
  s.voiceProvider = provider;
  s.voiceError = provider ? '' : error;
  if (s.screen !== 'roleLanguage') render();
}

void loadVoiceStatus();
void refresh();
setInterval(() => { if (!document.hidden && s.role) void refresh(); }, 2200);
document.addEventListener('visibilitychange', () => { if (!document.hidden && s.role) void refresh(); });
