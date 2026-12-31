import { useEffect, useRef } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MonitorUp,
  Trash2,
} from 'lucide-react';
import { ShortcutIcon } from './ShortcutIcon.tsx';
import { Sparkline } from './Sparkline.tsx';
import type {
  ConsoleLogEntry,
  ConsoleLogLevel,
  ShortcutItem,
  TelemetrySnapshot,
} from '../types/nexus.ts';

interface OverviewPageProps {
  telemetry: TelemetrySnapshot;
  pinnedShortcuts: ShortcutItem[];
  runningId: string | null;
  logs: ConsoleLogEntry[];
  onExecuteShortcut: (shortcut: ShortcutItem) => void;
  onClearLogs: () => void;
  onCopyLogs: () => void;
  onExportLogs: () => void;
  onManageShortcuts: () => void;
  onOpenWidget: () => void;
}

const LOG_LEVEL_CLASS: Record<ConsoleLogLevel, string> = {
  INFO: 'text-[#9CA3AF]',
  EXEC: 'text-amber-300/95',
  'EXIT 0': 'text-emerald-300',
  WARN: 'text-amber-400',
  ERR: 'text-rose-400',
  READY: 'text-[#D1D5DB]',
};

export function OverviewPage({
  telemetry,
  pinnedShortcuts,
  runningId,
  logs,
  onExecuteShortcut,
  onClearLogs,
  onCopyLogs,
  onExportLogs,
  onManageShortcuts,
  onOpenWidget,
}: OverviewPageProps) {
  const consoleEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [logs.length]);

  const visiblePinned = pinnedShortcuts.slice(0, 6);

  return (
    <div className="h-full min-h-0 flex flex-col gap-4 p-4 lg:p-5 overflow-hidden">
      {/* System Telemetry Strip */}
      <section className="shrink-0 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14.5px] font-semibold tracking-tight text-[#F3F4F6]">
            System Telemetry
          </h2>
          <button
            type="button"
            onClick={onOpenWidget}
            className="h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#D1D5DB] hover:text-amber-200 bg-white/[0.04] hover:bg-amber-500/[0.12] border border-white/[0.08] hover:border-amber-500/35 transition-colors cursor-pointer whitespace-nowrap"
          >
            <MonitorUp className="w-3.5 h-3.5 text-amber-400" />
            <span>Pin to Desktop</span>
          </button>
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* CPU Load */}
          <div className="nexus-glass-card rounded-xl p-4 flex flex-col justify-between min-h-[126px]">
            <div>
              <div className="text-[12px] text-[#9CA3AF] font-medium">
                CPU Load
              </div>
              <div className="text-[24px] leading-tight font-semibold font-mono tabular-nums text-[#F3F4F6] mt-0.5">
                {telemetry.cpuPercent.toFixed(1)}%
              </div>
            </div>
            <div className="my-1">
              <Sparkline
                data={telemetry.cpuHistory}
                min={0}
                max={100}
                gradientId="cpuSparkGrad"
              />
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#9CA3AF]">
              {telemetry.cpuMeta}
            </div>
          </div>

          {/* Memory Usage */}
          <div className="nexus-glass-card rounded-xl p-4 flex flex-col justify-between min-h-[126px]">
            <div>
              <div className="text-[12px] text-[#9CA3AF] font-medium">
                Memory
              </div>
              <div className="text-[24px] leading-tight font-semibold font-mono tabular-nums text-[#F3F4F6] mt-0.5">
                {telemetry.memoryUsedGb.toFixed(1)} / {telemetry.memoryTotalGb.toFixed(1)} GB
              </div>
            </div>
            <div className="my-3.5">
              <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(4, telemetry.memoryPercent))}%`,
                    background:
                      'linear-gradient(90deg, #D97706 0%, #F59E0B 65%, #FDE68A 100%)',
                    boxShadow: '0 0 12px rgba(245, 158, 11, 0.4)',
                  }}
                />
              </div>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#9CA3AF]">
              {telemetry.memoryMeta}
            </div>
          </div>

          {/* GPU Temp */}
          <div className="nexus-glass-card rounded-xl p-4 flex flex-col justify-between min-h-[126px]">
            <div>
              <div className="text-[12px] text-[#9CA3AF] font-medium">
                GPU Temp
              </div>
              <div className="text-[24px] leading-tight font-semibold font-mono tabular-nums text-[#F3F4F6] mt-0.5">
                {telemetry.gpuTempC}°C
              </div>
            </div>
            <div className="my-1">
              <Sparkline
                data={telemetry.gpuHistory}
                min={35}
                max={88}
                gradientId="gpuSparkGrad"
              />
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#9CA3AF]">
              {telemetry.gpuMeta}
            </div>
          </div>

          {/* Net I/O */}
          <div className="nexus-glass-card rounded-xl p-4 flex flex-col justify-between min-h-[126px]">
            <div>
              <div className="text-[12px] text-[#9CA3AF] font-medium">
                Net I/O
              </div>
              <div className="text-[24px] leading-tight font-semibold font-mono tabular-nums text-[#F3F4F6] mt-0.5">
                {telemetry.netTotalMBps.toFixed(1)} MB/s
              </div>
            </div>
            <div className="my-1">
              <Sparkline
                data={telemetry.netHistory}
                min={0}
                gradientId="netSparkGrad"
              />
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#9CA3AF]">
              Download {telemetry.netDownMBps.toFixed(1)} · Upload {telemetry.netUpMBps.toFixed(1)}
            </div>
          </div>
        </div>
      </section>

      {/* Pinned Quick Actions (3x2 dense grid) */}
      <section className="shrink-0 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14.5px] font-semibold tracking-tight text-[#F3F4F6]">
            Pinned Quick Actions
          </h2>
          {pinnedShortcuts.length === 0 && (
            <button
              type="button"
              onClick={onManageShortcuts}
              className="text-[12px] text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              Pin shortcuts from Quick Launcher
            </button>
          )}
        </div>

        {visiblePinned.length === 0 ? (
          <div className="nexus-glass-card rounded-xl p-6 text-center text-[13px] text-[#9CA3AF]">
            Belum ada shortcut yang di-pin. Buka Quick Launcher untuk menambahkan aksi favorit Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {visiblePinned.map((action) => {
              const isRunning = runningId === action.id;
              return (
                <button
                  key={action.id}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onExecuteShortcut(action)}
                  className="nexus-glass-card nexus-glass-action rounded-xl px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer disabled:opacity-75 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400/70"
                >
                  <div className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-amber-500/[0.1] border border-amber-500/28 text-amber-400">
                    {isRunning ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShortcutIcon name={action.icon} className="w-4 h-4" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-[#F3F4F6] truncate">
                      {action.name}
                    </div>
                    <div className="text-[11.5px] text-[#9CA3AF] truncate mt-0.5">
                      {isRunning ? 'Executing command...' : action.description}
                    </div>
                  </div>

                  <div
                    className="w-7 h-7 rounded-md shrink-0 flex items-center justify-center bg-white/[0.04] border border-white/[0.08] text-[#9CA3AF]"
                    aria-hidden="true"
                  >
                    {action.type === 'Copy Snippet' ? (
                      <Copy className="w-3.5 h-3.5" />
                    ) : (
                      <ExternalLink className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Live Execution Console */}
      <section className="nexus-glass-card rounded-xl flex-1 min-h-[155px] flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 border-b border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
          <h2 className="text-[14px] font-semibold tracking-tight text-[#F3F4F6] whitespace-nowrap">
            Live Execution Console
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearLogs}
              className="h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#D1D5DB] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3 h-3 text-[#9CA3AF]" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={onCopyLogs}
              className="h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#D1D5DB] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3 h-3 text-[#9CA3AF]" />
              <span>Copy Output</span>
            </button>
            <button
              type="button"
              onClick={onExportLogs}
              className="h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#D1D5DB] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3 h-3 text-[#9CA3AF]" />
              <span>Export Logs</span>
            </button>
          </div>
        </div>

        <div className="nexus-scroll flex-1 overflow-y-auto px-4 py-3 font-mono text-[12px] leading-[1.65] bg-black/25">
          {logs.length === 0 ? (
            <div className="text-[#6B7280]">
              Console cleared. Click any Quick Action or press Ctrl+K to run a command.
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {logs.map((entry) => (
                <div key={entry.id} className="flex items-start gap-2.5">
                  <span className="text-[#6B7280] tabular-nums shrink-0">
                    {entry.timestamp}
                  </span>
                  <span
                    className={`shrink-0 font-medium ${LOG_LEVEL_CLASS[entry.level]}`}
                  >
                    [{entry.level}]
                  </span>
                  <span className="text-[#E5E7EB] break-all">
                    {entry.message}
                  </span>
                </div>
              ))}
              <div ref={consoleEndRef} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
