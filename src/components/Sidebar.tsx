import {
  Home,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  Rocket,
  Server,
  Settings,
} from 'lucide-react';
import { APP_VERSION } from '../data/defaults.ts';
import type { BridgeRuntime, PageId } from '../types/nexus.ts';

interface SidebarProps {
  activePage: PageId;
  collapsed: boolean;
  runtime: BridgeRuntime;
  onSelectPage: (page: PageId) => void;
  onToggleCollapse: () => void;
}

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'launcher', label: 'Quick Launcher', icon: Rocket },
  { id: 'ports', label: 'Process & Ports', icon: Server },
  { id: 'widget', label: 'Desktop Widget', icon: Monitor },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  collapsed,
  runtime,
  onSelectPage,
  onToggleCollapse,
}: SidebarProps) {
  return (
    <aside
      className={`nexus-sidebar relative z-20 shrink-0 flex flex-col justify-between transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[60px]' : 'w-[208px]'
      }`}
    >
      {/* Navigation */}
      <div className="p-2.5 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              title={collapsed ? item.label : undefined}
              className={`group relative h-9 w-full rounded-md flex items-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/70 ${
                collapsed ? 'justify-center px-0' : 'px-3'
              } ${
                active
                  ? 'bg-gradient-to-r from-amber-500/18 to-amber-500/[0.04] text-[#FDE68A] border border-amber-500/25 shadow-[inset_0_1px_0_rgba(253,230,138,0.08)]'
                  : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.05] border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active
                    ? 'text-amber-400'
                    : 'text-[#9CA3AF] group-hover:text-[#E5E7EB]'
                }`}
              />
              {!collapsed && (
                <span className="text-[13px] font-medium truncate whitespace-nowrap">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom meta & collapse control */}
      <div className="p-2.5 border-t border-white/[0.06] flex flex-col gap-2">
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`h-8 w-full rounded-md flex items-center gap-2 text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.05] transition-colors cursor-pointer ${
            collapsed ? 'justify-center px-0' : 'px-2.5'
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4 shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4 shrink-0" />
              <span className="text-[12px] whitespace-nowrap">Collapse</span>
            </>
          )}
        </button>

        {!collapsed && (
          <div className="px-2.5 pb-1 flex flex-col gap-0.5 text-[11px] leading-snug">
            <span className="font-mono tabular-nums text-[#9CA3AF]">
              {APP_VERSION}
            </span>
            <span className="text-[#6B7280] truncate">
              {runtime === 'tauri' ? 'Tauri v2 Native' : 'Windows 11 Preview'}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
