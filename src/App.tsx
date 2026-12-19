import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Check, Info, TriangleAlert } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Toolbar from './components/Toolbar';
import NewTab from './components/NewTab';
import BrowserView from './components/BrowserView';
import CommandMenu from './components/CommandMenu';
import SettingsModal, { AboutDialog, FavoriteDialog } from './components/SettingsModal';
import TranslationDialog from './components/TranslationDialog';
import { BookmarksPanel, DownloadsPanel, HistoryPanel, PrivacyPanel } from './components/LibraryPanels';
import { brandColors, brandForUrl } from './components/ui';
import { initialBookmarks, initialFavorites, initialHistory, initialTabs, defaultSettings, workspaces } from './data';
import {
  buildTranslationUrl,
  cx,
  isNewTab,
  isTauri,
  nativeLabel,
  normalizeAddress,
  titleFromUrl,
  uid,
} from './lib/browser';
import { NEW_TAB_URL } from './types';
import { useI18n, type Language } from './i18n';
import type {
  Bookmark,
  DownloadItem,
  Favorite,
  HistoryEntry,
  PanelName,
  Settings,
  SettingsTab,
  Tab,
  ToastMessage,
} from './types';

function useStoredState<T>(key: string, initialValue: T, reviver?: (value: unknown) => T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) return initialValue;
      const parsed: unknown = JSON.parse(stored);
      return reviver ? reviver(parsed) : parsed as T;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The app remains fully usable when storage is unavailable.
    }
  }, [key, value]);

  return [value, setValue];
}

interface NativePagePayload {
  label: string;
  url: string;
  status: string;
}

interface NativeTitlePayload {
  label: string;
  title: string;
}

interface NativeDownloadPayload {
  label: string;
  url: string;
  filename: string;
  status: 'started' | 'complete' | 'failed';
  path?: string;
}

function domBounds(element: HTMLDivElement | null) {
  const rect = element?.getBoundingClientRect();
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

export default function App() {
  const { t: currentT, language } = useI18n();
  const tRef = useRef(currentT);
  useEffect(() => { tRef.current = currentT; }, [currentT]);
  // Keep native event subscriptions stable when the interface language changes.
  const t = useCallback((...args: Parameters<typeof currentT>) => tRef.current(...args), []);
  const nativeErrorText = useCallback((error: unknown) => {
    const code = String(error);
    if (code === 'invalid_web_address') return t('validAddressError');
    if (code === 'unsupported_web_scheme') return t('unsupportedSchemeError');
    if (code === 'missing_web_host') return t('invalidHostError');
    if (code === 'invalid_view_label' || code === 'invalid_view_bounds' || code === 'browser_view_not_found') return t('nativeViewError');
    return code;
  }, [t]);
  const [tabs, setTabs] = useState<Tab[]>(initialTabs);
  const [activeTabId, setActiveTabId] = useState('welcome');
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState('personal');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth < 700);
  const [focusMode, setFocusMode] = useState(false);
  const [settings, setSettings] = useStoredState<Settings>('thenia:settings', defaultSettings, (value) => ({ ...defaultSettings, ...(value as Partial<Settings>) }));
  const [favorites, setFavorites] = useStoredState<Favorite[]>('thenia:favorites', initialFavorites);
  const [history, setHistory] = useStoredState<HistoryEntry[]>('thenia:history', initialHistory);
  const [bookmarks, setBookmarks] = useStoredState<Bookmark[]>('thenia:bookmarks', initialBookmarks);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [panel, setPanel] = useState<PanelName>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [commandOpen, setCommandOpen] = useState(false);
  const [favoriteOpen, setFavoriteOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [translationOpen, setTranslationOpen] = useState(false);
  const [addressSuggestionsOpen, setAddressSuggestionsOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);

  const contentRef = useRef<HTMLDivElement>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const favoriteReturnsToSettings = useRef(false);
  // Track requested URLs separately from the page's current URL: websites may
  // redirect or navigate themselves without the user asking us to reload them.
  const nativeRequestedUrls = useRef(new Map<string, string>());
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(() => new Set(['welcome']));
  const activeTab = tabs.find((tab) => tab.id === activeTabId);
  const currentPageUrl = activeTab?.currentUrl || activeTab?.url || NEW_TAB_URL;
  const darkMode = settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
  const overlayOpen = panel !== null || settingsOpen || commandOpen || favoriteOpen || aboutOpen || translationOpen || addressSuggestionsOpen || menuOpen || languageMenuOpen || workspaceMenuOpen;
  const visibleBrowserId = useRef<string | null>(null);
  visibleBrowserId.current = !overlayOpen && activeTab && !isNewTab(activeTab.url) ? activeTab.id : null;
  const bookmarked = Boolean(activeTab && bookmarks.some((bookmark) => bookmark.url === activeTab.url));

  useEffect(() => {
    if (isTauri) return;
    setVisitedTabs((current) => current.has(activeTabId) ? current : new Set(current).add(activeTabId));
  }, [activeTabId]);

  const notify = useCallback((message: string, kind: ToastMessage['kind'] = 'default') => {
    const id = uid('toast');
    setToasts((current) => [...current.slice(-2), { id, message, kind }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3400);
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, [setSettings]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const update = () => setSystemDark(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    document.documentElement.dataset.accent = settings.accent;
    document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', darkMode ? '#171614' : '#f4f2ed');
  }, [darkMode, settings.accent, settings.reduceMotion]);

  const recordHistory = useCallback((url: string, title: string, isPrivate: boolean) => {
    if (!settings.saveHistory || isPrivate || isNewTab(url)) return;
    const entry: HistoryEntry = { id: uid('history'), title: title || titleFromUrl(url, t('newTab')), url, visitedAt: Date.now() };
    setHistory((current) => [entry, ...current.filter((item) => item.url !== url)].slice(0, 250));
  }, [settings.saveHistory, setHistory, t]);

  const closeFloatingUI = useCallback(() => {
    setPanel(null);
    setCommandOpen(false);
    setSettingsOpen(false);
    setAboutOpen(false);
    setFavoriteOpen(false);
    setMenuOpen(false);
    setLanguageMenuOpen(false);
    setTranslationOpen(false);
    setAddressSuggestionsOpen(false);
    setWorkspaceMenuOpen(false);
  }, []);

  const createTab = useCallback((url = NEW_TAB_URL, privateOverride?: boolean, workspaceOverride?: string) => {
    const id = uid('tab');
    const isPrivate = privateOverride ?? settings.privateByDefault;
    const workspaceId = workspaceOverride || currentWorkspaceId;
    const external = !isNewTab(url);
    const tab: Tab = {
      id,
      title: titleFromUrl(url, t('newTab')),
      url,
      currentUrl: url,
      workspaceId,
      history: [url],
      historyIndex: 0,
      loading: external,
      isPrivate,
      reloadToken: 0,
    };
    setTabs((current) => [...current, tab]);
    setActiveTabId(id);
    setCurrentWorkspaceId(workspaceId);
    closeFloatingUI();
    if (external) recordHistory(url, tab.title, isPrivate);
    return id;
  }, [currentWorkspaceId, settings.privateByDefault, closeFloatingUI, recordHistory, t]);

  const handleNewTab = useCallback(() => { createTab(NEW_TAB_URL); }, [createTab]);
  const handleNewPrivateTab = useCallback(() => {
    createTab(NEW_TAB_URL, true);
    notify(t('privateTabOpened'), 'success');
  }, [createTab, notify, t]);
  const handleOpenInNewTab = useCallback((url: string) => { createTab(url); }, [createTab]);
  const handleTranslatePage = useCallback(() => {
    if (isNewTab(currentPageUrl)) {
      notify(t('translationUnavailable'), 'error');
      return;
    }
    closeFloatingUI();
    setTranslationOpen(true);
  }, [currentPageUrl, closeFloatingUI, notify, t]);
  const translateActivePage = useCallback((target: Language) => {
    if (!activeTab || isNewTab(currentPageUrl)) {
      notify(t('translationUnavailable'), 'error');
      return;
    }
    try {
      const url = buildTranslationUrl(currentPageUrl, target);
      createTab(url, activeTab.isPrivate);
      notify(t('translatedTabOpened'), 'success');
    } catch {
      setTranslationOpen(false);
      notify(t('translationUnavailable'), 'error');
    }
  }, [activeTab, currentPageUrl, createTab, notify, t]);

  const selectTab = useCallback((id: string) => {
    const selected = tabs.find((tab) => tab.id === id);
    if (!selected) return;
    setActiveTabId(id);
    setCurrentWorkspaceId(selected.workspaceId);
    setWorkspaceMenuOpen(false);
  }, [tabs]);

  const selectWorkspace = useCallback((id: string) => {
    setCurrentWorkspaceId(id);
    setWorkspaceMenuOpen(false);
    const existing = tabs.find((tab) => tab.workspaceId === id);
    if (existing) selectTab(existing.id);
    else createTab(NEW_TAB_URL, undefined, id);
  }, [tabs, createTab, selectTab]);

  const closeTab = useCallback((id: string) => {
    const closing = tabs.find((tab) => tab.id === id);
    if (!closing) return;
    if (isTauri) {
      nativeRequestedUrls.current.delete(id);
      invoke('close_browser_view', { label: nativeLabel(id) }).catch(() => undefined);
    } else {
      setVisitedTabs((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }

    const remaining = tabs.filter((tab) => tab.id !== id);
    if (remaining.length === 0) {
      const replacementId = uid('tab');
      const replacement: Tab = {
        id: replacementId,
        title: t('newTab'),
        url: NEW_TAB_URL,
        currentUrl: NEW_TAB_URL,
        workspaceId: closing.workspaceId,
        history: [NEW_TAB_URL],
        historyIndex: 0,
        loading: false,
        isPrivate: settings.privateByDefault,
        reloadToken: 0,
      };
      setTabs([replacement]);
      setActiveTabId(replacementId);
      setCurrentWorkspaceId(closing.workspaceId);
      return;
    }

    setTabs(remaining);
    if (id === activeTabId) {
      const oldWorkspaceTabs = tabs.filter((tab) => tab.workspaceId === closing.workspaceId);
      const oldIndex = oldWorkspaceTabs.findIndex((tab) => tab.id === id);
      const nextWorkspaceTabs = remaining.filter((tab) => tab.workspaceId === closing.workspaceId);
      const next = nextWorkspaceTabs[Math.min(oldIndex, nextWorkspaceTabs.length - 1)] || remaining[0];
      setActiveTabId(next.id);
      setCurrentWorkspaceId(next.workspaceId);
    }
  }, [tabs, activeTabId, settings.privateByDefault, t]);

  const navigateTab = useCallback((id: string, rawUrl: string, addToHistory = true) => {
    const tab = tabs.find((item) => item.id === id);
    if (!tab) return;
    const url = normalizeAddress(rawUrl, settings);
    const external = !isNewTab(url);
    const title = titleFromUrl(url, t('newTab'));

    setTabs((current) => current.map((item) => {
      if (item.id !== id) return item;
      const past = addToHistory ? item.history.slice(0, item.historyIndex + 1) : item.history;
      const shouldPush = addToHistory && past[past.length - 1] !== url;
      const nextHistory = shouldPush ? [...past, url] : past;
      return {
        ...item,
        url,
        currentUrl: url,
        title,
        loading: external,
        history: nextHistory.length ? nextHistory : [url],
        historyIndex: shouldPush ? nextHistory.length - 1 : Math.max(0, Math.min(item.historyIndex, nextHistory.length - 1)),
      };
    }));
    if (addToHistory && external) recordHistory(url, title, tab.isPrivate);
    closeFloatingUI();
  }, [tabs, settings, recordHistory, closeFloatingUI, t]);

  const navigateActive = useCallback((url: string) => {
    if (activeTab) navigateTab(activeTab.id, url);
    else createTab(normalizeAddress(url, settings));
  }, [activeTab, navigateTab, createTab, settings]);

  const goBack = useCallback(() => {
    if (!activeTab || activeTab.historyIndex <= 0) return;
    const index = activeTab.historyIndex - 1;
    const url = activeTab.history[index];
    setTabs((current) => current.map((tab) => tab.id === activeTab.id ? { ...tab, historyIndex: index, url, currentUrl: url, title: titleFromUrl(url, t('newTab')), loading: !isNewTab(url) } : tab));
  }, [activeTab, t]);

  const goForward = useCallback(() => {
    if (!activeTab || activeTab.historyIndex >= activeTab.history.length - 1) return;
    const index = activeTab.historyIndex + 1;
    const url = activeTab.history[index];
    setTabs((current) => current.map((tab) => tab.id === activeTab.id ? { ...tab, historyIndex: index, url, currentUrl: url, title: titleFromUrl(url, t('newTab')), loading: !isNewTab(url) } : tab));
  }, [activeTab, t]);

  const reload = useCallback(() => {
    if (!activeTab || isNewTab(activeTab.url)) return;
    const id = activeTab.id;
    const url = activeTab.url;
    setTabs((current) => current.map((tab) => tab.id === id ? { ...tab, loading: true, reloadToken: tab.reloadToken + 1 } : tab));
    if (isTauri) {
      invoke('reload_browser_view', { label: nativeLabel(id) }).catch(() => {
        invoke('navigate_browser_view', { label: nativeLabel(id), url }).catch((error) => notify(t('nativeError', { error: nativeErrorText(error) }), 'error'));
      });
    }
  }, [activeTab, notify, t, nativeErrorText]);

  const openPanel = useCallback((next: PanelName) => {
    setPanel(next);
    setCommandOpen(false);
    setMenuOpen(false);
    setLanguageMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setSettingsOpen(false);
    setAboutOpen(false);
  }, []);

  const openSettings = useCallback((tab: SettingsTab = 'general') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
    setPanel(null);
    setCommandOpen(false);
    setMenuOpen(false);
    setLanguageMenuOpen(false);
    setWorkspaceMenuOpen(false);
    setAboutOpen(false);
  }, []);

  const handleOpenSettings = useCallback(() => openSettings('general'), [openSettings]);
  const handleCustomize = useCallback(() => openSettings('appearance'), [openSettings]);
  const toggleTheme = useCallback(() => updateSettings({ theme: darkMode ? 'light' : 'dark' }), [darkMode, updateSettings]);
  const toggleFocus = useCallback(() => setFocusMode((current) => !current), []);
  const toggleSidebar = useCallback(() => {
    if (focusMode) setFocusMode(false);
    else setSidebarCollapsed((current) => !current);
  }, [focusMode]);

  const toggleBookmark = useCallback(() => {
    if (!activeTab || isNewTab(activeTab.url)) return;
    const existing = bookmarks.find((bookmark) => bookmark.url === activeTab.url);
    if (existing) {
      setBookmarks((current) => current.filter((bookmark) => bookmark.id !== existing.id));
      notify(t('bookmarkRemoved'));
    } else {
      const bookmark: Bookmark = { id: uid('bookmark'), title: activeTab.title, url: activeTab.url, folder: 'Unsorted', createdAt: Date.now() };
      setBookmarks((current) => [bookmark, ...current]);
      notify(t('bookmarkSaved'), 'success');
    }
  }, [activeTab, bookmarks, setBookmarks, notify, t]);

  const openFavoriteDialog = useCallback((fromSettings = false) => {
    favoriteReturnsToSettings.current = fromSettings;
    setFavoriteOpen(true);
    setSettingsOpen(false);
    setPanel(null);
  }, []);

  const closeFavoriteDialog = useCallback(() => {
    setFavoriteOpen(false);
    if (favoriteReturnsToSettings.current) {
      setSettingsTab('appearance');
      setSettingsOpen(true);
    }
    favoriteReturnsToSettings.current = false;
  }, []);

  const addFavorite = useCallback((title: string, rawUrl: string) => {
    const url = normalizeAddress(rawUrl, settings);
    if (isNewTab(url)) {
      notify(t('validAddressError'), 'error');
      return;
    }
    if (favorites.some((favorite) => favorite.url === url)) {
      notify(t('favoriteAlready'));
      closeFavoriteDialog();
      return;
    }
    if (favorites.length >= 12) {
      notify(t('favoritesLimit'), 'error');
      return;
    }
    const brand = brandForUrl(url);
    const colors = brandColors[brand] || { color: 'var(--accent)', softColor: 'var(--accent-soft)' };
    const favorite: Favorite = { id: uid('favorite'), title, url, brand, ...colors };
    setFavorites((current) => [...current, favorite]);
    notify(t('favoriteAdded', { title }), 'success');
    closeFavoriteDialog();
  }, [favorites, settings, setFavorites, notify, closeFavoriteDialog, t]);

  const removeFavorite = useCallback((id: string) => {
    setFavorites((current) => current.filter((favorite) => favorite.id !== id));
    notify(t('favoriteRemoved'));
  }, [setFavorites, notify, t]);

  const exportBookmarks = useCallback(() => {
    const blob = new Blob([JSON.stringify(bookmarks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `thenia-bookmarks-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(t('bookmarksExported'), 'success');
  }, [bookmarks, notify, t]);

  const clearHistory = useCallback(() => {
    setHistory([]);
    notify(t('historyCleared'), 'success');
  }, [setHistory, notify, t]);

  const clearBrowsingData = useCallback(async () => {
    setHistory([]);
    setDownloads([]);
    if (isTauri) {
      try {
        await invoke('clear_browser_data');
        notify(t('nativeDataCleared'), 'success');
      } catch (error) {
        notify(t('nativeDataError', { error: nativeErrorText(error) }), 'error');
      }
    } else {
      notify(t('historyCleared'), 'success');
    }
  }, [setHistory, notify, t, nativeErrorText]);

  const resetSettings = useCallback(() => {
    setSettings(defaultSettings);
    notify(t('defaultsRestored'), 'success');
  }, [setSettings, notify, t]);

  const windowAction = useCallback(async (action: 'close' | 'minimize' | 'maximize') => {
    if (!isTauri) {
      notify(t('windowControlsDesktop'));
      return;
    }
    const window = getCurrentWindow();
    try {
      if (action === 'close') await window.close();
      else if (action === 'minimize') await window.minimize();
      else await window.toggleMaximize();
    } catch (error) {
      notify(t('nativeError', { error: nativeErrorText(error) }), 'error');
    }
  }, [notify, t, nativeErrorText]);

  // Keep native webviews aligned with the React viewport and below all overlays.
  useEffect(() => {
    if (!isTauri) return;
    if (overlayOpen || !activeTab || isNewTab(activeTab.url)) {
      if (activeTab && isNewTab(activeTab.url)) nativeRequestedUrls.current.delete(activeTab.id);
      invoke('hide_browser_views').catch(() => undefined);
      return;
    }

    const id = activeTab.id;
    const label = nativeLabel(id);
    const url = activeTab.url;
    const incognito = activeTab.isPrivate;
    let cancelled = false;
    const bounds = domBounds(contentRef.current);
    if (!bounds) return;

    const navigate = nativeRequestedUrls.current.get(id) !== url;
    nativeRequestedUrls.current.set(id, url);
    if (navigate) {
      setTabs((current) => current.map((tab) => tab.id === id && !tab.loading ? { ...tab, loading: true } : tab));
    }
    invoke('create_browser_view', { label, url, bounds, incognito, navigate })
      .then(() => {
        if (cancelled && visibleBrowserId.current !== id) invoke('set_browser_view_visible', { label, visible: false }).catch(() => undefined);
      })
      .catch((error) => {
        if (cancelled) return;
        if (nativeRequestedUrls.current.get(id) === url) nativeRequestedUrls.current.delete(id);
        setTabs((current) => current.map((tab) => tab.id === id ? { ...tab, loading: false } : tab));
        notify(t('couldNotOpen', { error: nativeErrorText(error) }), 'error');
      });

    return () => { cancelled = true; };
  }, [activeTab?.id, activeTab?.url, activeTab?.isPrivate, overlayOpen, notify, t, nativeErrorText]);

  useEffect(() => {
    if (!isTauri || !contentRef.current) return;
    const element = contentRef.current;
    const updateBounds = () => {
      if (overlayOpen || !activeTab || isNewTab(activeTab.url)) return;
      const bounds = domBounds(element);
      if (bounds) invoke('set_browser_view_bounds', { label: nativeLabel(activeTab.id), bounds }).catch(() => undefined);
    };
    const observer = new ResizeObserver(updateBounds);
    observer.observe(element);
    window.addEventListener('resize', updateBounds);
    const timer = window.setTimeout(updateBounds, 260);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateBounds);
      window.clearTimeout(timer);
    };
  }, [activeTab?.id, activeTab?.url, overlayOpen, sidebarCollapsed, focusMode]);

  useEffect(() => {
    if (!isTauri) return;
    let disposed = false;
    const unlisteners: Array<() => void> = [];
    const setup = async () => {
      const pageUnlisten = await listen<NativePagePayload>('thenia://page-load', (event) => {
        const { label, url, status } = event.payload;
        setTabs((current) => current.map((tab) => nativeLabel(tab.id) === label ? { ...tab, currentUrl: url, loading: status === 'started' } : tab));
      });
      const titleUnlisten = await listen<NativeTitlePayload>('thenia://title-changed', (event) => {
        const { label, title } = event.payload;
        if (!title.trim()) return;
        setTabs((current) => current.map((tab) => nativeLabel(tab.id) === label ? { ...tab, title } : tab));
      });
      const downloadUnlisten = await listen<NativeDownloadPayload>('thenia://download', (event) => {
        const payload = event.payload;
        setDownloads((current) => {
          const existing = current.find((item) => item.tabLabel === payload.label && item.url === payload.url && item.status === 'in-progress');
          if (payload.status === 'started' || !existing) {
            const item: DownloadItem = {
              id: uid('download'),
              tabLabel: payload.label,
              url: payload.url,
              filename: payload.filename || t('downloads'),
              status: payload.status === 'started' ? 'in-progress' : payload.status,
              path: payload.path,
            };
            return [item, ...current];
          }
          return current.map((item) => item.id === existing.id ? { ...item, status: payload.status === 'failed' ? 'failed' : 'complete', filename: payload.filename || item.filename, path: payload.path } : item);
        });
        if (payload.status === 'complete') notify(t('downloadCompleted', { filename: payload.filename }), 'success');
        if (payload.status === 'failed') notify(t('downloadFailed', { filename: payload.filename }), 'error');
      });
      if (disposed) {
        pageUnlisten(); titleUnlisten(); downloadUnlisten();
      } else {
        unlisteners.push(pageUnlisten, titleUnlisten, downloadUnlisten);
      }
    };
    setup().catch((error) => notify(t('nativeError', { error: nativeErrorText(error) }), 'error'));
    return () => {
      disposed = true;
      unlisteners.forEach((unlisten) => unlisten());
    };
  }, [notify, t, nativeErrorText]);

  useEffect(() => {
    if (!activeTab || isNewTab(activeTab.url) || !activeTab.loading) return;
    const timer = window.setTimeout(() => {
      setTabs((current) => current.map((tab) => tab.id === activeTab.id ? { ...tab, loading: false } : tab));
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [activeTab?.id, activeTab?.url, activeTab?.reloadToken, activeTab?.loading]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const modifier = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (modifier && key === 't') {
        event.preventDefault();
        handleNewTab();
      } else if (modifier && key === 'w') {
        event.preventDefault();
        if (activeTab) closeTab(activeTab.id);
      } else if (modifier && key === 'l') {
        event.preventDefault();
        addressInputRef.current?.focus();
        addressInputRef.current?.select();
      } else if (modifier && key === 'k') {
        event.preventDefault();
        setCommandOpen((current) => !current);
        setMenuOpen(false);
      } else if (modifier && event.shiftKey && key === 'b') {
        event.preventDefault();
        openPanel(panel === 'bookmarks' ? null : 'bookmarks');
      } else if (modifier && key === 'h') {
        event.preventDefault();
        openPanel(panel === 'history' ? null : 'history');
      } else if (modifier && key === ',') {
        event.preventDefault();
        openSettings('general');
      } else if (event.ctrlKey && event.key === 'Tab') {
        event.preventDefault();
        const visible = tabs.filter((tab) => tab.workspaceId === currentWorkspaceId);
        if (visible.length > 1) {
          const index = visible.findIndex((tab) => tab.id === activeTabId);
          const next = visible[(index + (event.shiftKey ? -1 : 1) + visible.length) % visible.length];
          selectTab(next.id);
        }
      } else if (event.key === 'Escape') {
        setMenuOpen(false);
        setLanguageMenuOpen(false);
        setWorkspaceMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleNewTab, activeTab, closeTab, openPanel, panel, openSettings, tabs, currentWorkspaceId, activeTabId, selectTab]);

  const currentToast = toasts[toasts.length - 1];

  return (
    <>
      <div className="app-backdrop">
        <div className={cx('app-shell', settings.reduceMotion && 'reduce-motion')}>
          {!focusMode && (
            <Sidebar
              workspaces={workspaces}
              tabs={tabs}
              activeTabId={activeTabId}
              currentWorkspaceId={currentWorkspaceId}
              collapsed={sidebarCollapsed}
              workspaceMenuOpen={workspaceMenuOpen}
              onWorkspaceMenuToggle={() => setWorkspaceMenuOpen((current) => !current)}
              onToggleCollapsed={() => setSidebarCollapsed((current) => !current)}
              onSelectWorkspace={selectWorkspace}
              onSelectTab={selectTab}
              onCloseTab={closeTab}
              onNewTab={handleNewTab}
              onOpenCommand={() => setCommandOpen(true)}
              onOpenPanel={openPanel}
              onOpenSettings={handleOpenSettings}
              onWindowAction={windowAction}
            />
          )}

          <main className="main-panel">
            <Toolbar
              activeTab={activeTab}
              addressInputRef={addressInputRef}
              settings={settings}
              favorites={favorites}
              bookmarks={bookmarks}
              history={history}
              bookmarked={bookmarked}
              focusMode={focusMode}
              darkMode={darkMode}
              menuOpen={menuOpen}
              languageMenuOpen={languageMenuOpen}
              onMenuToggle={() => { setMenuOpen((current) => !current); setLanguageMenuOpen(false); }}
              onMenuClose={() => setMenuOpen(false)}
              onLanguageMenuToggle={() => { setLanguageMenuOpen((current) => !current); setMenuOpen(false); }}
              onLanguageMenuClose={() => setLanguageMenuOpen(false)}
              onTranslatePage={handleTranslatePage}
              onSuggestionsOpenChange={setAddressSuggestionsOpen}
              onBack={goBack}
              onForward={goForward}
              onReload={reload}
              onNavigate={navigateActive}
              onToggleBookmark={toggleBookmark}
              onNewTab={handleNewTab}
              onNewPrivateTab={handleNewPrivateTab}
              onOpenPanel={openPanel}
              onOpenSettings={handleOpenSettings}
              onAbout={() => setAboutOpen(true)}
              onToggleFocus={toggleFocus}
              onToggleTheme={toggleTheme}
              onShowSidebar={() => setFocusMode(false)}
            />
            <div className="content-root" ref={contentRef}>
              {isTauri && activeTab && !isNewTab(activeTab.url) && (
                <BrowserView
                  key={activeTab.id}
                  tab={activeTab}
                  onLoad={() => setTabs((current) => current.map((tab) => tab.id === activeTab.id ? { ...tab, loading: false } : tab))}
                />
              )}
              {!isTauri && tabs.filter((tab) => !isNewTab(tab.url) && (visitedTabs.has(tab.id) || tab.id === activeTabId)).map((tab) => (
                <div key={tab.id} className="absolute inset-0" style={{ display: tab.id === activeTabId ? undefined : 'none' }}>
                  <BrowserView
                    tab={tab}
                    onLoad={() => setTabs((current) => current.map((item) => item.id === tab.id ? { ...item, loading: false } : item))}
                  />
                </div>
              ))}
              {(!activeTab || isNewTab(activeTab.url)) && (
                <NewTab
                  key={activeTab?.id || 'new-tab'}
                  favorites={favorites}
                  history={history}
                  settings={settings}
                  focusMode={focusMode}
                  onNavigate={navigateActive}
                  onOpenInNewTab={handleOpenInNewTab}
                  onOpenCommand={() => setCommandOpen(true)}
                  onOpenHistory={() => openPanel('history')}
                  onOpenPrivacy={() => openPanel('privacy')}
                  onCustomize={handleCustomize}
                  onAddFavorite={() => openFavoriteDialog(false)}
                />
              )}
            </div>
          </main>
        </div>
      </div>

      {panel === 'history' && <HistoryPanel entries={history} onClose={() => setPanel(null)} onOpen={navigateActive} onRemove={(id) => setHistory((current) => current.filter((entry) => entry.id !== id))} onClear={clearHistory} />}
      {panel === 'bookmarks' && <BookmarksPanel bookmarks={bookmarks} activeTab={activeTab} onClose={() => setPanel(null)} onOpen={navigateActive} onRemove={(id) => setBookmarks((current) => current.filter((bookmark) => bookmark.id !== id))} onAddCurrent={toggleBookmark} onExport={exportBookmarks} />}
      {panel === 'downloads' && <DownloadsPanel downloads={downloads} onClose={() => setPanel(null)} onClear={() => setDownloads([])} />}
      {panel === 'privacy' && <PrivacyPanel settings={settings} historyCount={history.length} onSettingsChange={updateSettings} onClose={() => setPanel(null)} onNewPrivateTab={handleNewPrivateTab} onClearData={clearBrowsingData} />}

      {settingsOpen && (
        <SettingsModal
          initialTab={settingsTab}
          settings={settings}
          favorites={favorites}
          onClose={() => setSettingsOpen(false)}
          onSettingsChange={updateSettings}
          onAddFavorite={() => openFavoriteDialog(true)}
          onRemoveFavorite={removeFavorite}
          onClearData={clearBrowsingData}
          onResetSettings={resetSettings}
        />
      )}
      {commandOpen && (
        <CommandMenu
          darkMode={darkMode}
          bookmarks={bookmarks}
          history={history}
          onClose={() => setCommandOpen(false)}
          onNewTab={handleNewTab}
          onNewPrivateTab={handleNewPrivateTab}
          onOpenPanel={openPanel}
          onOpenSettings={handleOpenSettings}
          onToggleSidebar={toggleSidebar}
          onToggleFocus={toggleFocus}
          onToggleTheme={toggleTheme}
          onNavigate={navigateActive}
        />
      )}
      {translationOpen && activeTab && (
        <TranslationDialog
          currentUrl={currentPageUrl}
          initialTarget={language}
          onClose={() => setTranslationOpen(false)}
          onTranslate={translateActivePage}
        />
      )}
      {favoriteOpen && <FavoriteDialog onClose={closeFavoriteDialog} onSave={addFavorite} />}
      {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} onPrivacy={() => { setAboutOpen(false); openPanel('privacy'); }} />}

      {currentToast && (
        <div className="toast" role="status" key={currentToast.id}>
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full" style={{ color: currentToast.kind === 'error' ? '#c35d56' : currentToast.kind === 'success' ? 'var(--success)' : 'var(--accent)', background: currentToast.kind === 'error' ? 'rgba(195,93,86,.09)' : 'var(--accent-soft)' }}>
            {currentToast.kind === 'error' ? <TriangleAlert size={12} /> : currentToast.kind === 'success' ? <Check size={12} /> : <Info size={12} />}
          </span>
          <span className="leading-4">{currentToast.message}</span>
        </div>
      )}
    </>
  );
}
