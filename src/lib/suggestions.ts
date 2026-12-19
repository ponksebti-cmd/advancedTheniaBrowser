import { invoke } from '@tauri-apps/api/core';
import type { Bookmark, Favorite, HistoryEntry, Settings } from '../types';
import { domainFromUrl, isTauri } from './browser';

export type SearchEngine = Settings['searchEngine'];

export interface LocalSuggestion {
  id: string;
  title: string;
  url: string;
  source: 'favorite' | 'bookmark' | 'history';
}

const providerUrls: Record<SearchEngine, string> = {
  duckduckgo: 'https://duckduckgo.com/ac/',
  google: 'https://suggestqueries.google.com/complete/search',
  bing: 'https://www.bing.com/osjson.aspx',
  // Brave's official API requires a subscription token. This public web
  // endpoint is best-effort and never receives credentials from Thenia.
  brave: 'https://search.brave.com/api/suggest',
};

export function isWebAddress(value: string) {
  const input = value.trim();
  return /^(https?:\/\/|thenia:\/\/)/i.test(input)
    || /^(localhost(:\d+)?|([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?)(\/\S*)?$/i.test(input);
}

export function localSuggestions(
  query: string,
  favorites: Favorite[],
  bookmarks: Bookmark[],
  history: HistoryEntry[],
  limit = 6,
): LocalSuggestion[] {
  const needle = query.trim().toLocaleLowerCase();
  const candidates: LocalSuggestion[] = [
    ...favorites.map((item) => ({ id: item.id, title: item.title, url: item.url, source: 'favorite' as const })),
    ...bookmarks.map((item) => ({ id: item.id, title: item.title, url: item.url, source: 'bookmark' as const })),
    ...history.map((item) => ({ id: item.id, title: item.title, url: item.url, source: 'history' as const })),
  ];
  const seen = new Set<string>();
  return candidates.filter((item) => {
    const haystack = `${item.title} ${item.url} ${domainFromUrl(item.url)}`.toLocaleLowerCase();
    if (needle && !haystack.includes(needle)) return false;
    const key = item.url.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, limit);
}

function cleanSuggestions(value: unknown): string[] {
  let candidates: unknown[] = [];
  if (Array.isArray(value)) {
    // Google, Bing, and Brave's web endpoint return [query, [suggestions]].
    candidates = Array.isArray(value[1]) ? value[1] : value;
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.results)) candidates = record.results;
    else if (Array.isArray(record.suggestions)) candidates = record.suggestions;
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const candidate of candidates) {
    const suggestion = typeof candidate === 'string'
      ? candidate
      : candidate && typeof candidate === 'object'
        ? (candidate as Record<string, unknown>).query ?? (candidate as Record<string, unknown>).phrase
        : null;
    if (typeof suggestion !== 'string') continue;
    const cleaned = suggestion.trim().replace(/\s+/g, ' ').slice(0, 200);
    const key = cleaned.toLocaleLowerCase();
    if (!cleaned || seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length === 6) break;
  }
  return result;
}

function providerUrl(engine: SearchEngine, query: string) {
  const url = new URL(providerUrls[engine]);
  if (engine === 'duckduckgo') url.searchParams.set('type', 'list');
  if (engine === 'google') url.searchParams.set('client', 'firefox');
  url.searchParams.set(engine === 'bing' ? 'query' : 'q', query);
  return url;
}

export async function fetchEngineSuggestions(
  engine: SearchEngine,
  query: string,
  signal: AbortSignal,
): Promise<string[]> {
  const cleaned = query.trim().slice(0, 200);
  if (!cleaned) return [];

  if (isTauri) {
    const result = await invoke<unknown>('search_suggestions', { engine, query: cleaned });
    return cleanSuggestions(result);
  }

  const response = await fetch(providerUrl(engine, cleaned), {
    signal,
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error(`Suggestion provider returned ${response.status}`);
  return cleanSuggestions(await response.json());
}
