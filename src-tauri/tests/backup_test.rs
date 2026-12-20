#[path = "../src/backup.rs"]
mod backup;

#[test]
fn test_tiptap_to_text() {
    let json = r#"{
        "type": "doc",
        "content": [
            {
                "type": "heading",
                "attrs": { "level": 1 },
                "content": [{ "type": "text", "text": "Chapter Title" }]
            },
            {
                "type": "paragraph",
                "content": [{ "type": "text", "text": "Some normal text here." }]
            },
            {
                "type": "sceneBlock",
                "attrs": { "mode": "action", "character": "Devil" },
                "content": [{ "type": "text", "text": "Walks through the gate" }]
            },
            {
                "type": "sceneBlock",
                "attrs": { "mode": "dialogue", "character": "Elena" },
                "content": [{ "type": "text", "text": "Where have you been?" }]
            },
            {
                "type": "sceneBlock",
                "attrs": { "mode": "setting", "character": "" },
                "content": [{ "type": "text", "text": "INT. CASTLE - NIGHT" }]
            },
            {
                "type": "sceneBlock",
                "attrs": { "mode": "camera", "character": "" },
                "content": [{ "type": "text", "text": "Slow zoom on face" }]
            }
        ]
    }"#;

    let result = backup::tiptap_json_to_text(json);
    println!("--- OUTPUT ---\n{}\n--- END ---", result);

    assert!(result.contains("# Chapter Title"));
    assert!(result.contains("Some normal text here."));
    assert!(result.contains("Action Devil: Walks through the gate"));
    assert!(result.contains("Dialogue Elena: Where have you been?"));
    assert!(result.contains("Setting: INT. CASTLE - NIGHT"));
    assert!(result.contains("Camera: Slow zoom on face"));
}

#[test]
fn test_write_backup_file() {
    let tmp = std::env::temp_dir().join("writersblock_test_backup");
    let _ = std::fs::remove_dir_all(&tmp);

    let json = r#"{
        "type": "doc",
        "content": [
            { "type": "paragraph", "content": [{ "type": "text", "text": "Hello world" }] },
            {
                "type": "sceneBlock",
                "attrs": { "mode": "dialogue", "character": "ELENA" },
                "content": [{ "type": "text", "text": "Test line" }]
            }
        ]
    }"#;

    backup::write_chapter_backup(&tmp, "My Project", "Chapter 1", 0, json).unwrap();

    let filepath = tmp.join("My Project").join("01 - Chapter 1.txt");
    assert!(filepath.exists());
    let content = std::fs::read_to_string(&filepath).unwrap();
    println!("--- FILE ---\n{}\n--- END ---", content);
    assert!(content.contains("=== Chapter 1 ==="));
    assert!(content.contains("Hello world"));
    assert!(content.contains("Dialogue ELENA: Test line"));

    let _ = std::fs::remove_dir_all(&tmp);
}
