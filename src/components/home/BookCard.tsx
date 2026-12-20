import { motion } from "framer-motion";

interface BookCardProps {
  title: string;
  coverColor: string;
  chapterCount: number;
  wordCount: number;
  updatedAt: string;
  onClick: () => void;
  onDelete?: () => void;
}

function formatWordCount(count: number): string {
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr + "Z");
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

export default function BookCard({
  title,
  coverColor,
  chapterCount,
  wordCount,
  updatedAt,
  onClick,
  onDelete,
}: BookCardProps) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="group relative text-left rounded-xl overflow-hidden transition-shadow duration-300"
      style={{
        width: "100%",
        background: "var(--bg-sidebar)",
        border: "1px solid var(--border-subtle)",
      }}
    >
      {/* Book cover area */}
      <div
        className="relative overflow-hidden"
        style={{
          height: "200px",
          background: coverColor,
        }}
      >
        {/* Decorative spine line */}
        <div
          style={{
            position: "absolute",
            left: "24px",
            top: 0,
            bottom: 0,
            width: "2px",
            background: "rgba(255,255,255,0.08)",
          }}
        />
        {/* Title on cover */}
        <div
          style={{
            position: "absolute",
            bottom: "24px",
            left: "40px",
            right: "20px",
          }}
        >
          <h3
            style={{
              color: "rgba(255,255,255,0.85)",
              fontFamily: "var(--font-display)",
              fontSize: "20px",
              fontWeight: 600,
              lineHeight: 1.2,
              textShadow: "0 1px 4px rgba(0,0,0,0.3)",
              overflow: "hidden",
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
            }}
          >
            {title}
          </h3>
        </div>
        {/* Hover overlay */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          style={{ background: "rgba(0,0,0,0.15)" }}
        />
      </div>

      {/* Info area */}
      <div style={{ padding: "14px 16px" }}>
        <div
          className="flex items-center justify-between"
          style={{
            color: "var(--text-secondary)",
            fontSize: "13px",
          }}
        >
          <span>
            {chapterCount} {chapterCount === 1 ? "chapter" : "chapters"} · {formatWordCount(wordCount)} words
          </span>
          <span style={{ color: "var(--text-muted)" }}>
            {formatDate(updatedAt)}
          </span>
        </div>
      </div>

      {/* Delete button */}
      {onDelete && (
        <div
          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          <div
            className="flex items-center justify-center rounded-full transition-colors duration-150"
            style={{
              width: "28px",
              height: "28px",
              background: "rgba(0,0,0,0.5)",
              color: "rgba(255,255,255,0.7)",
              fontSize: "14px",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(192,57,43,0.8)";
              e.currentTarget.style.color = "white";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(0,0,0,0.5)";
              e.currentTarget.style.color = "rgba(255,255,255,0.7)";
            }}
          >
            ×
          </div>
        </div>
      )}
    </motion.button>
  );
}
