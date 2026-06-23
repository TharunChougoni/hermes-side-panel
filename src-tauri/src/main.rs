#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::{AppHandle, Emitter};

#[derive(Debug, Deserialize, Serialize)]
struct ChatMessage {
    role: String,
    content: serde_json::Value,
}

#[derive(Debug, Serialize)]
struct ChatRequest {
    model: String,
    messages: Vec<ChatMessage>,
    stream: bool,
}

#[derive(Debug, Deserialize)]
struct ChatErrorBody {
    error: Option<ChatError>,
}

#[derive(Debug, Deserialize)]
struct ChatError {
    message: Option<String>,
}

#[derive(Debug, Serialize, Clone)]
struct StreamPayload {
    chunk: Option<String>,
    done: bool,
    error: Option<String>,
}

fn read_env_value(key: &str) -> Option<String> {
    if let Ok(value) = std::env::var(key) {
        if !value.trim().is_empty() {
            return Some(value);
        }
    }

    let home = std::env::var("HOME").ok()?;
    let env_path = std::path::Path::new(&home).join(".hermes/.env");
    let env_text = std::fs::read_to_string(env_path).ok()?;

    for line in env_text.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        if let Some((name, value)) = line.split_once('=') {
            if name.trim() == key {
                return Some(value.trim().trim_matches('"').trim_matches('\'').to_string());
            }
        }
    }

    None
}

fn api_base_and_key() -> Result<(String, String), String> {
    let key = read_env_value("API_SERVER_KEY")
        .ok_or_else(|| "API_SERVER_KEY missing in ~/.hermes/.env".to_string())?;
    let port = read_env_value("API_SERVER_PORT").unwrap_or_else(|| "8642".to_string());
    Ok((format!("http://127.0.0.1:{port}"), key))
}

async fn hermes_json_request(method: &str, path: &str, body: Option<Value>) -> Result<Value, String> {
    if !path.starts_with('/') || path.starts_with("//") || path.contains("..") {
        return Err(format!("Refusing invalid Hermes API path: {path}"));
    }

    let (base_url, key) = api_base_and_key()?;
    let method = method
        .parse::<reqwest::Method>()
        .map_err(|error| format!("Invalid HTTP method {method}: {error}"))?;
    let url = format!("{base_url}{path}");
    let client = reqwest::Client::new();
    let mut request = client.request(method, url).bearer_auth(key);
    if let Some(body) = body {
        request = request.json(&body);
    }

    let response = request
        .send()
        .await
        .map_err(|error| format!("Hermes API request failed: {error}"))?;
    let status = response.status();
    let text = response
        .text()
        .await
        .map_err(|error| format!("Failed to read Hermes API response: {error}"))?;

    if !status.is_success() {
        return Err(format!("Hermes API returned {status}: {text}"));
    }

    serde_json::from_str(&text)
        .map_err(|error| format!("Failed to parse Hermes API JSON: {error}. Body: {text}"))
}

#[tauri::command]
async fn hermes_request(path: String, method: String, body: Option<Value>) -> Result<Value, String> {
    hermes_json_request(&method, &path, body).await
}

#[tauri::command]
async fn hermes_chat(session_id: String, message: Value) -> Result<Value, String> {
    let path = format!("/api/sessions/{session_id}/chat");
    hermes_json_request("POST", &path, Some(serde_json::json!({ "message": message }))).await
}

#[tauri::command]
async fn hermes_chat_stream(
    app: AppHandle,
    session_id: String,
    message: Value,
    stream_id: String,
) -> Result<(), String> {
    let event_name = format!("hermes-stream-{stream_id}");
    let emit = |payload: StreamPayload| -> Result<(), String> {
        app.emit(&event_name, payload)
            .map_err(|error| format!("Failed to emit Hermes stream event: {error}"))
    };

    let path = format!("/api/sessions/{session_id}/chat/stream");
    let (base_url, key) = api_base_and_key()?;
    let url = format!("{base_url}{path}");
    let mut response = reqwest::Client::new()
        .post(url)
        .bearer_auth(key)
        .json(&serde_json::json!({ "message": message }))
        .send()
        .await
        .map_err(|error| format!("Hermes stream request failed: {error}"))?;

    let status = response.status();
    if !status.is_success() {
        let text = response
            .text()
            .await
            .unwrap_or_else(|error| format!("Failed to read error response: {error}"));
        let message = format!("Hermes stream returned {status}: {text}");
        emit(StreamPayload {
            chunk: None,
            done: true,
            error: Some(message.clone()),
        })?;
        return Err(message);
    }

    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|error| format!("Failed to read Hermes stream chunk: {error}"))?
    {
        let text = String::from_utf8_lossy(&chunk).to_string();
        if !text.is_empty() {
            emit(StreamPayload {
                chunk: Some(text),
                done: false,
                error: None,
            })?;
        }
    }

    emit(StreamPayload {
        chunk: None,
        done: true,
        error: None,
    })
}

#[tauri::command]
async fn ask_hermes(messages: Vec<ChatMessage>) -> Result<String, String> {
    let key = read_env_value("API_SERVER_KEY")
        .ok_or_else(|| "API_SERVER_KEY missing in ~/.hermes/.env".to_string())?;
    let port = read_env_value("API_SERVER_PORT").unwrap_or_else(|| "8642".to_string());
    let model = read_env_value("API_SERVER_MODEL_NAME").unwrap_or_else(|| "hermes-agent".to_string());
    let url = format!("http://127.0.0.1:{port}/v1/chat/completions");

    let request = ChatRequest {
        model,
        messages,
        stream: false,
    };

    let http_response = reqwest::Client::new()
        .post(url)
        .bearer_auth(key)
        // Stable session id keeps this panel connected to one Hermes API transcript.
        .header("X-Hermes-Session-Id", "amos-side-panel")
        .header("X-Hermes-Session-Key", "amos-side-panel")
        .json(&request)
        .send()
        .await
        .map_err(|error| format!("Hermes API request failed: {error}"))?;

    let status = http_response.status();
    let response_text = http_response
        .text()
        .await
        .map_err(|error| format!("Failed to read Hermes API response: {error}"))?;

    if !status.is_success() {
        if let Ok(error_body) = serde_json::from_str::<ChatErrorBody>(&response_text) {
            if let Some(message) = error_body.error.and_then(|error| error.message) {
                return Err(format!("Hermes API returned {status}: {message}"));
            }
        }
        return Err(format!("Hermes API returned {status}: {response_text}"));
    }

    let response: serde_json::Value = serde_json::from_str(&response_text)
        .map_err(|error| format!("Failed to parse Hermes API response: {error}. Body: {response_text}"))?;

    response["choices"][0]["message"]["content"]
        .as_str()
        .map(ToString::to_string)
        .ok_or_else(|| format!("Unexpected Hermes API response: {response}"))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![ask_hermes, hermes_request, hermes_chat, hermes_chat_stream])
        .run(tauri::generate_context!())
        .expect("error while running Hermes side panel");
}
