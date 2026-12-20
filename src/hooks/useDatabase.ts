import { useState, useEffect, useCallback, useRef } from "react";

const isTauri = !!(window as any).__TAURI_INTERNALS__;

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri) throw new Error("Not in Tauri context");
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

export interface Project {
  id: string;
  title: string;
  description: string;
  cover_color: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Chapter {
  id: string;
  project_id: string;
  title: string;
  subtitle: string;
  content: string;
  sort_order: number;
  word_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectStats {
  project_id: string;
  chapter_count: number;
  total_word_count: number;
}

export interface ProjectPosition {
  last_chapter_id: string | null;
  last_page: number;
}

export async function getProjectPosition(projectId: string): Promise<ProjectPosition> {
  if (!isTauri) return { last_chapter_id: null, last_page: 0 };
  try {
    return await tauriInvoke<ProjectPosition>("get_project_position", { projectId });
  } catch {
    return { last_chapter_id: null, last_page: 0 };
  }
}

export async function saveProjectPosition(projectId: string, chapterId: string, page: number): Promise<void> {
  if (!isTauri) return;
  try {
    await tauriInvoke("save_project_position", { projectId, chapterId, page });
  } catch (err) {
    console.error("Failed to save project position:", err);
  }
}

const COVER_COLORS = [
  "#2d1b4e", "#1b3a4e", "#4e1b1b", "#1b4e2d", "#4e3b1b",
  "#1b2d4e", "#3a1b4e", "#4e1b3a", "#1b4e4e", "#4e4e1b",
];

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<Record<string, ProjectStats>>({});
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isTauri) {
      setProjects([{
        id: "dev-project", title: "My First Book", description: "",
        cover_color: "#2d1b4e", sort_order: 0, created_at: "", updated_at: "",
      }]);
      setStats({ "dev-project": { project_id: "dev-project", chapter_count: 1, total_word_count: 0 } });
      setLoading(false);
      return;
    }
    try {
      const [data, statsData] = await Promise.all([
        tauriInvoke<Project[]>("list_projects"),
        tauriInvoke<ProjectStats[]>("get_all_project_stats"),
      ]);
      setProjects(data);
      const statsMap: Record<string, ProjectStats> = {};
      for (const s of statsData) statsMap[s.project_id] = s;
      setStats(statsMap);
    } catch (err) {
      console.error("Failed to load projects:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const createProject = useCallback(async (title: string) => {
    if (!isTauri) {
      const p: Project = {
        id: `proj-${Date.now()}`, title, description: "",
        cover_color: COVER_COLORS[Math.floor(Math.random() * COVER_COLORS.length)],
        sort_order: projects.length, created_at: "", updated_at: "",
      };
      setProjects(prev => [...prev, p]);
      return p;
    }
    const p = await tauriInvoke<Project>("create_project", { title });
    await refresh();
    return p;
  }, [projects.length, refresh]);

  const deleteProject = useCallback(async (projectId: string) => {
    if (isTauri) await tauriInvoke("delete_project", { projectId });
    setProjects(prev => prev.filter(p => p.id !== projectId));
  }, []);

  const renameProject = useCallback(async (projectId: string, title: string) => {
    if (isTauri) await tauriInvoke("rename_project", { projectId, title });
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, title } : p));
  }, []);

  return { projects, stats, loading, createProject, deleteProject, renameProject, refresh };
}

export function useProject() {
  const [projectId, setProjectId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isTauri) {
      setProjectId("dev-project");
      setLoading(false);
      return;
    }
    tauriInvoke<string>("get_default_project_id")
      .then(setProjectId)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return { projectId, loading };
}

export function useChapters(projectId: string | null) {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);

  // Immediately clear stale data when projectId changes
  useEffect(() => {
    setChapters([]);
    setLoading(true);
  }, [projectId]);

  const refresh = useCallback(async () => {
    if (!projectId) return;
    if (!isTauri) {
      setChapters([{
        id: `ch-${projectId}`, project_id: projectId, title: "Chapter 1",
        subtitle: "", content: "", sort_order: 0, word_count: 0,
        created_at: "", updated_at: "",
      }]);
      setLoading(false);
      return;
    }
    try {
      const data = await tauriInvoke<Chapter[]>("list_chapters", {
        projectId,
      });
      setChapters(data);
    } catch (err) {
      console.error("Failed to load chapters:", err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addChapter = useCallback(
    async (title: string) => {
      if (!projectId) return null;
      if (!isTauri) {
        const ch: Chapter = {
          id: `ch-${Date.now()}`, project_id: projectId, title,
          subtitle: "", content: "", sort_order: chapters.length,
          word_count: 0, created_at: "", updated_at: "",
        };
        setChapters((prev) => [...prev, ch]);
        return ch;
      }
      const ch = await tauriInvoke<Chapter>("create_chapter", {
        projectId,
        title,
      });
      setChapters((prev) => [...prev, ch]);
      return ch;
    },
    [projectId]
  );

  const renameChapter = useCallback(
    async (chapterId: string, subtitle: string) => {
      if (isTauri) await tauriInvoke("rename_chapter", { chapterId, subtitle });
      setChapters((prev) =>
        prev.map((ch) => (ch.id === chapterId ? { ...ch, subtitle } : ch))
      );
    },
    []
  );

  const deleteChapter = useCallback(
    async (chapterId: string) => {
      if (isTauri) await tauriInvoke("delete_chapter", { chapterId });
      setChapters((prev) => prev.filter((ch) => ch.id !== chapterId));
    },
    []
  );

  return { chapters, loading, addChapter, renameChapter, deleteChapter, refresh };
}

export function useAutoSave(chapterId: string | null) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<{ content: string; wordCount: number; chId: string } | null>(null);

  const save = useCallback(
    (content: string, wordCount: number) => {
      if (!chapterId) return;
      pendingSaveRef.current = { content, wordCount, chId: chapterId };
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(async () => {
        pendingSaveRef.current = null;
        if (!isTauri) return;
        try {
          await tauriInvoke("save_chapter_content", {
            chapterId,
            content,
            wordCount,
          });
        } catch (err) {
          console.error("Auto-save failed:", err);
        }
      }, 800);
    },
    [chapterId]
  );

  const saveNow = useCallback(
    async (content: string, wordCount: number) => {
      if (!chapterId) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      pendingSaveRef.current = null;
      if (!isTauri) return;
      try {
        await tauriInvoke("save_chapter_content", {
          chapterId,
          content,
          wordCount,
        });
      } catch (err) {
        console.error("Save failed:", err);
      }
    },
    [chapterId]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      const pending = pendingSaveRef.current;
      if (pending && isTauri) {
        tauriInvoke("save_chapter_content", {
          chapterId: pending.chId,
          content: pending.content,
          wordCount: pending.wordCount,
        }).catch(err => console.error("Cleanup save failed:", err));
      }
      pendingSaveRef.current = null;
    };
  }, [chapterId]);

  return { save, saveNow };
}
