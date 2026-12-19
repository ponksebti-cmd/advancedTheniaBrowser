export const NEW_TAB_URL = 'thenia://newtab';

export type PanelName = 'history' | 'bookmarks' | 'downloads' | 'privacy' | null;
export type SettingsTab = 'general' | 'appearance' | 'privacy' | 'shortcuts';
export type Theme = 'light' | 'dark' | 'system';
export type Accent = 'iris' | 'sage' | 'apricot' | 'rose';

export interface Workspace {
  id: string;
  name: string;
  color: string;
  softColor: string;
}

export interface Tab {
  id: string;
  title: string;
  url: string;
  currentUrl: string;
  workspaceId: string;
  history: string[];
  historyIndex: number;
  loading: boolean;
  isPrivate: boolean;
  reloadToken: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  folder: string;
  createdAt: number;
}

export interface Favorite {
  id: string;
  title: string;
  url: string;
  brand: string;
  color: string;
  softColor: string;
}

export interface Settings {
  theme: Theme;
  accent: Accent;
  searchEngine: 'duckduckgo' | 'google' | 'bing' | 'brave';
  engineSuggestions: boolean;
  showFavorites: boolean;
  showRecent: boolean;
  showQuote: boolean;
  saveHistory: boolean;
  privateByDefault: boolean;
  httpsOnly: boolean;
  reduceMotion: boolean;
}

export interface DownloadItem {
  id: string;
  tabLabel: string;
  url: string;
  filename: string;
  status: 'in-progress' | 'complete' | 'failed';
  path?: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  kind?: 'default' | 'success' | 'error';
}
