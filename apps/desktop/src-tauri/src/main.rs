#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod files;
use files::Files;
use serde_json::{json, Value};
use std::{
    fs,
    path::PathBuf,
    sync::{Mutex, MutexGuard},
    time::Duration,
};
use tauri::{AppHandle, DragDropEvent, Emitter, Manager, State, WebviewWindow, WindowEvent};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

type Store = Mutex<Files>;
type Result<T> = std::result::Result<T, String>;
fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}
fn lock(store: &Store) -> Result<MutexGuard<'_, Files>> {
    store.lock().map_err(err)
}

fn settings(app: &AppHandle) -> Result<PathBuf> {
    if let Some(dir) = std::env::var_os("FQ4R_TEST_USER_DATA") {
        return Ok(PathBuf::from(dir).join("settings.json"));
    }
    Ok(app
        .path()
        .app_config_dir()
        .map_err(err)?
        .join("settings.json"))
}

#[tauri::command]
async fn open_input(
    window: WebviewWindow,
    state: State<'_, Store>,
    mode: String,
    title: String,
    filter: String,
    token: Option<String>,
) -> Result<Option<Value>> {
    let app = window.app_handle();
    let config = settings(app)?;
    let path = match mode.as_str() {
        "restore" => {
            let legacy = app
                .path()
                .config_dir()
                .map_err(err)?
                .join("FQ4R Save Editor/settings.json");
            let file = if std::env::var_os("FQ4R_TEST_USER_DATA").is_some()
                || config.try_exists().map_err(err)?
            {
                &config
            } else {
                &legacy
            };
            if !file.try_exists().map_err(err)? {
                return Ok(None);
            }
            let value: Value =
                serde_json::from_slice(&fs::read(file).map_err(err)?).map_err(err)?;
            let path =
                PathBuf::from(value["gameFolder"].as_str().ok_or(
                    "저장된 폴더 설정이 올바르지 않습니다. 게임 폴더를 다시 선택해주세요.",
                )?);
            if !path.is_absolute() || !path.is_dir() {
                return Err(
                    "저장된 폴더 설정을 읽지 못했습니다. 게임 폴더를 다시 선택해주세요.".into(),
                );
            }
            path
        }
        "drop" => {
            let (_, mut paths) = lock(&state)?
                .dropped
                .take()
                .filter(|(id, _)| Some(id) == token.as_ref())
                .ok_or("Invalid drop")?;
            if paths.len() != 1 {
                return Err("파일 또는 폴더를 하나씩 선택해주세요.".into());
            }
            paths.remove(0)
        }
        "file" | "folder" => {
            let dialog = app.dialog().file().set_parent(&window).set_title(title);
            let selection = if mode == "file" {
                dialog
                    .add_filter(filter, &["dat"])
                    .add_filter("*", &["*"])
                    .blocking_pick_file()
            } else {
                dialog.blocking_pick_folder()
            };
            let Some(file) = selection else {
                return Ok(None);
            };
            file.into_path().map_err(err)?
        }
        _ => return Err("Invalid mode".into()),
    };
    lock(&state)?.open(&path, &config).map(Some).map_err(err)
}

#[tauri::command]
async fn load_save(state: State<'_, Store>, id: String) -> Result<Value> {
    lock(&state)?.load(&id).map_err(err)
}

#[tauri::command]
async fn write_save(
    window: WebviewWindow,
    state: State<'_, Store>,
    id: String,
    data: Vec<u8>,
    save_as: bool,
    title: String,
    filter: String,
) -> Result<Option<Value>> {
    let target = if save_as {
        let source = lock(&state)?.path(&id).map_err(err)?;
        let Some(file) = window
            .app_handle()
            .dialog()
            .file()
            .set_parent(&window)
            .set_title(title)
            .add_filter(filter, &["dat"])
            .set_directory(source.parent().unwrap())
            .set_file_name(source.file_name().unwrap().to_string_lossy())
            .blocking_save_file()
        else {
            return Ok(None);
        };
        Some(file.into_path().map_err(err)?)
    } else {
        None
    };
    state
        .try_lock()
        .map_err(|_| "이미 저장 중입니다.")?
        .save(&id, target, &data)
        .map(Some)
        .map_err(err)
}

#[tauri::command]
fn watch_save(
    state: State<'_, Store>,
    id: Option<String>,
    baseline: Option<Vec<u8>>,
) -> Result<()> {
    let mut files = lock(&state)?;
    files.watch = match id {
        None => None,
        Some(id) => {
            let path = files.path(&id).map_err(err)?;
            let bytes = match baseline {
                Some(bytes) => bytes,
                None => files::read(&path).map_err(err)?,
            };
            Some((id, bytes))
        }
    };
    Ok(())
}

#[tauri::command]
fn open_link(app: AppHandle, url: String) -> Result<()> {
    match url.as_str() {
        "https://github.com/jseo12/fq4r-editor" | "https://ridicorp.com/ridibatang/" => {
            app.opener().open_url(url, None::<&str>).map_err(err)
        }
        _ => Err("Invalid link".into()),
    }
}

fn main() {
    tauri::Builder::default()
        .manage(Store::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_opener::Builder::new()
                .open_js_links_on_click(false)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            open_input, load_save, write_save, watch_save, open_link
        ])
        .on_window_event(|webview, event| {
            if let WindowEvent::DragDrop(DragDropEvent::Drop {
                paths, position, ..
            }) = event
            {
                let token = uuid::Uuid::new_v4().to_string();
                let store = webview.state::<Store>();
                if let Ok(mut files) = store.lock() {
                    files.dropped = Some((token.clone(), paths.clone()));
                    let _ = webview.emit(
                        "save-drop",
                        json!({"token":token,"x":position.x,"y":position.y}),
                    );
                };
            }
        })
        .setup(|app| {
            let mut window =
                tauri::WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?
                    .on_navigation(|url| {
                        matches!(
                            (url.scheme(), url.host_str()),
                            ("tauri", Some("localhost"))
                                | ("http" | "https", Some("tauri.localhost"))
                        ) || (cfg!(debug_assertions)
                            && url.origin().ascii_serialization() == "http://127.0.0.1:5174")
                    })
                    .on_new_window(|_, _| tauri::webview::NewWindowResponse::Deny);
            if let Some(dir) = std::env::var_os("FQ4R_TEST_USER_DATA") {
                window = window.data_directory(PathBuf::from(dir).join("webview"));
            }
            window.build()?;
            let handle = app.handle().clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(Duration::from_secs(1));
                let store = handle.state::<Store>();
                let id = store.lock().ok().and_then(|mut files| files.changed());
                if let Some(id) = id {
                    let _ = handle.emit("save-changed", id);
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Failed to start FQ4R Save Editor");
}
