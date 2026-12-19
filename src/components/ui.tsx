import { useEffect, useId, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Globe2,
  Maximize2,
  Minus,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  SiDuckduckgo,
  SiFigma,
  SiGithub,
  SiGoogle,
  SiLinear,
  SiNotion,
  SiReact,
  SiWikipedia,
  SiYoutube,
} from 'react-icons/si';
import type { IconType } from 'react-icons';
import { cx, domainFromUrl, isNewTab } from '../lib/browser';
import { useI18n } from '../i18n';

export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="7" y1="4" x2="34" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A894FF" />
          <stop offset="0.52" stopColor="#8268E8" />
          <stop offset="1" stopColor="#6247C7" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="12" fill={`url(#${id})`} />
      <rect x="1.5" y="1.5" width="37" height="37" rx="11.5" stroke="white" strokeOpacity="0.2" />
      <path
        d="M9 22.5C13.2 22.5 13.2 12 17.4 12C21.6 12 20.2 22.5 24.4 22.5C27.2 22.5 28.4 19.7 31 16.5"
        stroke="white"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="28.5" r="1.8" fill="#DCD4FF" />
      <circle cx="28" cy="27.5" r="1.25" fill="white" fillOpacity="0.72" />
    </svg>
  );
}

const brandIcons: Record<string, IconType> = {
  github: SiGithub,
  react: SiReact,
  figma: SiFigma,
  notion: SiNotion,
  youtube: SiYoutube,
  wikipedia: SiWikipedia,
  linear: SiLinear,
  duckduckgo: SiDuckduckgo,
  google: SiGoogle,
};

export function tileStyle(color: string, softColor: string) {
  return {
    '--tile-color': color,
    '--tile-soft-color': softColor,
  } as CSSProperties;
}

export const brandColors: Record<string, { color: string; softColor: string }> = {
  github: { color: '#24292f', softColor: '#efefed' },
  react: { color: '#149eca', softColor: '#e7f6fa' },
  figma: { color: '#f24e1e', softColor: '#fff0eb' },
  notion: { color: '#37352f', softColor: '#f0efec' },
  youtube: { color: '#f40030', softColor: '#fff0f2' },
  wikipedia: { color: '#5d5d5d', softColor: '#f0f0ed' },
  linear: { color: '#5e6ad2', softColor: '#ededff' },
  duckduckgo: { color: '#de5833', softColor: '#fff0e9' },
  google: { color: '#4285f4', softColor: '#edf3ff' },
};

export function brandForUrl(url: string) {
  const domain = domainFromUrl(url);
  if (domain.includes('github')) return 'github';
  if (domain.includes('react.dev')) return 'react';
  if (domain.includes('figma')) return 'figma';
  if (domain.includes('notion')) return 'notion';
  if (domain.includes('youtube') || domain.includes('youtu.be')) return 'youtube';
  if (domain.includes('wikipedia')) return 'wikipedia';
  if (domain.includes('linear')) return 'linear';
  if (domain.includes('duckduckgo')) return 'duckduckgo';
  if (domain.includes('google')) return 'google';
  return 'web';
}

export function BrandIcon({
  brand,
  size = 22,
  color,
}: {
  brand: string;
  size?: number;
  color?: string;
}) {
  const Icon = brandIcons[brand];
  if (Icon) return <Icon size={size} color={color} aria-hidden="true" />;
  return <Globe2 size={size} color={color} strokeWidth={1.7} aria-hidden="true" />;
}

export function Favicon({
  url,
  brand,
  size = 18,
  boxed = true,
  className,
}: {
  url: string;
  brand?: string;
  size?: number;
  boxed?: boolean;
  className?: string;
}) {
  if (isNewTab(url) && !brand) {
    return <LogoMark size={boxed ? size + 7 : size} className={className} />;
  }
  const resolvedBrand = brand || brandForUrl(url);
  const meta = brandColors[resolvedBrand] || { color: 'var(--accent)', softColor: 'var(--accent-soft)' };
  const icon = <BrandIcon brand={resolvedBrand} size={size} color={meta.color} />;
  if (!boxed) return <span className={cx('brand-glyph inline-flex', className)} style={tileStyle(meta.color, meta.softColor)}>{icon}</span>;
  return (
    <span
      className={cx('brand-tile inline-flex shrink-0 items-center justify-center rounded-[7px]', className)}
      style={{
        width: size + 8,
        height: size + 8,
        ...tileStyle(meta.color, meta.softColor),
      }}
    >
      {icon}
    </span>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  bordered?: boolean;
  children: ReactNode;
}

export function IconButton({
  label,
  active,
  bordered,
  className,
  children,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      title={label}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      className={cx('icon-button', active && 'is-active', bordered && 'bordered', className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cx('toggle', checked && 'is-on')}
      onClick={() => onChange(!checked)}
    />
  );
}

export function Modal({
  children,
  onClose,
  className,
  label,
}: {
  children: ReactNode;
  onClose: () => void;
  className?: string;
  label: string;
}) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section role="dialog" aria-modal="true" aria-label={label} className={cx('modal-card', className)}>
        {children}
      </section>
    </div>
  );
}

export function SidePanel({
  title,
  subtitle,
  icon: Icon,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useI18n();
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <>
      <div className="panel-backdrop" onClick={onClose} />
      <aside className="side-panel" role="dialog" aria-modal="true" aria-label={title}>
        <header className="flex items-center gap-3 border-b px-5 py-5" style={{ borderColor: 'var(--border)' }}>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ color: 'var(--accent)', background: 'var(--accent-soft)' }}>
            <Icon size={19} strokeWidth={1.8} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold tracking-[-0.02em]">{title}</h2>
            {subtitle && <p className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--muted)' }}>{subtitle}</p>}
          </div>
          <IconButton label={t('closePanel')} onClick={onClose}><X size={17} /></IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <footer className="border-t p-4" style={{ borderColor: 'var(--border)' }}>{footer}</footer>}
      </aside>
    </>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-8 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ color: 'var(--muted)', background: 'var(--surface-soft)', border: '1px solid var(--border)' }}>
        <Icon size={23} strokeWidth={1.5} />
      </div>
      <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{title}</h3>
      <p className="mt-2 max-w-[270px] text-xs leading-5" style={{ color: 'var(--muted)' }}>{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function WindowControls({ onAction }: { onAction: (action: 'close' | 'minimize' | 'maximize') => void }) {
  const { t } = useI18n();
  return (
    <div className="traffic-group flex items-center gap-2" aria-label={t('windowControls')}>
      <button className="traffic-light traffic-close" title={t('close')} aria-label={t('close')} onClick={() => onAction('close')}>
        <X size={8} strokeWidth={2.5} />
      </button>
      <button className="traffic-light traffic-minimize" title={t('minimize')} aria-label={t('minimize')} onClick={() => onAction('minimize')}>
        <Minus size={8} strokeWidth={2.5} />
      </button>
      <button className="traffic-light traffic-maximize" title={t('maximize')} aria-label={t('maximize')} onClick={() => onAction('maximize')}>
        <Maximize2 size={7} strokeWidth={2.5} />
      </button>
    </div>
  );
}

export function TextLink({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium transition-opacity hover:opacity-70"
      style={{ color: 'var(--accent)' }}
    >
      {children}<ArrowUpRight size={12} />
    </button>
  );
}
