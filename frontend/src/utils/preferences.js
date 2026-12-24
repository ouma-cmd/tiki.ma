const PREFS_EVENT = 'tiki:preferences-updated';

export const SUPPORTED_LANGUAGES = [
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'ar', label: 'العربية', short: 'AR' },
  { code: 'en', label: 'English', short: 'EN' },
];

export const SUPPORTED_CURRENCIES = [
  { code: 'MAD', symbol: 'MAD', label: 'Dirham marocain (MAD)', rate: 1 },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR)', rate: 0.092 },
  { code: 'USD', symbol: '$', label: 'Dollar US (USD)', rate: 0.1 },
];

export function getAppPreferences() {
  try {
    return {
      lang: localStorage.getItem('tiki_lang') || 'fr',
      currency: localStorage.getItem('tiki_currency') || 'MAD',
    };
  } catch {
    return { lang: 'fr', currency: 'MAD' };
  }
}

export function setAppLanguage(lang) {
  try {
    localStorage.setItem('tiki_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  } catch {}
  window.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail: getAppPreferences() }));
}

export function setAppCurrency(currency) {
  try {
    localStorage.setItem('tiki_currency', currency);
  } catch {}
  window.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail: getAppPreferences() }));
}

export const PREFERENCES_EVENT = PREFS_EVENT;
