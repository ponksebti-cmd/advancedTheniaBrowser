import { useEffect, useState, type FormEvent, type RefObject } from 'react';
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
import type { PanelName, Tab } from '../types';
import { cx, isNewTab } from '../lib/browser';
import { languageOptions, useI18n } from '../i18n';
import { IconButton, LogoMark } from './ui';

interface ToolbarProps {
  activeTab?: Tab;
  addressInputRef: RefObject<HTMLInputElement | null>;
  bookmarked: boolean;
  focusMode: boolean;
  darkMode: boolean;
  menuOpen: boolean;
  languageMenuOpen: boolean;
  onMenuToggle: () => void;
  onMenuClose: () => void;
  onLanguageMenuToggle: () => void;
  onLanguageMenuClose: () => void;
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
  bookmarked,
  focusMode,
  darkMode,
  menuOpen,
  languageMenuOpen,
  onMenuToggle,
  onMenuClose,
  onLanguageMenuToggle,
  onLanguageMenuClose,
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
  const internal = !activeTab || isNewTab(activeTab.url);
  const currentLanguage = languageOptions.find((option) => option.id === language) || languageOptions[0];

  useEffect(() => {
    if (document.activeElement !== addressInputRef.current) {
      setAddress(activeTab && !isNewTab(activeTab.url) ? activeTab.url : '');
    }
  }, [activeTab?.id, activeTab?.url, addressInputRef]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onNavigate(address);
    addressInputRef.current?.blur();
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
        <form className="address-bar w-full max-w-[690px]" onSubmit={submit} role="search">
          <span className="flex shrink-0 items-center" style={{ color: activeTab?.isPrivate ? 'var(--accent)' : 'var(--muted)' }}>
            {internal ? <Search size={14} /> : activeTab?.isPrivate ? <LockKeyhole size={13} /> : activeTab?.url.startsWith('https://') ? <ShieldCheck size={14} /> : <Globe2 size={14} />}
          </span>
          <input
            ref={addressInputRef}
            value={address}
            dir={internal ? dir : 'ltr'}
            onChange={(event) => setAddress(event.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              setAddress(activeTab && !isNewTab(activeTab.url) ? activeTab.url : '');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setAddress(activeTab && !isNewTab(activeTab.url) ? activeTab.url : '');
                event.currentTarget.blur();
              }
            }}
            placeholder={t('addressPlaceholder')}
            aria-label={t('addressLabel')}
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
