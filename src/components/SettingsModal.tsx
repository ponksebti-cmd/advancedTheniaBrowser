import { useState, type FormEvent, type ReactNode } from 'react';
import {
  Check,
  ChevronRight,
  Keyboard,
  Monitor,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { Accent, Favorite, Settings, SettingsTab, Theme } from '../types';
import { cx } from '../lib/browser';
import { languageOptions, useI18n, type TranslationKey } from '../i18n';
import { BrandIcon, Favicon, IconButton, LogoMark, Modal, Toggle, tileStyle } from './ui';

interface SettingsModalProps {
  initialTab: SettingsTab;
  settings: Settings;
  favorites: Favorite[];
  onClose: () => void;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onTabChange?: (tab: SettingsTab) => void;
  onAddFavorite: () => void;
  onRemoveFavorite: (id: string) => void;
  onClearData: () => void;
  onResetSettings: () => void;
}

const navigation: Array<{ id: SettingsTab; labelKey: TranslationKey; descriptionKey: TranslationKey; icon: typeof Settings2 }> = [
  { id: 'general', labelKey: 'general', descriptionKey: 'searchAndStartup', icon: Settings2 },
  { id: 'appearance', labelKey: 'appearance', descriptionKey: 'makeItYours', icon: Palette },
  { id: 'privacy', labelKey: 'privacy', descriptionKey: 'yourDataYourRules', icon: ShieldCheck },
  { id: 'shortcuts', labelKey: 'shortcuts', descriptionKey: 'moveFaster', icon: Keyboard },
];

function SettingsSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="mb-7">
      <h3 className="text-[12px] font-semibold tracking-[-0.01em]" style={{ color: 'var(--text)' }}>{title}</h3>
      {description && <p className="mt-1 text-[10px] leading-4" style={{ color: 'var(--muted)' }}>{description}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function SettingsRow({ title, description, control }: { title: string; description: string; control: ReactNode }) {
  return (
    <div className="settings-row flex min-h-[62px] items-center gap-5 border-b px-1 py-3 last:border-0" style={{ borderColor: 'var(--border)' }}>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium" style={{ color: 'var(--text-soft)' }}>{title}</p>
        <p className="mt-1 text-[9.5px] leading-4" style={{ color: 'var(--muted)' }}>{description}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

function ThemePreview({ theme, selected, onClick }: { theme: Theme; selected: boolean; onClick: () => void }) {
  const { t } = useI18n();
  const Icon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;
  return (
    <button
      type="button"
      className="relative rounded-xl border p-2.5 text-start transition-all hover:-translate-y-0.5"
      style={{ borderColor: selected ? 'var(--accent)' : 'var(--border-strong)', background: selected ? 'var(--accent-soft)' : 'var(--surface)' }}
      onClick={onClick}
      aria-pressed={selected}
    >
      {selected && <span className="absolute end-2 top-2 z-10 flex h-4 w-4 items-center justify-center rounded-full text-white" style={{ background: 'var(--accent)' }}><Check size={10} strokeWidth={3} /></span>}
      <div className={cx('flex h-14 overflow-hidden rounded-lg border', theme === 'dark' ? 'bg-[#1c1b19]' : theme === 'system' ? 'bg-gradient-to-r from-[#f5f2ec] from-50% to-[#1c1b19] to-50%' : 'bg-[#f5f2ec]')} style={{ borderColor: 'var(--border)' }}>
        <div className={cx('w-1/4 border-e', theme === 'dark' ? 'border-white/10 bg-[#262421]' : 'border-black/5 bg-[#e9e5dd]')} />
        <div className="flex-1 space-y-1.5 p-2">
          <div className={cx('h-1.5 w-2/3 rounded-full', theme === 'dark' ? 'bg-white/20' : 'bg-black/15')} />
          <div className={cx('h-4 rounded-md border', theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-black/5 bg-white/70')} />
          <div className="flex gap-1"><div className={cx('h-3 flex-1 rounded', theme === 'dark' ? 'bg-white/10' : 'bg-black/5')} /><div className="h-3 flex-1 rounded bg-[#8268e8]/50" /></div>
        </div>
      </div>
      <span className="mt-2 flex items-center gap-1.5 px-1 text-[10px] font-medium capitalize" style={{ color: 'var(--text-soft)' }}><Icon size={11} />{t(theme)}</span>
    </button>
  );
}

const accents: Array<{ id: Accent; nameKey: TranslationKey; color: string }> = [
  { id: 'iris', nameKey: 'accentIris', color: '#8268e8' },
  { id: 'sage', nameKey: 'accentSage', color: '#668f7d' },
  { id: 'apricot', nameKey: 'accentApricot', color: '#d77d55' },
  { id: 'rose', nameKey: 'accentRose', color: '#c66f8b' },
];

export default function SettingsModal({
  initialTab,
  settings,
  favorites,
  onClose,
  onSettingsChange,
  onTabChange,
  onAddFavorite,
  onRemoveFavorite,
  onClearData,
  onResetSettings,
}: SettingsModalProps) {
  const { t, language, setLanguage } = useI18n();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [confirmClear, setConfirmClear] = useState(false);
  const modifier = typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent) ? '⌘' : 'Ctrl';
  const selectTab = (id: SettingsTab) => {
    setTab(id);
    onTabChange?.(id);
  };

  const shortcuts = [
    [t('newTab'), `${modifier} T`],
    [t('closeCurrentTab'), `${modifier} W`],
    [t('focusAddressBar'), `${modifier} L`],
    [t('quickActions'), `${modifier} K`],
    [t('bookmarks'), `${modifier} ⇧ B`],
    [t('history'), `${modifier} H`],
    [t('settings'), `${modifier} ,`],
    [t('closePanelOrMenu'), 'Esc'],
  ];

  return (
    <Modal onClose={onClose} label={t('settings')} className="settings-modal h-[min(640px,calc(100dvh-56px))] max-w-[800px]">
      <header className="flex h-[68px] shrink-0 items-center border-b px-6" style={{ borderColor: 'var(--border)' }}>
        <div className="flex-1">
          <h2 className="text-[16px] font-semibold tracking-[-0.025em]">{t('settings')}</h2>
          <p className="mt-0.5 text-[9.5px]" style={{ color: 'var(--muted)' }}>{t('settingsSubtitle')}</p>
        </div>
        <IconButton label={t('closeSettings')} onClick={onClose}><X size={17} /></IconButton>
      </header>
      <div className="settings-layout flex min-h-0 flex-1">
        <nav className="settings-nav flex w-[190px] shrink-0 flex-col border-e p-3" style={{ borderColor: 'var(--border)', background: 'var(--sidebar)' }} aria-label={t('settings')}>
          <div className="settings-profile mb-4 flex items-center gap-2.5 rounded-xl border p-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
            <LogoMark size={29} />
            <div className="min-w-0"><p className="truncate text-[10.5px] font-semibold">{t('localProfile')}</p><p className="mt-0.5 text-[8.5px]" style={{ color: 'var(--muted)' }}>{t('onThisDevice')}</p></div>
          </div>
          <div className="settings-nav-list space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const selected = tab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  className="settings-nav-item flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2.5 text-start transition-colors"
                  style={selected ? { color: 'var(--accent)', background: 'var(--accent-soft)' } : { color: 'var(--muted)' }}
                  onClick={() => selectTab(item.id)}
                  aria-current={selected ? 'page' : undefined}
                >
                  <Icon size={15} strokeWidth={1.8} />
                  <span className="min-w-0 flex-1"><span className="settings-nav-label block text-[10.5px] font-medium">{t(item.labelKey)}</span><span className="settings-nav-description mt-0.5 block truncate text-[8px] opacity-70">{t(item.descriptionKey)}</span></span>
                  {selected && <ChevronRight size={11} />}
                </button>
              );
            })}
          </div>
          <div className="settings-version mt-auto px-2 pt-5 text-[8px] uppercase tracking-[0.12em]" style={{ color: 'var(--faint)' }}>{t('versionLabel')}</div>
        </nav>

        <div className="settings-content min-w-0 flex-1 overflow-y-auto p-6">
          {tab === 'general' && (
            <div className="animate-fade-in">
              <div className="mb-6"><h3 className="font-serif text-[28px]">{t('essentials')}</h3><p className="mt-1 text-[10px]" style={{ color: 'var(--muted)' }}>{t('essentialsDescription')}</p></div>
              <SettingsSection title={t('language')} description={t('languageDescription')}>
                <div className="rounded-xl border px-4" style={{ borderColor: 'var(--border)' }}>
                  <SettingsRow title={t('language')} description={t('languageDescription')} control={
                    <select className="field !h-9 !w-[150px]" value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} aria-label={t('language')}>
                      {languageOptions.map((option) => <option key={option.id} value={option.id} lang={option.id} dir={option.dir}>{option.label}</option>)}
                    </select>
                  } />
                </div>
              </SettingsSection>
              <SettingsSection title={t('search')} description={t('searchSectionDescription')}>
                <div className="rounded-xl border px-4" style={{ borderColor: 'var(--border)' }}>
                  <SettingsRow title={t('defaultSearchEngine')} description={t('defaultSearchEngineDescription')} control={
                    <select className="field !h-9 !w-[150px]" value={settings.searchEngine} onChange={(event) => onSettingsChange({ searchEngine: event.target.value as Settings['searchEngine'] })} aria-label={t('defaultSearchEngine')}>
                      <option value="duckduckgo">DuckDuckGo</option><option value="google">Google</option><option value="bing">Bing</option><option value="brave">Brave Search</option>
                    </select>
                  } />
                  <SettingsRow title={t('engineSuggestions')} description={t('engineSuggestionsDescription')} control={<Toggle label={t('engineSuggestions')} checked={settings.engineSuggestions} onChange={(value) => onSettingsChange({ engineSuggestions: value })} />} />
                </div>
              </SettingsSection>
              <SettingsSection title={t('browsing')}>
                <div className="rounded-xl border px-4" style={{ borderColor: 'var(--border)' }}>
                  <SettingsRow title={t('privateTabsDefault')} description={t('privateTabsDefaultDescription')} control={<Toggle label={t('privateTabsDefault')} checked={settings.privateByDefault} onChange={(value) => onSettingsChange({ privateByDefault: value })} />} />
                  <SettingsRow title={t('alwaysHttps')} description={t('alwaysHttpsDescription')} control={<Toggle label={t('alwaysHttps')} checked={settings.httpsOnly} onChange={(value) => onSettingsChange({ httpsOnly: value })} />} />
                  <SettingsRow title={t('saveBrowsingHistory')} description={t('saveHistoryDescription')} control={<Toggle label={t('saveBrowsingHistory')} checked={settings.saveHistory} onChange={(value) => onSettingsChange({ saveHistory: value })} />} />
                </div>
              </SettingsSection>
              <SettingsSection title={t('restoreDefaultsSection')} description={t('restoreDefaultsDescription')}>
                <button type="button" className="secondary-button" onClick={onResetSettings}><RotateCcw size={13} /> {t('restoreDefaultSettings')}</button>
              </SettingsSection>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="animate-fade-in">
              <div className="mb-6"><h3 className="font-serif text-[28px]">{t('appearanceTitle')}</h3><p className="mt-1 text-[10px]" style={{ color: 'var(--muted)' }}>{t('appearanceDescription')}</p></div>
              <SettingsSection title={t('appearance')}>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['light', 'dark', 'system'] as Theme[]).map((theme) => <ThemePreview key={theme} theme={theme} selected={settings.theme === theme} onClick={() => onSettingsChange({ theme })} />)}
                </div>
              </SettingsSection>
              <SettingsSection title={t('accentColor')}>
                <div className="flex gap-3 rounded-xl border p-4" style={{ borderColor: 'var(--border)' }}>
                  {accents.map((accent) => (
                    <button type="button" key={accent.id} className="group flex flex-1 flex-col items-center gap-2" onClick={() => onSettingsChange({ accent: accent.id })} aria-pressed={settings.accent === accent.id} aria-label={t(accent.nameKey)}>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full text-white transition-transform group-hover:scale-110" style={{ background: accent.color, boxShadow: settings.accent === accent.id ? `0 0 0 3px var(--panel), 0 0 0 5px ${accent.color}` : 'none' }}>{settings.accent === accent.id && <Check size={14} strokeWidth={2.5} />}</span>
                      <span className="text-[9px]" style={{ color: settings.accent === accent.id ? 'var(--text)' : 'var(--muted)' }}>{t(accent.nameKey)}</span>
                    </button>
                  ))}
                </div>
              </SettingsSection>
              <SettingsSection title={t('startPage')} description={t('startPageDescription')}>
                <div className="rounded-xl border px-4" style={{ borderColor: 'var(--border)' }}>
                  <SettingsRow title={t('favoritePlaces')} description={t('favoritePlacesToggleDescription')} control={<Toggle label={t('favoritePlaces')} checked={settings.showFavorites} onChange={(value) => onSettingsChange({ showFavorites: value })} />} />
                  <SettingsRow title={t('recentPages')} description={t('recentPagesDescription')} control={<Toggle label={t('recentPages')} checked={settings.showRecent} onChange={(value) => onSettingsChange({ showRecent: value })} />} />
                  <SettingsRow title={t('inspiration')} description={t('inspirationCardDescription')} control={<Toggle label={t('inspiration')} checked={settings.showQuote} onChange={(value) => onSettingsChange({ showQuote: value })} />} />
                  <SettingsRow title={t('reduceMotion')} description={t('reduceMotionDescription')} control={<Toggle label={t('reduceMotion')} checked={settings.reduceMotion} onChange={(value) => onSettingsChange({ reduceMotion: value })} />} />
                </div>
              </SettingsSection>
              <SettingsSection title={t('favoritePlaces')} description={t('favoritesManageDescription')}>
                <div className="overflow-hidden rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                  {favorites.map((favorite) => (
                    <div key={favorite.id} className="flex items-center gap-3 border-b px-3 py-2.5 last:border-0" style={{ borderColor: 'var(--border)' }}>
                      <span className="brand-tile flex h-7 w-7 items-center justify-center rounded-lg" style={tileStyle(favorite.color, favorite.softColor)}><BrandIcon brand={favorite.brand} size={15} color={favorite.color} /></span>
                      <span className="min-w-0 flex-1 truncate text-[10.5px]" style={{ color: 'var(--text-soft)' }}>{favorite.title}</span>
                      <IconButton label={t('removeFavorite', { title: favorite.title })} className="!h-7 !w-7" onClick={() => onRemoveFavorite(favorite.id)}><X size={12} /></IconButton>
                    </div>
                  ))}
                </div>
                <button type="button" className="secondary-button mt-3" onClick={onAddFavorite}><Plus size={13} /> {t('addFavorite')}</button>
              </SettingsSection>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="animate-fade-in">
              <div className="mb-6"><h3 className="font-serif text-[28px]">{t('privacySettingsTitle')}</h3><p className="mt-1 text-[10px]" style={{ color: 'var(--muted)' }}>{t('privacySettingsDescription')}</p></div>
              <div className="mb-6 flex gap-3 rounded-xl border p-4" style={{ background: 'var(--accent-soft)', borderColor: 'rgba(var(--accent-rgb), .15)' }}>
                <ShieldCheck size={21} className="shrink-0" style={{ color: 'var(--accent)' }} />
                <div><p className="text-[11px] font-semibold">{t('localByDefault')}</p><p className="mt-1 text-[9.5px] leading-4" style={{ color: 'var(--text-soft)' }}>{t('localByDefaultDescription')}</p></div>
              </div>
              <SettingsSection title={t('dataAndBrowsing')}>
                <div className="rounded-xl border px-4" style={{ borderColor: 'var(--border)' }}>
                  <SettingsRow title={t('saveBrowsingHistory')} description={t('saveHistoryDescription')} control={<Toggle label={t('saveBrowsingHistory')} checked={settings.saveHistory} onChange={(value) => onSettingsChange({ saveHistory: value })} />} />
                  <SettingsRow title={t('privateTabsDefault')} description={t('privateTabsDefaultDescription')} control={<Toggle label={t('privateTabsDefault')} checked={settings.privateByDefault} onChange={(value) => onSettingsChange({ privateByDefault: value })} />} />
                  <SettingsRow title={t('alwaysHttps')} description={t('alwaysHttpsDescription')} control={<Toggle label={t('alwaysHttps')} checked={settings.httpsOnly} onChange={(value) => onSettingsChange({ httpsOnly: value })} />} />
                </div>
              </SettingsSection>
              <SettingsSection title={t('clearBrowsingData')} description={t('clearDataDescription')}>
                <button type="button" className="danger-button" onClick={() => { if (confirmClear) { onClearData(); setConfirmClear(false); } else setConfirmClear(true); }} onBlur={() => setConfirmClear(false)}><Trash2 size={13} />{confirmClear ? t('confirmClear') : t('clearHistorySiteData')}</button>
              </SettingsSection>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="animate-fade-in">
              <div className="mb-6"><h3 className="font-serif text-[28px]">{t('shortcutsTitle')}</h3><p className="mt-1 text-[10px]" style={{ color: 'var(--muted)' }}>{t('shortcutsDescription')}</p></div>
              <div className="overflow-hidden rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                {shortcuts.map(([label, keys], index) => (
                  <div key={label} className={cx('flex items-center justify-between gap-3 px-4 py-3.5', index !== shortcuts.length - 1 && 'border-b')} style={{ borderColor: 'var(--border)' }}>
                    <span className="text-[11px]" style={{ color: 'var(--text-soft)' }}>{label}</span><span className="kbd !h-7 shrink-0 !px-2.5 !text-[10px]" dir="ltr">{keys}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 flex items-center gap-2 text-[9px]" style={{ color: 'var(--muted)' }}><Keyboard size={13} /> {t('shortcutsFootnote')}</p>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function FavoriteDialog({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (title: string, url: string) => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !url.trim()) {
      setError(t('favoriteValidation'));
      return;
    }
    onSave(title.trim(), url.trim());
  };
  return (
    <Modal onClose={onClose} label={t('addFavorite')} className="max-w-[440px]">
      <header className="flex items-center gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--border)' }}>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ color: 'var(--accent)', background: 'var(--accent-soft)' }}><Star size={17} /></span>
        <div className="flex-1"><h2 className="text-[14px] font-semibold">{t('addFavorite')}</h2><p className="mt-0.5 text-[9px]" style={{ color: 'var(--muted)' }}>{t('favoriteDialogSubtitle')}</p></div>
        <IconButton label={t('close')} onClick={onClose}><X size={16} /></IconButton>
      </header>
      <form onSubmit={submit}>
        <div className="space-y-4 p-5">
          <label className="block text-[10px] font-medium" style={{ color: 'var(--text-soft)' }}>{t('name')}<input className="field mt-2" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('namePlaceholder')} autoFocus maxLength={60} /></label>
          <label className="block text-[10px] font-medium" style={{ color: 'var(--text-soft)' }}>{t('webAddress')}<input className="field mt-2" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="example.com" dir="ltr" autoCapitalize="none" spellCheck={false} /></label>
          {error && <p className="text-[10px]" style={{ color: '#c35d56' }}>{error}</p>}
          <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[9px]" style={{ color: 'var(--muted)', background: 'var(--surface-soft)' }}><Favicon url={url && url.includes('.') ? (url.startsWith('http') ? url : `https://${url}`) : 'thenia://newtab'} size={13} /> {t('iconChosen')}</div>
        </div>
        <footer className="flex justify-end gap-2 border-t px-5 py-4" style={{ borderColor: 'var(--border)' }}><button type="button" className="secondary-button" onClick={onClose}>{t('cancel')}</button><button type="submit" className="primary-button"><Plus size={13} /> {t('addFavorite')}</button></footer>
      </form>
    </Modal>
  );
}

export function AboutDialog({ onClose, onPrivacy }: { onClose: () => void; onPrivacy: () => void }) {
  const { t } = useI18n();
  return (
    <Modal onClose={onClose} label={t('aboutThenia')} className="max-w-[460px]">
      <div className="relative overflow-hidden px-8 pb-7 pt-9 text-center">
        <div className="orbit -left-20 -top-24 h-64 w-64 !border-[var(--accent)] opacity-10" />
        <div className="orbit -right-24 -top-20 h-72 w-72 !border-[var(--accent)] opacity-10" />
        <LogoMark size={62} className="relative mx-auto drop-shadow-lg" />
        <h2 className="relative mt-4 font-serif text-[38px] tracking-[-0.03em]">thenia</h2>
        <p className="relative mt-1 text-[9px] font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--accent)' }}>{t('versionBeta')}</p>
        <p className="relative mx-auto mt-5 max-w-[340px] text-[11px] leading-5" style={{ color: 'var(--muted)' }}>{t('aboutDescription')}</p>
        <div className="relative mt-5 flex flex-wrap justify-center gap-1.5">{['Rust', 'Tauri v2', 'React', 'Tailwind'].map((item) => <span key={item} className="rounded-full border px-2.5 py-1 text-[8.5px]" style={{ color: 'var(--text-soft)', borderColor: 'var(--border)' }}>{item}</span>)}</div>
      </div>
      <footer className="flex items-center justify-between border-t px-5 py-4" style={{ borderColor: 'var(--border)' }}><button type="button" className="secondary-button" onClick={onPrivacy}><ShieldCheck size={13} /> {t('privacyPromise')}</button><button type="button" className="primary-button" onClick={onClose}>{t('done')}</button></footer>
    </Modal>
  );
}
