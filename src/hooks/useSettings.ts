import { useState, useEffect, useCallback } from "react";

const isTauri = !!(window as any).__TAURI_INTERNALS__;

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri) throw new Error("Not in Tauri context");
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

export interface AppSettings {
  theme: "dark" | "light";
  fontFamily: string;
  fontSize: number;
  fontColor: string;
  autoSaveMs: number;
}

const DEFAULTS: AppSettings = {
  theme: "dark",
  fontFamily: "Clash Display",
  fontSize: 16,
  fontColor: "#d4a574",
  autoSaveMs: 800,
};

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      if (!isTauri) {
        const stored = localStorage.getItem("wb-settings");
        if (stored) {
          try {
            setSettings({ ...DEFAULTS, ...JSON.parse(stored) });
          } catch { /* ignore */ }
        }
        setLoaded(true);
        return;
      }
      try {
        const map = await tauriInvoke<Record<string, string>>("get_all_settings");
        setSettings({
          theme: (map.theme as "dark" | "light") || DEFAULTS.theme,
          fontFamily: map.fontFamily || DEFAULTS.fontFamily,
          fontSize: map.fontSize ? parseInt(map.fontSize, 10) : DEFAULTS.fontSize,
          fontColor: map.fontColor || DEFAULTS.fontColor,
          autoSaveMs: map.autoSaveMs ? parseInt(map.autoSaveMs, 10) : DEFAULTS.autoSaveMs,
        });
      } catch (err) {
        console.error("Failed to load settings:", err);
      }
      setLoaded(true);
    })();
  }, []);

  const update = useCallback(async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings(prev => {
      const next = { ...prev, [key]: value };
      if (!isTauri) {
        localStorage.setItem("wb-settings", JSON.stringify(next));
      }
      return next;
    });
    if (isTauri) {
      try {
        await tauriInvoke("set_setting", { key, value: String(value) });
      } catch (err) {
        console.error("Failed to save setting:", err);
      }
    }
  }, []);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.theme);
  }, [settings.theme]);

  // Apply font settings as CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--font-display", `'${settings.fontFamily}', system-ui, sans-serif`);
    root.style.setProperty("--editor-font-size", `${settings.fontSize}px`);
    root.style.setProperty("--text-primary", settings.fontColor);
  }, [settings.fontFamily, settings.fontSize, settings.fontColor]);

  return { settings, update, loaded };
}
