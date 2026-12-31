use serde::Serialize;
use std::collections::{HashMap, VecDeque};
use std::os::windows::process::CommandExt;
use std::process::Command;
use std::sync::Mutex;
use std::time::Instant;
use sysinfo::{Networks, System};
use tauri::{AppHandle, Manager, State, WebviewUrl, WebviewWindowBuilder};

const CREATE_NO_WINDOW: u32 = 0x08000000;

struct TelemetryState {
    sys: Mutex<System>,
    networks: Mutex<Networks>,
    cpu_history: Mutex<VecDeque<f64>>,
    gpu_history: Mutex<VecDeque<f64>>,
    net_history: Mutex<VecDeque<f64>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TelemetrySnapshot {
    cpu_percent: f64,
    cpu_meta: String,
    cpu_history: Vec<f64>,
    memory_used_gb: f64,
    memory_total_gb: f64,
    memory_percent: f64,
    memory_meta: String,
    gpu_temp_c: i32,
    gpu_meta: String,
    gpu_history: Vec<f64>,
    net_total_m_bps: f64,
    net_down_m_bps: f64,
    net_up_m_bps: f64,
    net_history: Vec<f64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CommandResult {
    ok: bool,
    exit_code: i32,
    duration_ms: u128,
    lines: Vec<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ProcessPortEntry {
    id: String,
    port: u16,
    protocol: String,
    pid: u32,
    process_name: String,
    local_address: String,
    status: String,
}

fn push_history(queue: &mut VecDeque<f64>, val: f64) -> Vec<f64> {
    if queue.len() >= 28 {
        queue.pop_front();
    }
    queue.push_back(val);
    queue.iter().copied().collect()
}

#[tauri::command]
fn get_system_telemetry(state: State<TelemetryState>) -> TelemetrySnapshot {
    let mut sys = state.sys.lock().unwrap();
    sys.refresh_cpu_usage(); sys.refresh_memory();
    let cpu = ((sys.global_cpu_usage() as f64) * 10.0).round() / 10.0;
    let cores = sys.cpus().len();
    let ghz = sys.cpus().first().map(|c| (c.frequency() as f64 / 1000.0 * 10.0).round() / 10.0).unwrap_or(3.6);
    let tot = ((sys.total_memory() as f64 / 1_073_741_824.0) * 10.0).round() / 10.0;
    let used = ((sys.used_memory() as f64 / 1_073_741_824.0) * 10.0).round() / 10.0;
    let mem_pct = if tot > 0.0 { ((used / tot) * 1000.0).round() / 10.0 } else { 0.0 };
    let mut nets = state.networks.lock().unwrap();
    nets.refresh(true);
    let (mut rx, mut tx) = (0u64, 0u64);
    for (_, d) in nets.iter() { rx += d.received(); tx += d.transmitted(); }
    let down = ((rx as f64 / 1_048_576.0) * 10.0).round() / 10.0;
    let up = ((tx as f64 / 1_048_576.0) * 10.0).round() / 10.0;
    let net_tot = ((down + up) * 10.0).round() / 10.0;

    let (gpu, gpu_label) = Command::new("nvidia-smi")
        .args(["--query-gpu=temperature.gpu,name", "--format=csv,noheader,nounits"])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .ok()
        .and_then(|o| {
            let s = String::from_utf8_lossy(&o.stdout).trim().to_string();
            let parts: Vec<&str> = s.split(',').map(|x| x.trim()).collect();
            if parts.len() >= 2 {
                let t = parts[0].parse::<i32>().unwrap_or(48);
                let name = parts[1].replace("NVIDIA GeForce ", "");
                Some((t, format!("{} (Native Sensor)", name)))
            } else { None }
        })
        .unwrap_or_else(|| ((45.0 + cpu * 0.22).round() as i32, "System Thermal Est.".to_string()));

    TelemetrySnapshot {
        cpu_percent: cpu, cpu_meta: format!("{} GHz, {} Threads", ghz, cores),
        cpu_history: push_history(&mut state.cpu_history.lock().unwrap(), cpu),
        memory_used_gb: used, memory_total_gb: tot, memory_percent: mem_pct, memory_meta: format!("{}% Used", mem_pct),
        gpu_temp_c: gpu, gpu_meta: gpu_label,
        gpu_history: push_history(&mut state.gpu_history.lock().unwrap(), gpu as f64),
        net_total_m_bps: net_tot, net_down_m_bps: down, net_up_m_bps: up,
        net_history: push_history(&mut state.net_history.lock().unwrap(), net_tot),
    }
}

#[tauri::command]
fn execute_shortcut(kind: String, command: String) -> CommandResult {
    let start = Instant::now();

    if kind == "Launch App" {
        let res = Command::new("cmd")
            .args(["/C", "start", "", &command])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn();
        let duration_ms = start.elapsed().as_millis();
        return match res {
            Ok(_) => CommandResult {
                ok: true,
                exit_code: 0,
                duration_ms,
                lines: vec![format!("Dispatched application: {}", command)],
            },
            Err(e) => CommandResult {
                ok: false,
                exit_code: 1,
                duration_ms,
                lines: vec![format!("Failed to launch app: {}", e)],
            },
        };
    }

    if kind == "Open Folder" {
        let res = Command::new("explorer.exe").arg(&command).spawn();
        let duration_ms = start.elapsed().as_millis();
        return match res {
            Ok(_) => CommandResult {
                ok: true,
                exit_code: 0,
                duration_ms,
                lines: vec![format!("Opened folder in Explorer: {}", command)],
            },
            Err(e) => CommandResult {
                ok: false,
                exit_code: 1,
                duration_ms,
                lines: vec![format!("Failed to open folder: {}", e)],
            },
        };
    }

    let output = Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", &command])
        .creation_flags(CREATE_NO_WINDOW)
        .output();

    let duration_ms = start.elapsed().as_millis();
    match output {
        Ok(out) => {
            let code = out.status.code().unwrap_or(if out.status.success() { 0 } else { 1 });
            let mut lines: Vec<String> = String::from_utf8_lossy(&out.stdout)
                .lines()
                .map(|l| l.trim().to_string())
                .filter(|l| !l.is_empty())
                .collect();
            let err_lines: Vec<String> = String::from_utf8_lossy(&out.stderr)
                .lines()
                .map(|l| l.trim().to_string())
                .filter(|l| !l.is_empty())
                .collect();
            lines.extend(err_lines);
            if lines.is_empty() {
                lines.push("Command executed successfully (EXIT 0).".to_string());
            }
            CommandResult {
                ok: out.status.success(),
                exit_code: code,
                duration_ms,
                lines,
            }
        }
        Err(e) => CommandResult {
            ok: false,
            exit_code: 1,
            duration_ms,
            lines: vec![format!("PowerShell execution error: {}", e)],
        },
    }
}

#[tauri::command]
fn list_active_ports(state: State<TelemetryState>) -> Vec<ProcessPortEntry> {
    let mut sys = state.sys.lock().unwrap();
    sys.refresh_processes(sysinfo::ProcessesToUpdate::All, true);
    let mut pid_names: HashMap<u32, String> = HashMap::new();
    for (pid, proc_) in sys.processes() {
        pid_names.insert(pid.as_u32(), proc_.name().to_string_lossy().to_string());
    }

    let output = Command::new("netstat")
        .args(["-ano"])
        .creation_flags(CREATE_NO_WINDOW)
        .output();

    let mut entries = Vec::new();
    if let Ok(out) = output {
        let text = String::from_utf8_lossy(&out.stdout);
        for line in text.lines() {
            let parts: Vec<&str> = line.split_whitespace().collect();
            if parts.len() >= 4 && (parts[0] == "TCP" || parts[0] == "UDP") {
                let protocol = parts[0].to_string();
                let local = parts[1].to_string();
                let (status, pid_str) = if protocol == "TCP" && parts.len() >= 5 {
                    (parts[3].to_string(), parts[4])
                } else {
                    ("OPEN".to_string(), parts[parts.len() - 1])
                };

                if status != "LISTENING" && protocol == "TCP" {
                    continue;
                }

                if let (Some(port_str), Ok(pid)) = (local.rsplit(':').next(), pid_str.parse::<u32>()) {
                    if let Ok(port) = port_str.parse::<u16>() {
                        let proc_name = pid_names
                            .get(&pid)
                            .cloned()
                            .unwrap_or_else(|| "System".to_string());
                        entries.push(ProcessPortEntry {
                            id: format!("{}-{}-{}", protocol, port, pid),
                            port,
                            protocol,
                            pid,
                            process_name: proc_name,
                            local_address: local,
                            status,
                        });
                    }
                }
            }
        }
    }
    entries.sort_by_key(|e| e.port);
    entries.dedup_by(|a, b| a.port == b.port && a.protocol == b.protocol && a.pid == b.pid);
    entries
}

#[tauri::command]
fn kill_process(pid: u32) -> CommandResult {
    let start = Instant::now();
    let output = Command::new("taskkill")
        .args(["/F", "/PID", &pid.to_string()])
        .creation_flags(CREATE_NO_WINDOW)
        .output();
    let duration_ms = start.elapsed().as_millis();

    match output {
        Ok(out) => CommandResult {
            ok: out.status.success(),
            exit_code: out.status.code().unwrap_or(1),
            duration_ms,
            lines: vec![String::from_utf8_lossy(&out.stdout).trim().to_string()],
        },
        Err(e) => CommandResult {
            ok: false,
            exit_code: 1,
            duration_ms,
            lines: vec![format!("Failed to kill PID {}: {}", pid, e)],
        },
    }
}

#[tauri::command]
fn window_minimize(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.minimize();
    }
}

#[tauri::command]
fn window_toggle_maximize(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        if win.is_maximized().unwrap_or(false) {
            let _ = win.unmaximize();
        } else {
            let _ = win.maximize();
        }
    }
}

#[tauri::command]
fn window_close(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.close();
    }
}

#[tauri::command]
fn window_set_always_on_top(app: AppHandle, enabled: bool) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_always_on_top(enabled);
    }
}

#[tauri::command]
fn open_telemetry_widget(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("widget") {
        let _ = win.show();
        let _ = win.set_focus();
        return Ok(());
    }
    WebviewWindowBuilder::new(&app, "widget", WebviewUrl::App("index.html?view=widget".into()))
        .title("NEXUS Telemetry Widget")
        .inner_size(340.0, 210.0)
        .decorations(false)
        .transparent(true)
        .always_on_top(true)
        .skip_taskbar(true)
        .build()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn close_telemetry_widget(app: AppHandle) {
    if let Some(win) = app.get_webview_window("widget") {
        let _ = win.close();
    }
}

#[tauri::command]
fn set_widget_click_through(app: AppHandle, enabled: bool) {
    if let Some(win) = app.get_webview_window("widget") {
        let _ = win.set_ignore_cursor_events(enabled);
    }
}

#[tauri::command]
fn set_widget_always_on_top(app: AppHandle, enabled: bool) {
    if let Some(win) = app.get_webview_window("widget") {
        let _ = win.set_always_on_top(enabled);
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut sys = System::new_all();
    sys.refresh_cpu_usage();
    let networks = Networks::new_with_refreshed_list();

    tauri::Builder::default()
        .manage(TelemetryState {
            sys: Mutex::new(sys),
            networks: Mutex::new(networks),
            cpu_history: Mutex::new(VecDeque::with_capacity(28)),
            gpu_history: Mutex::new(VecDeque::with_capacity(28)),
            net_history: Mutex::new(VecDeque::with_capacity(28)),
        })
        .invoke_handler(tauri::generate_handler![
            get_system_telemetry,
            execute_shortcut,
            list_active_ports,
            kill_process,
            window_minimize,
            window_toggle_maximize,
            window_close,
            window_set_always_on_top,
            open_telemetry_widget,
            close_telemetry_widget,
            set_widget_click_through,
            set_widget_always_on_top
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
