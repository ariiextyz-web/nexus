import { INITIAL_PORTS } from '../data/defaults.ts';
import type {
  BridgeRuntime,
  CommandResult,
  ProcessPortEntry,
  ShortcutItem,
  TelemetrySnapshot,
} from '../types/nexus.ts';

interface TauriInternals {
  invoke?: <T = unknown>(
    cmd: string,
    args?: Record<string, unknown>,
  ) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

/**
 * Detects whether NEXUS is running inside a Tauri v2 desktop webview
 * or in a standard browser preview environment.
 */
export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.__TAURI_INTERNALS__?.invoke === 'function'
  );
}

export function getBridgeRuntime(): BridgeRuntime {
  return isTauriRuntime() ? 'tauri' : 'browser';
}

export function getRuntimeLabel(): string {
  return isTauriRuntime() ? 'Tauri v2 Native Bridge' : 'Browser Preview Simulation';
}

async function tauriInvoke<T>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T> {
  const invoke = window.__TAURI_INTERNALS__?.invoke;
  if (!invoke) {
    throw new Error('Tauri v2 invoke bridge is unavailable in this environment.');
  }
  return invoke<T>(command, args);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nextWave(
  history: number[],
  value: number,
  maxPoints = 28,
): number[] {
  const updated = [...history, value];
  if (updated.length > maxPoints) {
    return updated.slice(updated.length - maxPoints);
  }
  return updated;
}

export function createInitialTelemetry(): TelemetrySnapshot {
  return {
    cpuPercent: 24.2,
    cpuMeta: '4.1 GHz, 8C/16T',
    cpuHistory: [
      18, 21, 19, 22, 26, 23, 20, 22, 25, 29, 24, 21, 20, 23, 27, 25, 22, 24,
      28, 41, 26, 23, 25, 22, 20, 24, 23, 24.2,
    ],
    memoryUsedGb: 8.4,
    memoryTotalGb: 16.0,
    memoryPercent: 52.5,
    memoryMeta: '52.5%, DDR5',
    gpuTempC: 52,
    gpuMeta: 'RTX 4070, fan 35%',
    gpuHistory: [
      49, 49, 50, 50, 51, 50, 51, 51, 52, 52, 51, 52, 53, 52, 52, 53, 52, 52,
      53, 54, 53, 53, 52, 52, 52, 51, 52, 52,
    ],
    netTotalMBps: 14.2,
    netDownMBps: 11.4,
    netUpMBps: 2.8,
    netHistory: [
      6, 8, 7, 11, 9, 13, 10, 8, 12, 16, 11, 9, 18, 14, 12, 10, 21, 15, 11, 9,
      14, 12, 24, 17, 13, 10, 13, 14.2,
    ],
  };
}

let mockPortsCache: ProcessPortEntry[] = [...INITIAL_PORTS];

/**
 * Fetches live hardware telemetry from Tauri backend (`get_system_telemetry`)
 * or advances realistic smoothed simulation data in browser preview.
 */
export async function getSystemTelemetry(
  previous: TelemetrySnapshot,
): Promise<TelemetrySnapshot> {
  if (isTauriRuntime()) {
    try {
      return await tauriInvoke<TelemetrySnapshot>('get_system_telemetry');
    } catch {
      // Fall back gracefully if Rust command is not yet wired
    }
  }

  const cpuJitter = (Math.random() - 0.48) * 6.4;
  const cpuSpike = Math.random() > 0.9 ? 11 + Math.random() * 8 : 0;
  const cpuPercent = Number(
    clamp(previous.cpuPercent + cpuJitter + cpuSpike, 8.5, 86.0).toFixed(1),
  );
  const clockGhz = (3.4 + (cpuPercent / 100) * 1.4).toFixed(1);

  const memDelta = (Math.random() - 0.5) * 0.28;
  const memoryTotalGb = previous.memoryTotalGb;
  const memoryUsedGb = Number(
    clamp(previous.memoryUsedGb + memDelta, 5.8, memoryTotalGb - 1.2).toFixed(1),
  );
  const memoryPercent = Number(((memoryUsedGb / memoryTotalGb) * 100).toFixed(1));

  const gpuTarget = 46 + cpuPercent * 0.24;
  const gpuTempC = Math.round(
    clamp(previous.gpuTempC + (gpuTarget - previous.gpuTempC) * 0.22 + (Math.random() - 0.5) * 1.6, 44, 78),
  );
  const fanPercent = Math.round(clamp(28 + (gpuTempC - 42) * 1.15, 25, 85));

  const netSpike = Math.random() > 0.85 ? 6 + Math.random() * 14 : 0;
  const netDownMBps = Number(
    clamp(previous.netDownMBps + (Math.random() - 0.5) * 5.2 + netSpike, 1.4, 48.0).toFixed(1),
  );
  const netUpMBps = Number(
    clamp(previous.netUpMBps + (Math.random() - 0.5) * 1.6, 0.4, 14.5).toFixed(1),
  );
  const netTotalMBps = Number((netDownMBps + netUpMBps).toFixed(1));

  return {
    cpuPercent,
    cpuMeta: `${clockGhz} GHz, 8C/16T`,
    cpuHistory: nextWave(previous.cpuHistory, cpuPercent),
    memoryUsedGb,
    memoryTotalGb,
    memoryPercent,
    memoryMeta: `${memoryPercent}%, DDR5`,
    gpuTempC,
    gpuMeta: `RTX 4070, fan ${fanPercent}%`,
    gpuHistory: nextWave(previous.gpuHistory, gpuTempC),
    netTotalMBps,
    netDownMBps,
    netUpMBps,
    netHistory: nextWave(previous.netHistory, netTotalMBps),
  };
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.pointerEvents = 'none';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Executes a shortcut via Tauri v2 backend (`execute_shortcut`) or returns
 * realistic simulated terminal output in browser preview.
 */
export async function executeShortcut(
  shortcut: ShortcutItem,
): Promise<CommandResult> {
  const startedAt = performance.now();

  if (shortcut.type === 'Copy Snippet') {
    const copied = await copyToClipboard(shortcut.command);
    return {
      ok: copied,
      exitCode: copied ? 0 : 1,
      durationMs: Math.max(12, Math.round(performance.now() - startedAt)),
      copiedText: shortcut.command,
      lines: copied
        ? [
            `Copied snippet "${shortcut.name}" to clipboard`,
            shortcut.command,
          ]
        : ['Failed to access clipboard in current browser context.'],
    };
  }

  if (isTauriRuntime()) {
    try {
      return await tauriInvoke<CommandResult>('execute_shortcut', {
        id: shortcut.id,
        kind: shortcut.type,
        command: shortcut.command,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        exitCode: 1,
        durationMs: Math.round(performance.now() - startedAt),
        lines: [`Native bridge error: ${msg}`],
      };
    }
  }

  // Simulated desktop execution delay for snappy, tactile feedback
  const latency = 280 + Math.floor(Math.random() * 260);
  await sleep(latency);

  const durationMs = Math.round(performance.now() - startedAt);
  const lowerCmd = shortcut.command.toLowerCase();

  if (lowerCmd.includes('flushdns')) {
    return {
      ok: true,
      exitCode: 0,
      durationMs,
      lines: [
        "powershell.exe -Command 'ipconfig /flushdns'",
        'Windows IP Configuration',
        'Successfully flushed the DNS Resolver Cache.',
      ],
    };
  }

  if (lowerCmd.includes('explorer')) {
    return {
      ok: true,
      exitCode: 0,
      durationMs,
      lines: [
        "powershell.exe -Command 'Stop-Process -Name explorer -Force; Start-Process explorer'",
        'Terminated shell process explorer.exe (PID 11420).',
        'Restarted Windows Explorer desktop host (PID 19844).',
      ],
    };
  }

  if (lowerCmd.includes('temp')) {
    const freedMb = 310 + Math.floor(Math.random() * 480);
    const count = 142 + Math.floor(Math.random() * 190);
    return {
      ok: true,
      exitCode: 0,
      durationMs,
      lines: [
        `powershell.exe -Command '${shortcut.command}'`,
        `Removed ${count} stale files from %TEMP% cache.`,
        `Reclaimed ${freedMb} MB disk space (2 locked items skipped).`,
      ],
    };
  }

  if (lowerCmd.includes('netstat')) {
    const listeningCount = mockPortsCache.filter((p) => p.status === 'LISTENING').length;
    return {
      ok: true,
      exitCode: 0,
      durationMs,
      lines: [
        "powershell.exe -Command 'netstat -ano | findstr LISTENING'",
        `Found ${listeningCount} active listening endpoints (${mockPortsCache.length} tracked total).`,
        'Top ports: 1420 (vite.exe), 3000 (node.exe), 5432 (postgres.exe), 8080 (docker-proxy.exe).',
      ],
    };
  }

  if (lowerCmd.includes('powercfg')) {
    return {
      ok: true,
      exitCode: 0,
      durationMs,
      lines: [
        `powershell.exe -Command '${shortcut.command}'`,
        'Active Power Scheme GUID: 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c (High performance).',
      ],
    };
  }

  if (shortcut.type === 'Launch App') {
    return {
      ok: true,
      exitCode: 0,
      durationMs,
      lines: [
        `shell.spawn('${shortcut.command}')`,
        `Dispatched desktop application "${shortcut.name}" (preview simulation).`,
      ],
    };
  }

  if (shortcut.type === 'Open Folder') {
    return {
      ok: true,
      exitCode: 0,
      durationMs,
      lines: [
        `explorer.exe '${shortcut.command}'`,
        `Opened folder path "${shortcut.command}" (preview simulation).`,
      ],
    };
  }

  return {
    ok: true,
    exitCode: 0,
    durationMs,
    lines: [
      `powershell.exe -Command '${shortcut.command}'`,
      `Completed "${shortcut.name}" in preview simulation mode.`,
    ],
  };
}

/**
 * Lists local TCP/UDP ports & owning processes.
 */
export async function listActivePorts(): Promise<ProcessPortEntry[]> {
  if (isTauriRuntime()) {
    try {
      return await tauriInvoke<ProcessPortEntry[]>('list_active_ports');
    } catch {
      // Fallback below
    }
  }

  await sleep(160);
  return [...mockPortsCache].sort((a, b) => a.port - b.port);
}

export async function killProcessByPid(
  pid: number,
  processName: string,
): Promise<CommandResult> {
  const startedAt = performance.now();

  if (isTauriRuntime()) {
    try {
      return await tauriInvoke<CommandResult>('kill_process', { pid });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        exitCode: 1,
        durationMs: Math.round(performance.now() - startedAt),
        lines: [`Failed to terminate PID ${pid}: ${msg}`],
      };
    }
  }

  await sleep(240);
  mockPortsCache = mockPortsCache.filter((entry) => entry.pid !== pid);
  return {
    ok: true,
    exitCode: 0,
    durationMs: Math.round(performance.now() - startedAt),
    lines: [
      `powershell.exe -Command 'Stop-Process -Id ${pid} -Force'`,
      `Terminated process "${processName}" (PID ${pid}).`,
    ],
  };
}

export function resetMockPorts(): ProcessPortEntry[] {
  mockPortsCache = [...INITIAL_PORTS];
  return [...mockPortsCache];
}

/**
 * Window chrome controls ready for Tauri v2 Window API commands.
 */
export async function windowMinimize(): Promise<boolean> {
  if (isTauriRuntime()) {
    await tauriInvoke('window_minimize').catch(() => undefined);
    return true;
  }
  return false;
}

export async function windowToggleMaximize(): Promise<boolean> {
  if (isTauriRuntime()) {
    await tauriInvoke('window_toggle_maximize').catch(() => undefined);
    return true;
  }
  return false;
}

export async function windowClose(): Promise<boolean> {
  if (isTauriRuntime()) {
    await tauriInvoke('window_close').catch(() => undefined);
    return true;
  }
  return false;
}

export async function setAlwaysOnTop(enabled: boolean): Promise<boolean> {
  if (isTauriRuntime()) {
    await tauriInvoke('window_set_always_on_top', { enabled }).catch(
      () => undefined,
    );
    return true;
  }
  return false;
}

/**
 * Secondary frameless transparent Desktop Telemetry Widget window controls
 * for Tauri v2 (`?view=widget`).
 */
export async function openTelemetryWidgetWindow(): Promise<boolean> {
  if (isTauriRuntime()) {
    await tauriInvoke('open_telemetry_widget').catch(() => undefined);
    return true;
  }
  return false;
}

export async function closeTelemetryWidgetWindow(): Promise<boolean> {
  if (isTauriRuntime()) {
    await tauriInvoke('close_telemetry_widget').catch(() => undefined);
    return true;
  }
  return false;
}

export async function setWidgetClickThrough(enabled: boolean): Promise<boolean> {
  if (isTauriRuntime()) {
    await tauriInvoke('set_widget_click_through', { enabled }).catch(
      () => undefined,
    );
    return true;
  }
  return false;
}

export async function setWidgetAlwaysOnTop(enabled: boolean): Promise<boolean> {
  if (isTauriRuntime()) {
    await tauriInvoke('set_widget_always_on_top', { enabled }).catch(
      () => undefined,
    );
    return true;
  }
  return false;
}
