export const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
export const localizedValues = ['unknown', 'none', 'notExplained', 'full', 'partial', ...weekdays];
export const freeTextTerms = ['workplace', 'payday', 'overtime', 'deductions'];
export const reportTextFields = ['details', 'place', 'who'];
export const agreementRevision = agreement => agreement?.revision ?? agreement?.at;
export const isDateTerm = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;

export function translatableText(key, original) {
  return typeof original === 'string' && original.trim() && !localizedValues.includes(original) &&
    !(key === 'payday' && isDateTerm(original));
}

export function translationFields(record, target) {
  if (!record || record.language === target) return [];
  const keys = record.terms ? freeTextTerms : record.kind ? reportTextFields : ['reason'];
  return keys.flatMap(key => {
    const original = record.terms ? record.terms[key] : record[key]?.original;
    const english = record.terms ? record.terms.english?.[key] : record[key]?.english;
    return translatableText(key, original) && !(target === 'en' && english) ? [[key, original]] : [];
  });
}

export function translationItems(data, role) {
  if (role === 'caseworker') return data?.share?.items ?? [];
  if (role === 'employer' && data?.agreement) {
    return [{ ...data.agreement, id: 'agreement', employer: data.employer }];
  }
  return [];
}

export function currentRoleTranslation(data, role, language, translation) {
  return data && translation?.role === role && translation.version === data.version &&
    translation.language === language ? translation : null;
}
