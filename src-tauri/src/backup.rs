use serde_json::Value;
use std::fs;
use std::path::PathBuf;

fn sanitize_filename(name: &str) -> String {
    name.chars()
        .map(|c| if c.is_alphanumeric() || c == ' ' || c == '-' || c == '_' { c } else { '_' })
        .collect::<String>()
        .trim()
        .to_string()
}

fn extract_text(node: &Value) -> String {
    match node {
        Value::Object(obj) => {
            if let Some(Value::String(text)) = obj.get("text") {
                let mut result = text.clone();
                if let Some(Value::Array(marks)) = obj.get("marks") {
                    for mark in marks {
                        if let Some(Value::String(mark_type)) = mark.get("type") {
                            match mark_type.as_str() {
                                "bold" => result = format!("**{}**", result),
                                "italic" => result = format!("_{}_", result),
                                _ => {}
                            }
                        }
                    }
                }
                return result;
            }
            if let Some(Value::Array(content)) = obj.get("content") {
                return content.iter().map(extract_text).collect::<String>();
            }
            String::new()
        }
        _ => String::new(),
    }
}

pub fn tiptap_json_to_text(json_str: &str) -> String {
    let doc: Value = match serde_json::from_str(json_str) {
        Ok(v) => v,
        Err(_) => return json_str.to_string(),
    };

    let content = match doc.get("content") {
        Some(Value::Array(arr)) => arr,
        _ => return String::new(),
    };

    let mut lines: Vec<String> = Vec::new();

    for node in content {
        let node_type = node.get("type").and_then(|t| t.as_str()).unwrap_or("");
        let text = extract_text(node);

        match node_type {
            "heading" => {
                let level = node
                    .get("attrs")
                    .and_then(|a| a.get("level"))
                    .and_then(|l| l.as_u64())
                    .unwrap_or(1);
                let prefix = "#".repeat(level as usize);
                lines.push(format!("{} {}", prefix, text));
                lines.push(String::new());
            }
            "sceneBlock" => {
                let attrs = node.get("attrs");
                let mode = attrs
                    .and_then(|a| a.get("mode"))
                    .and_then(|m| m.as_str())
                    .unwrap_or("action");
                let character = attrs
                    .and_then(|a| a.get("character"))
                    .and_then(|c| c.as_str())
                    .unwrap_or("");

                let mode_label = match mode {
                    "action" => "Action",
                    "dialogue" => "Dialogue",
                    "setting" => "Setting",
                    "camera" => "Camera",
                    other => other,
                };

                if !character.is_empty() {
                    lines.push(format!("{} {}: {}", mode_label, character, text));
                } else {
                    lines.push(format!("{}: {}", mode_label, text));
                }
            }
            "blockquote" => {
                lines.push(format!("> {}", text));
            }
            "horizontalRule" => {
                lines.push("---".to_string());
            }
            "paragraph" | _ => {
                lines.push(text);
            }
        }
    }

    lines.join("\n")
}

pub fn write_chapter_backup(
    backup_dir: &PathBuf,
    project_title: &str,
    chapter_title: &str,
    chapter_sort_order: i32,
    content: &str,
) -> Result<(), String> {
    let project_dir = backup_dir.join(sanitize_filename(project_title));
    fs::create_dir_all(&project_dir).map_err(|e| e.to_string())?;

    let filename = format!(
        "{:02} - {}.txt",
        chapter_sort_order + 1,
        sanitize_filename(chapter_title)
    );
    let filepath = project_dir.join(filename);

    let readable_text = tiptap_json_to_text(content);

    let header = format!("=== {} ===\n\n", chapter_title);
    let full_content = format!("{}{}", header, readable_text);

    fs::write(&filepath, &full_content).map_err(|e| e.to_string())?;
    Ok(())
}
