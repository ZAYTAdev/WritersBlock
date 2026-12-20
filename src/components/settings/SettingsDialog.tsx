import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { AppSettings } from "../../hooks/useSettings";

const isTauri = !!(window as any).__TAURI_INTERNALS__;

interface DataDirInfo {
  current_dir: string;
  db_path: string;
  backup_dir: string;
}

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdate: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  onRefreshProjects?: () => void;
}

const FONT_FAMILIES = [
  { label: "Clash Display", value: "Clash Display" },
  { label: "Georgia", value: "Georgia" },
  { label: "Times New Roman", value: "Times New Roman" },
  { label: "System UI", value: "system-ui" },
  { label: "Courier New", value: "Courier New" },
];

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32];

const FONT_COLORS = [
  { label: "Warm Gold", value: "#d4a574" },
  { label: "Bright Gold", value: "#e8c89a" },
  { label: "Warm White", value: "#f0e6d2" },
  { label: "Pure White", value: "#ffffff" },
  { label: "Sky Blue", value: "#7eb8da" },
  { label: "Emerald", value: "#7eda7e" },
  { label: "Violet", value: "#b07edc" },
  { label: "Muted Tan", value: "#8a7560" },
];

const AUTO_SAVE_OPTIONS = [
  { label: "400ms (Fast)", value: 400 },
  { label: "800ms (Default)", value: 800 },
  { label: "1500ms (Relaxed)", value: 1500 },
  { label: "3000ms (Slow)", value: 3000 },
];

type Tab = "appearance" | "editor" | "storage";

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "8px 16px",
        borderRadius: "8px",
        border: "none",
        background: active ? "var(--accent-gold-dim)" : "transparent",
        color: active ? "var(--text-heading)" : "var(--text-secondary)",
        fontFamily: "var(--font-display)",
        fontSize: "13px",
        fontWeight: active ? 600 : 400,
        cursor: "pointer",
        transition: "all 0.15s",
      }}
    >
      {label}
    </button>
  );
}

function SettingRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 0",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      <span
        style={{
          color: "var(--text-secondary)",
          fontFamily: "var(--font-display)",
          fontSize: "13px",
        }}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

function Select({
  value,
  options,
  onChange,
}: {
  value: string | number;
  options: { label: string; value: string | number }[];
  onChange: (val: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        background: "var(--bg-input)",
        color: "var(--text-primary)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "6px",
        padding: "6px 10px",
        fontFamily: "var(--font-display)",
        fontSize: "12px",
        cursor: "pointer",
        outline: "none",
        minWidth: "140px",
      }}
    >
      {options.map((opt) => (
        <option key={String(opt.value)} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export default function SettingsDialog({
  isOpen,
  onClose,
  settings,
  onUpdate,
  onRefreshProjects,
}: SettingsDialogProps) {
  const [tab, setTab] = useState<Tab>("appearance");
  const [dataDirInfo, setDataDirInfo] = useState<DataDirInfo | null>(null);
  const [changingDir, setChangingDir] = useState(false);
  const [dirMessage, setDirMessage] = useState("");

  const loadDataDir = useCallback(async () => {
    if (!isTauri) {
      setDataDirInfo({ current_dir: "Browser (localStorage)", db_path: "localStorage", backup_dir: "N/A" });
      return;
    }
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const info = await invoke<DataDirInfo>("get_data_dir");
      setDataDirInfo(info);
    } catch (err) {
      console.error("Failed to load data dir:", err);
    }
  }, []);

  useEffect(() => {
    if (isOpen) loadDataDir();
  }, [isOpen, loadDataDir]);

  const handleChangeDir = useCallback(async () => {
    if (!isTauri) return;
    setChangingDir(true);
    setDirMessage("");
    try {
      const { open } = await import("@tauri-apps/plugin-dialog");
      const selected = await open({ directory: true, title: "Choose save location" });
      if (selected) {
        const { invoke } = await import("@tauri-apps/api/core");
        const msg = await invoke<string>("change_data_dir", { newDir: selected });
        setDirMessage(msg);
        await loadDataDir();
      }
    } catch (err) {
      setDirMessage(`Error: ${err}`);
    } finally {
      setChangingDir(false);
    }
  }, [loadDataDir]);

  const handleOpenFolder = useCallback(async () => {
    if (!isTauri || !dataDirInfo) return;
    try {
      const { revealItemInDir } = await import("@tauri-apps/plugin-opener");
      await revealItemInDir(dataDirInfo.db_path);
    } catch (err) {
      console.error("Failed to open folder:", err);
    }
  }, [dataDirInfo]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.6)",
              zIndex: 200,
            }}
          />

          {/* Dialog */}
          <div
            onClick={onClose}
            style={{
              position: "fixed",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 201,
            }}
          >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "480px",
              maxHeight: "80vh",
              background: "var(--bg-sidebar)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "16px",
              boxShadow: "0 24px 48px rgba(0,0,0,0.5)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: "20px 24px 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <h2
                style={{
                  color: "var(--text-heading)",
                  fontFamily: "var(--font-display)",
                  fontSize: "18px",
                  fontWeight: 600,
                  margin: 0,
                }}
              >
                Settings
              </h2>
              <button
                onClick={onClose}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  fontSize: "20px",
                  cursor: "pointer",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  transition: "color 0.15s",
                  lineHeight: 1,
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color = "var(--text-primary)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "var(--text-muted)")
                }
              >
                ✕
              </button>
            </div>

            {/* Tabs */}
            <div
              style={{
                padding: "12px 24px 0",
                display: "flex",
                gap: "4px",
              }}
            >
              <TabButton
                label="Appearance"
                active={tab === "appearance"}
                onClick={() => setTab("appearance")}
              />
              <TabButton
                label="Editor"
                active={tab === "editor"}
                onClick={() => setTab("editor")}
              />
              <TabButton
                label="Storage"
                active={tab === "storage"}
                onClick={() => setTab("storage")}
              />
            </div>

            {/* Content */}
            <div
              style={{
                padding: "16px 24px 24px",
                overflowY: "auto",
                flex: 1,
              }}
            >
              {tab === "appearance" && (
                <div>
                  {/* Theme Toggle */}
                  <SettingRow label="Theme">
                    <div style={{ display: "flex", gap: "4px" }}>
                      {(["dark", "light"] as const).map((t) => (
                        <button
                          key={t}
                          onClick={() => onUpdate("theme", t)}
                          style={{
                            padding: "6px 14px",
                            borderRadius: "6px",
                            border:
                              settings.theme === t
                                ? "1.5px solid var(--accent-gold)"
                                : "1px solid var(--border-subtle)",
                            background:
                              settings.theme === t
                                ? "var(--accent-gold-dim)"
                                : "var(--bg-input)",
                            color:
                              settings.theme === t
                                ? "var(--text-heading)"
                                : "var(--text-secondary)",
                            fontFamily: "var(--font-display)",
                            fontSize: "12px",
                            fontWeight: settings.theme === t ? 600 : 400,
                            cursor: "pointer",
                            transition: "all 0.15s",
                            textTransform: "capitalize",
                          }}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </SettingRow>

                  {/* Font Family */}
                  <SettingRow label="Font">
                    <Select
                      value={settings.fontFamily}
                      options={FONT_FAMILIES.map((f) => ({
                        label: f.label,
                        value: f.value,
                      }))}
                      onChange={(v) => onUpdate("fontFamily", v)}
                    />
                  </SettingRow>

                  {/* Font Size */}
                  <SettingRow label="Font Size">
                    <Select
                      value={settings.fontSize}
                      options={FONT_SIZES.map((s) => ({
                        label: `${s}px${s === 16 ? " (default)" : ""}`,
                        value: s,
                      }))}
                      onChange={(v) => onUpdate("fontSize", parseInt(v, 10))}
                    />
                  </SettingRow>

                  {/* Font Color */}
                  <SettingRow label="Text Color">
                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        flexWrap: "wrap",
                        justifyContent: "flex-end",
                        maxWidth: "220px",
                      }}
                    >
                      {FONT_COLORS.map((c) => (
                        <button
                          key={c.value}
                          title={c.label}
                          onClick={() => onUpdate("fontColor", c.value)}
                          style={{
                            width: "24px",
                            height: "24px",
                            borderRadius: "50%",
                            border:
                              settings.fontColor === c.value
                                ? "2px solid var(--accent-gold)"
                                : "2px solid transparent",
                            background: c.value,
                            cursor: "pointer",
                            transition: "border-color 0.15s",
                            outline:
                              settings.fontColor === c.value
                                ? "2px solid var(--bg-sidebar)"
                                : "none",
                            outlineOffset: "-4px",
                          }}
                        />
                      ))}
                    </div>
                  </SettingRow>
                </div>
              )}

              {tab === "editor" && (
                <div>
                  {/* Auto-save Interval */}
                  <SettingRow label="Auto-save Delay">
                    <Select
                      value={settings.autoSaveMs}
                      options={AUTO_SAVE_OPTIONS.map((o) => ({
                        label: o.label,
                        value: o.value,
                      }))}
                      onChange={(v) => onUpdate("autoSaveMs", parseInt(v, 10))}
                    />
                  </SettingRow>
                </div>
              )}

              {tab === "storage" && (
                <div>
                  <SettingRow label="Save Location">
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      {isTauri && (
                        <>
                          <button
                            onClick={handleOpenFolder}
                            style={{
                              padding: "6px 12px",
                              borderRadius: "6px",
                              border: "1px solid var(--border-subtle)",
                              background: "var(--bg-input)",
                              color: "var(--text-secondary)",
                              fontFamily: "var(--font-display)",
                              fontSize: "11px",
                              cursor: "pointer",
                            }}
                          >
                            Open
                          </button>
                          <button
                            onClick={handleChangeDir}
                            disabled={changingDir}
                            style={{
                              padding: "6px 12px",
                              borderRadius: "6px",
                              border: "1px solid var(--border-subtle)",
                              background: "var(--accent-gold-dim)",
                              color: "var(--text-heading)",
                              fontFamily: "var(--font-display)",
                              fontSize: "11px",
                              cursor: changingDir ? "wait" : "pointer",
                              opacity: changingDir ? 0.6 : 1,
                            }}
                          >
                            {changingDir ? "..." : "Change"}
                          </button>
                        </>
                      )}
                    </div>
                  </SettingRow>

                  {dataDirInfo && (
                    <div style={{ marginTop: "8px" }}>
                      <div style={{
                        background: "var(--bg-input)",
                        borderRadius: "8px",
                        padding: "12px",
                        fontSize: "11px",
                        color: "var(--text-muted)",
                        fontFamily: "monospace",
                        wordBreak: "break-all",
                        lineHeight: 1.6,
                      }}>
                        <div><strong style={{ color: "var(--text-secondary)" }}>Database:</strong> {dataDirInfo.db_path}</div>
                        <div><strong style={{ color: "var(--text-secondary)" }}>Backups:</strong> {dataDirInfo.backup_dir}</div>
                      </div>
                    </div>
                  )}

                  {dirMessage && (
                    <div style={{
                      marginTop: "12px",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      background: dirMessage.startsWith("Error") ? "rgba(192,57,43,0.15)" : "rgba(46,204,113,0.15)",
                      color: dirMessage.startsWith("Error") ? "#e74c3c" : "#2ecc71",
                      fontSize: "12px",
                      lineHeight: 1.5,
                    }}>
                      {dirMessage}
                    </div>
                  )}

                  <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: "16px", paddingTop: "16px" }}>
                    <SettingRow label="Refresh Projects">
                      <button
                        onClick={() => { onRefreshProjects?.(); setDirMessage("Projects refreshed."); }}
                        style={{
                          padding: "6px 14px",
                          borderRadius: "6px",
                          border: "1px solid var(--border-subtle)",
                          background: "var(--bg-input)",
                          color: "var(--text-secondary)",
                          fontFamily: "var(--font-display)",
                          fontSize: "11px",
                          cursor: "pointer",
                        }}
                      >
                        Refresh
                      </button>
                    </SettingRow>
                    <p style={{
                      fontSize: "11px",
                      color: "var(--text-muted)",
                      marginTop: "8px",
                      lineHeight: 1.5,
                    }}>
                      If you moved your save files to this location from another PC, click Refresh to reload all projects and stats.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
