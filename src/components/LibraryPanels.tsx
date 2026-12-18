import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock3,
  Download,
  FileDown,
  History,
  LockKeyhole,
  Plus,
  Search,
  SearchX,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { Bookmark as BookmarkType, DownloadItem, HistoryEntry, Settings, Tab } from '../types';
import { cx, domainFromUrl, isNewTab, relativeTime } from '../lib/browser';
import { EmptyState, Favicon, IconButton, SidePanel, Toggle } from './ui';
import { useI18n } from '../i18n';
import { localizedSampleTitle } from '../data';

function PanelSearch({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  const { t, dir } = useI18n();
  return (
    <div className="relative">
      <Search size={14} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
      <input className="field !ps-9" dir={dir} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && (
        <button type="button" className="absolute end-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md" style={{ color: 'var(--muted)' }} onClick={() => onChange('')} aria-label={t('clearSearch')}>
          <X size={12} />
        </button>
      )}
    </div>
  );
}

export function HistoryPanel({
  entries,
  onClose,
  onOpen,
  onRemove,
  onClear,
}: {
  entries: HistoryEntry[];
  onClose: () => void;
  onOpen: (url: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState('');
  const filtered = entries.filter((entry) => `${localizedSampleTitle(entry.title, t)} ${entry.url}`.toLowerCase().includes(query.toLowerCase()));
  const groups = useMemo(() => {
    const result: Record<string, HistoryEntry[]> = {};
    filtered.forEach((entry) => {
      const date = new Date(entry.visitedAt);
      const now = new Date();
      const isToday = date.toDateString() === now.toDateString();
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const label = isToday ? 'today' : date.toDateString() === yesterday.toDateString() ? 'yesterday' : 'earlier';
      result[label] = [...(result[label] || []), entry];
    });
    return result;
  }, [filtered]);

  return (
    <SidePanel
      title={t('history')}
      subtitle={t('pagesStored', { count: entries.length })}
      icon={History}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[9px]" style={{ color: 'var(--muted)' }}>{t('privateTabsNeverAdded')}</span>
          <button type="button" className="danger-button !min-h-[34px]" disabled={!entries.length} onClick={onClear}><Trash2 size={13} /> {t('clearHistory')}</button>
        </div>
      }
    >
      <div className="p-4 pb-2"><PanelSearch value={query} onChange={setQuery} placeholder={t('searchHistory')} /></div>
      {filtered.length === 0 ? (
        <EmptyState icon={query ? SearchX : Clock3} title={query ? t('noMatchingPages') : t('freshStart')} description={query ? t('noMatchingDescription') : t('historyEmptyDescription')} />
      ) : (
        <div className="px-3 pb-5">
          {Object.entries(groups).map(([label, group]) => (
            <section key={label} className="mb-4">
              <h3 className="px-2 pb-2 pt-2 text-[9px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>{t(label as 'today' | 'yesterday' | 'earlier')}</h3>
              <div className="space-y-1">
                {group.map((entry) => (
                  <div key={entry.id} className="group flex items-center rounded-xl transition-colors hover:bg-[var(--surface-soft)]">
                    <button type="button" className="flex min-w-0 flex-1 items-center gap-3 px-2.5 py-3 text-start" onClick={() => onOpen(entry.url)}>
                      <Favicon url={entry.url} size={16} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] font-medium" style={{ color: 'var(--text)' }}>{localizedSampleTitle(entry.title, t)}</span>
                        <span className="mt-1 block truncate text-[9.5px]" style={{ color: 'var(--muted)' }}>{domainFromUrl(entry.url)} · {relativeTime(entry.visitedAt, locale)}</span>
                      </span>
                    </button>
                    <IconButton label={t('removeFromHistory', { title: localizedSampleTitle(entry.title, t) })} className="me-2 !h-7 !w-7 opacity-0 group-hover:opacity-100" onClick={() => onRemove(entry.id)}><X size={13} /></IconButton>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </SidePanel>
  );
}

export function BookmarksPanel({
  bookmarks,
  activeTab,
  onClose,
  onOpen,
  onRemove,
  onAddCurrent,
  onExport,
}: {
  bookmarks: BookmarkType[];
  activeTab?: Tab;
  onClose: () => void;
  onOpen: (url: string) => void;
  onRemove: (id: string) => void;
  onAddCurrent: () => void;
  onExport: () => void;
}) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('All');
  const folders = ['All', ...Array.from(new Set(bookmarks.map((bookmark) => bookmark.folder)))];
  const folderLabel = (value: string) => {
    if (value === 'All') return t('all');
    if (value === 'Development') return t('development');
    if (value === 'Reading') return t('reading');
    if (value === 'Inspiration') return t('inspiration');
    if (value === 'Unsorted') return t('unsorted');
    return value;
  };
  const filtered = bookmarks.filter((bookmark) => {
    const matchesFolder = folder === 'All' || bookmark.folder === folder;
    return matchesFolder && `${localizedSampleTitle(bookmark.title, t)} ${bookmark.url}`.toLowerCase().includes(query.toLowerCase());
  });
  const canAdd = activeTab && !isNewTab(activeTab.url);
  const currentSaved = Boolean(activeTab && bookmarks.some((bookmark) => bookmark.url === activeTab.url));

  return (
    <SidePanel
      title={t('bookmarks')}
      subtitle={t('savedPlacesCount', { count: bookmarks.length })}
      icon={Bookmark}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="button" className="secondary-button flex-1" onClick={onExport} disabled={!bookmarks.length}><Download size={13} /> {t('export')}</button>
          <button type="button" className={cx('flex-[1.4]', currentSaved ? 'secondary-button' : 'primary-button')} onClick={onAddCurrent} disabled={!canAdd}>{currentSaved ? <Check size={14} /> : <Plus size={14} />}{currentSaved ? t('removeCurrent') : t('bookmarkCurrent')}</button>
        </div>
      }
    >
      <div className="space-y-3 p-4 pb-3">
        <PanelSearch value={query} onChange={setQuery} placeholder={t('findBookmark')} />
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {folders.map((item) => (
            <button
              type="button"
              key={item}
              className="shrink-0 rounded-full border px-3 py-1.5 text-[9.5px] font-medium transition-colors"
              style={folder === item ? { color: 'var(--accent)', background: 'var(--accent-soft)', borderColor: 'rgba(var(--accent-rgb), .2)' } : { color: 'var(--muted)', borderColor: 'var(--border)' }}
              onClick={() => setFolder(item)}
            >{folderLabel(item)}</button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={query ? SearchX : Bookmark} title={query ? t('noBookmarksFound') : t('saveSomethingWonderful')} description={query ? t('bookmarkSearchHint') : t('bookmarksEmptyDescription')} />
      ) : (
        <div className="space-y-2 px-4 pb-5">
          {filtered.map((bookmark) => (
            <div key={bookmark.id} className="group flex items-center gap-2 rounded-xl border p-2.5 transition-colors hover:bg-[var(--surface-soft)]" style={{ borderColor: 'var(--border)' }}>
              <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-start" onClick={() => onOpen(bookmark.url)}>
                <Favicon url={bookmark.url} size={17} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-medium" style={{ color: 'var(--text)' }}>{localizedSampleTitle(bookmark.title, t)}</span>
                  <span className="mt-1 block truncate text-[9px]" style={{ color: 'var(--muted)' }}>{domainFromUrl(bookmark.url)}</span>
                </span>
              </button>
              <span className="hidden rounded-md px-2 py-1 text-[8px] sm:block" style={{ color: 'var(--muted)', background: 'var(--surface-soft)' }}>{folderLabel(bookmark.folder)}</span>
              <IconButton label={t('removeFavorite', { title: localizedSampleTitle(bookmark.title, t) })} className="!h-7 !w-7 opacity-0 group-hover:opacity-100" onClick={() => onRemove(bookmark.id)}><Trash2 size={12} /></IconButton>
            </div>
          ))}
        </div>
      )}
    </SidePanel>
  );
}

export function DownloadsPanel({
  downloads,
  onClose,
  onClear,
}: {
  downloads: DownloadItem[];
  onClose: () => void;
  onClear: () => void;
}) {
  const { t } = useI18n();
  return (
    <SidePanel
      title={t('downloads')}
      subtitle={downloads.length ? t('filesSession', { count: downloads.length }) : t('yourFilesClose')}
      icon={Download}
      onClose={onClose}
      footer={downloads.length ? <button type="button" className="secondary-button w-full" onClick={onClear}><Trash2 size={13} /> {t('clearDownloadList')}</button> : undefined}
    >
      {downloads.length === 0 ? (
        <EmptyState icon={FileDown} title={t('noDownloadsYet')} description={t('downloadsEmptyDescription')} />
      ) : (
        <div className="space-y-2 p-4">
          {downloads.map((download) => (
            <div key={download.id} className="rounded-xl border p-3.5" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ color: download.status === 'failed' ? '#c35d56' : 'var(--accent)', background: download.status === 'failed' ? 'rgba(195,93,86,.08)' : 'var(--accent-soft)' }}>
                  {download.status === 'complete' ? <Check size={18} /> : <FileDown size={18} className={download.status === 'in-progress' ? 'animate-pulse' : ''} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-medium" style={{ color: 'var(--text)' }}>{download.filename}</p>
                  <p className="mt-1 truncate text-[9px]" style={{ color: 'var(--muted)' }}>{domainFromUrl(download.url)}</p>
                </div>
                <span className="text-[9px] capitalize" style={{ color: download.status === 'failed' ? '#c35d56' : 'var(--muted)' }}>{download.status === 'in-progress' ? t('downloading') : download.status === 'complete' ? t('complete') : t('failed')}</span>
              </div>
              {download.status === 'in-progress' && <div className="skeleton mt-3 h-1 overflow-hidden rounded-full"><div className="h-full w-1/2 rounded-full" style={{ background: 'var(--accent)' }} /></div>}
              {download.path && <p className="mt-3 truncate rounded-lg px-2.5 py-2 text-[8.5px]" style={{ color: 'var(--muted)', background: 'var(--surface-soft)' }} title={download.path}>{download.path}</p>}
            </div>
          ))}
        </div>
      )}
    </SidePanel>
  );
}

function PrivacyRow({ title, description, checked, onChange }: { title: string; description: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center gap-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] font-medium" style={{ color: 'var(--text)' }}>{title}</p>
        <p className="mt-1 text-[9.5px] leading-4" style={{ color: 'var(--muted)' }}>{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

export function PrivacyPanel({
  settings,
  historyCount,
  onSettingsChange,
  onClose,
  onNewPrivateTab,
  onClearData,
}: {
  settings: Settings;
  historyCount: number;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onClose: () => void;
  onNewPrivateTab: () => void;
  onClearData: () => void;
}) {
  const { t } = useI18n();
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <SidePanel title={t('privacySecurity')} subtitle={t('privacySubtitle')} icon={ShieldCheck} onClose={onClose}>
      <div className="p-4">
        <section className="relative overflow-hidden rounded-2xl border p-5" style={{ background: 'var(--accent-soft)', borderColor: 'rgba(var(--accent-rgb), .14)' }}>
          <div className="orbit -right-10 -top-16 h-36 w-36 opacity-10" style={{ borderColor: 'var(--accent)' }} />
          <ShieldCheck size={25} strokeWidth={1.5} style={{ color: 'var(--accent)' }} />
          <h3 className="mt-4 font-serif text-[25px] leading-tight" style={{ color: 'var(--text)' }}>{t('yourBrowser')}<br /><em style={{ color: 'var(--accent)' }}>{t('yourBoundaries')}</em></h3>
          <p className="mt-3 text-[10px] leading-[1.7]" style={{ color: 'var(--text-soft)' }}>{t('privacyHeroDescription')}</p>
        </section>

        <section className="mt-5">
          <h3 className="px-1 text-[9px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>{t('browsingPreferences')}</h3>
          <div className="mt-2 divide-y rounded-xl border px-4" style={{ borderColor: 'var(--border)' }}>
            <PrivacyRow title={t('saveBrowsingHistory')} description={t('saveHistoryDescription')} checked={settings.saveHistory} onChange={(value) => onSettingsChange({ saveHistory: value })} />
            <PrivacyRow title={t('privateTabsDefault')} description={t('privateTabsDefaultDescription')} checked={settings.privateByDefault} onChange={(value) => onSettingsChange({ privateByDefault: value })} />
            <PrivacyRow title={t('alwaysHttps')} description={t('alwaysHttpsDescription')} checked={settings.httpsOnly} onChange={(value) => onSettingsChange({ httpsOnly: value })} />
          </div>
        </section>

        <section className="mt-5">
          <h3 className="px-1 text-[9px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>{t('yourData')}</h3>
          <div className="mt-2 rounded-xl border p-4" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between text-[10.5px]"><span style={{ color: 'var(--text-soft)' }}>{t('localHistoryEntries')}</span><span className="font-semibold" style={{ color: 'var(--text)' }}>{historyCount}</span></div>
            <p className="mt-2 text-[9px] leading-4" style={{ color: 'var(--muted)' }}>{t('clearDataDescription')}</p>
            <button
              type="button"
              className={cx('mt-4 w-full', confirmClear ? 'danger-button' : 'secondary-button')}
              onClick={() => {
                if (confirmClear) {
                  onClearData();
                  setConfirmClear(false);
                } else setConfirmClear(true);
              }}
              onBlur={() => setConfirmClear(false)}
            ><Trash2 size={13} /> {confirmClear ? t('confirmClear') : t('clearHistorySiteData')}</button>
          </div>
        </section>

        <button type="button" className="secondary-button mt-5 w-full" onClick={onNewPrivateTab}><LockKeyhole size={14} /> {t('openPrivateTab')}</button>
        <p className="mx-auto mt-5 max-w-[300px] text-center text-[9px] leading-4" style={{ color: 'var(--faint)' }}>{t('privacyFooter')}</p>
      </div>
    </SidePanel>
  );
}
