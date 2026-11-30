const digits = ['०१२३४५६७८९', '০১২৩৪৫৬৭৮৯', '୦୧୨୩୪୫୬୭୮୯', '௦௧௨௩௪௫௬௭௮௯',
  '౦౧౨౩౪౫౬౭౮౯', '೦೧೨೩೪೫೬೭೮೯', '൦൧൨൩൪൫൬൭൮൯'];
export const normalize = value => String(value ?? '').normalize('NFC').toLowerCase().trim();
export const latinDigits = value => Array.from(normalize(value), char => {
  for (const alphabet of digits) {
    const index = alphabet.indexOf(char);
    if (index !== -1) return String(index);
  }
  return char;
}).join('');

// Recognize written digits and compose spoken numbers from units and scales.
const english = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen';
const tens = 'twenty thirty forty fifty sixty seventy eighty ninety';
const units = new Map(english.split(' ').map((word, value) => [word, value]));
tens.split(' ').forEach((word, index) => units.set(word, (index + 2) * 10));

const regionalUnits = [
  'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस',
  'பூஜ்ஜியம் ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து பதினொன்று பன்னிரண்டு',
  'শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ',
  'ଶୂନ୍ୟ ଏକ ଦୁଇ ତିନି ଚାରି ପାଞ୍ଚ ଛଅ ସାତ ଆଠ ନଅ ଦଶ',
  'సున్నా ఒక రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది',
  'ಸೊನ್ನೆ ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು ಹತ್ತು',
  'शून्य एक दोन तीन चार पाच सहा सात आठ नऊ दहा',
  'പൂജ്യം ഒന്ന് രണ്ട് മൂന്ന് നാല് അഞ്ച് ആറ് ഏഴ് എട്ട് ഒമ്പത് പത്ത്'
];
for (const words of regionalUnits) words.split(' ').forEach((word, value) => units.set(word, value));
const hindiTens = 'बीस तीस चालीस पचास साठ सत्तर अस्सी नब्बे';
hindiTens.split(' ').forEach((word, index) => units.set(word, (index + 2) * 10));
for (const [word, value] of [['पांच', 5], ['छः', 6], ['छ', 6], ['paanch', 5], ['saat', 7], ['पचहत्तर', 75]]) units.set(word, value);

const scales = new Map();
for (const [scale, words] of [
  [100, 'hundred सौ सय sau நூறு শো ଶହ వంద వందలు వందల ನೂರು शे നൂറ്'],
  [1000, 'thousand हज़ार हजार ஆயிரம் হাজার ହଜାର వేలు వేల ಸಾವಿರ ആയിരം'],
  [100000, 'lakh lakhs लाख லட்சம் লক্ষ లక్ష ಲಕ್ಷ ലക്ഷം'],
  [1000000, 'million'],
  [10000000, 'crore crores करोड़ கோடி কোটি కోటి ಕೋಟಿ കോടി']
]) {
  for (const word of words.split(' ')) scales.set(word, scale);
}

// Tamil commonly joins the unit and scale into a single word.
const tamilHundreds = 'நூறு இருநூறு முன்னூறு நானூறு ஐந்நூறு அறுநூறு எழுநூறு எண்ணூறு தொள்ளாயிரம்';
tamilHundreds.split(' ').forEach((word, index) => units.set(word, (index + 1) * 100));
units.set('ஐநூறு', 500);
units.set('ஐந்தாயிரம்', 5000);

const currency = /rupees?|रुपये?|रुपया|रुपिया|ரூபாய்|টাকা|ଟଙ୍କା|రూపాయలు|రూపాయి|ರೂಪಾಯಿ|രൂപ/gu;
const shiftHours = /hours?|hrs?\.?|घंट[ेा]|घण्ट[ेा]|மணி|ঘণ্টা|ଘଣ୍ଟା|గంట[లు]*|ಗಂಟೆ|तास|മണിക്കൂർ/gu;
const numberPattern = /^[+-]?\d+(?:,\d+)*(?:\.\d+)?$/u;
const wordPattern = /[\p{L}\p{M}]+|[+-]?\d+(?:,\d+)*(?:\.\d+)?/gu;
const wordEdge = '[\\p{L}\\p{M}]';
const afterSign = /(?:₹|\b(?:rs\.?|inr)\s*)\s*([+-]?\d+(?:,\d+)*(?:\.\d+)?)/gu;

function numberToken(word) {
  if (numberPattern.test(word)) return Number(word.replaceAll(',', ''));
  return units.get(word) ?? null;
}

function composeNumber(words) {
  if (words.length === 1) return numberToken(words[0]);
  let total = 0;
  let group = 0;
  let previous = null;
  let ceiling = Infinity;
  for (const word of words) {
    if (word === 'and' && previous === 'scale') {
      previous = 'join';
      continue;
    }
    const scale = scales.get(word);
    if (scale) {
      if (scale >= ceiling || group < 1 || previous === 'join') return null;
      if (scale === 100) group *= scale;
      else {
        total += group * scale;
        group = 0;
        ceiling = scale;
      }
      previous = 'scale';
      continue;
    }
    const value = numberToken(word);
    if (value === null || value < 0) return null;
    if (previous === 'unit' && !(group % 100 >= 20 && group % 10 === 0 && value < 10)) return null;
    group += value;
    previous = 'unit';
  }
  return previous === 'join' ? null : total + group;
}

function trailingNumber(text) {
  const tokens = [...text.trimEnd().matchAll(wordPattern)];
  if (!tokens.length || tokens.at(-1).index + tokens.at(-1)[0].length !== text.trimEnd().length) return null;
  let start = tokens.at(-1).index + tokens.at(-1)[0].length;
  const words = [];
  for (const token of tokens.reverse()) {
    const word = token[0];
    const end = token.index + word.length;
    if (!/^[\s-]*$/u.test(text.slice(end, start))) break;
    if (numberToken(word) === null && !scales.has(word) && word !== 'and') break;
    words.unshift(word);
    start = token.index;
  }
  if (words[0] === 'and') words.shift();
  const value = composeNumber(words);
  return value === null || !words.length ? null : { value, start };
}

function amountsBefore(text, unit) {
  // Numerals can touch the unit. Word forms usually have a separating space.
  const suffix = new RegExp('(?<!' + wordEdge + ')' + '(?:' + unit.source + ')' + '(?!' + wordEdge + ')', 'gu');
  return [...text.matchAll(suffix)].flatMap(match => {
    const number = trailingNumber(text.slice(0, match.index));
    return number ? [{ ...number, end: match.index + match[0].length }] : [];
  });
}

const alternativesSeparator = /\s+(?:or|या|அல்லது|অথবা|କିମ୍ବା|లేదా|ಅಥವಾ|किंवा|അല്ലെങ്കിൽ)\s+/u;

export function amount(value, standalone = false) {
  const text = latinDigits(value);
  const numbers = [
    ...[...text.matchAll(afterSign)].map(match => numberToken(match[1])),
    ...amountsBefore(text, currency).map(item => item.value)
  ];
  if (numbers.length) return numbers.every(number => number === numbers[0]) ? numbers[0] : null;
  if (/^(?:कुछ नहीं मिला|কিছুই পাইনি|எதுவும் கிடைக்கவில்லை)[.!।]?$/u.test(text)) return 0;
  let withoutHours = text;
  for (const span of amountsBefore(text, shiftHours).reverse()) {
    withoutHours = withoutHours.slice(0, span.start) + ' ' + withoutHours.slice(span.end);
  }
  const reply = withoutHours
    .replace(/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{4})\b/g, '')
    .replace(/[.!?।]+$/u, '')
    .replace(/\s+(?:मिले|मिला|paid)$/u, '');
  const trailing = trailingNumber(reply);
  if (trailing && (standalone || trailing.value >= 50) &&
    !/\d/u.test(reply.slice(0, trailing.start))) return trailing.value;
  return null;
}

export function hours(value, standalone = false) {
  const text = latinDigits(value);
  const matches = amountsBefore(text, shiftHours);
  if (matches.length) return matches.every(match => match.value === matches[0].value) ? matches[0].value : null;
  return standalone ? trailingNumber(text.replace(/[.!?।]+$/u, ''))?.value ?? null : null;
}

export const unknown = value => /^(?:unknown|i don.t know|don.t know|पता नहीं|पता ना|मालूम नहीं|தெரியவில்லை|জানি না|ଜାଣିନି|తెలియదు|ಗೊತ್ತಿಲ್ಲ|माहित नाही|അറിയില്ല)[.!।]?$/iu.test(normalize(value));
export const none = value => /^(?:none|no|nothing|नहीं|कुछ नहीं|कोई नहीं|இல்லை|কিছু নেই|ନାହିଁ|లేదు|ಇಲ್ಲ|नाही|ഇല്ല)[.!।]?$/iu.test(normalize(value));
const noConcernReplies = [
  /^(?:no (?:other )?(?:problems?|issues?|concerns?)(?: at work)?|no nothing else|everything is fine|all good)$/u,
  /^(?:सब ठीक है|(?:नहीं )?कोई(?: और)?(?: भी)? (?:समस्या|परेशानी|दिक्कत) नहीं(?: है)?)$/u,
  /^(?:(?:வேறு )?(?:சிக்கல்|பிரச்சனை|கவலை) இல்லை|எல்லாம் சரி)$/u,
  /^(?:কোনো সমস্যা নেই|କୌଣସି ସମସ୍ୟା ନାହିଁ|ఏ సమస్య లేదు|ಯಾವ ಸಮಸ್ಯೆಯೂ ಇಲ್ಲ|काही अडचण नाही|പ്രശ്നമൊന്നുമില്ല)$/u
];
export function declinesConcern(value) {
  const reply = normalize(value).replace(/[,.!?।]+/gu, ' ').replace(/\s+/gu, ' ').trim();
  return none(reply) || intent(value, ['checkInDone']) === 'checkInDone' ||
    noConcernReplies.some(pattern => pattern.test(reply));
}
export const yes = value => /^(?:yes|yes,? (?:that.s )?correct|yeah|correct|ok(?:ay)?|agreed?|हाँ|हां|जी हाँ|सही|हाँ सही है|ஆமாம்|ஆம்|சரி|হ্যাঁ|ହଁ|అవును|ಹೌದು|हो|അതെ)[.!।]?$/iu.test(normalize(value));
export const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const weekdayPatterns = [/sunday|रविवार|ஞாயிறு|রবিবার|ରବିବାର|ఆదివారం|ಭಾನುವಾರ|रविवार|ഞായർ/iu, /monday|सोमवार|सोमबार|திங்கள்|সোমবার|ସୋମବାର|సోమవారం|ಸೋಮವಾರ|सोमवार|തിങ്കൾ/iu,
  /tuesday|मंगलवार|செவ்வாய்|মঙ্গলবার|ମଙ୍ଗଳବାର|మంగళవారం|ಮಂಗಳವಾರ|मंगळवार|ചൊവ്വ/iu, /wednesday|बुधवार|புதன்|বুধবার|ବୁଧବାର|బుధవారం|ಬುಧವಾರ|बुधवार|ബുധൻ/iu,
  /thursday|गुरुवार|வியாழன்|বৃহস্পতিবার|ଗୁରୁବାର|గురువారం|ಗುರುವಾರ|गुरुवार|വ്യാഴം/iu, /friday|शुक्रवार|வெள்ளி|শুক্রবার|ଶୁକ୍ରବାର|శుక్రవారం|ಶುಕ್ರವಾರ|शुक्रवार|വെള്ളി/iu,
  /saturday|शनिवार|சனி|শনিবার|ଶନିବାର|శనివారం|ಶನಿವಾರ|शनिवार|ശനി/iu];
const mentionedWeekdays = text => weekdays.filter((_, index) => weekdayPatterns[index].test(text));
const calendarDates = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{4})\b/gu;
const today = /\btoday\b|आज|இன்று|আজ|ଆଜି|ఈరోజు|ಇಂದು|आज|ഇന്ന്/iu;
const yesterday = /\byesterday\b|நேற்று|গতকাল|ଗତକାଲି|నిన్న|ನಿನ್ನೆ|काल|ഇന്നലെ/iu;

const monthNames = new Map();
for (const locale of ['en', 'hi', 'ta', 'bn', 'or', 'te', 'kn', 'mr', 'ml']) {
  for (const width of ['long', 'short']) {
    const formatter = new Intl.DateTimeFormat(locale, { month: width, calendar: 'gregory', timeZone: 'UTC' });
    for (let index = 0; index < 12; index += 1) {
      const name = normalize(formatter.format(new Date(Date.UTC(2026, index, 1)))).replace(/\.$/u, '');
      monthNames.set(name, index + 1);
    }
  }
}
monthNames.set('sept', 9);
monthNames.set('novemebr', 11);
const monthWords = new RegExp('(?<!' + wordEdge + ')(?:' + [...monthNames.keys()]
  .sort((a, b) => b.length - a.length).map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|') + ')(?!' + wordEdge + ')', 'gu');
const ordinals = new Map('first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ')
  .map((word, index) => [word, index + 1]));
ordinals.set('thirtieth', 30);

function calendarDate(year, month, day) {
  if (![year, month, day].every(Number.isInteger) || year < 1000 || year > 9999 ||
    month < 1 || month > 12 || day < 1 || day > 31) return '';
  const date = [year, month, day].map(part => String(part).padStart(2, '0')).join('-');
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10) === date ? date : '';
}

function dayNumber(words) {
  return composeNumber(words.map(word => word.replace(/^(\d+)(?:st|nd|rd|th)$/u, '$1'))
    .map(word => String(ordinals.get(word) ?? word)));
}

function yearNumber(words) {
  const full = composeNumber(words);
  if (full >= 1000 && full <= 9999) return full;
  if (words.length < 2) return null;
  const century = numberToken(words[0] ?? '');
  const rest = composeNumber(words.slice(1));
  return century >= 10 && century <= 99 && rest >= 10 && rest < 100 ? century * 100 + rest : null;
}

const dateWords = text => text.trim().split(/[\s,.-]+/u).filter(word => word && !['the', 'of', 'in'].includes(word));

function namedDate(text, monthMatch) {
  const month = monthNames.get(monthMatch[0]);
  const before = dateWords(text.slice(0, monthMatch.index));
  const after = dateWords(text.slice(monthMatch.index + monthMatch[0].length));
  const candidates = new Set();
  const add = (year, day) => {
    const date = calendarDate(year, month, day);
    if (date) candidates.add(date);
  };
  // Day–Month–Year, including sentences such as “I got paid on the first of November 2026”.
  for (const length of [1, 2]) add(yearNumber(after), dayNumber(before.slice(-length)));
  // Month–Day–Year, including “November one 2026” and “November first twenty twenty-six”.
  for (const length of [1, 2]) add(yearNumber(after.slice(length)), dayNumber(after.slice(0, length)));
  return candidates.size === 1 ? [...candidates][0] : '';
}

export function ambiguousDate(value) {
  const text = latinDigits(value);
  const dates = new Set(text.match(calendarDates));
  const months = [...text.matchAll(monthWords)].length;
  const days = mentionedWeekdays(text).length;
  const relativeDays = Number(today.test(text)) + Number(yesterday.test(text));
  return dates.size > 1 || months > 1 || days > 1 || relativeDays > 1 ||
    (alternativesSeparator.test(text) && dates.size + months + days + relativeDays > 1);
}

export function weekday(value) {
  const days = mentionedWeekdays(normalize(value));
  return days.length === 1 ? days[0] : '';
}

export function dateFrom(value, reference = new Date()) {
  const text = latinDigits(value);
  if (ambiguousDate(text)) return '';
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/u);
  if (iso) return calendarDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const parts = text.match(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\b/u) ??
    text.match(/^(\d{1,2})\s+(\d{1,2})\s+(\d{4})[.!।]?$/u);
  if (parts) return calendarDate(Number(parts[3]), Number(parts[2]), Number(parts[1]));
  const month = [...text.matchAll(monthWords)][0];
  if (month) return namedDate(text, month);
  const day = weekday(text);
  const relative = today.test(text) ? 0 : yesterday.test(text) ? 1 : null;
  if (!day && relative === null) return '';
  const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(reference);
  const part = name => Number(local.find(item => item.type === name).value);
  const anchor = new Date(Date.UTC(part('year'), part('month') - 1, part('day')));
  const subtract = relative ?? (anchor.getUTCDay() - weekdays.indexOf(day) + 7) % 7;
  anchor.setUTCDate(anchor.getUTCDate() - subtract);
  return anchor.toISOString().slice(0, 10);
}

const matchers = {
  caseworker: /case\s?worker|query[\s-]+operator|help (?:the )?workers|support (?:the )?workers|मज़दूरों की मदद|मजदूरों की मदद|सहायता कर्मी|தொழிலாளர்களுக்கு உதவி|সহায়তা কর্মী|কেস\s?ওয়ার্কার|শ্রমিকদের সাহায্য|କର୍ମୀଙ୍କୁ ସାହାଯ୍ୟ|కార్మికులకు సహాయం|ಕಾರ್ಮಿಕರಿಗೆ ಸಹಾಯ|मजुरांना मदत|തൊഴിലാളികളെ സഹായ/iu,
  employer: /employer|supervisor|give (?:people )?work|manager|काम देत|काम देने|मालिक|மேற்பார்வை|வேலை கொடுக்|নিয়োগকর্তা|কাজ দিই|କାମ ଦିଏ|యజమాని|ಉದ್ಯೋಗದಾತ|मालक|തൊഴിലുടമ/iu,
  worker: /worker|sew|i work|सिलाई|मज़दूर|मजदूर|काम करती|काम करता|தையல்|தொழிலாளர்|শ্রমিক|সেলাই|কাজ করি|ସିଲେଇ|కుట్టు|ಹೊಲಿಗೆ|शिवणकाम|തയ്യൽ/iu,
  job: /record a job|agreement|promise|काम दर्ज|नौकरी|வேலையைப் பதிவு|ஒப்பந்தம்|কাজের চুক্তি|କାମ ରେକର୍ଡ|పని నమోదు|ಕೆಲಸ ದಾಖಲಿಸಿ|काम नोंदवा|ജോലി രേഖ/iu,
  payment: /report pay|paid|payment|मिला वेतन|पैसे मिले|ஊதியத்தைத் தெரிவி|বেতন জানান|ଦରମା ଜଣାନ୍ତୁ|జీతాన్ని నివేదించండి|ವೇತನ ವರದಿ|मिळालेला पगार|ശമ്പളം റിപ്പോർട്ട്/iu,
  problem: /problem|complaint|समस्या|शिकायत|சிக்கல்|সমস্যা|ସମସ୍ୟା|సమస్య|ಸಮಸ್ಯೆ|समस्या|പ്രശ്നം/iu,
  history: /hear my record|history|रिकॉर्ड सुन|பதிவைக் கேள்|রেকর্ড শুনুন|ରେକର୍ଡ ଶୁଣନ୍ତୁ|రికార్డును వినండి|ದಾಖಲೆಯನ್ನು ಕೇಳಿ|नोंद ऐका|രേഖ കേൾക്ക/iu,
  help: /\bhelp\b|मदद|உதவி|সাহায্য|ସାହାଯ୍ୟ|సహాయం|ಸಹಾಯ|मदत|സഹായം/iu,
  unpaid: /unpaid|wages owed|बकाया|वेतन नहीं|ஊதியம் கிடைக்க|বকেয়া|ବକେୟା|చెల్లించని|ಪಾವತಿಸದ|थकीत|കുടിശ്ശിക/iu,
  forced: /forced overtime|ज़बरदस्ती|जबरदस्ती|கட்டாய|জোর করে|ବାଧ୍ୟତା|బలవంతపు|ಬಲವಂತದ|सक्ती|നിർബന്ധിത/iu,
  injury: /injur|hurt|चोट|காயம்|আঘাত|ଆଘାତ|గాయం|ಗಾಯ|दुखापत|പരിക്ക്/iu,
  harassment: /harass|उत्पीड़न|परेशान|துன்புறுத்தல்|হয়রানি|ନିର୍ଯାତନା|వేధింపు|ಕಿರುಕುಳ|छळ|പീഡനം/iu,
  full: /full|पूरी|पूरा|முழு|পুরো|ପୂରା|పూర్తి|ಪೂರ್ಣ|पूर्ण|മുഴുവൻ/iu,
  partial: /part|half|आधी|आधा|பகுதி|অর্ধেক|ଅଧା|సగం|ಅರ್ಧ|अर्धी|പകുതി/iu,
  next: /next|अगला|அடுத்து|পরের|ପରବର୍ତ୍ତୀ|తదుపరి|ಮುಂದೆ|पुढील|അടുത്തത്/iu,
  repeat: /repeat|फिर सुन|दोबारा|மீண்டும்|আবার|ପୁଣି|మళ్లీ|ಮತ್ತೆ|पुन्हा|വീണ്ടും/iu,
  correct: /correct|edit|change|सुधार|बदल|திருத்து|সংশোধন|ସଂଶୋଧନ|సరిచేయి|ಸರಿಪಡಿಸಿ|दुरुस्त|തിരുത്തുക/iu,
  stop: /stop|रोक|बंद|நிறுத்து|থামুন|ବନ୍ଦ|ఆపు|ನಿಲ್ಲಿಸಿ|थांबा|നിർത്തുക/iu
};
export function intent(text, keys) {
  const input = normalize(text).replace(/[.!?।]$/u, '');
  return keys.find(key => matchers[key]?.test(input) || Object.keys(languages).some(code => normalize(t(key, code)) === input)) ?? '';
}
import { languages, t } from './i18n.mjs';
