import { useState, type FormEvent, type MouseEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Command,
  History,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { Favorite, HistoryEntry, Settings } from '../types';
import { cx, domainFromUrl, relativeTime } from '../lib/browser';
import { useI18n } from '../i18n';
import { localizedSampleTitle } from '../data';
import { BrandIcon, Favicon, IconButton, LogoMark, TextLink, tileStyle } from './ui';

interface NewTabProps {
  favorites: Favorite[];
  history: HistoryEntry[];
  settings: Settings;
  focusMode: boolean;
  onNavigate: (url: string) => void;
  onOpenInNewTab: (url: string) => void;
  onOpenCommand: () => void;
  onOpenHistory: () => void;
  onOpenPrivacy: () => void;
  onCustomize: () => void;
  onAddFavorite: () => void;
}

const searchEngineNames = {
  duckduckgo: 'DuckDuckGo',
  google: 'Google',
  bing: 'Bing',
  brave: 'Brave Search',
};

export default function NewTab({
  favorites,
  history,
  settings,
  focusMode,
  onNavigate,
  onOpenInNewTab,
  onOpenCommand,
  onOpenHistory,
  onOpenPrivacy,
  onCustomize,
  onAddFavorite,
}: NewTabProps) {
  const { t, dir, locale } = useI18n();
  const [query, setQuery] = useState('');
  const today = new Date();
  const hour = today.getHours();
  const greetingKey = hour < 12 ? 'goodMorning' : hour < 18 ? 'goodAfternoon' : 'goodEvening';
  const greetingText = t(greetingKey);
  const recent = history.slice(0, 3);
  const showLowerGrid = !focusMode && (settings.showRecent || settings.showQuote);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (query.trim()) onNavigate(query);
  };

  const openFavorite = (event: MouseEvent, url: string) => {
    if (event.metaKey || event.ctrlKey) onOpenInNewTab(url);
    else onNavigate(url);
  };

  return (
    <div className="new-tab-scroll">
      <div className={cx('new-tab-content relative mx-auto w-full px-8 pb-7 pt-9 transition-all sm:px-10 lg:px-12', focusMode ? 'max-w-[940px]' : 'max-w-[1180px]')}>
        <header className="flex items-end justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="mb-3.5 flex items-center gap-2.5">
              <LogoMark size={19} />
              <span className="whitespace-nowrap text-[8.5px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--muted)' }}>
                {today.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })}
              </span>
              <span className="optional-toolbar h-px w-7" style={{ background: 'var(--border-strong)' }} />
              <span className="optional-toolbar text-[8.5px] font-medium uppercase tracking-[0.14em]" style={{ color: 'var(--faint)' }}>{t('yourSpace')}</span>
            </div>
            <h1 className="font-serif text-[36px] leading-[1.04] tracking-[-0.025em] sm:text-[48px]" style={{ color: 'var(--text)' }}>
              {greetingText}{dir === 'rtl' ? '، ' : ', '}<em className="font-normal" style={{ color: 'var(--accent)' }}>{t('curiousMind')}</em>
            </h1>
            <p className="mt-3 text-[12px] leading-5 tracking-[-0.01em]" style={{ color: 'var(--muted)' }}>
              {t('newTabSubtext')}
            </p>
          </div>
          {!focusMode && (
            <button
              type="button"
              className="secondary-button mb-1 !hidden shrink-0 !min-h-[36px] !bg-transparent md:!inline-flex"
              onClick={onCustomize}
            >
              <SlidersHorizontal size={13} /> {t('customize')}
            </button>
          )}
        </header>

        <form className="hero-search start-search mt-7" onSubmit={submit} role="search">
          <Search size={20} strokeWidth={1.7} style={{ color: 'var(--accent)' }} className="shrink-0" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
            dir={dir}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
          />
          <button
            type="button"
            className="kbd optional-toolbar me-1 !h-7 !rounded-lg !px-2.5 transition-colors hover:text-[var(--text)]"
            onClick={onOpenCommand}
            title={t('quickActions')}
          >
            <Command size={11} className="me-1" /> K
          </button>
          <button
            type="submit"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] text-white shadow-md transition-all hover:brightness-110 active:scale-95"
            style={{ background: 'var(--accent)', boxShadow: '0 6px 18px rgba(var(--accent-rgb), .25)' }}
            title={t('search')}
            aria-label={t('submitSearch')}
            disabled={!query.trim()}
          >
            <ArrowRight size={18} strokeWidth={1.8} className={cx(!query.trim() && 'opacity-50')} />
          </button>
        </form>
        <div className="mt-3 flex items-center justify-between gap-4 px-1 text-[9.5px]" style={{ color: 'var(--muted)' }}>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={12} style={{ color: 'var(--success)' }} />
            {t('searchingWith', { engine: searchEngineNames[settings.searchEngine] })}
            <span className="mx-1 h-0.5 w-0.5 rounded-full" style={{ background: 'var(--faint)' }} />
            {t('privateByDesign')}
          </span>
          <span className="optional-toolbar hidden items-center gap-1.5 sm:flex">{t('quickActionsWhenever')} <Command size={10} /> K</span>
        </div>

        {settings.showFavorites && (
          <section className="favorites-section mt-8">
            <div className="mb-3.5 flex items-center justify-between">
              <div className="flex items-baseline gap-2.5">
                <h2 className="whitespace-nowrap text-[12px] font-semibold tracking-[-0.01em]" style={{ color: 'var(--text)' }}>{t('favoritePlaces')}</h2>
                <span className="optional-toolbar text-[9px]" style={{ color: 'var(--faint)' }}>{t('everydayCorners')}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" className="px-2 py-1 text-[10px] font-medium transition-opacity hover:opacity-60" style={{ color: 'var(--muted)' }} onClick={onCustomize}>{t('edit')}</button>
                <IconButton label={t('addFavorite')} onClick={onAddFavorite} className="!h-7 !w-7"><Plus size={14} /></IconButton>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
              {favorites.map((favorite) => (
                <button
                  type="button"
                  key={favorite.id}
                  className="favorite-card group relative"
                  onClick={(event) => openFavorite(event, favorite.url)}
                  onAuxClick={(event) => {
                    if (event.button === 1) onOpenInNewTab(favorite.url);
                  }}
                  title={t('openInNewTabHint', { title: favorite.title })}
                >
                  <ArrowUpRight size={12} className="absolute end-2.5 top-2.5 opacity-0 transition-opacity group-hover:opacity-50" style={{ color: 'var(--muted)' }} />
                  <span className="brand-tile flex h-10 w-10 items-center justify-center rounded-[13px] shadow-sm transition-transform duration-200 group-hover:scale-105" style={tileStyle(favorite.color, favorite.softColor)}>
                    <BrandIcon brand={favorite.brand} size={21} color={favorite.color} />
                  </span>
                  <span className="max-w-full truncate text-[10.5px] font-medium">{favorite.title}</span>
                </button>
              ))}
              {favorites.length === 0 && (
                <button type="button" className="favorite-card border-dashed" style={{ borderColor: 'var(--border-strong)' }} onClick={onAddFavorite}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-[13px]" style={{ background: 'var(--surface-soft)', color: 'var(--muted)' }}><Plus size={19} /></span>
                  <span className="text-[10.5px]">{t('addFavorite')}</span>
                </button>
              )}
            </div>
          </section>
        )}

        {showLowerGrid && (
          <div className={cx('start-lower-grid mt-7 grid min-w-0 gap-4', settings.showRecent && settings.showQuote ? 'grid-cols-1 lg:grid-cols-[1.55fr_1fr]' : 'grid-cols-1')}>
            {settings.showRecent && (
              <section className="min-w-0 rounded-[18px] border p-4" style={{ background: 'color-mix(in srgb, var(--surface) 46%, transparent)', borderColor: 'var(--border)' }}>
                <div className="flex items-center justify-between gap-2 px-1.5 pb-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Clock3 size={13} style={{ color: 'var(--muted)' }} />
                    <h2 className="truncate text-[11.5px] font-semibold" style={{ color: 'var(--text)' }}>{t('pickUpWhere')}</h2>
                  </div>
                  <TextLink onClick={onOpenHistory}>{t('viewAll')}</TextLink>
                </div>
                <div className="space-y-0.5">
                  {recent.map((entry) => (
                    <button
                      type="button"
                      key={entry.id}
                      className="recent-row group"
                      onClick={(event) => {
                        if (event.metaKey || event.ctrlKey) onOpenInNewTab(entry.url);
                        else onNavigate(entry.url);
                      }}
                    >
                      <Favicon url={entry.url} size={15} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-medium" style={{ color: 'var(--text-soft)' }}>{localizedSampleTitle(entry.title, t)}</span>
                        <span className="mt-1 block truncate text-[9px]" style={{ color: 'var(--muted)' }}>{domainFromUrl(entry.url)}</span>
                      </span>
                      <span className="shrink-0 text-[9px]" style={{ color: 'var(--faint)' }}>{relativeTime(entry.visitedAt, locale)}</span>
                      <ArrowUpRight size={13} className="recent-arrow shrink-0" style={{ color: 'var(--muted)' }} />
                    </button>
                  ))}
                  {recent.length === 0 && (
                    <button type="button" className="recent-row" onClick={onOpenHistory}>
                      <span className="flex h-6 w-6 items-center justify-center rounded-md" style={{ background: 'var(--surface-soft)' }}><History size={13} /></span>
                      <span className="flex-1 text-[11px]" style={{ color: 'var(--muted)' }}>{t('recentEmpty')}</span>
                      <ArrowRight size={13} />
                    </button>
                  )}
                </div>
              </section>
            )}

            {settings.showQuote && (
              <section className="relative min-h-[206px] min-w-0 overflow-hidden rounded-[18px] p-5 text-white shadow-[0_12px_30px_rgba(70,52,120,.14)]" style={{ background: 'linear-gradient(135deg, #302840 0%, #55446f 48%, #76608f 100%)' }}>
                <div className="orbit -right-16 -top-20 h-56 w-56" />
                <div className="orbit -right-7 -top-10 h-36 w-36" />
                <div className="orbit right-5 top-3 h-20 w-20" />
                <div className="relative flex h-full flex-col">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-[0.17em] text-white/55"><Sparkles size={11} /> {t('theniaReminder')}</span>
                    <LogoMark size={23} className="opacity-80" />
                  </div>
                  <h2 className="mt-4 font-serif text-[30px] leading-[0.98] tracking-[-0.02em]">{t('lessNoise')}<br /><em className="text-[#d9cdef]">{t('moreYou')}</em></h2>
                  <div className="mt-auto pt-4">
                    <button type="button" className="group flex items-center gap-1.5 text-[9.5px] font-medium text-white/65 transition-colors hover:text-white" onClick={onOpenPrivacy}>
                      {t('privacyPromise')} <ArrowUpRight size={12} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        <footer className="start-footer mt-6 flex items-center justify-between px-1 text-[8.5px] uppercase tracking-[0.12em]" style={{ color: 'var(--faint)' }}>
          <span>{t('madeForCuriousMinds')}</span>
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--success)', boxShadow: '0 0 0 3px color-mix(in srgb, var(--success) 12%, transparent)' }} /> {t('allSystemsCalm')}</span>
        </footer>
      </div>
    </div>
  );
}
