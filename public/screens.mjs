import { t, languages, inviteHindi, voiceProviderNames } from './i18n.mjs';
import { fields, escape as e, ico, button, notice, status, currency, localDate, localTerm, termsList, audioList } from './view.mjs';
import { currentRoleTranslation, freeTextTerms, reportTextFields, translatableText, translationFields } from './translation.mjs';
import { weekdays } from './interpret.mjs';
import { recordingLimit } from './voice.mjs';

export const ROOM = '/ux12v31';
export const roles = ['worker', 'employer', 'caseworker'];
export const incidents = ['unpaid', 'forced', 'injury', 'harassment', 'otherConcern'];
export const menu = { job: 'note', payment: 'wallet', problem: 'message', history: 'clock', help: 'heart' };
const bars = [8, 15, 26, 16, 39, 63, 38, 67, 92, 75, 35, 62, 95, 105, 83, 54, 24, 29, 57, 92, 113, 91, 56, 30, 22, 40, 59, 27, 15, 10, 24, 15, 8];
export const agreementState = (agreement, employer) => employer?.accepted ? ['confirmed', 'good', 'check']
  : employer ? ['disputed', 'alert', 'message']
    : agreement?.requested ? ['waiting', 'wait', 'clock'] : ['private', '', 'lock'];
const check = (name, label, checked = false, value = '', disabled = false) => `<label class="check"><input type="checkbox" name="${name}" value="${e(value)}"${checked ? ' checked' : ''}${disabled ? ' disabled' : ''}>${e(label)}</label>`;
const radio = (name, label, value, checked) => `<label class="check"><input type="radio" name="${name}" value="${e(value)}"${checked ? ' checked' : ''}>${e(label)}</label>`;
const row = (...content) => `<div class="row">${content.join('')}</div>`;
const panel = (content, className = '') => `<section class="panel ${className}">${content}</section>`;
const speaker = (value, title, disabled = false) => button('read', title, { value, icon: 'volume', cls: 'small', disabled });

export function promptKey(type, field) {
  if (field === 'amount') return type === 'payment' ? 'paidQ' : 'amountQ';
  if (['details', 'place', 'who'].includes(field)) return field;
  return field + 'Q';
}

export function screenFactory(s) {
  const l = (key, values) => t(key, s.lang, values);
  const act = (action, label, options) => button(action, l(label), options);
  const plain = (key, cls = '') => `<p${cls ? ' class="' + cls + '"' : ''}>${e(l(key))}</p>`;
  const heading = (title, description = '', badges = '', center = false) =>
    `<header class="flow-head ${center ? 'center' : ''}">${badges}<h1>${e(title)}</h1>${description ? `<p>${e(description)}</p>` : ''}</header>`;
  const wrap = (body, wide = false) => `<div class="flow ${wide ? 'wide' : ''}">${body}</div>`;
  const room = () => `<div class="room-ident"><span class="square-icon">${ico('building')}</span><div><strong>${e(l('room'))}</strong><small>${e(l('demoId'))} <code>ux12v31</code></small></div></div>`;
  const errors = () => notice(s.error ? l(s.error) : '', 'error') + notice(s.success ? l(s.success) : '', 'good');
  const back = () => act('back', 'back', { cls: 'quiet small' });
  const skip = () => act('skip', 'skip', { cls: 'quiet' });
  const mode = () => s.voiceError ? plain(s.voiceError, 'muted') : '';
  const consentText = () => s.voiceProvider ? l('explain', { provider: voiceProviderNames[s.voiceProvider] }) : '';
  const confirm = (action = 'confirm') => act(action, 'confirm', { cls: 'primary', icon: 'check' });
  const waitForData = () => s.loadError
    ? panel(notice(l('unavailable'), 'error') + act('refresh', 'retry')) : panel(plain('loading', 'muted'));

  function voice(options = {}) {
    const isRecording = s.voiceState === 'listening';
    const busy = ['working', 'openingMic'].includes(s.voiceState);
    const current = s.answer;
    const workerVoice = s.role === 'worker';
    const hear = speaker(options.read ?? 'prompt', l('hear'), busy || isRecording);
    const mic = options.mic === false || !s.voiceProvider ? '' :
      act('mic', isRecording ? 'stopRecording' : 'mic', {
        icon: isRecording ? 'stop' : 'mic', cls: (workerVoice ? 'primary big' : 'small') + (isRecording ? ' recording-stop' : ''), disabled: busy
      });
    return `<div class="voice-tools">
      ${row(...(workerVoice ? [mic, hear] : [hear, mic]),
        isRecording ? `<span class="status alert voice-recording">${e(l('listening'))}</span>`
          : s.voiceState ? `<span class="muted">${e(l(s.voiceState))}</span>` : '')}
      ${isRecording ? `<div class="mic-feedback">
        <meter id="mic-level" aria-label="${e(l('micLevel'))}" min="0" max="1" value="0"></meter>
        <span aria-hidden="true"><span id="mic-elapsed">0:00</span> / 0:${recordingLimit}</span>
      </div><p id="mic-quiet" class="muted" role="status" hidden>${e(l('micQuiet'))}</p>` : ''}
      ${options.mic === false ? '' : mode()}
      ${s.detail ? notice(s.detail, 'error') : ''}
      ${options.manual !== false || current ? `<form data-form="answer">
        <div class="field"><label for="reply">${e(l(s.answer?.source ? 'review' : 'typeReply'))}</label>
        <input id="reply" name="reply" type="text" autocomplete="off" ${s.voiceState ? 'disabled' : ''} ${s.keypad || ['amount', 'hours'].includes(s.flow?.field) ? ' inputmode="decimal"' : ''} value="${e(current?.text ?? '')}"></div>
        ${row(act('use-answer', 'useText', { submit: true, cls: 'small', disabled: Boolean(s.voiceState) }), s.failures >= 2 ? act('keypad', 'keypad', { cls: 'small' }) + act('pause', 'resumeLater', { cls: 'quiet small' }) : '')}
      </form>` : ''}
    </div>`;
  }

  const header = () => `<div class="shell header-inner"><a class="brand" href="/" data-action="home"><img src="/mark.svg" alt="" width="40" height="40">Zubaan</a>
    <div class="header-actions"><span class="event">${e(l('hackathon'))}</span><label class="language-control">${ico('globe')}
    <span class="visually-hidden">${e(l('language'))}</span><select id="language">${Object.entries(languages).map(([code, [name]]) =>
    `<option value="${code}" lang="${code}"${code === s.lang ? ' selected' : ''}>${e(name)}</option>`).join('')}</select>${ico('down', 'chevron')}</label></div></div>`;
  const footer = () => `<span class="${s.screen === 'landing' ? 'footer-event' : ''}">${e(l(s.screen === 'landing' ? 'hackathon' : 'fiction'))}</span><button class="button quiet small" data-action="invite" type="button">${ico('link')}${e(l('links'))}</button>`;
  const roleNavigation = () => ['landing', 'language', ...roles].includes(s.screen) ? `<nav class="role-navigation" aria-label="${e(l('links'))}">
    <span>${e(l('links'))}</span>${roles.map(role => `<a class="button small" href="${ROOM}/${role}"${s.role === role ? ' aria-current="page"' : ''}>${e(l(role))}</a>`).join('')}
    </nav>` : '';

  function landing() {
    return `<section class="hero"><div class="hero-copy"><h1>${e(l('headline1'))}<span>${e(l('headline2'))}</span></h1>${plain('intro')}
      ${row(act('begin', 'joinDemo', { cls: 'primary big', icon: 'mic' }), s.savedRole ? act('resume', 'resume', { cls: 'quiet' }) : '')}
      <p class="inline-note">${ico('shield')}${e(l('fiction'))}</p>
      </div><div class="hero-visual"><span class="sound-chip" lang="hi">${ico('volume')}${e(languages.hi[0])}</span>
      <button class="hero-audio ${s.invitePlaying ? 'is-playing' : ''}" aria-label="${e(l(s.invitePlaying ? 'stop' : 'hearInvite'))}" type="button" data-action="play-invite">
        <div class="voice-art" aria-hidden="true"><div class="waveform">${bars.map((height, index) => `<i style="--bar:${height}px;--opacity:${(.34 + (index % 7) * .10).toFixed(2)};--delay:${-(index % 6) * 0.11}s"></i>`).join('')}</div>
        <span class="hero-circle">${ico(s.invitePlaying ? 'pause' : 'mic')}</span></div>
        <div class="hero-caption"><h2>${e(l('hearInvite'))}</h2>${plain('inviteCaption')}</div>
      </button></div></section>
    <section class="room-strip">${room()}${row(act('invite', 'invite', { icon: 'link', cls: 'small' }))}</section>
    <section class="features">${['mic', 'users', 'shield'].map((icon, index) =>
      `<div class="feature">${ico(icon)}<div><strong>${e(l('feature' + (index + 1)))}</strong><p>${e(l('feature' + (index + 1) + 'Body'))}</p></div></div>`).join('')}</section>`;
  }

  function language() {
    const code = s.pickerCode ?? s.lang;
    return wrap(heading(l('languageTitle'), '', room(), true) + panel(`<div class="speak-wrap">
      <button type="button" class="speak-round" data-action="language-speaker" aria-label="${e(l(s.pickerCode ? 'tapSelect' : 'tapStart'))}">${ico('volume')}</button>
      ${s.pickerCode ? '' : `<span class="tap-hand">${ico('hand')}</span>`}</div>
      <h2 lang="${code}">${e(s.pickerCode ? languages[code][0] : l('tapStart'))}</h2>
      ${s.pickerCode ? `<p lang="${code}">${e(languages[code][2])}</p>` : ''}`, 'lang-panel') +
      `<details class="panel" ${s.manualLanguages ? 'open' : ''}><summary>${e(l('chooseManual'))}</summary><div class="lang-grid">${Object.entries(languages).map(([code, [name]]) =>
        `<div lang="${code}" class="${code === s.lang ? 'selected' : ''}">${button('select-language', name, { value: code, cls: 'small' })}</div>`).join('')}</div></details>` +
      `<div class="row setup-links">${back()}${skip()}${s.savedRole ? act('resume', 'resume', { cls: 'small' }) : ''}</div>`);
  }

  function roleLanguage() {
    return `<section class="role-language" aria-labelledby="role-language-title">
      <h1 id="role-language-title" class="visually-hidden">${e(l('languageTitle'))}</h1>
      <ul class="role-language-list" role="list">${Object.entries(languages).map(([code, [name]]) =>
        `<li lang="${code}">${button('role-language', name, { value: code, cls: 'role-language-choice' })}</li>`
      ).join('')}</ul>
    </section>`;
  }

  function join() {
    const text = l('joinPrompt', { room: l('room') });
    return wrap(heading(l('joinTitle'), '', '', true) + panel(room() + `<p class="note">${e(text)}</p>` +
      row(act('join', 'join', { cls: 'primary', icon: 'check' }), speaker('prompt', l('hear'))) + errors()) + row(back(), skip()));
  }

  function consent() {
    const explanation = s.voiceProvider ? `<p>${e(consentText())}</p>` + voice({ mic: false, manual: false }) : mode();
    return wrap(heading(l('consentTitle')) + panel(explanation +
      row(s.voiceProvider ? act('allow', 'allow', { cls: 'primary', icon: 'mic' }) : '', act('manual', 'manual', { cls: s.voiceProvider ? '' : 'primary' })) + errors()) + row(back(), skip()));
  }

  function role() {
    const suggested = s.suggestedRole;
    return wrap(heading(l('roleTitle'), l('rolePrompt')) + panel(errors() +
      (suggested ? `<p class="note">${e(l('roleSuggested', { role: l(suggested) }))}</p>${row(confirm('confirm-role'))}` : '') +
      voice() +
      row(...roles.map(role => act('pick-role', role, { value: role, icon: role === 'worker' ? 'mic' : role === 'employer' ? 'building' : 'shield' })))) + row(back(), skip()));
  }

  function worker() {
    const job = s.data;
    return `<div class="dashboard">${heading(l('workerTitle'), l('workerIntro', { name: l('workerName') }), room())}
      ${errors()}<div class="dash-grid"><div>${s.draft ? panel(row(act('continue-draft', 'keepDraft', { icon: 'note', cls: 'primary' }))) : ''}
      ${savedReports(job?.reports ?? [])}
      <section class="action-list" aria-label="${e(l('workerTitle'))}">${Object.entries(menu).map(([key, glyph]) => `<button type="button" class="action-tile" data-action="open" data-value="${key}">
        <span class="square-icon">${ico(glyph)}</span><span>${e(l(key))}</span>${ico('right', 'end')}</button>`).join('')}</section></div>
      <aside>${panel(`<h2>${e(l('voiceMenu'))}</h2>${voice()}`, 'voice-console')}
      ${job ? panel(`<h2>${e(l('agreement'))}</h2>${job.agreement ? `<div class="meta">${agreementBadge(job.agreement, job.employer)}</div>
        <p>${e(localTerm('amount', job.agreement.terms.amount, s.lang))} · ${e(l('hours'))} ${e(localTerm('hours', job.agreement.terms.hours, s.lang))}</p>` : plain('noAgreement', 'muted')}
        ${job.share ? `<div class="meta">${status(l('shared'), 'good', 'check')}</div>` : ''}
        ${row(act('open', 'shareNow', { value: 'help', cls: 'quiet small', icon: 'shield' }))}`) : waitForData()}</aside></div></div>`;
  }

  function savedReports(reports) {
    if (!reports.length) return '';
    const recentFirst = reports.toSorted((a, b) => b.at.localeCompare(a.at));
    const links = recentFirst.map(report => button('open-report',
      `${l(report.kind)} · ${localDate(report.date, s.lang)}`, { value: report.id, icon: 'message', cls: 'small' }));
    return panel(`<h2>${e(l('savedReports'))}</h2><div class="action-list">${links.join('')}</div>`, 'saved-reports');
  }

  function workerCheckIn() {
    return wrap(heading(l('workCheckIn')) + panel(errors() +
      row(act('check-in-concern', 'checkInConcern', { cls: 'primary big', icon: 'message' }),
        act('finish-check-in', 'checkInDone', { cls: 'big' })) + voice()));
  }

  function agreementBadge(agreement, response) {
    const [key, kind, icon] = agreementState(agreement, response);
    return status(l(key), kind, icon);
  }

  function metrics(record, code = s.lang, showAgreement = true) {
    const items = [['reported', record.amount]];
    if (showAgreement && typeof record.agreed === 'number') items.unshift(['agreed', record.agreed]);
    if (showAgreement && typeof record.difference === 'number') items.push(['difference', record.difference]);
    return `<div class="differences">${items.map(([key, value]) => `<div class="amount"><strong>${e(currency(value, code))}</strong><small>${e(t(key, code))}</small></div>`).join('')}</div>`;
  }

  function casePayment(record, code, showAgreement, translated) {
    return metrics(record, code, showAgreement) + `<p>${e(localDate(record.date, code))} · ${e(t(record.shift, code))}</p>` +
      (record.reason?.original ? `<p>${e(t('reason', code))} ${e(caseText(record.reason, code, record.language, translated?.reason))}</p>` : '');
  }

  function caseText(detail, code, source, translated) {
    if (!detail?.original) return '';
    return translated ?? localTerm('free', detail.original, code, detail.english, source);
  }

  function caseReport(record, code, translated) {
    return `<p><strong>${e(t(record.kind, code))}</strong> · ${e(localDate(record.date, code))}</p>` +
      reportTextFields.map(key => `<p>${e(t(key, code))} ${e(caseText(record[key], code, record.language, translated?.[key]))}</p>`).join('');
  }

  function flowPrompt(flow) {
    if (flow.stage === 'opening') return l({ job: 'jobPrompt', payment: 'paymentPrompt', problem: 'problemPrompt' }[flow.type]);
    if (flow.field === 'reason') return l('reasonQ', { difference: currency(flow.difference, s.lang) });
    return l(promptKey(flow.type, flow.field));
  }

  function numericField(flow) {
    return ['amount', 'hours'].includes(flow.field);
  }

  function fieldChoices(flow) {
    const key = flow.field;
    const unknown = act('value', 'unknown', { value: 'unknown', cls: 'small' });
    if (key === 'shift') return row(...['full', 'partial', 'unknown'].map(value => act('value', value, { value, cls: 'small' })));
    if (key === 'payday') return row(...weekdays.slice(1).concat('sunday').map(day => act('value', day, { value: day, cls: 'small' })), unknown);
    if (key === 'date' || key === 'start') {
      return `<form data-form="date" class="field"><label for="date-field">${e(l(key))}</label>
        <input type="date" id="date-field" name="date" value="${e(flow.dateInput ?? (flow.values[key] && flow.values[key] !== 'unknown' ? flow.values[key] : ''))}" required>
        ${row(act('use-date', 'useText', { submit: true, cls: 'small' }), key === 'date' && flow.type === 'payment' ? '' : unknown)}</form>`;
    }
    if (key === 'reason') return row(act('value', 'notExplained', { value: 'notExplained', cls: 'small' }), unknown);
    if (['overtime', 'deductions'].includes(key)) return row(act('value', 'none', { value: 'none', cls: 'small' }), unknown);
    if (flow.type !== 'payment' || !numericField(flow)) return row(unknown);
    return '';
  }

  function flowForm() {
    const flow = s.flow;
    if (!flow) return '';
    const title = flow.type === 'employer' ? l('employerAnswer') : l(flow.type);
    const prompt = flow.stage === 'field' || flow.stage === 'opening' ? flowPrompt(flow) : '';
    const voiceOff = !['opening', 'field'].includes(flow.stage);
    let body = errors();
    if (!voiceOff) {
      body += (flow.field === 'amount' && flow.values.date && flow.type === 'payment'
        ? notice(l('dayHeard', { day: localDate(flow.values.date, s.lang) })) : '') +
        voice() +
        (flow.stage === 'opening'
          ? flow.type === 'problem' ? row(...incidents.map(kind => act('value', kind, { value: kind })))
            : row(act('manual-entry', 'manual', { cls: 'quiet small' }))
          : fieldChoices(flow));
    } else if (flow.stage === 'review') {
      body += `<h2>${e(l('review'))}</h2>` + reviewRows(flow) + voice({ read: 'review', manual: false }) +
        (flow.audio.length ? check('retain', l('retention'), flow.retain, 'yes') + plain('retainHelp', 'muted') : '') +
        row(confirm(), act('correct', 'correct'));
    } else if (flow.stage === 'correct') {
      const keys = flow.type === 'payment' ? ['amount', 'date', 'shift', 'reason'] : flow.type === 'problem'
        ? ['details', 'place', 'date', 'who'] : fields;
      body += `<h2>${e(l('correction'))}</h2>` + row(...keys.map(key => act('edit-field', key, { value: key, cls: 'small' }))) +
        voice() + row(act('return-review', 'back', { cls: 'quiet small' }));
    } else if (flow.stage === 'permission') {
      body += plain('employerPermission') + plain('translationSharing', 'muted') +
        row(act('save-agreement', 'sendTerms', { value: 'yes', cls: 'primary', icon: 'check' }),
        act('save-agreement', 'keepPrivate', { value: 'no' }), speaker('prompt', l('hear')));
    }
    return wrap(heading(title, prompt, room()) + panel(body) + row(back(), s.role === 'worker' ? act('pause', 'resumeLater', { cls: 'quiet small' }) : ''), true);
  }

  function reviewRows(flow) {
    const value = flow.values;
    if (flow.type === 'payment') {
      return metrics({ ...value, agreed: flow.agreed, difference: flow.difference }, s.lang, true) +
        `<p>${e(l('date'))} ${e(localDate(value.date, s.lang))} · ${e(l(value.shift))}</p>` +
        (value.reason ? `<p>${e(l('reason'))} ${e(localTerm('reason', value.reason, s.lang))}</p>` : '') + translation(['reason'], flow);
    }
    if (flow.type === 'problem') {
      return caseReport({ ...value, language: s.lang, ...Object.fromEntries(['details', 'place', 'who'].map(key => [key, { original: value[key], english: value.english?.[key] }])) }, s.lang) +
        translation(['details', 'place', 'who'], flow);
    }
    return termsList(value, s.lang, flow.lang) + translation(freeTextTerms, flow);
  }

  function translation(keys, flow) {
    if (flow.lang === 'en') return '';
    const active = keys.filter(key => translatableText(key, flow.values[key]));
    if (!active.length) return '';
    return `<details><summary>${e(l('englishField'))}</summary>${plain('translationHelp', 'muted')}
      ${active.map(key => `<div class="field"><label for="english-${key}">${e(l(key))}</label><input type="text" id="english-${key}" data-english="${key}" value="${e(flow.values.english?.[key] ?? '')}"></div>`).join('')}</details>`;
  }

  function translationStatus(translation) {
    const state = translation?.status;
    if (state === 'loading') return `<p role="status" class="muted">${e(l('translationLoading'))}</p>`;
    if (state === 'translationFailed' || state === 'translationKeyNotSet') {
      return plain(state, 'muted') + act('retry-translation', 'retry', { cls: 'small' });
    }
    return '';
  }

  function employer() {
    const job = s.data;
    const agreement = job?.agreement;
    if (!job) return wrap(heading(l('employer'), l('employerName'), room()) + waitForData() + errors());
    if (!agreement) return wrap(heading(l('employer'), l('employerName'), room()) + panel(`<h2>${e(l('noEmployer'))}</h2>${plain('noEmployerBody')}`) + errors());
    const response = job.employer;
    const translation = currentRoleTranslation(job, 'employer', s.lang, s.roleTranslation);
    const translated = translation?.items?.agreement;
    const original = translated && Object.keys(translated.fields).length
      ? `<details><summary>${e(l('originalAgreement'))}</summary><div lang="${e(agreement.language)}">${termsList(agreement.terms, agreement.language)}</div></details>` : '';
    return wrap(heading(l('employerTitle'), l('employerReview'), room()) + errors() +
      panel(`<div class="meta">${agreementBadge(agreement, response)}</div><h2>${e(l('workerAccount'))}</h2>
        ${translationStatus(translation)}${termsList(agreement.terms, s.lang, agreement.language, translated?.fields)}${original}
        ${response && !response.accepted ? `<h2>${e(l('employerAccount'))}</h2>${termsList(response.terms, s.lang, response.language, translated?.counteroffer)}` : ''}
        ${voice({ read: 'agreement' })}
        ${row(confirm('accept-employer'), act('counter-employer', 'correct'))}`), true);
  }

  function entries() {
    if (!s.data) return [];
    const result = [];
    if (s.data.agreement) result.push(['agreement', 'agreement', s.data.agreement]);
    s.data.payments.forEach(record => result.push([record.id, 'paymentEntry', record]));
    s.data.reports.forEach(record => result.push([record.id, 'report', record]));
    return result;
  }

  function history() {
    const list = entries().toSorted((a, b) => (a[2].date ?? a[2].at).localeCompare(b[2].date ?? b[2].at));
    const [id, kind, record] = list[Math.min(s.historyIndex, Math.max(0, list.length - 1))] ?? [];
    let body = '';
    if (record) {
      if (kind === 'agreement') {
        body = `<div class="meta">${agreementBadge(record, s.data.employer)}</div>${termsList(record.terms, s.lang, record.language)}` +
          (s.data.employer && !s.data.employer.accepted ? `<h3>${e(l('employerAccount'))}</h3>${termsList(s.data.employer.terms, s.lang, s.data.employer.language)}` : '');
      } else if (kind === 'paymentEntry') {
        body = `<div class="meta">${status(l('workerReported'))}</div>${casePayment(record, s.lang, true)}`;
      } else {
        body = `<div class="meta">${status(l('private'), '', 'lock')}</div>${caseReport(record, s.lang)}`;
      }
      body = panel(`<h2>${e(l(kind))}</h2><p class="muted">${e(localDate(record.date ?? record.at, s.lang))}</p>
        ${body}${audioList(record.audio, s.lang)}${row(act('history-next', 'next'), act('history-repeat', 'repeat', { icon: 'volume' }),
        act('history-edit', 'correct', { value: id }), act('history-stop', 'stop'))}${voice({ manual: false })}`);
    } else {
      body = s.data ? panel(plain('noRecord')) : waitForData();
    }
    return wrap(heading(l('history'), '', room()) + errors() + body + row(back()), true);
  }

  function help() {
    const list = entries();
    const selected = s.sharing;
    return wrap(heading(l('caseFile'), l('shareIntro'), room()) + errors() + (s.data ? panel(
      (s.data.share ? `<div class="meta">${status(l('shared'), 'good', 'check')}<span>${e(l('version', { date: localDate(s.data.share.at, s.lang) }))}</span></div>
        ${s.confirmRevoke ? notice(l('revokePrompt')) + row(act('confirm-revoke', 'revoke', { cls: 'small danger' }), act('cancel-revoke', 'close', { cls: 'small' }))
          : row(act('revoke', 'revoke', { cls: 'small danger' }))}` : '') +
      (!list.length ? plain('noRecord') + row(act('open', 'problem', { value: 'problem', icon: 'message' })) : `<form data-form="share">
        ${plain('translationSharing', 'muted')}
        <fieldset><legend>${e(l('shareNow'))}</legend>${list.map(([id, key, record]) => `<div class="share-item">
          ${check('entries', l(key) + ' · ' + localDate(record.date ?? record.at, s.lang), selected?.entries.has(id), id)}
          ${record.audio?.length ? check('recordings', l('includeAudio'), selected?.recordings.has(id), id, !selected?.entries.has(id)) : ''}
          </div>`).join('')}</fieldset>
        ${list.some(([, key]) => key === 'report') ? check('sensitive', l('sensitive'), selected?.sensitive, 'yes') : ''}
        <fieldset class="field"><legend>${e(l('callback'))}</legend>
          ${radio('callback', l('callbackYes'), 'yes', selected?.callback === 'yes')}
          ${radio('callback', l('callbackNo'), 'no', selected?.callback === 'no')}
        </fieldset>${row(act('share', 'approveShare', { cls: 'primary', icon: 'shield', submit: true, disabled: s.saving }))}</form>`)) : waitForData()) + row(back()), true);
  }

  function caseworker() {
    const share = s.data?.share;
    const itemList = share?.items ?? [];
    const translation = currentRoleTranslation(s.data, 'caseworker', s.lang, s.roleTranslation);
    return wrap(heading(l('caseFile'), l('trained'), room()) + errors() + (!s.data ? waitForData() : !share
      ? panel(`<h2>${e(l('noCase'))}</h2>${plain('noCaseBody')}`)
      : panel(`<div class="meta">${status(l('shared'), 'good', 'shield')}${status(l(share.callback ? 'callbackYes' : 'callbackNo'))}</div>
        <p class="muted">${e(l('version', { date: localDate(share.at, s.lang) }))}</p>${translationStatus(translation)}${itemList.map(item => {
          const title = item.id === 'agreement' ? 'agreement' : item.kind ? 'report' : 'paymentEntry';
          const columns = [...new Set([item.language, s.lang])];
          const showAgreement = typeof item.agreed === 'number';
          const translated = translation?.items?.[item.id];
          const targetFields = (record, values) => Object.fromEntries(translationFields(record, s.lang)
            .map(([key]) => [key, values?.[key] ?? '—']));
          const render = code => {
            const fields = code === s.lang ? targetFields(item, translated?.fields) : undefined;
            if (!item.terms) return item.kind ? caseReport(item, code, fields)
              : casePayment(item, code, showAgreement, fields);
            const offer = item.employer;
            const offerLanguage = code === s.lang ? code : offer?.language;
            const offerFields = code === s.lang ? targetFields(offer, translated?.counteroffer) : undefined;
            return termsList(item.terms, code, item.language, fields) + (offer?.accepted === false
              ? `<h3>${e(t('employerAccount', code))}</h3><div lang="${e(offerLanguage)}">
                  ${termsList(offer.terms, offerLanguage, offer.language, offerFields)}</div>` : '');
          };
          return `<article class="case-section"><h2>${e(l(title))}</h2><div class="meta">${item.terms
            ? agreementBadge(item, item.employer) : item.kind ? status(l('trained'), '', 'lock') : status(l('workerReported'))}</div>
            <div class="case-columns">${columns.map(code => `<div lang="${e(code)}"><h3>${e(languages[code][0])}</h3>${render(code)}</div>`).join('')}</div>
            ${audioList(item.audio, s.lang)}</article>`;
        }).join('')}`)), true);
  }

  function invite() {
    const urls = [ROOM, ...roles.map(role => ROOM + '/' + role)];
    return `<dialog id="invite-dialog" class="invite-dialog" aria-labelledby="invite-title">
      <div class="row dialog-heading"><h2 id="invite-title">${e(l('invite'))}</h2>${act('close-dialog', 'close', { icon: 'close', cls: 'small' })}</div>
      ${urls.map((path, index) => `<div class="invite-row"><a href="${path}">${e(l(index ? roles[index - 1] : 'joinDemo'))}</a>
        ${act('copy', 'copy', { value: path, icon: 'link', cls: 'small' })}</div>`).join('')}
      <p class="spoken" lang="hi">${e(inviteHindi)}</p><audio controls preload="none" aria-label="${e(l('hearInvite'))}" src="/audio/invite-hi.mp3"></audio>
      <div class="row"><a class="button small" href="/audio/invite-hi.mp3" download="zubaan-invite-hi.mp3">${ico('volume')}${e(l('downloadVoice'))}</a>
      ${navigator.share && navigator.canShare ? act('share-invite', 'shareInvite', { icon: 'share', cls: 'small' }) : ''}</div>
      <p role="status" id="invite-status" class="muted"></p></dialog>`;
  }

  return { header, footer, roleNavigation, invite, flowPrompt, consentText, views: { landing, language, roleLanguage, join, consent, role, worker,
    workerCheckIn, employer, caseworker, flow: flowForm, history, help } };
}
