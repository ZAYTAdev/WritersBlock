import { useState, useEffect, useCallback, useRef } from "react";

const isTauri = !!(window as any).__TAURI_INTERNALS__;

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri) throw new Error("Not in Tauri context");
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

export interface WritingStats {
  total_words: number;
  total_sessions: number;
  total_seconds: number;
  today_words: number;
  today_seconds: number;
  streak_days: number;
  avg_words_per_session: number;
  projects: ProjectWritingStats[];
}

export interface ProjectWritingStats {
  project_id: string;
  project_title: string;
  total_words: number;
  total_seconds: number;
  session_count: number;
}

interface LocalSession {
  date: string;
  projectId: string;
  projectTitle?: string;
  wordsWritten: number;
  durationSeconds: number;
}

const INACTIVITY_TIMEOUT = 120_000;
const LOCAL_SESSIONS_KEY = "wb-writing-sessions";

function getLocalSessions(): LocalSession[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_SESSIONS_KEY) || "[]");
  } catch { return []; }
}

function saveLocalSession(session: LocalSession) {
  const sessions = getLocalSessions();
  sessions.push(session);
  localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(sessions));
}

function computeLocalStats(): WritingStats {
  const sessions = getLocalSessions();
  const today = new Date().toISOString().slice(0, 10);

  let total_words = 0, total_seconds = 0, today_words = 0, today_seconds = 0;
  const byProject: Record<string, { title: string; words: number; seconds: number; count: number }> = {};

  for (const s of sessions) {
    total_words += s.wordsWritten;
    total_seconds += s.durationSeconds;
    if (s.date === today) {
      today_words += s.wordsWritten;
      today_seconds += s.durationSeconds;
    }
    if (!byProject[s.projectId]) byProject[s.projectId] = { title: s.projectTitle || s.projectId, words: 0, seconds: 0, count: 0 };
    byProject[s.projectId].words += s.wordsWritten;
    byProject[s.projectId].seconds += s.durationSeconds;
    byProject[s.projectId].count++;
  }

  const dates = [...new Set(sessions.map(s => s.date))].sort().reverse();
  let streak_days = 0;
  if (dates.length > 0) {
    const todayMs = new Date(today).getTime();
    const firstMs = new Date(dates[0]).getTime();
    const dayDiff = (todayMs - firstMs) / 86400000;
    if (dayDiff <= 1) {
      streak_days = 1;
      for (let i = 1; i < dates.length; i++) {
        const prev = new Date(dates[i - 1]).getTime();
        const curr = new Date(dates[i]).getTime();
        if (prev - curr <= 86400000) streak_days++;
        else break;
      }
    }
  }

  return {
    total_words,
    total_sessions: sessions.length,
    total_seconds,
    today_words,
    today_seconds,
    streak_days,
    avg_words_per_session: sessions.length > 0 ? Math.round(total_words / sessions.length) : 0,
    projects: Object.entries(byProject).map(([id, data]) => ({
      project_id: id,
      project_title: data.title,
      total_words: data.words,
      total_seconds: data.seconds,
      session_count: data.count,
    })),
  };
}

export function useWritingSession(projectId: string | null, chapterId: string | null, projectTitle?: string) {
  const sessionIdRef = useRef<string | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const startWordCountRef = useRef(0);
  const lastWordCountRef = useRef(0);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(false);
  const projectIdRef = useRef(projectId);
  const projectTitleRef = useRef(projectTitle);
  projectIdRef.current = projectId;
  projectTitleRef.current = projectTitle;

  const endSession = useCallback(async () => {
    if (!sessionIdRef.current) return;

    if (startTimeRef.current) {
      elapsedRef.current += (Date.now() - startTimeRef.current) / 1000;
    }

    const wordsWritten = Math.max(0, lastWordCountRef.current - startWordCountRef.current);
    const duration = Math.round(elapsedRef.current);

    activeRef.current = false;

    if (duration > 5) {
      if (isTauri) {
        try {
          await tauriInvoke("end_writing_session", {
            sessionId: sessionIdRef.current,
            wordsWritten,
            durationSeconds: duration,
          });
        } catch (err) {
          console.error("Failed to end writing session:", err);
        }
      } else {
        saveLocalSession({
          date: new Date().toISOString().slice(0, 10),
          projectId: projectIdRef.current || "dev-project",
          projectTitle: projectTitleRef.current || projectIdRef.current || "Untitled",
          wordsWritten,
          durationSeconds: duration,
        });
      }
    }

    sessionIdRef.current = null;
    startTimeRef.current = null;
    elapsedRef.current = 0;
    startWordCountRef.current = 0;
  }, []);

  const startSession = useCallback(async (wordCount: number) => {
    if (!projectId) return;

    if (isTauri) {
      try {
        const id = await tauriInvoke<string>("start_writing_session", {
          projectId,
          chapterId,
        });
        sessionIdRef.current = id;
      } catch (err) {
        console.error("Failed to start writing session:", err);
      }
    } else {
      sessionIdRef.current = `local-${Date.now()}`;
    }

    startTimeRef.current = Date.now();
    elapsedRef.current = 0;
    startWordCountRef.current = wordCount;
    lastWordCountRef.current = wordCount;
    activeRef.current = true;
  }, [projectId, chapterId]);

  const onActivity = useCallback((wordCount: number) => {
    lastWordCountRef.current = wordCount;

    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);

    if (!activeRef.current && !sessionIdRef.current) {
      startSession(wordCount);
    } else if (!activeRef.current && sessionIdRef.current) {
      startTimeRef.current = Date.now();
      activeRef.current = true;
    }

    inactivityTimerRef.current = setTimeout(() => {
      if (activeRef.current && startTimeRef.current) {
        elapsedRef.current += (Date.now() - startTimeRef.current) / 1000;
        startTimeRef.current = null;
        activeRef.current = false;
      }
    }, INACTIVITY_TIMEOUT);
  }, [startSession]);

  useEffect(() => {
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      endSession();
    };
  }, [projectId, chapterId, endSession]);

  return { onActivity, endSession };
}

export function useWritingStats() {
  const [stats, setStats] = useState<WritingStats | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isTauri) {
      setStats(computeLocalStats());
      setLoading(false);
      return;
    }
    try {
      const data = await tauriInvoke<WritingStats>("get_writing_stats");
      setStats(data);
    } catch (err) {
      console.error("Failed to load writing stats:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { stats, loading, refresh };
}
