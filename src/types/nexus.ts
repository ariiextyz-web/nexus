export type PageId = 'overview' | 'launcher' | 'ports' | 'widget' | 'settings';

export type ShortcutCategory = 'Sistem' | 'Aplikasi' | 'Folder' | 'CLI Snippet';

export type ShortcutActionType =
  | 'PowerShell'
  | 'Launch App'
  | 'Open Folder'
  | 'Copy Snippet';

export type ShortcutIconName =
  | 'refresh'
  | 'rotate'
  | 'trash'
  | 'plug'
  | 'zap'
  | 'activity'
  | 'terminal'
  | 'folder'
  | 'code'
  | 'globe'
  | 'shield'
  | 'cpu'
  | 'copy';

export interface ShortcutItem {
  id: string;
  name: string;
  description: string;
  category: ShortcutCategory;
  type: ShortcutActionType;
  command: string;
  icon: ShortcutIconName;
  pinned: boolean;
  destructive?: boolean;
  createdAt: string;
}

export type ConsoleLogLevel = 'INFO' | 'EXEC' | 'EXIT 0' | 'WARN' | 'ERR' | 'READY';

export interface ConsoleLogEntry {
  id: string;
  timestamp: string;
  level: ConsoleLogLevel;
  message: string;
}

export interface TelemetrySnapshot {
  cpuPercent: number;
  cpuMeta: string;
  cpuHistory: number[];
  memoryUsedGb: number;
  memoryTotalGb: number;
  memoryPercent: number;
  memoryMeta: string;
  gpuTempC: number;
  gpuMeta: string;
  gpuHistory: number[];
  netTotalMBps: number;
  netDownMBps: number;
  netUpMBps: number;
  netHistory: number[];
}

export type PortProtocol = 'TCP' | 'UDP';

export type PortStatus = 'LISTENING' | 'ESTABLISHED' | 'TIME_WAIT';

export interface ProcessPortEntry {
  id: string;
  port: number;
  pid: number;
  processName: string;
  protocol: PortProtocol;
  localAddress: string;
  status: PortStatus;
  memoryMb: number;
}

export type BlackHoleOpacity = 'low' | 'medium' | 'high';

export type TelemetryIntervalMs = 1000 | 2000 | 5000;

export type WidgetLayout = 'vertical' | 'horizontal' | 'compact';

export type WidgetAccent = 'amber' | 'silver';

export interface WidgetConfig {
  layout: WidgetLayout;
  accent: WidgetAccent;
  opacity: BlackHoleOpacity;
  showSparklines: boolean;
  clickThrough: boolean;
  alwaysOnTop: boolean;
  positionX: number;
  positionY: number;
}

export interface NexusSettings {
  alwaysOnTop: boolean;
  confirmDestructive: boolean;
  blackHoleOpacity: BlackHoleOpacity;
  telemetryIntervalMs: TelemetryIntervalMs;
  sidebarCollapsed: boolean;
  widget: WidgetConfig;
}

export interface CommandResult {
  ok: boolean;
  exitCode: number;
  durationMs: number;
  lines: string[];
  copiedText?: string;
}

export interface NexusBackupPayload {
  app: 'NEXUS';
  version: string;
  exportedAt: string;
  settings: NexusSettings;
  shortcuts: ShortcutItem[];
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warn';
}

export type BridgeRuntime = 'tauri' | 'browser';
