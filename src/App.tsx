import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { BlackHoleBackground } from './components/BlackHoleBackground.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { ConfirmModal } from './components/ConfirmModal.tsx';
import { OverviewPage } from './components/OverviewPage.tsx';
import { ProcessPortsPage } from './components/ProcessPortsPage.tsx';
import { QuickLauncherPage } from './components/QuickLauncherPage.tsx';
import { SettingsPage } from './components/SettingsPage.tsx';
import { ShortcutModal } from './components/ShortcutModal.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { TelemetryWidget } from './components/TelemetryWidget.tsx';
import { TitleBar } from './components/TitleBar.tsx';
import { WidgetStudioPage } from './components/WidgetStudioPage.tsx';
import {
  APP_VERSION,
  DEFAULT_SETTINGS,
  DEFAULT_SHORTCUTS,
  STORAGE_KEYS,
  createInitialLogs,
  formatTimeStamp,
} from './data/defaults.ts';
import {
  copyToClipboard,
  createInitialTelemetry,
  executeShortcut,
  getBridgeRuntime,
  getRuntimeLabel,
  getSystemTelemetry,
  killProcessByPid,
  listActivePorts,
  openTelemetryWidgetWindow,
  resetMockPorts,
  setAlwaysOnTop,
  setWidgetAlwaysOnTop,
  setWidgetClickThrough,
  windowClose,
  windowMinimize,
  windowToggleMaximize,
} from './services/systemBridge.ts';
import type {
  ConsoleLogEntry,
  ConsoleLogLevel,
  NexusBackupPayload,
  NexusSettings,
  PageId,
  ProcessPortEntry,
  ShortcutItem,
  TelemetrySnapshot,
  ToastNotice,
  WidgetConfig,
} from './types/nexus.ts';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface PendingConfirm {
  title: string;
  description: string;
  commandPreview?: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export default function App() {
  const isStandaloneWidget = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('view') === 'widget';
  }, []);

  const runtime = useMemo(() => getBridgeRuntime(), []);
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [settings, setSettings] = useState<NexusSettings>(() => {
    const saved = readStorage<Partial<NexusSettings>>(STORAGE_KEYS.settings, {});
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      widget: {
        ...DEFAULT_SETTINGS.widget,
        ...(saved.widget ?? {}),
      },
    };
  });
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>(() => {
    const saved = readStorage<ShortcutItem[] | null>(STORAGE_KEYS.shortcuts, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_SHORTCUTS;
  });
  const [logs, setLogs] = useState<ConsoleLogEntry[]>(() =>
    createInitialLogs(getRuntimeLabel()),
  );
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(() =>
    createInitialTelemetry(),
  );
  const telemetryRef = useRef<TelemetrySnapshot>(telemetry);
  telemetryRef.current = telemetry;
  const [ports, setPorts] = useState<ProcessPortEntry[]>([]);
  const [portsLoading, setPortsLoading] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [editingShortcut, setEditingShortcut] = useState<ShortcutItem | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [fullscreenWidgetPreview, setFullscreenWidgetPreview] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  // When running as Tauri v2 secondary transparent window (`?view=widget`), clear solid background
  useEffect(() => {
    if (!isStandaloneWidget) return;
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    return () => {
      document.documentElement.style.background = '';
      document.body.style.background = '';
    };
  }, [isStandaloneWidget]);

  const showToast = useCallback(
    (message: string, tone: ToastNotice['tone'] = 'info') => {
      const id = makeId('toast');
      setToast({ id, message, tone });
      window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, 2600);
    },
    [],
  );

  const appendLogs = useCallback(
    (items: Array<{ level: ConsoleLogLevel; message: string }>) => {
      const ts = formatTimeStamp();
      const newEntries: ConsoleLogEntry[] = items.map((item) => ({
        id: makeId('log'),
        timestamp: ts,
        level: item.level,
        message: item.message,
      }));
      setLogs((prev) => [...prev, ...newEntries].slice(-180));
    },
    [],
  );

  // Persist settings & shortcuts
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.shortcuts, JSON.stringify(shortcuts));
    } catch {
      // Ignore storage quota errors
    }
  }, [shortcuts]);

  // Live telemetry polling
  useEffect(() => {
    let active = true;
    const timer = window.setInterval(() => {
      void getSystemTelemetry(telemetryRef.current).then((next) => {
        if (active) setTelemetry(next);
      });
    }, settings.telemetryIntervalMs);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [settings.telemetryIntervalMs]);

  // Load ports once & when refreshing
  const refreshPorts = useCallback(async () => {
    setPortsLoading(true);
    try {
      const result = await listActivePorts();
      setPorts(result);
    } finally {
      setPortsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isStandaloneWidget) {
      void refreshPorts();
    }
  }, [isStandaloneWidget, refreshPorts]);

  // Global keyboard shortcuts (Ctrl+K for command palette, Escape exits fullscreen widget preview)
  useEffect(() => {
    if (isStandaloneWidget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape' && fullscreenWidgetPreview) {
        setFullscreenWidgetPreview(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenWidgetPreview, isStandaloneWidget]);

  const runShortcutNow = useCallback(
    async (shortcut: ShortcutItem) => {
      if (runningId) return;
      setRunningId(shortcut.id);

      appendLogs([
        {
          level: 'EXEC',
          message: `Running "${shortcut.name}" (${shortcut.type})`,
        },
      ]);

      try {
        const result = await executeShortcut(shortcut);
        const outputLogs: Array<{ level: ConsoleLogLevel; message: string }> =
          result.lines.map((line) => ({
            level: result.ok ? 'EXEC' : 'ERR',
            message: line,
          }));
        outputLogs.push({
          level: result.ok ? 'EXIT 0' : 'ERR',
          message: result.ok
            ? `Command finished in ${result.durationMs}ms`
            : `Command exited with code ${result.exitCode}`,
        });
        appendLogs(outputLogs);

        if (shortcut.type === 'Copy Snippet' && result.ok) {
          showToast(`Snippet "${shortcut.name}" disalin ke clipboard.`, 'success');
        } else if (result.ok) {
          showToast(`${shortcut.name} selesai (${result.durationMs}ms).`, 'success');
        } else {
          showToast(`Gagal menjalankan ${shortcut.name}.`, 'warn');
        }
      } finally {
        setRunningId(null);
      }
    },
    [appendLogs, runningId, showToast],
  );

  const handleExecuteShortcut = useCallback(
    (shortcut: ShortcutItem) => {
      if (shortcut.destructive && settings.confirmDestructive) {
        setPendingConfirm({
          title: `Jalankan "${shortcut.name}"?`,
          description:
            'Aksi ini ditandai sebagai aksi sistem sensitif/destruktif. Pastikan pekerjaan yang belum disimpan telah diamankan.',
          commandPreview: shortcut.command,
          confirmLabel: 'Eksekusi Sekarang',
          onConfirm: () => {
            setPendingConfirm(null);
            void runShortcutNow(shortcut);
          },
        });
        return;
      }
      void runShortcutNow(shortcut);
    },
    [runShortcutNow, settings.confirmDestructive],
  );

  const handleSaveShortcut = useCallback(
    (data: Omit<ShortcutItem, 'id' | 'createdAt'>, existingId?: string) => {
      if (existingId) {
        setShortcuts((prev) =>
          prev.map((item) =>
            item.id === existingId ? { ...item, ...data } : item,
          ),
        );
        appendLogs([
          { level: 'INFO', message: `Updated shortcut "${data.name}"` },
        ]);
        showToast(`Shortcut "${data.name}" diperbarui.`, 'success');
      } else {
        const created: ShortcutItem = {
          ...data,
          id: makeId('sc'),
          createdAt: new Date().toISOString(),
        };
        setShortcuts((prev) => [...prev, created]);
        appendLogs([
          { level: 'INFO', message: `Created shortcut "${data.name}"` },
        ]);
        showToast(`Shortcut "${data.name}" ditambahkan.`, 'success');
      }
    },
    [appendLogs, showToast],
  );

  const handleDeleteShortcut = useCallback(
    (shortcut: ShortcutItem) => {
      const doDelete = () => {
        setShortcuts((prev) => prev.filter((item) => item.id !== shortcut.id));
        appendLogs([
          { level: 'WARN', message: `Removed shortcut "${shortcut.name}"` },
        ]);
        showToast(`Shortcut "${shortcut.name}" dihapus.`, 'info');
      };

      if (settings.confirmDestructive) {
        setPendingConfirm({
          title: `Hapus "${shortcut.name}"?`,
          description:
            'Shortcut akan dihapus permanen dari Quick Launcher dan Dashboard.',
          commandPreview: shortcut.command,
          confirmLabel: 'Hapus',
          onConfirm: () => {
            setPendingConfirm(null);
            doDelete();
          },
        });
      } else {
        doDelete();
      }
    },
    [appendLogs, settings.confirmDestructive, showToast],
  );

  const handleTogglePin = useCallback((id: string) => {
    setShortcuts((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item,
      ),
    );
  }, []);

  const handleClearLogs = useCallback(() => {
    setLogs([]);
    showToast('Console log dibersihkan.', 'info');
  }, [showToast]);

  const handleCopyLogs = useCallback(async () => {
    const text = logs
      .map((entry) => `${entry.timestamp} [${entry.level}] ${entry.message}`)
      .join('\n');
    if (!text) {
      showToast('Tidak ada log untuk disalin.', 'warn');
      return;
    }
    const ok = await copyToClipboard(text);
    showToast(
      ok ? 'Output console disalin ke clipboard.' : 'Gagal menyalin log.',
      ok ? 'success' : 'warn',
    );
  }, [logs, showToast]);

  const handleExportLogs = useCallback(() => {
    const text = logs
      .map((entry) => `${entry.timestamp} [${entry.level}] ${entry.message}`)
      .join('\n');
    const blob = new Blob([text || 'NEXUS console log is empty.\n'], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-console-${Date.now()}.log`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File log berhasil diekspor.', 'success');
  }, [logs, showToast]);

  const handleCopyPort = useCallback(
    async (entry: ProcessPortEntry) => {
      const ok = await copyToClipboard(String(entry.port));
      appendLogs([
        {
          level: 'INFO',
          message: `Copied port ${entry.port} (${entry.processName}) to clipboard`,
        },
      ]);
      showToast(
        ok ? `Port ${entry.port} disalin.` : 'Gagal menyalin port.',
        ok ? 'success' : 'warn',
      );
    },
    [appendLogs, showToast],
  );

  const handleKillProcess = useCallback(
    (entry: ProcessPortEntry) => {
      const runKill = async () => {
        const res = await killProcessByPid(entry.pid, entry.processName);
        appendLogs(
          res.lines.map((line) => ({
            level: res.ok ? 'WARN' : 'ERR',
            message: line,
          })),
        );
        if (res.ok) {
          setPorts((prev) => prev.filter((item) => item.pid !== entry.pid));
          showToast(
            `Proses ${entry.processName} (PID ${entry.pid}) dihentikan.`,
            'success',
          );
        } else {
          showToast(`Gagal menghentikan PID ${entry.pid}.`, 'warn');
        }
      };

      if (settings.confirmDestructive) {
        setPendingConfirm({
          title: `Hentikan ${entry.processName}?`,
          description: `Menutup paksa proses PID ${entry.pid} yang menggunakan port ${entry.port} (${entry.protocol}).`,
          commandPreview: `Stop-Process -Id ${entry.pid} -Force`,
          confirmLabel: 'Kill Process',
          onConfirm: () => {
            setPendingConfirm(null);
            void runKill();
          },
        });
      } else {
        void runKill();
      }
    },
    [appendLogs, settings.confirmDestructive, showToast],
  );

  const handleResetMockPorts = useCallback(() => {
    const restored = resetMockPorts();
    setPorts(restored);
    appendLogs([{ level: 'INFO', message: 'Restored default port snapshot.' }]);
    showToast('Daftar port dikembalikan ke snapshot awal.', 'info');
  }, [appendLogs, showToast]);

  const handleUpdateSettings = useCallback(
    (partial: Partial<NexusSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        if (typeof partial.alwaysOnTop === 'boolean') {
          void setAlwaysOnTop(partial.alwaysOnTop).then((handled) => {
            if (!handled) {
              showToast(
                `Always on Top: ${partial.alwaysOnTop ? 'ON' : 'OFF'} (aktif saat di-bundle Tauri v2).`,
                'info',
              );
            }
          });
        }
        return next;
      });
    },
    [showToast],
  );

  const handleUpdateWidget = useCallback(
    (partial: Partial<WidgetConfig>) => {
      setSettings((prev) => ({
        ...prev,
        widget: {
          ...prev.widget,
          ...partial,
        },
      }));
      if (typeof partial.clickThrough === 'boolean') {
        void setWidgetClickThrough(partial.clickThrough).then((handled) => {
          if (!handled) {
            showToast(
              `Click-through ${partial.clickThrough ? 'aktif' : 'nonaktif'} (diterapkan di Tauri v2).`,
              'info',
            );
          }
        });
      }
      if (typeof partial.alwaysOnTop === 'boolean') {
        void setWidgetAlwaysOnTop(partial.alwaysOnTop).then((handled) => {
          if (!handled) {
            showToast(
              `Widget Always on Top: ${partial.alwaysOnTop ? 'ON' : 'OFF'} (aktif di Tauri v2).`,
              'info',
            );
          }
        });
      }
    },
    [showToast],
  );

  const handleLaunchNativeWidget = useCallback(async () => {
    const handled = await openTelemetryWidgetWindow();
    if (handled) {
      appendLogs([
        { level: 'INFO', message: 'Spawned native telemetry-widget window.' },
      ]);
      showToast('Telemetry widget dipin ke desktop Windows.', 'success');
    } else {
      appendLogs([
        {
          level: 'INFO',
          message:
            'Browser preview: open Fullscreen Preview or bundle with Tauri v2 to pin on Windows desktop.',
        },
      ]);
      setFullscreenWidgetPreview(true);
      showToast(
        'Menampilkan pratinjau desktop fullscreen (tekan Esc untuk kembali).',
        'info',
      );
    }
  }, [appendLogs, showToast]);

  const handleCopyText = useCallback(
    async (text: string) => {
      const ok = await copyToClipboard(text);
      showToast(
        ok ? 'Konfigurasi Tauri v2 disalin ke clipboard.' : 'Gagal menyalin konfigurasi.',
        ok ? 'success' : 'warn',
      );
    },
    [showToast],
  );

  const handleExportBackup = useCallback(() => {
    const payload: NexusBackupPayload = {
      app: 'NEXUS',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      settings,
      shortcuts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    appendLogs([{ level: 'INFO', message: 'Exported JSON backup archive.' }]);
    showToast('Backup JSON berhasil diunduh.', 'success');
  }, [appendLogs, settings, shortcuts, showToast]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<NexusBackupPayload>;
        if (!Array.isArray(parsed.shortcuts)) {
          showToast('Format backup JSON tidak valid.', 'warn');
          return;
        }
        setShortcuts(parsed.shortcuts);
        if (parsed.settings) {
          setSettings((prev) => ({
            ...prev,
            ...parsed.settings,
            widget: {
              ...prev.widget,
              ...(parsed.settings?.widget ?? {}),
            },
          }));
        }
        appendLogs([
          {
            level: 'INFO',
            message: `Restored ${parsed.shortcuts.length} shortcuts from ${file.name}`,
          },
        ]);
        showToast(
          `Backup dipulihkan (${parsed.shortcuts.length} shortcut).`,
          'success',
        );
      } catch {
        showToast('Gagal membaca file JSON backup.', 'warn');
      }
    },
    [appendLogs, showToast],
  );

  const handleRequestReset = useCallback(() => {
    setPendingConfirm({
      title: 'Reset NEXUS ke default?',
      description:
        'Semua shortcut kustom dan pengaturan akan dikembalikan ke konfigurasi bawaan.',
      confirmLabel: 'Reset Defaults',
      onConfirm: () => {
        setPendingConfirm(null);
        setSettings(DEFAULT_SETTINGS);
        setShortcuts(DEFAULT_SHORTCUTS);
        appendLogs([{ level: 'WARN', message: 'Settings and shortcuts reset to defaults.' }]);
        showToast('Pengaturan dan shortcut dikembalikan ke default.', 'info');
      },
    });
  }, [appendLogs, showToast]);

  const handleWindowControl = useCallback(
    async (action: 'minimize' | 'maximize' | 'close') => {
      let handled = false;
      if (action === 'minimize') handled = await windowMinimize();
      if (action === 'maximize') handled = await windowToggleMaximize();
      if (action === 'close') handled = await windowClose();
      if (!handled) {
        const labelMap = {
          minimize: 'Window Minimize',
          maximize: 'Window Maximize',
          close: 'Window Close',
        };
        showToast(`${labelMap[action]} siap dijalankan di Tauri v2.`, 'info');
      }
    },
    [showToast],
  );

  const pinnedShortcuts = useMemo(
    () => shortcuts.filter((item) => item.pinned),
    [shortcuts],
  );

  // Pure standalone transparent widget mode for Tauri v2 secondary window (`/?view=widget`)
  if (isStandaloneWidget) {
    return (
      <div className="w-screen h-screen bg-transparent flex items-start justify-start p-2 overflow-hidden">
        <TelemetryWidget
          telemetry={telemetry}
          config={settings.widget}
          standalone
        />
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden flex flex-col bg-[#050608] text-[#F3F4F6]">
      {/* Gargantua Black Hole layered ambient backdrop */}
      <BlackHoleBackground opacity={settings.blackHoleOpacity} />

      {/* Custom Frameless Windows 11 Title Bar */}
      <TitleBar
        runtime={runtime}
        onOpenPalette={() => setPaletteOpen(true)}
        onMinimize={() => void handleWindowControl('minimize')}
        onToggleMaximize={() => void handleWindowControl('maximize')}
        onClose={() => void handleWindowControl('close')}
      />

      {/* Main Desktop Shell */}
      <div className="relative z-10 flex-1 min-h-0 flex overflow-hidden">
        <Sidebar
          activePage={activePage}
          collapsed={settings.sidebarCollapsed}
          runtime={runtime}
          onSelectPage={setActivePage}
          onToggleCollapse={() =>
            handleUpdateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })
          }
        />

        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          {activePage === 'overview' && (
            <OverviewPage
              telemetry={telemetry}
              pinnedShortcuts={pinnedShortcuts}
              runningId={runningId}
              logs={logs}
              onExecuteShortcut={handleExecuteShortcut}
              onClearLogs={handleClearLogs}
              onCopyLogs={() => void handleCopyLogs()}
              onExportLogs={handleExportLogs}
              onManageShortcuts={() => setActivePage('launcher')}
              onOpenWidget={() => setActivePage('widget')}
            />
          )}

          {activePage === 'launcher' && (
            <QuickLauncherPage
              shortcuts={shortcuts}
              runningId={runningId}
              onExecute={handleExecuteShortcut}
              onAddNew={() => {
                setEditingShortcut(null);
                setShortcutModalOpen(true);
              }}
              onEdit={(sc) => {
                setEditingShortcut(sc);
                setShortcutModalOpen(true);
              }}
              onDelete={handleDeleteShortcut}
              onTogglePin={handleTogglePin}
            />
          )}

          {activePage === 'ports' && (
            <ProcessPortsPage
              ports={ports}
              loading={portsLoading}
              onRefresh={() => void refreshPorts()}
              onResetMock={handleResetMockPorts}
              onCopyPort={(entry) => void handleCopyPort(entry)}
              onKillProcess={handleKillProcess}
            />
          )}

          {activePage === 'widget' && (
            <WidgetStudioPage
              telemetry={telemetry}
              config={settings.widget}
              runtime={runtime}
              onUpdateWidget={handleUpdateWidget}
              onLaunchNativeWidget={() => void handleLaunchNativeWidget()}
              onEnterFullscreenPreview={() => setFullscreenWidgetPreview(true)}
              onCopyConfig={(text) => void handleCopyText(text)}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              settings={settings}
              runtime={runtime}
              shortcutCount={shortcuts.length}
              onUpdateSettings={handleUpdateSettings}
              onExportBackup={handleExportBackup}
              onImportBackup={(file) => void handleImportBackup(file)}
              onRequestReset={handleRequestReset}
            />
          )}
        </main>
      </div>

      {/* Fullscreen Desktop Overlay Preview */}
      {fullscreenWidgetPreview && (
        <div className="fixed inset-0 z-50 bg-[#04060A]">
          <img
            src="/assets/aistudio/image_f5c26db8.png"
            alt="Windows 11 desktop full-scale widget preview"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover select-none"
          />

          <div
            className="absolute z-10"
            style={{
              left: `${settings.widget.positionX}%`,
              top: `${settings.widget.positionY}%`,
            }}
          >
            <TelemetryWidget
              telemetry={telemetry}
              config={settings.widget}
              onExpandMain={() => setFullscreenWidgetPreview(false)}
            />
          </div>

          <button
            type="button"
            onClick={() => setFullscreenWidgetPreview(false)}
            className="fixed bottom-12 left-1/2 -translate-x-1/2 z-20 h-9 px-4 rounded-full inline-flex items-center gap-2 text-[12px] font-medium text-[#F3F4F6] bg-black/70 hover:bg-black/85 border border-white/15 backdrop-blur-xl shadow-2xl transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit Fullscreen Preview (Esc)</span>
          </button>
        </div>
      )}

      {/* Overlays & Modals */}
      <CommandPalette
        open={paletteOpen}
        shortcuts={shortcuts}
        onClose={() => setPaletteOpen(false)}
        onExecute={handleExecuteShortcut}
        onNavigate={setActivePage}
      />

      <ShortcutModal
        open={shortcutModalOpen}
        editingShortcut={editingShortcut}
        onClose={() => setShortcutModalOpen(false)}
        onSave={handleSaveShortcut}
      />

      <ConfirmModal
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title ?? ''}
        description={pendingConfirm?.description ?? ''}
        commandPreview={pendingConfirm?.commandPreview}
        confirmLabel={pendingConfirm?.confirmLabel}
        onConfirm={() => pendingConfirm?.onConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />

      {/* Ephemeral non-intrusive toast notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-lg text-[12px] font-medium backdrop-blur-xl border shadow-2xl transition-all ${
            toast.tone === 'success'
              ? 'bg-[#0C1210]/90 border-emerald-500/35 text-emerald-200'
              : toast.tone === 'warn'
                ? 'bg-[#17110C]/90 border-amber-500/40 text-amber-200'
                : 'bg-[#0D1016]/90 border-white/[0.14] text-[#F3F4F6]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
