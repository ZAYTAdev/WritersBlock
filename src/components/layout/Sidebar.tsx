import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Chapter {
  id: string;
  title: string;
  number: number;
  subtitle: string;
}

interface SidebarProps {
  chapters: Chapter[];
  activeChapterId: string | null;
  onSelectChapter: (id: string) => void;
  onAddChapter: () => void;
  onRenameChapter: (id: string, subtitle: string) => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
  width: number;
  onWidthChange: (w: number) => void;
  minimized: boolean;
  onToggleMinimize: () => void;
}

export default function Sidebar({
  chapters,
  activeChapterId,
  onSelectChapter,
  onAddChapter,
  onRenameChapter,
  onGoHome,
  onOpenSettings,
  onOpenStats,
  width,
  onWidthChange,
  minimized,
  onToggleMinimize,
}: SidebarProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const sidebarRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = Math.max(260, Math.min(500, e.clientX));
      onWidthChange(newWidth);
    };

    const handleMouseUp = () => setIsDragging(false);

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, onWidthChange]);

  const startEditing = useCallback((chapter: Chapter) => {
    setEditingId(chapter.id);
    setEditValue(chapter.subtitle);
    setTimeout(() => editInputRef.current?.focus(), 50);
  }, []);

  const finishEditing = useCallback(() => {
    if (editingId) {
      onRenameChapter(editingId, editValue.trim());
      setEditingId(null);
      setEditValue("");
    }
  }, [editingId, editValue, onRenameChapter]);

  return (
    <>
      <motion.aside
        ref={sidebarRef}
        animate={{ width: minimized ? 0 : width }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="relative flex flex-col h-full overflow-hidden shrink-0"
        style={{
          background: "var(--bg-sidebar)",
          borderRight: "1px solid var(--border-sidebar)",
        }}
      >
        <AnimatePresence>
          {!minimized && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex flex-col h-full"
            >
              {/* Chapter list */}
              <div className="flex-1 overflow-y-auto pt-8 pb-4"
                style={{ padding: "32px 24px 16px 24px" }}
              >
                {chapters.map((chapter) => {
                  const isActive = chapter.id === activeChapterId;
                  const isEditing = chapter.id === editingId;

                  return (
                    <div key={chapter.id} className="relative mb-2">
                      {isEditing ? (
                        <div
                          className="rounded-lg"
                          style={{
                            background: "rgba(255,255,255,0.03)",
                            padding: "14px 18px",
                          }}
                        >
                          <div
                            style={{
                              color: "var(--text-muted)",
                              fontSize: "13px",
                              marginBottom: "6px",
                            }}
                          >
                            Chapter {chapter.number}
                          </div>
                          <input
                            ref={editInputRef}
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={finishEditing}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") finishEditing();
                              if (e.key === "Escape") {
                                setEditingId(null);
                                setEditValue("");
                              }
                            }}
                            placeholder="Subtitle..."
                            className="w-full bg-transparent outline-none"
                            style={{
                              color: "var(--text-heading)",
                              fontFamily: "var(--font-display)",
                              fontSize: "16px",
                              borderBottom: "1px solid var(--accent-gold)",
                              paddingBottom: "4px",
                            }}
                          />
                        </div>
                      ) : (
                        <button
                          onClick={() => onSelectChapter(chapter.id)}
                          onDoubleClick={() => startEditing(chapter)}
                          className="w-full text-left rounded-lg transition-all duration-200 relative"
                          style={{
                            padding: "12px 18px",
                            color: isActive
                              ? "var(--text-heading)"
                              : "var(--text-secondary)",
                            fontWeight: isActive ? 600 : 400,
                            fontSize: isActive ? "18px" : "16px",
                            background: isActive
                              ? "rgba(255,255,255,0.03)"
                              : "transparent",
                          }}
                          onMouseEnter={(e) => {
                            if (!isActive) {
                              e.currentTarget.style.background =
                                "rgba(255,255,255,0.02)";
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isActive) {
                              e.currentTarget.style.background = "transparent";
                            }
                          }}
                        >
                          <span className="flex items-center gap-3 overflow-hidden">
                            <span
                              className="shrink-0"
                              style={{
                                color: isActive
                                  ? "var(--text-heading)"
                                  : "var(--text-muted)",
                                fontSize: "14px",
                              }}
                            >
                              {isActive ? ">" : "<"}
                            </span>
                            <span className="truncate">{chapter.title}</span>
                          </span>
                          {isActive && (
                            <motion.div
                              layoutId="chapter-indicator"
                              style={{
                                position: "absolute",
                                bottom: 0,
                                left: "18px",
                                right: "18px",
                                height: "2px",
                                background: "var(--text-primary)",
                              }}
                              transition={{
                                type: "spring",
                                stiffness: 400,
                                damping: 30,
                              }}
                            />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}

                {/* Add chapter button */}
                <button
                  onClick={onAddChapter}
                  className="w-full text-left rounded-lg transition-colors duration-200 flex items-center gap-3"
                  style={{
                    padding: "12px 18px",
                    marginTop: "12px",
                    color: "var(--text-muted)",
                    fontSize: "15px",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = "var(--text-secondary)";
                    e.currentTarget.style.background = "rgba(255,255,255,0.02)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = "var(--text-muted)";
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <span style={{ fontSize: "18px" }}>+</span>
                  <span>Add Chapter</span>
                </button>
              </div>

              {/* Home + action buttons */}
              <div
                style={{
                  padding: "16px 24px 28px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <button
                  onClick={onGoHome}
                  className="transition-all duration-200"
                  style={{
                    width: "100%",
                    color: "var(--bg-app)",
                    background: "var(--accent-gold)",
                    fontFamily: "var(--font-display)",
                    fontSize: "16px",
                    fontWeight: 600,
                    padding: "14px 24px",
                    borderRadius: "10px",
                    letterSpacing: "0.3px",
                    textAlign: "center",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.opacity = "0.85";
                    e.currentTarget.style.transform = "scale(0.98)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.opacity = "1";
                    e.currentTarget.style.transform = "scale(1)";
                  }}
                >
                  &lt; Home
                </button>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={onOpenStats}
                    title="Writing Stats"
                    className="flex-1 transition-all duration-200"
                    style={{
                      height: "38px",
                      borderRadius: "10px",
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-toolbar)",
                      color: "var(--text-secondary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = "var(--text-heading)";
                      e.currentTarget.style.background = "var(--bg-toolbar-hover)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "var(--text-secondary)";
                      e.currentTarget.style.background = "var(--bg-toolbar)";
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="20" x2="18" y2="10" />
                      <line x1="12" y1="20" x2="12" y2="4" />
                      <line x1="6" y1="20" x2="6" y2="14" />
                    </svg>
                    Stats
                  </button>
                  <button
                    onClick={onOpenSettings}
                    title="Settings"
                    className="flex-1 transition-all duration-200"
                    style={{
                      height: "38px",
                      borderRadius: "10px",
                      border: "1px solid var(--border-subtle)",
                      background: "var(--bg-toolbar)",
                      color: "var(--text-secondary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      cursor: "pointer",
                      fontSize: "12px",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = "var(--text-heading)";
                      e.currentTarget.style.background = "var(--bg-toolbar-hover)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = "var(--text-secondary)";
                      e.currentTarget.style.background = "var(--bg-toolbar)";
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                    Settings
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Resize handle */}
        {!minimized && (
          <div
            onMouseDown={handleMouseDown}
            className="absolute right-0 top-0 bottom-0 cursor-col-resize z-10 hover:bg-[rgba(255,255,255,0.08)] transition-colors"
            style={{
              width: "6px",
              background: isDragging ? "rgba(255,255,255,0.1)" : "transparent",
            }}
          />
        )}
      </motion.aside>

      {/* Minimize / restore toggle — always visible, vertically centered */}
      <button
        onClick={onToggleMinimize}
        className="fixed z-50 flex items-center justify-center rounded-r-md transition-all duration-200"
        style={{
          top: "50%",
          transform: "translateY(-50%)",
          left: minimized ? 0 : width - 1,
          width: "24px",
          height: "48px",
          color: "var(--text-muted)",
          fontSize: "10px",
          background: "var(--bg-sidebar)",
          borderTop: "1px solid var(--border-subtle)",
          borderRight: "1px solid var(--border-subtle)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = "var(--text-heading)";
          e.currentTarget.style.background = "var(--bg-toolbar-hover)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = "var(--text-muted)";
          e.currentTarget.style.background = "var(--bg-sidebar)";
        }}
      >
        {minimized ? "▶" : "◀"}
      </button>
    </>
  );
}
