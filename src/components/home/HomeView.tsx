import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import BookCard from "./BookCard";
import NewProjectDialog from "./NewProjectDialog";
import type { Project, ProjectStats } from "../../hooks/useDatabase";

interface HomeViewProps {
  projects: Project[];
  stats: Record<string, ProjectStats>;
  onOpenProject: (projectId: string) => void;
  onCreateProject: (title: string) => void;
  onDeleteProject: (projectId: string) => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
  onRefreshProjects: () => void;
}

export default function HomeView({
  projects,
  stats,
  onOpenProject,
  onCreateProject,
  onDeleteProject,
  onOpenSettings,
  onOpenStats,
  onRefreshProjects,
}: HomeViewProps) {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return projects;
    const q = search.toLowerCase();
    return projects.filter((p) => p.title.toLowerCase().includes(q));
  }, [projects, search]);

  return (
    <div
      className="flex-1 h-full overflow-y-auto"
      style={{ background: "var(--bg-app)" }}
    >
      <div
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
          padding: "48px 48px 80px",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1
              style={{
                color: "var(--text-heading)",
                fontFamily: "var(--font-display)",
                fontSize: "32px",
                fontWeight: 700,
                letterSpacing: "-0.3px",
              }}
            >
              WritersBlock
            </h1>
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "14px",
                marginTop: "4px",
              }}
            >
              {projects.length} {projects.length === 1 ? "project" : "projects"}
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              onClick={onRefreshProjects}
              title="Refresh Projects"
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-toolbar)",
                color: "var(--text-secondary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.15s",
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
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
            </button>
            <button
              onClick={onOpenStats}
              title="Writing Stats"
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-toolbar)",
                color: "var(--text-secondary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.15s",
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
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </button>
            <button
              onClick={onOpenSettings}
              title="Settings"
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-toolbar)",
                color: "var(--text-secondary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transition: "all 0.15s",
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
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Search + New Project row */}
        <div className="flex items-center gap-4" style={{ marginBottom: "40px" }}>
          <div className="flex-1">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full outline-none rounded-lg"
              style={{
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-primary)",
                fontFamily: "var(--font-display)",
                fontSize: "15px",
                padding: "12px 16px",
              }}
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setDialogOpen(true)}
            className="rounded-lg shrink-0"
            style={{
              padding: "12px 24px",
              background: "var(--accent-gold)",
              color: "var(--bg-app)",
              fontFamily: "var(--font-display)",
              fontSize: "15px",
              fontWeight: 600,
            }}
          >
            + New Project
          </motion.button>
        </div>

        {/* Section label */}
        <p
          style={{
            color: "var(--text-secondary)",
            fontSize: "13px",
            fontWeight: 500,
            letterSpacing: "0.5px",
            textTransform: "uppercase",
            marginBottom: "16px",
          }}
        >
          Your Projects
        </p>

        {/* Project grid */}
        <div
          className="grid gap-6"
          style={{
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
          }}
        >
          {filtered.map((project, i) => {
            const s = stats[project.id];
            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
              >
                <BookCard
                  title={project.title}
                  coverColor={project.cover_color}
                  chapterCount={s?.chapter_count ?? 0}
                  wordCount={s?.total_word_count ?? 0}
                  updatedAt={project.updated_at}
                  onClick={() => onOpenProject(project.id)}
                  onDelete={
                    projects.length > 1
                      ? () => setConfirmDelete(project.id)
                      : undefined
                  }
                />
              </motion.div>
            );
          })}
        </div>

        {filtered.length === 0 && search.trim() && (
          <div
            className="text-center py-16"
            style={{ color: "var(--text-muted)" }}
          >
            <p style={{ fontSize: "16px" }}>No projects match "{search}"</p>
          </div>
        )}

        {projects.length === 0 && (
          <div
            className="text-center py-24"
            style={{ color: "var(--text-muted)" }}
          >
            <p
              style={{
                fontSize: "18px",
                fontFamily: "var(--font-display)",
                marginBottom: "12px",
              }}
            >
              No projects yet
            </p>
            <p style={{ fontSize: "14px" }}>
              Create your first project to get started
            </p>
          </div>
        )}
      </div>

      <NewProjectDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreate={onCreateProject}
      />

      {/* Delete confirmation */}
      {confirmDelete && (
        <>
          <div
            className="fixed inset-0 z-[100]"
            style={{ background: "rgba(0,0,0,0.5)" }}
            onClick={() => setConfirmDelete(null)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed z-[101] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl"
            style={{
              width: "360px",
              background: "var(--bg-sidebar)",
              border: "1px solid var(--border-subtle)",
              boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
              padding: "28px",
            }}
          >
            <h3
              style={{
                color: "var(--text-heading)",
                fontFamily: "var(--font-display)",
                fontSize: "18px",
                fontWeight: 600,
                marginBottom: "12px",
              }}
            >
              Delete Project?
            </h3>
            <p
              style={{
                color: "var(--text-secondary)",
                fontSize: "14px",
                lineHeight: 1.5,
                marginBottom: "24px",
              }}
            >
              This will permanently delete the project and all its chapters. This cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg"
                style={{
                  padding: "10px 20px",
                  color: "var(--text-secondary)",
                  fontSize: "14px",
                  background: "transparent",
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteProject(confirmDelete);
                  setConfirmDelete(null);
                }}
                className="rounded-lg"
                style={{
                  padding: "10px 20px",
                  background: "#c0392b",
                  color: "white",
                  fontSize: "14px",
                  fontWeight: 600,
                }}
              >
                Delete
              </button>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
