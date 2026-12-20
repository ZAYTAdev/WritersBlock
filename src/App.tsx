import { useState, useCallback, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { type Editor } from "@tiptap/react";
import Sidebar from "./components/layout/Sidebar";
import WriterEditor from "./components/editor/Editor";
import HomeView from "./components/home/HomeView";
import SettingsDialog from "./components/settings/SettingsDialog";
import StatsPanel from "./components/stats/StatsPanel";
import { useProjects, useChapters, useAutoSave, getProjectPosition, saveProjectPosition } from "./hooks/useDatabase";
import { useSettings } from "./hooks/useSettings";
import { useWritingSession } from "./hooks/useWritingSession";

type View = "editor" | "home";

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export default function App() {
  const { projects, stats, loading: projectsLoading, createProject, deleteProject, refresh: refreshProjects } = useProjects();
  const { settings, update: updateSetting } = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);

  const [view, setView] = useState<View>("home");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [sidebarMinimized, setSidebarMinimized] = useState(false);
  const editorRef = useRef<Editor | null>(null);
  const contentCacheRef = useRef<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(0);
  const currentPageRef = useRef(0);

  const { chapters: dbChapters, loading: chaptersLoading, addChapter, renameChapter: dbRenameChapter } = useChapters(activeProjectId);
  const { save: autoSave, saveNow } = useAutoSave(activeChapterId);
  const activeProjectTitle = projects.find(p => p.id === activeProjectId)?.title;
  const { onActivity: onWritingActivity, endSession: endWritingSession } = useWritingSession(activeProjectId, activeChapterId, activeProjectTitle);
  const onWritingActivityRef = useRef(onWritingActivity);
  const endWritingSessionRef = useRef(endWritingSession);

  const activeChapterIdRef = useRef<string | null>(null);
  const autoSaveRef = useRef(autoSave);
  const saveNowRef = useRef(saveNow);
  const isLoadingContentRef = useRef(false);

  useEffect(() => { activeChapterIdRef.current = activeChapterId; }, [activeChapterId]);
  useEffect(() => { autoSaveRef.current = autoSave; }, [autoSave]);
  useEffect(() => { saveNowRef.current = saveNow; }, [saveNow]);
  useEffect(() => { onWritingActivityRef.current = onWritingActivity; }, [onWritingActivity]);
  useEffect(() => { endWritingSessionRef.current = endWritingSession; }, [endWritingSession]);
  useEffect(() => { currentPageRef.current = currentPage; }, [currentPage]);

  const savePosition = useCallback(async () => {
    const projId = activeProjectId;
    const chId = activeChapterIdRef.current;
    if (projId && chId) {
      await saveProjectPosition(projId, chId, currentPageRef.current);
    }
  }, [activeProjectId]);

  const flushSave = useCallback(async () => {
    const editor = editorRef.current;
    const chId = activeChapterIdRef.current;
    if (!editor || !chId || editor.isDestroyed) return;
    try {
      const json = JSON.stringify(editor.getJSON());
      const text = editor.getText();
      contentCacheRef.current[chId] = json;
      await saveNowRef.current(json, countWords(text));
    } catch (err) {
      console.error("flushSave failed:", err);
    }
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushSave();
    };
    const handleBlur = () => flushSave();

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    let unlisten: (() => void) | null = null;
    const isTauri = !!(window as any).__TAURI_INTERNALS__;
    if (isTauri) {
      import("@tauri-apps/api/window").then(({ getCurrentWindow }) => {
        getCurrentWindow().onCloseRequested(async (event) => {
          event.preventDefault();
          try {
            await flushSave();
            await savePosition();
            endWritingSessionRef.current();
          } catch (err) {
            console.error("Save on close failed:", err);
          } finally {
            getCurrentWindow().destroy();
          }
        }).then(fn => { unlisten = fn; });
      });
    }
    window.addEventListener("beforeunload", () => flushSave());

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      unlisten?.();
    };
  }, [flushSave, savePosition]);

  // Populate content cache when chapters load
  const chaptersPopulatedForRef = useRef<string | null>(null);
  const [cacheReady, setCacheReady] = useState(0);
  useEffect(() => {
    if (!chaptersLoading && dbChapters.length > 0 && activeProjectId) {
      if (dbChapters[0].project_id !== activeProjectId) return;
      if (chaptersPopulatedForRef.current === activeProjectId) return;
      chaptersPopulatedForRef.current = activeProjectId;
      contentCacheRef.current = {};
      for (const ch of dbChapters) {
        contentCacheRef.current[ch.id] = ch.content;
      }
      setCacheReady(c => c + 1);
      if (!activeChapterId) {
        setActiveChapterId(dbChapters[0].id);
      }
    }
  }, [chaptersLoading, dbChapters, activeProjectId, activeChapterId]);

  useEffect(() => {
    if (activeChapterId && editorRef.current && !editorRef.current.isDestroyed) {
      isLoadingContentRef.current = true;
      const saved = contentCacheRef.current[activeChapterId];
      if (saved) {
        try {
          editorRef.current.commands.setContent(JSON.parse(saved), { emitUpdate: false });
        } catch {
          editorRef.current.commands.setContent(saved || "", { emitUpdate: false });
        }
      } else {
        editorRef.current.commands.setContent("", { emitUpdate: false });
      }
      requestAnimationFrame(() => { isLoadingContentRef.current = false; });
    }
  }, [activeChapterId, cacheReady]);

  const handleOpenProject = useCallback(async (projectId: string) => {
    await flushSave();
    await savePosition();

    const pos = await getProjectPosition(projectId);

    editorRef.current = null;
    contentCacheRef.current = {};
    chaptersPopulatedForRef.current = null;
    setActiveProjectId(projectId);

    if (pos.last_chapter_id) {
      setActiveChapterId(pos.last_chapter_id);
      setCurrentPage(pos.last_page);
    } else {
      setActiveChapterId(null);
      setCurrentPage(0);
    }

    setView("editor");
  }, [flushSave, savePosition]);

  const handleGoHome = useCallback(async () => {
    await flushSave();
    await savePosition();
    editorRef.current = null;
    contentCacheRef.current = {};
    chaptersPopulatedForRef.current = null;
    setActiveChapterId(null);
    setCurrentPage(0);
    setActiveProjectId(null);
    refreshProjects();
    setView("home");
  }, [flushSave, savePosition, refreshProjects]);

  const handleCreateProject = useCallback(async (title: string) => {
    const p = await createProject(title);
    if (p) handleOpenProject(p.id);
  }, [createProject, handleOpenProject]);

  const handleDeleteProject = useCallback(async (projectId: string) => {
    await deleteProject(projectId);
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
      setActiveChapterId(null);
      contentCacheRef.current = {};
    }
  }, [deleteProject, activeProjectId]);

  const handleSelectChapter = useCallback(
    async (id: string) => {
      if (id === activeChapterId) return;
      if (editorRef.current && activeChapterId && !editorRef.current.isDestroyed) {
        try {
          const json = JSON.stringify(editorRef.current.getJSON());
          const text = editorRef.current.getText();
          contentCacheRef.current[activeChapterId] = json;
          await saveNow(json, countWords(text));
        } catch { /* editor may be transitioning */ }
      }
      if (activeProjectId) {
        saveProjectPosition(activeProjectId, id, 0);
      }
      setCurrentPage(0);
      setActiveChapterId(id);
    },
    [activeChapterId, activeProjectId, saveNow]
  );

  const handleAddChapter = useCallback(async () => {
    if (editorRef.current && activeChapterId && !editorRef.current.isDestroyed) {
      try {
        const json = JSON.stringify(editorRef.current.getJSON());
        const text = editorRef.current.getText();
        contentCacheRef.current[activeChapterId] = json;
        await saveNow(json, countWords(text));
      } catch { /* editor may be transitioning */ }
    }
    const nextNumber = dbChapters.length + 1;
    const ch = await addChapter(`Chapter ${nextNumber}`);
    if (ch) {
      contentCacheRef.current[ch.id] = "";
      setActiveChapterId(ch.id);
      if (editorRef.current) {
        isLoadingContentRef.current = true;
        editorRef.current.commands.setContent("", { emitUpdate: false });
        requestAnimationFrame(() => { isLoadingContentRef.current = false; });
      }
    }
  }, [dbChapters.length, addChapter, activeChapterId, saveNow]);

  const handleRenameChapter = useCallback(
    (id: string, subtitle: string) => {
      dbRenameChapter(id, subtitle);
    },
    [dbRenameChapter]
  );

  const handleEditorReady = useCallback(
    (editor: Editor) => {
      editorRef.current = editor;
      if (activeChapterId) {
        isLoadingContentRef.current = true;
        const saved = contentCacheRef.current[activeChapterId];
        if (saved) {
          try {
            editor.commands.setContent(JSON.parse(saved), { emitUpdate: false });
          } catch {
            editor.commands.setContent(saved || "", { emitUpdate: false });
          }
        }
        requestAnimationFrame(() => { isLoadingContentRef.current = false; });
      }

      editor.on("update", () => {
        if (isLoadingContentRef.current) return;
        const chId = activeChapterIdRef.current;
        if (!chId) return;
        const json = JSON.stringify(editor.getJSON());
        const text = editor.getText();
        contentCacheRef.current[chId] = json;
        const wc = countWords(text);
        autoSaveRef.current(json, wc);
        onWritingActivityRef.current(wc);
      });
    },
    [activeChapterId]
  );

  const sidebarChapters = dbChapters.map((ch, i) => ({
    id: ch.id,
    title: ch.subtitle
      ? `Chapter ${i + 1}: ${ch.subtitle}`
      : `Chapter ${i + 1}`,
    number: i + 1,
    subtitle: ch.subtitle,
  }));

  if (projectsLoading) {
    return (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{ background: "var(--bg-app)" }}
      >
        <p
          style={{
            color: "var(--text-secondary)",
            fontFamily: "var(--font-display)",
            fontSize: "18px",
          }}
        >
          Loading...
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full overflow-hidden">
      <AnimatePresence mode="wait">
        {view === "editor" ? (
          <motion.div
            key="editor-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex h-full w-full overflow-hidden"
          >
            <Sidebar
              chapters={sidebarChapters}
              activeChapterId={activeChapterId || ""}
              onSelectChapter={handleSelectChapter}
              onAddChapter={handleAddChapter}
              onRenameChapter={handleRenameChapter}
              onGoHome={handleGoHome}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenStats={() => { endWritingSession(); setStatsOpen(true); }}
              width={sidebarWidth}
              onWidthChange={setSidebarWidth}
              minimized={sidebarMinimized}
              onToggleMinimize={() => setSidebarMinimized((p) => !p)}
            />
            <main className="flex-1 flex flex-col min-w-0 min-h-0">
              {chaptersLoading ? (
                <div
                  className="flex-1 flex items-center justify-center"
                  style={{ background: "var(--bg-app)" }}
                >
                  <p style={{ color: "var(--text-secondary)", fontSize: "16px" }}>
                    Loading chapters...
                  </p>
                </div>
              ) : (
                <WriterEditor onEditorReady={handleEditorReady} chapterId={activeChapterId || ""} initialPage={currentPage} onPageChange={setCurrentPage} />
              )}
            </main>
          </motion.div>
        ) : (
          <motion.div
            key="home-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex h-full w-full overflow-hidden"
          >
            <HomeView
              projects={projects}
              stats={stats}
              onOpenProject={handleOpenProject}
              onCreateProject={handleCreateProject}
              onDeleteProject={handleDeleteProject}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenStats={() => { endWritingSession(); setStatsOpen(true); }}
              onRefreshProjects={refreshProjects}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <SettingsDialog
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdate={updateSetting}
        onRefreshProjects={refreshProjects}
      />
      <StatsPanel
        isOpen={statsOpen}
        onClose={() => setStatsOpen(false)}
      />
    </div>
  );
}
