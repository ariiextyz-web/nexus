import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { ShortcutIcon } from './ShortcutIcon.tsx';
import type { PageId, ShortcutItem } from '../types/nexus.ts';

interface CommandPaletteProps {
  open: boolean;
  shortcuts: ShortcutItem[];
  onClose: () => void;
  onExecute: (shortcut: ShortcutItem) => void;
  onNavigate: (page: PageId) => void;
}

interface PaletteEntry {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  hint: string;
  kind: 'shortcut' | 'nav';
  shortcut?: ShortcutItem;
  page?: PageId;
}

export function CommandPalette({
  open,
  shortcuts,
  onClose,
  onExecute,
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const entries = useMemo<PaletteEntry[]>(() => {
    const shortcutEntries: PaletteEntry[] = shortcuts.map((s) => ({
      id: s.id,
      title: s.name,
      subtitle: s.description || s.command,
      meta: `${s.category} · ${s.type}`,
      hint: s.type === 'Copy Snippet' ? 'Copy' : s.type === 'Open Folder' ? 'Open' : 'Run',
      kind: 'shortcut',
      shortcut: s,
    }));

    const navEntries: PaletteEntry[] = [
      {
        id: 'nav-overview',
        title: 'Go to Overview',
        subtitle: 'System telemetry, pinned actions, and execution console',
        meta: 'Navigation',
        hint: 'Jump',
        kind: 'nav',
        page: 'overview',
      },
      {
        id: 'nav-launcher',
        title: 'Go to Quick Launcher',
        subtitle: 'Manage apps, folders, PowerShell scripts, and snippets',
        meta: 'Navigation',
        hint: 'Jump',
        kind: 'nav',
        page: 'launcher',
      },
      {
        id: 'nav-ports',
        title: 'Go to Process & Ports',
        subtitle: 'Inspect active TCP/UDP listening ports and processes',
        meta: 'Navigation',
        hint: 'Jump',
        kind: 'nav',
        page: 'ports',
      },
      {
        id: 'nav-widget',
        title: 'Go to Desktop Widget',
        subtitle: 'Preview and position the floating Windows 11 telemetry widget',
        meta: 'Navigation',
        hint: 'Jump',
        kind: 'nav',
        page: 'widget',
      },
      {
        id: 'nav-settings',
        title: 'Go to Settings',
        subtitle: 'Preferences, black hole opacity, telemetry interval, JSON backup',
        meta: 'Navigation',
        hint: 'Jump',
        kind: 'nav',
        page: 'settings',
      },
    ];

    const all = [...shortcutEntries, ...navEntries];
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return all;

    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(trimmed) ||
        item.subtitle.toLowerCase().includes(trimmed) ||
        item.meta.toLowerCase().includes(trimmed) ||
        (item.shortcut?.command.toLowerCase().includes(trimmed) ?? false),
    );
  }, [query, shortcuts]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLButtonElement>(
      `[data-palette-index="${activeIndex}"]`,
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  if (!open) return null;

  const handleSelect = (entry: PaletteEntry) => {
    onClose();
    if (entry.kind === 'shortcut' && entry.shortcut) {
      onExecute(entry.shortcut);
    } else if (entry.kind === 'nav' && entry.page) {
      onNavigate(entry.page);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        entries.length ? (prev - 1 + entries.length) % entries.length : 0,
      );
    } else if (e.key === 'Enter' && entries[activeIndex]) {
      e.preventDefault();
      handleSelect(entries[activeIndex]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/55 backdrop-blur-sm"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="nexus-glass-modal w-full max-w-[600px] rounded-xl overflow-hidden flex flex-col"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 h-12 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-amber-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search apps, scripts, folders, snippets, or pages..."
            className="flex-1 bg-transparent text-[13.5px] text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div ref={listRef} className="nexus-scroll max-h-[340px] overflow-y-auto p-2">
          {entries.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[#9CA3AF]">
              No matching commands found for "{query}".
            </div>
          ) : (
            entries.map((entry, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  data-palette-index={idx}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(entry)}
                  className={`w-full px-3 py-2.5 rounded-lg flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-amber-500/14 border border-amber-500/30 text-[#F3F4F6]'
                      : 'border border-transparent text-[#D1D5DB] hover:bg-white/[0.04]'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 border ${
                      selected
                        ? 'bg-amber-500/16 border-amber-500/35 text-amber-300'
                        : 'bg-white/[0.04] border-white/[0.08] text-amber-400/90'
                    }`}
                  >
                    <ShortcutIcon
                      name={entry.shortcut ? entry.shortcut.icon : 'terminal'}
                      className="w-4 h-4"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium truncate text-[#F3F4F6]">
                        {entry.title}
                      </span>
                      <span className="text-[11px] text-[#9CA3AF] whitespace-nowrap shrink-0">
                        {entry.meta}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#9CA3AF] truncate mt-0.5 font-mono">
                      {entry.shortcut ? entry.shortcut.command : entry.subtitle}
                    </p>
                  </div>
                  {selected && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 whitespace-nowrap shrink-0 pl-1">
                      {entry.hint}
                      <CornerDownLeft className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Keyboard hint strip */}
        <div className="px-4 py-2 border-t border-white/[0.07] bg-black/25 flex items-center justify-between text-[11px] text-[#9CA3AF]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>·</span>
            <span>Enter Execute</span>
            <span>·</span>
            <span>Esc Close</span>
          </div>
          <span className="font-mono tabular-nums">{entries.length} items</span>
        </div>
      </div>
    </div>
  );
}
