import { GripHorizontal, Maximize2, MousePointerClick } from 'lucide-react';
import { Sparkline } from './Sparkline.tsx';
import type {
  BlackHoleOpacity,
  TelemetrySnapshot,
  WidgetAccent,
  WidgetConfig,
} from '../types/nexus.ts';

interface TelemetryWidgetProps {
  telemetry: TelemetrySnapshot;
  config: WidgetConfig;
  standalone?: boolean;
  onExpandMain?: () => void;
  className?: string;
}

const SURFACE_BG: Record<BlackHoleOpacity, string> = {
  low: 'rgba(6, 9, 14, 0.34)',
  medium: 'rgba(7, 10, 16, 0.56)',
  high: 'rgba(7, 10, 16, 0.78)',
};

const PALETTE: Record<
  WidgetAccent,
  {
    stroke: string;
    value: string;
    ring: string;
    border: string;
    barGradient: string;
    barGlow: string;
    accentText: string;
  }
> = {
  silver: {
    stroke: '#BAE6FD',
    value: 'text-[#F8FAFC]',
    ring: '0 0 0 1.25px rgba(226, 232, 240, 0.92), 0 0 7px rgba(147, 197, 253, 0.65)',
    border: 'rgba(186, 230, 253, 0.22)',
    barGradient: 'linear-gradient(90deg, #60A5FA 0%, #BAE6FD 65%, #F8FAFC 100%)',
    barGlow: '0 0 10px rgba(186, 230, 253, 0.45)',
    accentText: 'text-sky-200',
  },
  amber: {
    stroke: '#F59E0B',
    value: 'text-[#F3F4F6]',
    ring: '0 0 0 1.25px rgba(253, 230, 138, 0.92), 0 0 7px rgba(245, 158, 11, 0.65)',
    border: 'rgba(245, 158, 11, 0.26)',
    barGradient: 'linear-gradient(90deg, #D97706 0%, #F59E0B 65%, #FDE68A 100%)',
    barGlow: '0 0 10px rgba(245, 158, 11, 0.42)',
    accentText: 'text-amber-300',
  },
};

export function TelemetryWidget({
  telemetry,
  config,
  standalone = false,
  onExpandMain,
  className = '',
}: TelemetryWidgetProps) {
  const palette = PALETTE[config.accent];
  const bg = SURFACE_BG[config.opacity];

  const containerStyle: React.CSSProperties = {
    background: bg,
    backdropFilter: 'blur(18px) saturate(140%)',
    WebkitBackdropFilter: 'blur(18px) saturate(140%)',
    border: `1px solid ${palette.border}`,
    boxShadow:
      'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 14px 36px rgba(0, 0, 0, 0.5)',
  };

  if (config.layout === 'compact') {
    return (
      <div
        data-tauri-drag-region={standalone ? true : undefined}
        style={containerStyle}
        className={`rounded-xl px-3.5 py-2 flex items-center gap-4 select-none ${className}`}
      >
        <div
          className="w-3.5 h-3.5 rounded-full shrink-0"
          style={{
            background: '#050608',
            boxShadow: palette.ring,
          }}
          aria-hidden="true"
        />

        <div className="flex items-center gap-3.5 font-mono text-[11.5px] tabular-nums whitespace-nowrap">
          <div>
            <span className="text-[#94A3B8] mr-1.5">CPU</span>
            <span className={`font-semibold ${palette.value}`}>
              {telemetry.cpuPercent.toFixed(1)}%
            </span>
          </div>
          <span className="text-white/15" aria-hidden="true">
            |
          </span>
          <div>
            <span className="text-[#94A3B8] mr-1.5">RAM</span>
            <span className={`font-semibold ${palette.value}`}>
              {telemetry.memoryUsedGb.toFixed(1)}G
            </span>
          </div>
          <span className="text-white/15" aria-hidden="true">
            |
          </span>
          <div>
            <span className="text-[#94A3B8] mr-1.5">GPU</span>
            <span className={`font-semibold ${palette.value}`}>
              {telemetry.gpuTempC}°C
            </span>
          </div>
          <span className="text-white/15" aria-hidden="true">
            |
          </span>
          <div>
            <span className="text-[#94A3B8] mr-1.5">NET</span>
            <span className={`font-semibold ${palette.value}`}>
              {telemetry.netTotalMBps.toFixed(1)} MB/s
            </span>
          </div>
        </div>

        {onExpandMain && (
          <button
            type="button"
            onClick={onExpandMain}
            title="Open main NEXUS window"
            aria-label="Open main NEXUS window"
            className="ml-1 p-1 rounded text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  const isHorizontal = config.layout === 'horizontal';

  return (
    <div
      style={containerStyle}
      className={`rounded-2xl overflow-hidden select-none ${
        isHorizontal ? 'w-[600px] max-w-[92vw]' : 'w-[228px]'
      } ${className}`}
    >
      {/* Subtle frameless drag header */}
      <div
        data-tauri-drag-region={standalone ? true : undefined}
        className="px-3.5 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-3 h-3 rounded-full shrink-0"
            style={{
              background: '#050608',
              boxShadow: palette.ring,
            }}
            aria-hidden="true"
          />
          <span className="text-[11px] font-semibold tracking-[0.08em] text-[#E2E8F0] whitespace-nowrap">
            NEXUS
          </span>
          <span className="text-[10.5px] text-[#94A3B8] whitespace-nowrap truncate">
            Telemetry
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {config.clickThrough && (
            <span
              title="Click-through active in Tauri v2"
              className={`inline-flex items-center ${palette.accentText}`}
            >
              <MousePointerClick className="w-3 h-3" />
            </span>
          )}
          <GripHorizontal className="w-3.5 h-3.5 text-[#64748B]" />
          {onExpandMain && (
            <button
              type="button"
              onClick={onExpandMain}
              title="Open main NEXUS window"
              aria-label="Open main NEXUS window"
              className="p-0.5 rounded text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Telemetry metrics body */}
      <div
        className={`p-3 ${
          isHorizontal
            ? 'grid grid-cols-4 gap-3'
            : 'flex flex-col gap-3'
        }`}
      >
        {/* CPU */}
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-medium text-[#94A3B8]">CPU Load</span>
            <span className="text-[10px] font-mono tabular-nums text-[#64748B] truncate">
              {telemetry.cpuMeta.split(',')[0]}
            </span>
          </div>
          <div className={`text-[18px] leading-none font-semibold font-mono tabular-nums ${palette.value}`}>
            {telemetry.cpuPercent.toFixed(1)}%
          </div>
          {config.showSparklines && (
            <div className="h-7 overflow-hidden">
              <Sparkline
                data={telemetry.cpuHistory}
                min={0}
                max={100}
                strokeColor={palette.stroke}
                gradientId={standalone ? 'wCpuStand' : 'wCpuPrev'}
              />
            </div>
          )}
        </div>

        {/* Memory */}
        <div
          className={`flex flex-col gap-1 ${
            isHorizontal
              ? 'pl-3 border-l border-white/[0.07]'
              : 'pt-2.5 border-t border-white/[0.07]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-medium text-[#94A3B8]">Memory</span>
            <span className="text-[10px] font-mono tabular-nums text-[#64748B]">
              {telemetry.memoryPercent.toFixed(0)}%
            </span>
          </div>
          <div className={`text-[18px] leading-none font-semibold font-mono tabular-nums ${palette.value}`}>
            {telemetry.memoryUsedGb.toFixed(1)} / {telemetry.memoryTotalGb.toFixed(0)}G
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/[0.1] overflow-hidden mt-2">
            <div
              className="h-full rounded-full transition-[width] duration-500 ease-out"
              style={{
                width: `${Math.min(100, Math.max(4, telemetry.memoryPercent))}%`,
                background: palette.barGradient,
                boxShadow: palette.barGlow,
              }}
            />
          </div>
        </div>

        {/* GPU Temp */}
        <div
          className={`flex flex-col gap-1 ${
            isHorizontal
              ? 'pl-3 border-l border-white/[0.07]'
              : 'pt-2.5 border-t border-white/[0.07]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-medium text-[#94A3B8]">GPU Temp</span>
            <span className="text-[10px] font-mono tabular-nums text-[#64748B]">
              {telemetry.gpuMeta.split(',')[1]?.trim() ?? ''}
            </span>
          </div>
          <div className={`text-[18px] leading-none font-semibold font-mono tabular-nums ${palette.value}`}>
            {telemetry.gpuTempC}°C
          </div>
          {config.showSparklines && (
            <div className="h-7 overflow-hidden">
              <Sparkline
                data={telemetry.gpuHistory}
                min={35}
                max={88}
                strokeColor={palette.stroke}
                gradientId={standalone ? 'wGpuStand' : 'wGpuPrev'}
              />
            </div>
          )}
        </div>

        {/* Net I/O */}
        <div
          className={`flex flex-col gap-1 ${
            isHorizontal
              ? 'pl-3 border-l border-white/[0.07]'
              : 'pt-2.5 border-t border-white/[0.07]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-medium text-[#94A3B8]">Net I/O</span>
            <span className="text-[10px] font-mono tabular-nums text-[#64748B]">
              ↓{telemetry.netDownMBps.toFixed(0)} ↑{telemetry.netUpMBps.toFixed(0)}
            </span>
          </div>
          <div className={`text-[18px] leading-none font-semibold font-mono tabular-nums ${palette.value}`}>
            {telemetry.netTotalMBps.toFixed(1)} MB/s
          </div>
          {config.showSparklines && (
            <div className="h-7 overflow-hidden">
              <Sparkline
                data={telemetry.netHistory}
                min={0}
                strokeColor={palette.stroke}
                gradientId={standalone ? 'wNetStand' : 'wNetPrev'}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
