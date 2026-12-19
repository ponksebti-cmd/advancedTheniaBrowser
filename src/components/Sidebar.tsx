import {
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  ChevronRight,
  Command,
  Layers3,
  LockKeyhole,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import type { PanelName, Tab, Workspace } from '../types';
import { cx, isNewTab } from '../lib/browser';
import { useI18n } from '../i18n';
import { Favicon, IconButton, LogoMark, WindowControls, tileStyle } from './ui';

interface SidebarProps {
  workspaces: Workspace[];
  tabs: Tab[];
  activeTabId: string;
  currentWorkspaceId: string;
  collapsed: boolean;
  workspaceMenuOpen: boolean;
  onWorkspaceMenuToggle: () => void;
  onToggleCollapsed: () => void;
  onSelectWorkspace: (id: string) => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onOpenCommand: () => void;
  onOpenPanel: (panel: PanelName) => void;
  onOpenSettings: () => void;
  onWindowAction: (action: 'close' | 'minimize' | 'maximize') => void;
}

const spaceIcons = {
  personal: Sparkles,
  work: BriefcaseBusiness,
  reading: BookOpen,
};

export default function Sidebar({
  workspaces,
  tabs,
  activeTabId,
  currentWorkspaceId,
  collapsed,
  workspaceMenuOpen,
  onWorkspaceMenuToggle,
  onToggleCollapsed,
  onSelectWorkspace,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onOpenCommand,
  onOpenPanel,
  onOpenSettings,
  onWindowAction,
}: SidebarProps) {
  const { t } = useI18n();
  const workspaceName = (id: string, fallback: string) => {
    if (id === 'personal') return t('personal');
    if (id === 'work') return t('work');
    if (id === 'reading') return t('readLater');
    return fallback;
  };
  const currentWorkspace = workspaces.find((workspace) => workspace.id === currentWorkspaceId) || workspaces[0];
  const currentWorkspaceName = workspaceName(currentWorkspace.id, currentWorkspace.name);
  const visibleTabs = tabs.filter((tab) => tab.workspaceId === currentWorkspaceId);
  const tabTitle = (tab: Tab) => isNewTab(tab.url) ? t('newTab') : tab.title;

  return (
    <aside className={cx('sidebar', collapsed && 'is-collapsed')} aria-label={t('browserSidebar')}>
      <button
        type="button"
        className="icon-button bordered sidebar-collapse-toggle absolute top-[78px] z-50 !h-7 !w-7 !rounded-full shadow-sm"
        style={{ background: 'var(--surface)' }}
        title={collapsed ? t('expandSidebar') : t('collapseSidebar')}
        aria-label={collapsed ? t('expandSidebar') : t('collapseSidebar')}
        onClick={onToggleCollapsed}
      >
        {collapsed ? <PanelLeftOpen size={13} /> : <PanelLeftClose size={13} />}
      </button>

      <header data-tauri-drag-region className={cx('flex h-[66px] shrink-0 items-center border-b px-4', collapsed ? 'flex-col justify-center gap-1.5 !px-2' : 'gap-3')} style={{ borderColor: 'var(--border)' }}>
        <WindowControls onAction={onWindowAction} />
        <div className={cx('flex items-center', collapsed ? 'gap-0' : 'ms-1 gap-2')}>
          <LogoMark size={collapsed ? 23 : 27} />
          {!collapsed && (
            <div className="flex items-center gap-1.5">
              <span className="text-[19px] font-[650] tracking-[-0.055em]" style={{ color: 'var(--text)' }}>thenia</span>
              <span className="rounded-md px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.08em]" style={{ color: 'var(--accent)', background: 'var(--accent-soft)' }}>{t('beta')}</span>
            </div>
          )}
        </div>
      </header>

      <div className="relative px-3 pt-4">
        <button
          type="button"
          className={cx('workspace-button flex w-full items-center rounded-xl border', collapsed ? 'h-11 justify-center px-0' : 'h-[54px] gap-2.5 px-2.5')}
          style={{
            background: workspaceMenuOpen ? 'var(--surface-hover)' : 'var(--sidebar-deep)',
            borderColor: 'var(--border)',
          }}
          onClick={onWorkspaceMenuToggle}
          title={collapsed ? `${currentWorkspaceName} · ${t('space')}` : t('switchSpace')}
          aria-expanded={workspaceMenuOpen}
        >
          <span
            className="brand-tile flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[12px] font-semibold shadow-sm"
            style={tileStyle(currentWorkspace.color, currentWorkspace.softColor)}
          >
            {collapsed ? <Layers3 size={15} /> : currentWorkspaceName.charAt(0)}
          </span>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-semibold" style={{ color: 'var(--text)' }}>{currentWorkspaceName}</span>
                <span className="mt-0.5 block text-[9.5px]" style={{ color: 'var(--muted)' }}>{t('tabsCount', { count: visibleTabs.length })} · {t('space')}</span>
              </span>
              <ChevronDown size={13} style={{ color: 'var(--muted)' }} className={cx('transition-transform', workspaceMenuOpen && 'rotate-180')} />
            </>
          )}
        </button>

        {workspaceMenuOpen && (
          <div className="menu-popover !left-3 !right-3 !top-[74px] !min-w-0">
            <p className="px-2 pb-1.5 pt-1 text-[9px] font-semibold uppercase tracking-[0.13em]" style={{ color: 'var(--muted)' }}>{t('yourSpaces')}</p>
            {workspaces.map((workspace) => {
              const SpaceIcon = spaceIcons[workspace.id as keyof typeof spaceIcons] || Layers3;
              const count = tabs.filter((tab) => tab.workspaceId === workspace.id).length;
              return (
                <button
                  type="button"
                  key={workspace.id}
                  className="menu-item"
                  onClick={() => {
                    onSelectWorkspace(workspace.id);
                    onWorkspaceMenuToggle();
                  }}
                >
                  <span className="brand-tile flex h-6 w-6 items-center justify-center rounded-md" style={tileStyle(workspace.color, workspace.softColor)}>
                    <SpaceIcon size={12} />
                  </span>
                  <span className="flex-1 font-medium">{workspaceName(workspace.id, workspace.name)}</span>
                  <span className="text-[10px]" style={{ color: 'var(--muted)' }}>{count}</span>
                  {workspace.id === currentWorkspaceId && <Check size={13} style={{ color: 'var(--accent)' }} />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className={cx('flex gap-2 px-3 pb-1 pt-3', collapsed && 'flex-col items-center px-2')}>
        <button
          type="button"
          className={cx('sidebar-action flex h-9 items-center justify-center rounded-[10px] border text-[11px] font-medium', collapsed ? 'w-10 px-0' : 'flex-1 gap-2 px-3')}
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          onClick={onNewTab}
          title={`${t('newTab')} (Ctrl/⌘ T)`}
        >
          <Plus size={14} />
          {!collapsed && <span>{t('newTab')}</span>}
        </button>
        <button
          type="button"
          className={cx('sidebar-action flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border', collapsed && '!w-10')}
          style={{ borderColor: 'var(--border)' }}
          onClick={onOpenCommand}
          title={`${t('quickActions')} (Ctrl/⌘ K)`}
        >
          <Command size={14} />
        </button>
      </div>

      <section className="mt-4 flex min-h-0 flex-1 flex-col">
        <div className={cx('mb-2 flex h-5 items-center px-5', collapsed ? 'justify-center !px-0' : 'justify-between')}>
          {!collapsed ? (
            <>
              <span className="text-[9px] font-semibold uppercase tracking-[0.15em]" style={{ color: 'var(--muted)' }}>{t('tabs')}</span>
              <span className="text-[9px] tabular-nums" style={{ color: 'var(--faint)' }}>{visibleTabs.length.toString().padStart(2, '0')}</span>
            </>
          ) : <span className="h-px w-6" style={{ background: 'var(--border-strong)' }} />}
        </div>
        <div className={cx('min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden px-2.5 pb-3', collapsed && 'px-3')}>
          {visibleTabs.map((tab) => {
            const active = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                role="button"
                tabIndex={0}
                title={collapsed ? tabTitle(tab) : undefined}
                className={cx('tab-item group relative flex h-10 w-full items-center rounded-[10px]', collapsed ? 'justify-center px-0' : 'gap-2.5 px-2', active && 'is-active')}
                onClick={() => onSelectTab(tab.id)}
                onAuxClick={(event) => {
                  if (event.button === 1) onCloseTab(tab.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') onSelectTab(tab.id);
                }}
              >
                <Favicon url={tab.url} size={15} />
                {!collapsed && (
                  <>
                    <span className="min-w-0 flex-1 truncate text-[11px] font-[450]">{tab.loading ? t('loading') : tabTitle(tab)}</span>
                    {tab.isPrivate && <LockKeyhole size={11} style={{ color: 'var(--accent)' }} />}
                    <button
                      type="button"
                      className="tab-close flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
                      title={t('closeTab', { title: tabTitle(tab) })}
                      aria-label={t('closeTab', { title: tabTitle(tab) })}
                      onClick={(event) => {
                        event.stopPropagation();
                        onCloseTab(tab.id);
                      }}
                    >
                      <X size={12} />
                    </button>
                  </>
                )}
                {collapsed && active && <span className="absolute bottom-1 h-1 w-1 rounded-full" style={{ background: 'var(--accent)' }} />}
              </div>
            );
          })}
          {visibleTabs.length === 0 && !collapsed && (
            <button type="button" className="sidebar-action flex h-20 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-[10px]" style={{ borderColor: 'var(--border-strong)' }} onClick={onNewTab}>
              <Plus size={16} /> {t('openFirstTab')}
            </button>
          )}
        </div>
      </section>

      <section className={cx('shrink-0 border-t px-3 pb-2 pt-3', collapsed && 'px-2')} style={{ borderColor: 'var(--border)' }}>
        {!collapsed && (
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[9px] font-semibold uppercase tracking-[0.15em]" style={{ color: 'var(--muted)' }}>{t('spaces')}</span>
            <Layers3 size={11} style={{ color: 'var(--faint)' }} />
          </div>
        )}
        <div className={cx('space-y-1', collapsed && 'flex flex-col items-center')}>
          {workspaces.map((workspace) => {
            const SpaceIcon = spaceIcons[workspace.id as keyof typeof spaceIcons] || Layers3;
            const selected = workspace.id === currentWorkspaceId;
            const count = tabs.filter((tab) => tab.workspaceId === workspace.id).length;
            return (
              <button
                type="button"
                key={workspace.id}
                title={collapsed ? `${workspaceName(workspace.id, workspace.name)} · ${t('tabsCount', { count })}` : undefined}
                className={cx('space-item flex w-full items-center rounded-[9px]', collapsed ? 'h-10 w-10 justify-center' : 'h-9 gap-2.5 px-2')}
                style={selected ? { background: 'var(--surface)', color: 'var(--text)', boxShadow: '0 2px 8px rgba(var(--shadow-color), .04)' } : undefined}
                onClick={() => onSelectWorkspace(workspace.id)}
              >
                <span className="brand-tile flex h-6 w-6 shrink-0 items-center justify-center rounded-md" style={tileStyle(workspace.color, workspace.softColor)}>
                  <SpaceIcon size={12} strokeWidth={1.8} />
                </span>
                {!collapsed && (
                  <>
                    <span className="flex-1 text-[10.5px] font-medium">{workspaceName(workspace.id, workspace.name)}</span>
                    <span className="text-[9px] tabular-nums" style={{ color: 'var(--faint)' }}>{count}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <div className={cx('shrink-0 px-3 pb-3 pt-2', collapsed && 'px-2')}>
        <button
          type="button"
          className={cx('group flex w-full items-center rounded-xl border text-start transition-colors hover:brightness-[0.98]', collapsed ? 'h-11 justify-center' : 'gap-2.5 p-3')}
          style={{ background: 'var(--accent-soft)', borderColor: 'rgba(var(--accent-rgb), .12)' }}
          onClick={() => onOpenPanel('privacy')}
          title={t('privacySecurity')}
        >
          <ShieldCheck size={17} style={{ color: 'var(--accent)' }} className="shrink-0" />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block text-[10.5px] font-semibold" style={{ color: 'var(--text)' }}>{t('privateByDesign')}</span>
                <span className="mt-0.5 block text-[9px]" style={{ color: 'var(--muted)' }}>{t('yourDataStay')}</span>
              </span>
              <ChevronRight size={12} style={{ color: 'var(--muted)' }} className="transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </div>

      <footer className={cx('flex h-[62px] shrink-0 items-center border-t px-3', collapsed ? 'justify-center px-2' : 'gap-2.5')} style={{ borderColor: 'var(--border)' }}>
        <button
          type="button"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-transform hover:scale-105"
          style={{ color: 'var(--text-soft)', background: 'var(--surface)', borderColor: 'var(--border-strong)' }}
          onClick={onOpenSettings}
          title={t('localProfile')}
        >
          <UserRound size={14} />
        </button>
        {!collapsed && (
          <>
            <button type="button" className="min-w-0 flex-1 text-start" onClick={onOpenSettings}>
              <span className="block truncate text-[10.5px] font-semibold" style={{ color: 'var(--text)' }}>{t('localProfile')}</span>
              <span className="mt-0.5 flex items-center gap-1 text-[9px]" style={{ color: 'var(--muted)' }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--success)' }} /> {t('onThisDevice')}</span>
            </button>
            <IconButton label={t('settings')} onClick={onOpenSettings} className="!h-8 !w-8"><Settings2 size={14} /></IconButton>
          </>
        )}
      </footer>
    </aside>
  );
}
