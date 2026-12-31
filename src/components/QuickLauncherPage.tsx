import { useMemo, useState } from 'react';
import {
  Copy,
  Loader2,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ShortcutIcon } from './ShortcutIcon.tsx';
import type { ShortcutCategory, ShortcutItem } from '../types/nexus.ts';

interface QuickLauncherPageProps {
  shortcuts: ShortcutItem[];
  runningId: string | null;
  onExecute: (shortcut: ShortcutItem) => void;
  onAddNew: () => void;
  onEdit: (shortcut: ShortcutItem) => void;
  onDelete: (shortcut: ShortcutItem) => void;
  onTogglePin: (id: string) => void;
}

const FILTER_TABS: Array<'Semua' | ShortcutCategory> = [
  'Semua',
  'Sistem',
  'Aplikasi',
  'Folder',
  'CLI Snippet',
];

export function QuickLauncherPage({
  shortcuts,
  runningId,
  onExecute,
  onAddNew,
  onEdit,
  onDelete,
  onTogglePin,
}: QuickLauncherPageProps) {
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ShortcutCategory>('Semua');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return shortcuts.filter((item) => {
      const matchCategory =
        categoryFilter === 'Semua' || item.category === categoryFilter;
      if (!matchCategory) return false;
      if (!trimmed) return true;
      return (
        item.name.toLowerCase().includes(trimmed) ||
        item.description.toLowerCase().includes(trimmed) ||
        item.command.toLowerCase().includes(trimmed) ||
        item.type.toLowerCase().includes(trimmed)
      );
    });
  }, [shortcuts, categoryFilter, query]);

  const pinnedCount = useMemo(
    () => shortcuts.filter((s) => s.pinned).length,
    [shortcuts],
  );

  return (
    <div className="h-full min-h-0 flex flex-col gap-4 p-4 lg:p-5 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[16px] font-semibold tracking-tight text-[#F3F4F6]">
            Quick Launcher
          </h1>
          <p className="text-[12px] text-[#9CA3AF] mt-0.5 tabular-nums">
            {shortcuts.length} shortcuts · {pinnedCount} pinned ke Overview
          </p>
        </div>

        <button
          type="button"
          onClick={onAddNew}
          className="h-9 px-3.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#050608] bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Shortcut Baru</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg nexus-glass">
          {FILTER_TABS.map((tab) => {
            const active = categoryFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setCategoryFilter(tab)}
                className={`h-7 px-3 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-500/35'
                    : 'text-[#9CA3AF] hover:text-[#F3F4F6] border border-transparent'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-[270px]">
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari shortcut atau perintah..."
            className="w-full h-9 pl-8.5 pr-3 rounded-lg bg-black/35 border border-white/[0.09] text-[12.5px] text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-amber-500/50 backdrop-blur-md"
          />
        </div>
      </div>

      {/* Scrollable Shortcut Grid */}
      <div className="nexus-scroll flex-1 min-h-0 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="nexus-glass-card rounded-xl p-10 text-center flex flex-col items-center gap-3">
            <p className="text-[13px] text-[#9CA3AF]">
              Tidak ada shortcut yang cocok dengan filter saat ini.
            </p>
            <button
              type="button"
              onClick={onAddNew}
              className="px-3.5 py-1.5 rounded-md text-[12px] font-medium text-amber-300 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 transition-colors cursor-pointer"
            >
              Tambah Shortcut Baru
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 pb-2">
            {filtered.map((item) => {
              const isRunning = runningId === item.id;
              return (
                <div
                  key={item.id}
                  className="nexus-glass-card nexus-glass-action rounded-xl p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-amber-500/[0.1] border border-amber-500/28 text-amber-400">
                        <ShortcutIcon name={item.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-[#F3F4F6] truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#9CA3AF] mt-0.5 flex items-center gap-1.5">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.type}</span>
                          {item.pinned && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300">Pinned</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTogglePin(item.id)}
                      title={item.pinned ? 'Unpin dari Overview' : 'Pin ke Overview'}
                      aria-label={item.pinned ? 'Unpin shortcut' : 'Pin shortcut'}
                      className={`p-1.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                        item.pinned
                          ? 'bg-amber-500/18 border-amber-500/35 text-amber-300'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#9CA3AF] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {item.pinned ? (
                        <PinOff className="w-3.5 h-3.5" />
                      ) : (
                        <Pin className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <p className="text-[12px] text-[#D1D5DB] truncate">
                    {item.description}
                  </p>

                  <div className="px-2.5 py-1.5 rounded-md bg-black/40 border border-white/[0.07] font-mono text-[11px] text-amber-200/85 truncate">
                    {item.command}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5 mt-auto">
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => onExecute(item)}
                      className="h-7 px-3 rounded-md inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#050608] bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-70"
                    >
                      {isRunning ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : item.type === 'Copy Snippet' ? (
                        <Copy className="w-3 h-3" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      <span>
                        {item.type === 'Copy Snippet'
                          ? 'Copy'
                          : item.type === 'Open Folder'
                            ? 'Open'
                            : 'Run'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        title="Edit shortcut"
                        aria-label={`Edit ${item.name}`}
                        className="w-7 h-7 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.08] border border-white/[0.07] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        title="Hapus shortcut"
                        aria-label={`Delete ${item.name}`}
                        className="w-7 h-7 rounded-md flex items-center justify-center text-[#9CA3AF] hover:text-rose-300 hover:bg-rose-500/15 border border-white/[0.07] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
