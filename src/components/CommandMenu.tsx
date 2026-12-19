import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  CornerDownLeft,
  Download,
  History,
  LockKeyhole,
  MoonStar,
  PanelLeftClose,
  Plus,
  Search,
  SearchX,
  Settings2,
  Sun,
} from 'lucide-react';
import type { Bookmark as BookmarkType, HistoryEntry, PanelName } from '../types';
import { cx, domainFromUrl } from '../lib/browser';
import { useI18n } from '../i18n';
import { localizedSampleTitle } from '../data';
import { Favicon } from './ui';

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  group: string;
  icon: ReactNode;
  shortcut?: string;
  keywords: string;
  action: () => void;
}

interface CommandMenuProps {
  darkMode: boolean;
  bookmarks: BookmarkType[];
  history: HistoryEntry[];
  onClose: () => void;
  onNewTab: () => void;
  onNewPrivateTab: () => void;
  onOpenPanel: (panel: PanelName) => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  onToggleFocus: () => void;
  onToggleTheme: () => void;
  onNavigate: (url: string) => void;
}

export default function CommandMenu({
  darkMode,
  bookmarks,
  history,
  onClose,
  onNewTab,
  onNewPrivateTab,
  onOpenPanel,
  onOpenSettings,
  onToggleSidebar,
  onToggleFocus,
  onToggleTheme,
  onNavigate,
}: CommandMenuProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const modifier = /Mac/i.test(navigator.userAgent) ? '⌘' : 'Ctrl';

  const items = useMemo<CommandItem[]>(() => {
    const actions: CommandItem[] = [
      { id: 'new-tab', title: t('openNewTab'), subtitle: t('openNewTabDescription'), group: t('quickActionsGroup'), icon: <Plus size={16} />, shortcut: `${modifier} T`, keywords: 'new create tab', action: onNewTab },
      { id: 'private-tab', title: t('newPrivateTab'), subtitle: t('privateTabCommandDescription'), group: t('quickActionsGroup'), icon: <LockKeyhole size={16} />, keywords: 'incognito private new tab', action: onNewPrivateTab },
      { id: 'sidebar', title: t('toggleSidebar'), subtitle: t('toggleSidebarDescription'), group: t('quickActionsGroup'), icon: <PanelLeftClose size={16} />, keywords: 'collapse expand vertical tabs', action: onToggleSidebar },
      { id: 'focus', title: t('toggleFocusMode'), subtitle: t('focusModeDescription'), group: t('quickActionsGroup'), icon: <MoonStar size={16} />, keywords: 'distraction free zen minimal', action: onToggleFocus },
      { id: 'theme', title: darkMode ? t('useLightAppearance') : t('useDarkAppearance'), subtitle: t('themeDescription'), group: t('quickActionsGroup'), icon: darkMode ? <Sun size={16} /> : <MoonStar size={16} />, keywords: 'theme dark light color', action: onToggleTheme },
      { id: 'bookmarks', title: t('openBookmarks'), subtitle: t('bookmarksDescription'), group: t('quickActionsGroup'), icon: <Bookmark size={16} />, shortcut: `${modifier} ⇧ B`, keywords: 'saved favorites library', action: () => onOpenPanel('bookmarks') },
      { id: 'history', title: t('openHistory'), subtitle: t('historyDescription'), group: t('quickActionsGroup'), icon: <History size={16} />, shortcut: `${modifier} H`, keywords: 'recent past library', action: () => onOpenPanel('history') },
      { id: 'downloads', title: t('openDownloads'), subtitle: t('downloadsDescription'), group: t('quickActionsGroup'), icon: <Download size={16} />, keywords: 'files library', action: () => onOpenPanel('downloads') },
      { id: 'settings', title: t('openSettings'), subtitle: t('settingsDescription'), group: t('quickActionsGroup'), icon: <Settings2 size={16} />, shortcut: `${modifier} ,`, keywords: 'preferences appearance privacy', action: onOpenSettings },
    ];
    const saved = bookmarks.slice(0, 5).map<CommandItem>((bookmark) => ({
      id: `bookmark-${bookmark.id}`,
      title: localizedSampleTitle(bookmark.title, t),
      subtitle: domainFromUrl(bookmark.url),
      group: t('jumpToBookmark'),
      icon: <Favicon url={bookmark.url} size={14} boxed={false} />,
      keywords: `bookmark ${bookmark.folder} ${bookmark.url}`,
      action: () => onNavigate(bookmark.url),
    }));
    const recent = history.slice(0, 5).map<CommandItem>((entry) => ({
      id: `history-${entry.id}`,
      title: localizedSampleTitle(entry.title, t),
      subtitle: domainFromUrl(entry.url),
      group: t('recentPagesGroup'),
      icon: <Favicon url={entry.url} size={14} boxed={false} />,
      keywords: `history recent ${entry.url}`,
      action: () => onNavigate(entry.url),
    }));
    return [...actions, ...saved, ...recent];
  }, [bookmarks, history, darkMode, modifier, t, onNewTab, onNewPrivateTab, onOpenPanel, onOpenSettings, onToggleSidebar, onToggleFocus, onToggleTheme, onNavigate]);

  const filtered = items.filter((item) => `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase().includes(query.toLowerCase()));
  const groups = filtered.reduce<Record<string, CommandItem[]>>((result, item) => {
    result[item.group] = [...(result[item.group] || []), item];
    return result;
  }, {});

  useEffect(() => {
    inputRef.current?.focus();
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  useEffect(() => setSelected(0), [query]);
  useEffect(() => {
    if (selected >= filtered.length) setSelected(Math.max(0, filtered.length - 1));
    document.getElementById(`command-${selected}`)?.scrollIntoView({ block: 'nearest' });
  }, [selected, filtered.length]);

  const runItem = (item: CommandItem) => {
    item.action();
    onClose();
  };

  let renderedIndex = -1;

  return (
    <div className="modal-backdrop !items-start !bg-[rgba(32,29,25,.2)] !p-4 !pt-[10vh]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card max-w-[610px] !overflow-visible" role="dialog" aria-modal="true" aria-label={t('quickActions')}>
        <div className="flex h-[62px] shrink-0 items-center gap-3 border-b px-5" style={{ borderColor: 'var(--border)' }}>
          <Search size={19} style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setSelected((value) => Math.min(filtered.length - 1, value + 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setSelected((value) => Math.max(0, value - 1));
              } else if (event.key === 'Enter' && filtered[selected]) {
                event.preventDefault();
                runItem(filtered[selected]);
              }
            }}
            className="command-input h-full min-w-0 flex-1 border-0 bg-transparent text-[13px]"
            style={{ color: 'var(--text)' }}
            placeholder={t('commandPlaceholder')}
            aria-label={t('quickActions')}
          />
          <span className="kbd" dir="ltr">esc</span>
        </div>

        <div className="max-h-[min(480px,65vh)] min-h-[180px] overflow-y-auto rounded-b-[20px] p-2">
          {filtered.length === 0 ? (
            <div className="flex min-h-[190px] flex-col items-center justify-center text-center">
              <SearchX size={24} style={{ color: 'var(--faint)' }} />
              <p className="mt-3 text-[12px] font-medium">{t('noResults', { query })}</p>
              <p className="mt-1 text-[10px]" style={{ color: 'var(--muted)' }}>{t('commandNoResultsHint')}</p>
            </div>
          ) : Object.entries(groups).map(([group, groupItems]) => (
            <div key={group} className="mb-2 last:mb-0">
              <p className="px-3 pb-1.5 pt-2 text-[8.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>{group}</p>
              {groupItems.map((item) => {
                renderedIndex += 1;
                const index = renderedIndex;
                const active = index === selected;
                return (
                  <button
                    type="button"
                    id={`command-${index}`}
                    key={item.id}
                    className={cx('flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-3 py-2 text-start transition-colors', active && 'bg-[var(--accent-soft)]')}
                    onMouseEnter={() => setSelected(index)}
                    onClick={() => runItem(item)}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border" style={{ color: active ? 'var(--accent)' : 'var(--muted)', background: active ? 'color-mix(in srgb, var(--surface) 65%, transparent)' : 'var(--surface-soft)', borderColor: 'var(--border)' }}>{item.icon}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[11.5px] font-medium" style={{ color: 'var(--text)' }}>{item.title}</span><span className="mt-0.5 block truncate text-[9px]" style={{ color: 'var(--muted)' }}>{item.subtitle}</span></span>
                    {item.shortcut && <span className="text-[9px]" style={{ color: 'var(--faint)' }} dir="ltr">{item.shortcut}</span>}
                    {active && <CornerDownLeft size={12} style={{ color: 'var(--accent)' }} />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <footer className="command-footer flex h-10 shrink-0 items-center gap-4 rounded-b-[20px] border-t px-4 text-[8.5px]" style={{ color: 'var(--muted)', borderColor: 'var(--border)', background: 'var(--surface-soft)' }}>
          <span className="flex items-center gap-1"><ArrowUp size={10} /><ArrowDown size={10} /> {t('toNavigate')}</span>
          <span className="flex items-center gap-1"><CornerDownLeft size={10} /> {t('toSelect')}</span>
          <span className="command-footer-brand optional-toolbar ms-auto uppercase tracking-[0.12em]" style={{ color: 'var(--faint)' }}>{t('theniaQuickActions')}</span>
        </footer>
      </section>
    </div>
  );
}
