import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Languages, ShieldCheck, X } from 'lucide-react';
import { languageOptions, useI18n, type Language } from '../i18n';
import { cx } from '../lib/browser';
import { IconButton, Modal } from './ui';

export default function TranslationDialog({
  currentUrl,
  initialTarget,
  onClose,
  onTranslate,
}: {
  currentUrl: string;
  initialTarget: Language;
  onClose: () => void;
  onTranslate: (target: Language) => void;
}) {
  const { t } = useI18n();
  const [target, setTarget] = useState<Language>(initialTarget);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onTranslate(target);
  };

  return (
    <Modal onClose={onClose} label={t('translatePage')} className="max-w-[460px]">
      <form onSubmit={submit}>
        <header className="flex items-center gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--border)' }}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ color: 'var(--accent)', background: 'var(--accent-soft)' }}><Languages size={18} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[14px] font-semibold">{t('translatePage')}</h2>
            <p className="mt-0.5 text-[10px]" style={{ color: 'var(--muted)' }}>{t('translatePageDescription')}</p>
          </div>
          <IconButton label={t('close')} onClick={onClose}><X size={16} /></IconButton>
        </header>
        <div className="space-y-5 p-5">
          <div>
            <p className="mb-2 text-[10px] font-medium" style={{ color: 'var(--text-soft)' }}>{t('currentPage')}</p>
            <p className="max-h-16 overflow-y-auto break-all rounded-lg px-3 py-2 text-[10px] leading-4" style={{ color: 'var(--muted)', background: 'var(--surface-soft)' }} dir="ltr">{currentUrl}</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-[10px] font-medium" style={{ color: 'var(--text-soft)' }}>{t('translationTarget')}</legend>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('translationTarget')}>
              {languageOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  lang={option.id}
                  dir={option.dir}
                  role="radio"
                  aria-checked={target === option.id}
                  className={cx('rounded-xl border px-2 py-3 text-center transition-colors', target === option.id && 'border-[var(--accent)]')}
                  style={{ color: target === option.id ? 'var(--accent)' : 'var(--text-soft)', background: target === option.id ? 'var(--accent-soft)' : 'var(--surface)', borderColor: target === option.id ? 'var(--accent)' : 'var(--border)' }}
                  onClick={() => setTarget(option.id)}
                >
                  <span className="block text-[12px] font-semibold">{option.shortLabel}</span>
                  <span className="mt-1 block truncate text-[9px]">{option.label}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[9px]" style={{ color: 'var(--muted)' }}>{t('translationSource')}</p>
          </fieldset>
          <div className="flex gap-2.5 rounded-xl px-3 py-3 text-[10px] leading-5" style={{ color: 'var(--text-soft)', background: 'var(--surface-soft)' }}>
            <ShieldCheck size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} />
            <p>{t('translationPrivacy')}</p>
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t px-5 py-4" style={{ borderColor: 'var(--border)' }}>
          <button type="button" className="secondary-button" onClick={onClose}>{t('cancel')}</button>
          <button type="submit" className="primary-button">{t('openTranslatedPage')}<ArrowUpRight size={13} /></button>
        </footer>
      </form>
    </Modal>
  );
}
