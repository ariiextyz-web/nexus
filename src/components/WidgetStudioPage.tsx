import { useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Maximize2,
  MonitorUp,
  RotateCcw,
  X,
} from 'lucide-react';
import { TelemetryWidget } from './TelemetryWidget.tsx';
import type {
  BlackHoleOpacity,
  BridgeRuntime,
  TelemetrySnapshot,
  WidgetAccent,
  WidgetConfig,
  WidgetLayout,
} from '../types/nexus.ts';

interface WidgetStudioPageProps {
  telemetry: TelemetrySnapshot;
  config: WidgetConfig;
  runtime: BridgeRuntime;
  onUpdateWidget: (partial: Partial<WidgetConfig>) => void;
  onLaunchNativeWidget: () => void;
  onEnterFullscreenPreview: () => void;
  onCopyConfig: (text: string) => void;
}

const TAURI_CONFIG_SNIPPET = `{
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "NEXUS",
        "width": 1280,
        "height": 760,
        "decorations": false,
        "transparent": true
      },
      {
        "label": "telemetry-widget",
        "title": "NEXUS Telemetry",
        "url": "/?view=widget",
        "width": 240,
        "height": 392,
        "decorations": false,
        "transparent": true,
        "resizable": false,
        "skipTaskbar": true,
        "alwaysOnTop": false,
        "visible": true
      }
    ]
  }
}`;

const LAYOUT_OPTIONS: Array<{ value: WidgetLayout; label: string }> = [
  { value: 'vertical', label: 'Vertical' },
  { value: 'horizontal', label: 'Horizontal' },
  { value: 'compact', label: 'Compact' },
];

const ACCENT_OPTIONS: Array<{ value: WidgetAccent; label: string; dot: string }> = [
  { value: 'silver', label: 'Silver Blue', dot: 'bg-sky-200' },
  { value: 'amber', label: 'Amber Gold', dot: 'bg-amber-400' },
];

const OPACITY_OPTIONS: Array<{ value: BlackHoleOpacity; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function WidgetStudioPage({
  telemetry,
  config,
  runtime,
  onUpdateWidget,
  onLaunchNativeWidget,
  onEnterFullscreenPreview,
  onCopyConfig,
}: WidgetStudioPageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [wallpaperError, setWallpaperError] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const targetRect = e.currentTarget.getBoundingClientRect();
    dragOffsetRef.current = {
      dx: e.clientX - targetRect.left,
      dy: e.clientY - targetRect.top,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOffsetRef.current || !stageRef.current) return;
    const stageRect = stageRef.current.getBoundingClientRect();
    const widgetRect = e.currentTarget.getBoundingClientRect();

    const maxLeft = Math.max(0, stageRect.width - widgetRect.width);
    const maxTop = Math.max(0, stageRect.height - widgetRect.height);

    const nextLeftPx = Math.min(
      Math.max(0, e.clientX - stageRect.left - dragOffsetRef.current.dx),
      maxLeft,
    );
    const nextTopPx = Math.min(
      Math.max(0, e.clientY - stageRect.top - dragOffsetRef.current.dy),
      maxTop,
    );

    const posX = stageRect.width ? (nextLeftPx / stageRect.width) * 100 : 0;
    const posY = stageRect.height ? (nextTopPx / stageRect.height) * 100 : 0;

    onUpdateWidget({
      positionX: Number(posX.toFixed(2)),
      positionY: Number(posY.toFixed(2)),
    });
  };

  const handlePointerUp = () => {
    dragOffsetRef.current = null;
    setDragging(false);
  };

  const handleResetPosition = () => {
    if (config.layout === 'horizontal') {
      onUpdateWidget({ positionX: 25, positionY: 6 });
    } else if (config.layout === 'compact') {
      onUpdateWidget({ positionX: 30, positionY: 4 });
    } else {
      onUpdateWidget({ positionX: 78, positionY: 8 });
    }
  };

  const handleCopyTauriJson = () => {
    onCopyConfig(TAURI_CONFIG_SNIPPET);
    setCopiedSnippet(true);
    window.setTimeout(() => setCopiedSnippet(false), 1800);
  };

  return (
    <div className="h-full min-h-0 flex flex-col gap-3.5 p-4 lg:p-5 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[16px] font-semibold tracking-tight text-[#F3F4F6]">
            Desktop Telemetry Widget
          </h1>
          <p className="text-[12px] text-[#9CA3AF] mt-0.5">
            Geser widget langsung di atas pratinjau desktop Windows 11 Anda untuk mengatur posisi overlay Tauri v2.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowConfigModal(true)}
            className="h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-[12px] font-medium text-[#D1D5DB] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Tauri Config</span>
          </button>

          <button
            type="button"
            onClick={onEnterFullscreenPreview}
            className="h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-[12px] font-medium text-[#F3F4F6] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5 text-sky-300" />
            <span>Fullscreen Preview</span>
          </button>

          <button
            type="button"
            onClick={onLaunchNativeWidget}
            className="h-8 px-3 rounded-md inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#050608] bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            <MonitorUp className="w-3.5 h-3.5" />
            <span>{runtime === 'tauri' ? 'Pin to Desktop' : 'Test Native Pin'}</span>
          </button>
        </div>
      </div>

      {/* Live Desktop Wallpaper Preview Stage */}
      <div
        ref={stageRef}
        className="relative flex-1 min-h-[260px] rounded-xl overflow-hidden border border-white/[0.12] bg-[#04060A] shadow-2xl"
      >
        {!wallpaperError ? (
          <img
            src="/assets/aistudio/image_f5c26db8.png"
            alt="Windows 11 desktop wallpaper preview"
            referrerPolicy="no-referrer"
            onError={() => setWallpaperError(true)}
            className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(147, 197, 253, 0.25) 0%, rgba(15, 23, 42, 0.65) 45%, #04060A 80%)',
            }}
          />
        )}

        {/* Draggable live Telemetry Widget */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`absolute z-10 touch-none ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            left: `${config.positionX}%`,
            top: `${config.positionY}%`,
          }}
        >
          <TelemetryWidget telemetry={telemetry} config={config} />
        </div>

        {/* Subtle bottom-right hint */}
        <div className="absolute bottom-8 right-3 z-10 px-2.5 py-1 rounded-md bg-black/55 backdrop-blur-md border border-white/[0.1] text-[11px] font-mono tabular-nums text-[#CBD5E1] pointer-events-none">
          X {config.positionX.toFixed(0)}% · Y {config.positionY.toFixed(0)}%
        </div>
      </div>

      {/* Compact Control Strip */}
      <div className="nexus-glass-card shrink-0 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Layout */}
        <div className="flex items-center gap-2">
          <span className="text-[11.5px] font-medium text-[#9CA3AF]">Layout</span>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/35 border border-white/[0.08]">
            {LAYOUT_OPTIONS.map((opt) => {
              const active = config.layout === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateWidget({ layout: opt.value })}
                  className={`h-7 px-2.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-500/35'
                      : 'text-[#9CA3AF] hover:text-[#F3F4F6] border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Theme */}
        <div className="flex items-center gap-2">
          <span className="text-[11.5px] font-medium text-[#9CA3AF]">Tema</span>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/35 border border-white/[0.08]">
            {ACCENT_OPTIONS.map((opt) => {
              const active = config.accent === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateWidget({ accent: opt.value })}
                  className={`h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white/[0.12] text-[#F8FAFC] border border-white/[0.2]'
                      : 'text-[#9CA3AF] hover:text-[#F3F4F6] border border-transparent'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Opacity */}
        <div className="flex items-center gap-2">
          <span className="text-[11.5px] font-medium text-[#9CA3AF]">Glass</span>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/35 border border-white/[0.08]">
            {OPACITY_OPTIONS.map((opt) => {
              const active = config.opacity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateWidget({ opacity: opt.value })}
                  className={`h-7 px-2.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-500/35'
                      : 'text-[#9CA3AF] hover:text-[#F3F4F6] border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline toggles & reset */}
        <div className="flex flex-wrap items-center gap-3.5 text-[12px] text-[#D1D5DB]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={config.showSparklines}
              onChange={(e) =>
                onUpdateWidget({ showSparklines: e.target.checked })
              }
              className="accent-amber-500 w-3.5 h-3.5"
            />
            Sparklines
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={config.alwaysOnTop}
              onChange={(e) =>
                onUpdateWidget({ alwaysOnTop: e.target.checked })
              }
              className="accent-amber-500 w-3.5 h-3.5"
            />
            Always on Top
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={config.clickThrough}
              onChange={(e) =>
                onUpdateWidget({ clickThrough: e.target.checked })
              }
              className="accent-amber-500 w-3.5 h-3.5"
            />
            Click-through
          </label>

          <button
            type="button"
            onClick={handleResetPosition}
            title="Reset widget position"
            className="h-7 px-2.5 rounded-md inline-flex items-center gap-1 text-[11.5px] font-medium text-[#D1D5DB] bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Tauri v2 Secondary Window Config Modal */}
      {showConfigModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onMouseDown={() => setShowConfigModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Tauri v2 Widget Configuration"
        >
          <div
            className="nexus-glass-modal w-full max-w-[560px] rounded-xl overflow-hidden flex flex-col"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-semibold text-[#F3F4F6]">
                  Tauri v2 Window Config (tauri.conf.json)
                </h3>
                <p className="text-[11.5px] text-[#9CA3AF] mt-0.5">
                  Tempel konfigurasi ini agar widget menempel transparan di desktop Windows 11.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                aria-label="Close modal"
                className="p-1 rounded text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4">
              <pre className="nexus-scroll max-h-[340px] overflow-auto p-3.5 rounded-lg bg-black/50 border border-white/[0.08] font-mono text-[11.5px] leading-relaxed text-sky-100">
                {TAURI_CONFIG_SNIPPET}
              </pre>
            </div>

            <div className="px-5 py-3 border-t border-white/[0.08] bg-black/25 flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-[#9CA3AF]">
                Route standalone: <code className="font-mono text-amber-300">/?view=widget</code>
              </span>
              <button
                type="button"
                onClick={handleCopyTauriJson}
                className="h-8 px-3.5 rounded-md inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#050608] bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                {copiedSnippet ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
