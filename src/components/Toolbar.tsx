import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  Globe2,
  History,
  Info,
  Languages,
  LoaderCircle,
  LockKeyhole,
  MoonStar,
  MoreHorizontal,
  PanelLeftOpen,
  Plus,
  RotateCw,
  Search,
  Settings2,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { Bookmark as BookmarkEntry, Favorite, HistoryEntry, PanelName, Settings, Tab } from '../types';
import { cx, domainFromUrl, isNewTab } from '../lib/browser';
import { isWebAddress, localSuggestions } from '../lib/suggestions';
import { useEngineSuggestions } from '../lib/useEngineSuggestions';
import { languageOptions, useI18n } from '../i18n';
import { Favicon, IconButton, LogoMark } from './ui';

interface AddressSuggestion {
  id: string;
  kind: 'search' | 'local' | 'engine';
  label: string;
  detail: string;
  value: string;
  url?: string;
}

const engineNames: Record<Settings['searchEngine'], string> = {
  duckduckgo: 'DuckDuckGo',
  google: 'Google',
  bing: 'Bing',
  brave: 'Brave Search',
};

interface ToolbarProps {
  activeTab?: Tab;
  addressInputRef: RefObject<HTMLInputElement | null>;
  settings: Settings;
  favorites: Favorite[];
  bookmarks: BookmarkEntry[];
  history: HistoryEntry[];
  bookmarked: boolean;
  focusMode: boolean;
  darkMode: boolean;
  menuOpen: boolean;
  languageMenuOpen: boolean;
  onMenuToggle: () => void;
  onMenuClose: () => void;
  onLanguageMenuToggle: () => void;
  onLanguageMenuClose: () => void;
  onTranslatePage: () => void;
  onSuggestionsOpenChange: (open: boolean) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onNavigate: (value: string) => void;
  onToggleBookmark: () => void;
  onNewTab: () => void;
  onNewPrivateTab: () => void;
  onOpenPanel: (panel: PanelName) => void;
  onOpenSettings: () => void;
  onAbout: () => void;
  onToggleFocus: () => void;
  onToggleTheme: () => void;
  onShowSidebar: () => void;
}

export default function Toolbar({
  activeTab,
  addressInputRef,
  settings,
  favorites,
  bookmarks,
  history,
  bookmarked,
  focusMode,
  darkMode,
  menuOpen,
  languageMenuOpen,
  onMenuToggle,
  onMenuClose,
  onLanguageMenuToggle,
  onLanguageMenuClose,
  onTranslatePage,
  onSuggestionsOpenChange,
  onBack,
  onForward,
  onReload,
  onNavigate,
  onToggleBookmark,
  onNewTab,
  onNewPrivateTab,
  onOpenPanel,
  onOpenSettings,
  onAbout,
  onToggleFocus,
  onToggleTheme,
  onShowSidebar,
}: ToolbarProps) {
  const { t, language, setLanguage, dir } = useI18n();
  const [address, setAddress] = useState('');
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [suggestionPosition, setSuggestionPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const addressFormRef = useRef<HTMLFormElement>(null);
  const internal = !activeTab || isNewTab(activeTab.url);
  const currentLanguage = languageOptions.find((option) => option.id === language) || languageOptions[0];
  const trimmedAddress = address.trim();
  const localItems = useMemo(
    () => localSuggestions(trimmedAddress, favorites, bookmarks, history),
    [trimmedAddress, favorites, bookmarks, history],
  );
  const remoteEnabled = focused
    && settings.engineSuggestions
    && !activeTab?.isPrivate
    && !isWebAddress(trimmedAddress);
  const { suggestions: engineItems, loading: engineLoading } = useEngineSuggestions(
    trimmedAddress,
    settings.searchEngine,
    remoteEnabled,
  );
  const items = useMemo<AddressSuggestion[]>(() => {
    const result: AddressSuggestion[] = [];
    if (trimmedAddress) {
      const webAddress = isWebAddress(trimmedAddress);
      result.push({
        id: 'typed',
        kind: 'search',
        label: trimmedAddress,
        detail: webAddress ? t('goToAddress') : t('searchWithEngine', { engine: engineNames[settings.searchEngine] }),
        value: trimmedAddress,
      });
    }
    result.push(...localItems.map((item) => ({
      id: `local-${item.source}-${item.id}`,
      kind: 'local' as const,
      label: item.title,
      detail: `${t(item.source === 'favorite' ? 'favoritePlaces' : item.source === 'bookmark' ? 'bookmarks' : 'history')} · ${domainFromUrl(item.url)}`,
      value: item.url,
      url: item.url,
    })));
    result.push(...engineItems.map((suggestion, index) => ({
      id: `engine-${index}`,
      kind: 'engine' as const,
      label: suggestion,
      detail: engineNames[settings.searchEngine],
      value: suggestion,
    })));
    return result;
  }, [trimmedAddress, localItems, engineItems, settings.searchEngine, t]);
  const suggestionsOpen = focused && items.length > 0;

  useLayoutEffect(() => {
    if (!suggestionsOpen) {
      setSuggestionPosition(null);
      return;
    }
    const updatePosition = () => {
      const rect = addressFormRef.current?.getBoundingClientRect();
      if (!rect) return;
      const gutter = window.innerWidth <= 600 ? 12 : 16;
      const width = Math.min(560, window.innerWidth - gutter * 2);
      const centeredLeft = rect.left + rect.width / 2 - width / 2;
      const left = Math.max(gutter, Math.min(centeredLeft, window.innerWidth - width - gutter));
      setSuggestionPosition({ top: rect.bottom + 9, left, width });
    };
    updatePosition();
    const observer = new ResizeObserver(updatePosition);
    if (addressFormRef.current) observer.observe(addressFormRef.current);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [suggestionsOpen]);

  useEffect(() => {
    onSuggestionsOpenChange(suggestionsOpen);
  }, [suggestionsOpen, onSuggestionsOpenChange]);
  useEffect(() => () => onSuggestionsOpenChange(false), [onSuggestionsOpenChange]);

  useEffect(() => {
    setAddress(activeTab && !isNewTab(activeTab.url) ? activeTab.url : '');
    setFocused(false);
  }, [activeTab?.id, activeTab?.url, addressInputRef]);

  useEffect(() => setActiveIndex(0), [trimmedAddress, activeTab?.id]);
  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(0, items.length - 1)));
  }, [items.length]);

  const chooseSuggestion = (item: AddressSuggestion) => {
    onNavigate(item.value);
    setFocused(false);
    addressInputRef.current?.blur();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const selected = suggestionsOpen ? items[activeIndex] : undefined;
    if (selected) chooseSuggestion(selected);
    else {
      onNavigate(address);
      addressInputRef.current?.blur();
    }
  };

  const handleAddressKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && suggestionsOpen) {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % items.length);
    } else if (event.key === 'ArrowUp' && suggestionsOpen) {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + items.length) % items.length);
    } else if (event.key === 'Enter' && suggestionsOpen && !event.nativeEvent.isComposing) {
      event.preventDefault();
      const selected = items[activeIndex] || items[0];
      if (selected) chooseSuggestion(selected);
    } else if (event.key === 'Escape') {
      setAddress(activeTab && !isNewTab(activeTab.url) ? activeTab.url : '');
      setFocused(false);
      event.currentTarget.blur();
    }
  };

  return (
    <header className="toolbar" data-tauri-drag-region>
      {(menuOpen || languageMenuOpen) && (
        <div
          className="fixed inset-0 z-40 cursor-default"
          onClick={() => { onMenuClose(); onLanguageMenuClose(); }}
          aria-hidden="true"
        />
      )}
      <div className="flex shrink-0 items-center gap-0.5">
        {focusMode && (
          <IconButton label={t('showSidebar')} onClick={onShowSidebar} className="me-1">
            <PanelLeftOpen size={16} />
          </IconButton>
        )}
        <IconButton label={t('back')} onClick={onBack} disabled={!activeTab || activeTab.historyIndex <= 0}>
          <ArrowLeft size={16} strokeWidth={1.8} />
        </IconButton>
        <IconButton
          label={t('forward')}
          onClick={onForward}
          disabled={!activeTab || activeTab.historyIndex >= activeTab.history.length - 1}
        >
          <ArrowRight size={16} strokeWidth={1.8} />
        </IconButton>
        <IconButton label={t('reload')} onClick={onReload} disabled={internal} className="optional-toolbar">
          <RotateCw size={14} strokeWidth={1.8} className={cx(activeTab?.loading && 'animate-spin')} />
        </IconButton>
      </div>

      <div className="flex min-w-0 flex-1 justify-center px-1">
        <form ref={addressFormRef} className="address-bar w-full max-w-[690px]" onSubmit={submit} role="search">
          <span className="flex shrink-0 items-center" style={{ color: activeTab?.isPrivate ? 'var(--accent)' : 'var(--muted)' }}>
            {internal ? <Search size={14} /> : activeTab?.isPrivate ? <LockKeyhole size={13} /> : activeTab?.url.startsWith('https://') ? <ShieldCheck size={14} /> : <Globe2 size={14} />}
          </span>
          <input
            ref={addressInputRef}
            value={address}
            dir={internal ? dir : 'ltr'}
            onChange={(event) => { setAddress(event.target.value); setActiveIndex(0); }}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              setAddress(activeTab && !isNewTab(activeTab.url) ? activeTab.url : '');
            }}
            onKeyDown={handleAddressKeyDown}
            placeholder={t('addressPlaceholder')}
            aria-label={t('addressLabel')}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={suggestionsOpen}
            aria-controls="thenia-address-suggestions"
            aria-activedescendant={suggestionsOpen ? `thenia-suggestion-${activeIndex}` : undefined}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="text-start"
          />
          {activeTab?.isPrivate && !focused && (
            <span className="hidden shrink-0 rounded-md px-1.5 py-1 text-[8px] font-semibold uppercase tracking-wide sm:block" style={{ color: 'var(--accent)', background: 'var(--accent-soft)' }}>{t('private')}</span>
          )}
          {!focused && internal && <span className="kbd optional-toolbar shrink-0" dir="ltr">⌘ L</span>}
          <button
            type="button"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-hover)] disabled:opacity-30"
            style={{ color: bookmarked ? 'var(--accent)' : 'var(--muted)' }}
            title={bookmarked ? t('removeBookmark') : t('bookmarkPage')}
            aria-label={bookmarked ? t('removeBookmark') : t('bookmarkPage')}
            disabled={internal}
            onClick={onToggleBookmark}
          >
            <Bookmark size={14} fill={bookmarked ? 'currentColor' : 'none'} strokeWidth={1.8} />
          </button>
          {suggestionsOpen && suggestionPosition && createPortal(
            <div
              id="thenia-address-suggestions"
              className="suggestions-popover"
              role="listbox"
              aria-label={t('searchSuggestions')}
              style={{ top: suggestionPosition.top, left: suggestionPosition.left, width: suggestionPosition.width }}
              onMouseDown={(event) => event.preventDefault()}
            >
              <div className="suggestions-list overflow-y-auto p-1.5">
                {items.map((item, index) => (
                  <Fragment key={item.id}>
                    {item.kind !== 'search' && (index === 0 || items[index - 1].kind !== item.kind) && (
                      <div className="flex items-center gap-1.5 px-2.5 pb-1 pt-2 text-[9px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }} role="presentation">
                        {item.kind === 'local' ? t('localSuggestions') : t('engineSuggestions')}
                        {item.kind === 'engine' && engineLoading && <LoaderCircle size={10} className="animate-spin" />}
                      </div>
                    )}
                    <button
                      id={`thenia-suggestion-${index}`}
                      type="button"
                      role="option"
                      aria-selected={index === activeIndex}
                      tabIndex={-1}
                      className={cx('suggestion-option', index === activeIndex && 'is-active')}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => chooseSuggestion(item)}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center" style={{ color: item.kind === 'local' ? undefined : 'var(--muted)' }}>
                        {item.url ? <Favicon url={item.url} size={12} /> : <Search size={14} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] font-medium" style={{ color: 'var(--text)' }} dir="auto">{item.label}</span>
                        <span className="mt-0.5 block truncate text-[9px]" style={{ color: 'var(--muted)' }} dir="auto">{item.detail}</span>
                      </span>
                    </button>
                  </Fragment>
                ))}
              </div>
              {engineLoading && items.every((item) => item.kind !== 'engine') && (
                <div className="flex items-center gap-2 border-t px-3 py-2 text-[9px]" style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}>
                  <LoaderCircle size={11} className="animate-spin" /> {t('loadingSuggestions')}
                </div>
              )}
              {focused && trimmedAddress.length >= 2 && (
                <div className="border-t px-3 py-2 text-[9px] leading-4" style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}>
                  {activeTab?.isPrivate ? t('privateSuggestionsNote') : settings.engineSuggestions && !isWebAddress(trimmedAddress) ? t('remoteSuggestionsNotice', { engine: engineNames[settings.searchEngine] }) : t('localSuggestionsOnly')}
                </div>
              )}
            </div>,
            document.body,
          )}
        </form>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <div className="relative">
          <button
            type="button"
            className={cx('language-button', languageMenuOpen && 'is-active')}
            title={t('language')}
            aria-label={t('language')}
            aria-haspopup="menu"
            aria-expanded={languageMenuOpen}
            onClick={onLanguageMenuToggle}
          >
            <Languages size={15} strokeWidth={1.7} />
            <span className="language-short">{currentLanguage.shortLabel}</span>
            <ChevronDown size={10} className="optional-toolbar" />
          </button>
          {languageMenuOpen && (
            <div className="menu-popover language-menu end-0 top-11" role="menu" aria-label={t('language')}>
              <p className="px-2 pb-1.5 pt-1 text-[9px] font-semibold uppercase tracking-[0.13em]" style={{ color: 'var(--muted)' }}>{t('language')}</p>
              {languageOptions.map((option) => (
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={language === option.id}
                  lang={option.id}
                  dir={option.dir}
                  key={option.id}
                  className={cx('menu-item', language === option.id && 'language-option-active')}
                  onClick={() => {
                    setLanguage(option.id);
                    onLanguageMenuClose();
                  }}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md text-[9px] font-bold" style={{ background: 'var(--surface-soft)' }}>{option.shortLabel}</span>
                  <span className="flex-1 font-medium">{option.label}</span>
                  {language === option.id && <Check size={13} style={{ color: 'var(--accent)' }} />}
                </button>
              ))}
              <div className="menu-separator" />
              <button type="button" className="menu-item" disabled={internal} onClick={() => { onTranslatePage(); onLanguageMenuClose(); }}>
                <Languages size={15} /><span className="flex-1">{t('translatePage')}</span>
              </button>
            </div>
          )}
        </div>
        <IconButton label={focusMode ? t('exitFocusMode') : t('focusMode')} active={focusMode} onClick={onToggleFocus} className="optional-toolbar">
          <MoonStar size={16} strokeWidth={1.7} />
        </IconButton>
        <IconButton label={t('downloads')} onClick={() => onOpenPanel('downloads')} className="optional-toolbar">
          <Download size={16} strokeWidth={1.7} />
        </IconButton>
        <IconButton label={t('bookmarks')} onClick={() => onOpenPanel('bookmarks')} className="optional-toolbar">
          <Bookmark size={16} strokeWidth={1.7} />
        </IconButton>
        <div className="relative">
          <IconButton label={t('browserMenu')} active={menuOpen} onClick={onMenuToggle} className="ms-1">
            <MoreHorizontal size={18} />
          </IconButton>
          {menuOpen && (
            <div className="menu-popover end-0 top-11 w-64">
              <div className="mb-1 flex items-center gap-2.5 px-2 pb-2 pt-1">
                <LogoMark size={28} />
                <div className="flex-1">
                  <p className="text-[12px] font-semibold">Thenia</p>
                  <p className="text-[9px]" style={{ color: 'var(--muted)' }}>{t('theniaTagline')}</p>
                </div>
                <span className="text-[9px]" style={{ color: 'var(--faint)' }} dir="ltr">v0.1</span>
              </div>
              <div className="menu-separator" />
              <button type="button" className="menu-item" onClick={() => { onNewTab(); onMenuClose(); }}>
                <Plus size={15} /><span className="flex-1">{t('newTab')}</span><span className="text-[9px]" style={{ color: 'var(--muted)' }} dir="ltr">⌘ T</span>
              </button>
              <button type="button" className="menu-item" onClick={() => { onNewPrivateTab(); onMenuClose(); }}>
                <LockKeyhole size={15} /><span className="flex-1">{t('newPrivateTab')}</span>
              </button>
              <div className="menu-separator" />
              <button type="button" className="menu-item" onClick={() => { onOpenPanel('bookmarks'); onMenuClose(); }}>
                <Bookmark size={15} /><span className="flex-1">{t('bookmarks')}</span><span className="text-[9px]" style={{ color: 'var(--muted)' }} dir="ltr">⌘ ⇧ B</span>
              </button>
              <button type="button" className="menu-item" onClick={() => { onOpenPanel('history'); onMenuClose(); }}>
                <History size={15} /><span className="flex-1">{t('history')}</span><span className="text-[9px]" style={{ color: 'var(--muted)' }} dir="ltr">⌘ H</span>
              </button>
              <button type="button" className="menu-item" onClick={() => { onOpenPanel('downloads'); onMenuClose(); }}>
                <Download size={15} /><span className="flex-1">{t('downloads')}</span>
              </button>
              <div className="menu-separator" />
              <button type="button" className="menu-item" onClick={() => { onToggleTheme(); onMenuClose(); }}>
                {darkMode ? <Sun size={15} /> : <MoonStar size={15} />}
                <span className="flex-1">{darkMode ? t('useLightAppearance') : t('useDarkAppearance')}</span>
              </button>
              <button type="button" className="menu-item" onClick={() => { onOpenSettings(); onMenuClose(); }}>
                <Settings2 size={15} /><span className="flex-1">{t('settings')}</span><span className="text-[9px]" style={{ color: 'var(--muted)' }} dir="ltr">⌘ ,</span>
              </button>
              <button type="button" className="menu-item" onClick={() => { onAbout(); onMenuClose(); }}>
                <Info size={15} /><span className="flex-1">{t('aboutThenia')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
