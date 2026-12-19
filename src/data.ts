import type { TranslationKey } from './i18n';
import type { Bookmark, Favorite, HistoryEntry, Settings, Tab, Workspace } from './types';
import { NEW_TAB_URL } from './types';

export const workspaces: Workspace[] = [
  { id: 'personal', name: 'Personal', color: '#8268e8', softColor: '#ece7ff' },
  { id: 'work', name: 'Work', color: '#d78a62', softColor: '#fff0e7' },
  { id: 'reading', name: 'Read later', color: '#6f9b86', softColor: '#e7f2ec' },
];

const makeTab = (
  id: string,
  title: string,
  url: string,
  workspaceId: string,
): Tab => ({
  id,
  title,
  url,
  currentUrl: url,
  workspaceId,
  history: [url],
  historyIndex: 0,
  loading: false,
  isPrivate: false,
  reloadToken: 0,
});

export const initialTabs: Tab[] = [
  makeTab('welcome', 'New tab', NEW_TAB_URL, 'personal'),
  makeTab('github', 'GitHub', 'https://github.com', 'personal'),
  makeTab('react', 'React', 'https://react.dev', 'personal'),
  makeTab('awwwards', 'Awwwards', 'https://www.awwwards.com', 'personal'),
  makeTab('linear', 'Linear', 'https://linear.app', 'work'),
  makeTab('notion', 'Notion', 'https://www.notion.so', 'work'),
  makeTab('wikipedia', 'Wikipedia', 'https://www.wikipedia.org', 'reading'),
];

export const initialFavorites: Favorite[] = [
  { id: 'fav-github', title: 'GitHub', url: 'https://github.com', brand: 'github', color: '#24292f', softColor: '#efefed' },
  { id: 'fav-react', title: 'React', url: 'https://react.dev', brand: 'react', color: '#149eca', softColor: '#e7f6fa' },
  { id: 'fav-figma', title: 'Figma', url: 'https://www.figma.com', brand: 'figma', color: '#f24e1e', softColor: '#fff0eb' },
  { id: 'fav-notion', title: 'Notion', url: 'https://www.notion.so', brand: 'notion', color: '#37352f', softColor: '#f0efec' },
  { id: 'fav-youtube', title: 'YouTube', url: 'https://www.youtube.com', brand: 'youtube', color: '#f40030', softColor: '#fff0f2' },
  { id: 'fav-wikipedia', title: 'Wikipedia', url: 'https://www.wikipedia.org', brand: 'wikipedia', color: '#5d5d5d', softColor: '#f0f0ed' },
];

export const initialHistory: HistoryEntry[] = [
  { id: 'history-1', title: 'Designing calm technology', url: 'https://calmtech.com', visitedAt: Date.now() - 1000 * 60 * 12 },
  { id: 'history-2', title: 'React Server Components', url: 'https://react.dev/reference/rsc/server-components', visitedAt: Date.now() - 1000 * 60 * 48 },
  { id: 'history-3', title: 'Awwwards — Website Awards', url: 'https://www.awwwards.com', visitedAt: Date.now() - 1000 * 60 * 60 * 3 },
  { id: 'history-4', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', visitedAt: Date.now() - 1000 * 60 * 60 * 26 },
];

export const initialBookmarks: Bookmark[] = [
  { id: 'bookmark-1', title: 'React documentation', url: 'https://react.dev', folder: 'Development', createdAt: Date.now() - 1000 * 60 * 60 * 24 * 8 },
  { id: 'bookmark-2', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', folder: 'Development', createdAt: Date.now() - 1000 * 60 * 60 * 24 * 6 },
  { id: 'bookmark-3', title: 'Calm Technology', url: 'https://calmtech.com', folder: 'Reading', createdAt: Date.now() - 1000 * 60 * 60 * 24 * 4 },
  { id: 'bookmark-4', title: 'Awwwards', url: 'https://www.awwwards.com', folder: 'Inspiration', createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2 },
];

export const defaultSettings: Settings = {
  theme: 'light',
  accent: 'iris',
  searchEngine: 'duckduckgo',
  engineSuggestions: true,
  showFavorites: true,
  showRecent: true,
  showQuote: true,
  saveHistory: true,
  privateByDefault: false,
  httpsOnly: true,
  reduceMotion: false,
};

const sampleTitleKeys: Record<string, TranslationKey> = {
  'Designing calm technology': 'sampleCalmTechnology',
  'React Server Components': 'sampleReactServer',
  'Awwwards — Website Awards': 'sampleAwwwards',
  'React documentation': 'sampleReactDocs',
  'Calm Technology': 'sampleCalmTechBookmark',
};

type Translator = (key: TranslationKey, variables?: Record<string, string | number>) => string;

/** Translate built-in editorial content without changing user-created titles. */
export function localizedSampleTitle(title: string, t: Translator) {
  const key = sampleTitleKeys[title];
  return key ? t(key) : title;
}
