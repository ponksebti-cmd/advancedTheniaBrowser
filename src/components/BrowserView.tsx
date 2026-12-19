import { useState } from 'react';
import { ExternalLink, Globe2, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import type { Tab } from '../types';
import { domainFromUrl, isTauri } from '../lib/browser';
import { useI18n } from '../i18n';

export default function BrowserView({
  tab,
  onLoad,
}: {
  tab: Tab;
  onLoad: () => void;
}) {
  const { t } = useI18n();
  const [showPreviewNote, setShowPreviewNote] = useState(true);

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: 'var(--panel)' }}>
      {tab.loading && <div className="loading-track" />}

      {isTauri ? (
        <div className="native-view-placeholder">
          <div className="flex max-w-sm flex-col items-center px-6 text-center">
            <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
              {tab.loading ? <LoaderCircle size={25} className="animate-spin" style={{ color: 'var(--accent)' }} /> : <Globe2 size={25} style={{ color: 'var(--accent)' }} />}
              <span className="absolute -bottom-1 end-1 flex h-5 w-5 items-center justify-center rounded-full border-2" style={{ background: 'var(--panel)', borderColor: 'var(--panel)', color: 'var(--success)' }}><ShieldCheck size={11} /></span>
            </div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{tab.loading ? t('openingPage') : t('nativeWebviewReady')}</p>
            <p className="mt-2 break-all text-[11px] leading-5" style={{ color: 'var(--muted)' }} dir="ltr">{tab.url}</p>
            <p className="mt-4 text-[9px] uppercase tracking-[0.12em]" style={{ color: 'var(--faint)' }}>{t('renderedByTauri')}</p>
          </div>
        </div>
      ) : (
        <iframe
          key={`${tab.id}-${tab.reloadToken}`}
          src={tab.url}
          title={tab.title}
          className="web-frame transition-opacity"
          style={{ opacity: tab.loading ? 0.72 : 1 }}
          onLoad={onLoad}
          allow="clipboard-read; clipboard-write; fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}

      {tab.loading && !isTauri && (
        <div className="pointer-events-none absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] shadow-sm backdrop-blur-lg" style={{ color: 'var(--text-soft)', background: 'color-mix(in srgb, var(--surface) 88%, transparent)', borderColor: 'var(--border)' }}>
          <LoaderCircle size={12} className="animate-spin" style={{ color: 'var(--accent)' }} /> {t('loadingDomain', { domain: domainFromUrl(tab.url) })}
        </div>
      )}

      {!isTauri && showPreviewNote && !tab.loading && (
        <div className="absolute bottom-3 left-1/2 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-2 rounded-full border py-1.5 ps-3 pe-1.5 text-[9px] shadow-lg backdrop-blur-xl" style={{ color: 'var(--text-soft)', background: 'color-mix(in srgb, var(--surface) 90%, transparent)', borderColor: 'var(--border-strong)' }}>
          <Globe2 size={11} style={{ color: 'var(--muted)' }} />
          <span className="truncate">{t('webPreviewNote')}</span>
          <button
            type="button"
            className="rounded-full p-1.5 transition-colors hover:bg-[var(--surface-hover)]"
            title={t('openInBrowserTab')}
            aria-label={t('openInBrowserTab')}
            onClick={() => window.open(tab.url, '_blank', 'noopener,noreferrer')}
          >
            <ExternalLink size={11} />
          </button>
          <button
            type="button"
            className="rounded-full p-1.5 transition-colors hover:bg-[var(--surface-hover)]"
            title={t('dismiss')}
            aria-label={t('dismiss')}
            onClick={() => setShowPreviewNote(false)}
          >
            <X size={11} />
          </button>
        </div>
      )}
    </div>
  );
}
