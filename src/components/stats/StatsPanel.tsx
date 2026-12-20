import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWritingStats } from "../../hooks/useWritingSession";
import type { WritingStats } from "../../hooks/useWritingSession";

interface StatsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

function formatNumber(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div
      style={{
        background: "var(--bg-input, #1a1a24)",
        borderRadius: "10px",
        padding: "16px",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontSize: "28px",
          fontWeight: 700,
          color: "var(--text-heading, #e8c89a)",
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: "12px",
          color: "var(--text-muted, #6b5e50)",
          marginTop: "4px",
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        {label}
      </div>
      {sub && (
        <div
          style={{
            fontSize: "11px",
            color: "var(--text-secondary, #a08060)",
            marginTop: "2px",
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
}

function ProjectBar({
  title,
  words,
  maxWords,
  sessions,
  seconds,
}: {
  title: string;
  words: number;
  maxWords: number;
  sessions: number;
  seconds: number;
}) {
  const pct = maxWords > 0 ? (words / maxWords) * 100 : 0;
  return (
    <div style={{ marginBottom: "12px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "4px",
          fontSize: "13px",
        }}
      >
        <span style={{ color: "var(--text-primary, #d4a574)" }}>{title}</span>
        <span style={{ color: "var(--text-muted, #6b5e50)" }}>
          {formatNumber(words)} words · {formatDuration(seconds)}
        </span>
      </div>
      <div
        style={{
          height: "6px",
          borderRadius: "3px",
          background: "var(--bg-app, #0f0f14)",
          overflow: "hidden",
        }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{
            height: "100%",
            borderRadius: "3px",
            background: "linear-gradient(90deg, var(--accent-gold, #c8a96e), var(--text-heading, #e8c89a))",
          }}
        />
      </div>
      <div
        style={{
          fontSize: "11px",
          color: "var(--text-muted, #6b5e50)",
          marginTop: "2px",
        }}
      >
        {sessions} session{sessions !== 1 ? "s" : ""}
      </div>
    </div>
  );
}

export default function StatsPanel({ isOpen, onClose }: StatsPanelProps) {
  const { stats, loading, refresh } = useWritingStats();

  useEffect(() => {
    if (isOpen) refresh();
  }, [isOpen, refresh]);

  const s: WritingStats = stats || {
    total_words: 0,
    total_sessions: 0,
    total_seconds: 0,
    today_words: 0,
    today_seconds: 0,
    streak_days: 0,
    avg_words_per_session: 0,
    projects: [],
  };

  const maxProjectWords = Math.max(1, ...s.projects.map((p) => p.total_words));

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.5)",
              zIndex: 200,
            }}
          />
          {/* Panel */}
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
                width: "520px",
                maxHeight: "80vh",
                background: "var(--bg-paper, #1e1e28)",
                borderRadius: "16px",
                border: "1px solid var(--border-subtle, rgba(255,255,255,0.06))",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* Header */}
              <div
                style={{
                  padding: "24px 24px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    fontSize: "22px",
                    fontWeight: 700,
                    color: "var(--text-heading, #e8c89a)",
                  }}
                >
                  Writing Stats
                </h2>
                <button
                  onClick={onClose}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--text-muted, #6b5e50)",
                    cursor: "pointer",
                    padding: "4px",
                    fontSize: "20px",
                    lineHeight: 1,
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Content */}
              <div style={{ padding: "0 24px 24px", overflowY: "auto" }}>
                {loading ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "40px",
                      color: "var(--text-muted)",
                    }}
                  >
                    Loading...
                  </div>
                ) : (
                  <>
                    {/* Top stats grid */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr 1fr",
                        gap: "10px",
                        marginBottom: "20px",
                      }}
                    >
                      <StatCard
                        label="Total Words"
                        value={formatNumber(s.total_words)}
                      />
                      <StatCard
                        label="Time Writing"
                        value={formatDuration(s.total_seconds)}
                      />
                      <StatCard
                        label="Streak"
                        value={`${s.streak_days}`}
                        sub={s.streak_days === 1 ? "day" : "days"}
                      />
                    </div>

                    {/* Today's stats */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr 1fr",
                        gap: "10px",
                        marginBottom: "24px",
                      }}
                    >
                      <StatCard
                        label="Today"
                        value={formatNumber(s.today_words)}
                        sub="words"
                      />
                      <StatCard
                        label="Today"
                        value={formatDuration(s.today_seconds)}
                        sub="writing"
                      />
                      <StatCard
                        label="Avg / Session"
                        value={formatNumber(s.avg_words_per_session)}
                        sub="words"
                      />
                    </div>

                    {/* Per-project breakdown */}
                    {s.projects.length > 0 && (
                      <>
                        <h3
                          style={{
                            margin: "0 0 12px",
                            fontSize: "14px",
                            fontWeight: 600,
                            color: "var(--text-secondary, #a08060)",
                            textTransform: "uppercase",
                            letterSpacing: "0.5px",
                          }}
                        >
                          By Project
                        </h3>
                        {s.projects.map((p) => (
                          <ProjectBar
                            key={p.project_id}
                            title={p.project_title}
                            words={p.total_words}
                            maxWords={maxProjectWords}
                            sessions={p.session_count}
                            seconds={p.total_seconds}
                          />
                        ))}
                      </>
                    )}

                    {s.total_sessions === 0 && (
                      <div
                        style={{
                          textAlign: "center",
                          padding: "24px",
                          color: "var(--text-muted, #6b5e50)",
                          fontSize: "14px",
                        }}
                      >
                        Start writing to see your stats here.
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
