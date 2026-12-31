import { useEffect, useState } from 'react';
import { Minus, Search, Square, X } from 'lucide-react';
import { APP_VERSION } from '../data/defaults.ts';
import type { BridgeRuntime } from '../types/nexus.ts';

interface TitleBarProps {
  runtime: BridgeRuntime;
  onOpenPalette: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function TitleBar({
  runtime,
  onOpenPalette,
  onMinimize,
  onToggleMaximize,
  onClose,
}: TitleBarProps) {
  const [clock, setClock] = useState<string>(() => formatClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatClock(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header
      data-tauri-drag-region
      className="nexus-titlebar relative z-30 h-9 shrink-0 flex items-center justify-between px-3 select-none"
    >
      {/* Left: Amber Ring Brand + Version + Live Bridge Status */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0" data-tauri-drag-region>
        <div
          className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
          style={{
            background: 'radial-gradient(circle, #050608 58%, transparent 62%)',
            boxShadow:
              '0 0 0 1.5px rgba(253, 230, 138, 0.9), 0 0 8px rgba(245, 158, 11, 0.65), inset 0 0 4px rgba(245, 158, 11, 0.35)',
          }}
          aria-hidden="true"
        />
        <span className="text-[13px] font-semibold tracking-[0.06em] text-[#F3F4F6] whitespace-nowrap">
          NEXUS
        </span>
        <span className="text-[11px] font-mono tabular-nums text-[#9CA3AF] whitespace-nowrap">
          {APP_VERSION}
        </span>
        <div
          className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/20 text-[11px] font-medium text-emerald-300 whitespace-nowrap"
          title={
            runtime === 'tauri'
              ? 'Connected to native Tauri v2 backend'
              : 'Running in browser preview with simulated system bridge'
          }
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span>Bridge: Ready</span>
        </div>
      </div>

      {/* Center: Instant Command Palette Trigger */}
      <div className="flex-1 flex justify-center px-3 min-w-0">
        <button
          type="button"
          onClick={onOpenPalette}
          className="w-full max-w-[390px] h-[26px] px-3 rounded-md flex items-center gap-2 bg-white/[0.045] hover:bg-white/[0.08] border border-white/[0.08] hover:border-amber-500/35 text-[12px] text-[#9CA3AF] hover:text-[#E5E7EB] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/70"
        >
          <Search className="w-3.5 h-3.5 shrink-0 text-[#9CA3AF]" />
          <span className="truncate whitespace-nowrap">
            Search apps, scripts, commands... (Ctrl+K)
          </span>
        </button>
      </div>

      {/* Right: Real-time System Clock + Desktop Window Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden md:inline-block font-mono text-[11.5px] tabular-nums text-[#D1D5DB] pr-1 whitespace-nowrap">
          {clock}
        </span>
        <div className="flex items-center">
          <button
            type="button"
            onClick={onMinimize}
            title="Minimize"
            aria-label="Minimize window"
            className="w-8 h-7 flex items-center justify-center rounded text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            title="Maximize"
            aria-label="Maximize window"
            className="w-8 h-7 flex items-center justify-center rounded text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            aria-label="Close window"
            className="w-8 h-7 flex items-center justify-center rounded text-[#9CA3AF] hover:text-white hover:bg-rose-500/80 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
