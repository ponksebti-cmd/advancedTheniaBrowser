import type { Settings } from '../types';
import { NEW_TAB_URL } from '../types';

export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
export const isNewTab = (url: string) => url === NEW_TAB_URL || url.startsWith('thenia://');

export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export function uid(prefix = 'item') {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
  return `${prefix}-${random}`;
}

export function nativeLabel(tabId: string) {
  return `browser-${tabId.replace(/[^a-zA-Z0-9_:-]/g, '-')}`;
}

export function domainFromUrl(value: string) {
  if (isNewTab(value)) return 'thenia://newtab';
  try {
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return value;
  }
}

export function normalizeAddress(raw: string, settings: Settings) {
  const input = raw.trim();
  if (!input) return NEW_TAB_URL;
  if (input.startsWith('thenia://')) return input;

  if (/^https?:\/\//i.test(input)) {
    if (settings.httpsOnly && /^http:\/\//i.test(input)) {
      return input.replace(/^http:\/\//i, 'https://');
    }
    return input;
  }

  const looksLikeDomain = /^(localhost(:\d+)?|([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?)(\/\S*)?$/i.test(input);
  if (looksLikeDomain) {
    return `https://${input}`;
  }

  const query = encodeURIComponent(input);
  const engines = {
    duckduckgo: `https://duckduckgo.com/?q=${query}`,
    google: `https://www.google.com/search?q=${query}`,
    bing: `https://www.bing.com/search?q=${query}`,
    brave: `https://search.brave.com/search?q=${query}`,
  };
  return engines[settings.searchEngine];
}

export function buildTranslationUrl(value: string, target: 'ar' | 'fr' | 'en') {
  const page = new URL(value);
  if (page.protocol !== 'https:' && page.protocol !== 'http:') {
    throw new Error('unsupported_web_scheme');
  }
  const translated = new URL('https://translate.google.com/translate');
  translated.searchParams.set('sl', 'auto');
  translated.searchParams.set('tl', target);
  translated.searchParams.set('u', page.toString());
  return translated.toString();
}

export function titleFromUrl(value: string, newTabTitle = 'New tab') {
  if (isNewTab(value)) return newTabTitle;
  try {
    const url = new URL(value);
    const part = url.pathname.split('/').filter(Boolean).pop();
    if (part) {
      const decoded = decodeURIComponent(part).replace(/[-_]+/g, ' ');
      return decoded.charAt(0).toUpperCase() + decoded.slice(1);
    }
    return url.hostname.replace(/^www\./, '');
  } catch {
    return newTabTitle;
  }
}

export function relativeTime(timestamp: number, locale = 'en-US') {
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (elapsedSeconds < 60) return formatter.format(0, 'second');
  const minutes = Math.floor(elapsedSeconds / 60);
  if (minutes < 60) return formatter.format(-minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return formatter.format(-hours, 'hour');
  const days = Math.floor(hours / 24);
  if (days < 7) return formatter.format(-days, 'day');
  return new Date(timestamp).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}
