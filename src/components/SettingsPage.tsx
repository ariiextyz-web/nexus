import { useRef } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { APP_VERSION } from '../data/defaults.ts';
import type {
  BlackHoleOpacity,
  BridgeRuntime,
  NexusSettings,
  TelemetryIntervalMs,
} from '../types/nexus.ts';

interface SettingsPageProps {
  settings: NexusSettings;
  runtime: BridgeRuntime;
  shortcutCount: number;
  onUpdateSettings: (partial: Partial<NexusSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onRequestReset: () => void;
}

const OPACITY_OPTIONS: Array<{ value: BlackHoleOpacity; label: string; hint: string }> = [
  { value: 'low', label: 'Low', hint: 'Subtle glow' },
  { value: 'medium', label: 'Medium', hint: 'Balanced depth' },
  { value: 'high', label: 'High', hint: 'Full cinematic' },
];

const INTERVAL_OPTIONS: Array<{ value: TelemetryIntervalMs; label: string }> = [
  { value: 1000, label: '1s' },
  { value: 2000, label: '2s' },
  { value: 5000, label: '5s' },
];

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ title, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 border-b border-white/[0.06] last:border-b-0">
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-[#F3F4F6]">{title}</div>
        <div className="text-[12px] text-[#9CA3AF] mt-0.5">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5.5 rounded-full shrink-0 transition-colors cursor-pointer border ${
          checked
            ? 'bg-amber-500 border-amber-400'
            : 'bg-white/[0.08] border-white/[0.14]'
        }`}
      >
        <span
          className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-[19px]' : 'translate-x-[2px]'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage({
  settings,
  runtime,
  shortcutCount,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onRequestReset,
}: SettingsPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
    }
    e.target.value = '';
  };

  return (
    <div className="h-full min-h-0 flex flex-col gap-4 p-4 lg:p-5 overflow-hidden">
      <div className="shrink-0">
        <h1 className="text-[16px] font-semibold tracking-tight text-[#F3F4F6]">
          Settings
        </h1>
        <p className="text-[12px] text-[#9CA3AF] mt-0.5">
          Preferensi lokal tersimpan otomatis di browser / WebView storage.
        </p>
      </div>

      <div className="nexus-scroll flex-1 min-h-0 overflow-y-auto pr-1">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 pb-2 max-w-[1140px]">
          {/* Window & Behavior */}
          <section className="nexus-glass-card rounded-xl p-5 flex flex-col">
            <h2 className="text-[13.5px] font-semibold text-[#F3F4F6] pb-2 border-b border-white/[0.07]">
              Desktop & Safety
            </h2>
            <ToggleRow
              title="Always on Top"
              description="Menjaga jendela NEXUS tetap di atas aplikasi lain saat berjalan di Tauri v2."
              checked={settings.alwaysOnTop}
              onChange={(val) => onUpdateSettings({ alwaysOnTop: val })}
            />
            <ToggleRow
              title="Confirm Before Destructive Action"
              description="Tampilkan dialog konfirmasi sebelum Restart Explorer, Clean Temp, atau Kill Process."
              checked={settings.confirmDestructive}
              onChange={(val) => onUpdateSettings({ confirmDestructive: val })}
            />
          </section>

          {/* Visual & Telemetry */}
          <section className="nexus-glass-card rounded-xl p-5 flex flex-col gap-4">
            <h2 className="text-[13.5px] font-semibold text-[#F3F4F6] pb-2 border-b border-white/[0.07]">
              Appearance & Telemetry
            </h2>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-medium text-[#F3F4F6]">
                  Black Hole Background Opacity
                </span>
                <span className="text-[11.5px] font-mono text-amber-300 capitalize">
                  {settings.blackHoleOpacity}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {OPACITY_OPTIONS.map((opt) => {
                  const active = settings.blackHoleOpacity === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ blackHoleOpacity: opt.value })
                      }
                      className={`py-2 px-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500/18 border-amber-500/45 text-[#FDE68A]'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#D1D5DB] hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold">{opt.label}</div>
                      <div className="text-[11px] text-[#9CA3AF] mt-0.5">{opt.hint}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1 border-t border-white/[0.06]">
              <div>
                <div className="text-[13px] font-medium text-[#F3F4F6]">
                  Telemetry Refresh Interval
                </div>
                <div className="text-[12px] text-[#9CA3AF] mt-0.5">
                  Kecepatan pembaruan grafik CPU, RAM, GPU, dan Net I/O.
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-black/35 border border-white/[0.08] shrink-0">
                {INTERVAL_OPTIONS.map((opt) => {
                  const active = settings.telemetryIntervalMs === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ telemetryIntervalMs: opt.value })
                      }
                      className={`h-7 px-3 rounded-md font-mono text-[12px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-[#050608]'
                          : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Backup & Restore */}
          <section className="nexus-glass-card rounded-xl p-5 flex flex-col gap-3.5">
            <h2 className="text-[13.5px] font-semibold text-[#F3F4F6] pb-2 border-b border-white/[0.07]">
              Backup & Restore
            </h2>
            <p className="text-[12.5px] text-[#9CA3AF] leading-relaxed">
              Simpan seluruh koleksi shortcut dan preferensi NEXUS ke file JSON agar mudah dipindahkan atau dipulihkan setelah instalasi ulang.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onExportBackup}
                className="h-9 px-3.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#050608] bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Backup (.json)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-medium text-[#F3F4F6] bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-amber-400" />
                <span>Import Backup (.json)</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={onRequestReset}
                className="h-9 px-3.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </section>

          {/* Bridge Environment */}
          <section className="nexus-glass-card rounded-xl p-5 flex flex-col gap-3">
            <h2 className="text-[13.5px] font-semibold text-[#F3F4F6] pb-2 border-b border-white/[0.07]">
              Tauri v2 Bridge Contract
            </h2>
            <div className="grid grid-cols-2 gap-3 text-[12px]">
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.07]">
                <div className="text-[#9CA3AF]">Runtime Mode</div>
                <div className="font-mono text-[#F3F4F6] mt-0.5">
                  {runtime === 'tauri' ? 'Tauri v2 Native' : 'Browser Preview'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-black/30 border border-white/[0.07]">
                <div className="text-[#9CA3AF]">Version / Shortcuts</div>
                <div className="font-mono tabular-nums text-[#F3F4F6] mt-0.5">
                  {APP_VERSION} · {shortcutCount} items
                </div>
              </div>
            </div>
            <div className="px-3 py-2 rounded-lg bg-black/35 border border-white/[0.07] font-mono text-[11px] leading-relaxed text-[#9CA3AF]">
              <div>invoke(&apos;get_system_telemetry&apos;)</div>
              <div>invoke(&apos;execute_shortcut&apos;, &#123; id, kind, command &#125;)</div>
              <div>invoke(&apos;list_active_ports&apos;) / invoke(&apos;kill_process&apos;)</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
