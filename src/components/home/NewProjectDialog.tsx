import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface NewProjectDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}

export default function NewProjectDialog({ open, onClose, onCreate }: NewProjectDialogProps) {
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTitle("");
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const handleSubmit = () => {
    const t = title.trim();
    if (!t) return;
    onCreate(t);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 z-[100]"
            style={{ background: "rgba(0,0,0,0.6)" }}
          />
          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed z-[101] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl overflow-hidden"
            style={{
              width: "420px",
              background: "var(--bg-sidebar)",
              border: "1px solid var(--border-subtle)",
              boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
            }}
          >
            <div style={{ padding: "28px 28px 24px" }}>
              <h2
                style={{
                  color: "var(--text-heading)",
                  fontFamily: "var(--font-display)",
                  fontSize: "22px",
                  fontWeight: 600,
                  marginBottom: "20px",
                }}
              >
                New Project
              </h2>

              <label
                style={{
                  display: "block",
                  color: "var(--text-secondary)",
                  fontSize: "13px",
                  marginBottom: "8px",
                }}
              >
                Title
              </label>
              <input
                ref={inputRef}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSubmit();
                  if (e.key === "Escape") onClose();
                }}
                placeholder="Enter your book title..."
                className="w-full outline-none rounded-lg"
                style={{
                  background: "var(--bg-input)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--text-heading)",
                  fontFamily: "var(--font-display)",
                  fontSize: "16px",
                  padding: "12px 16px",
                }}
              />
            </div>

            <div
              className="flex justify-end gap-3"
              style={{
                padding: "16px 28px",
                borderTop: "1px solid var(--border-subtle)",
              }}
            >
              <button
                onClick={onClose}
                className="rounded-lg transition-colors duration-150"
                style={{
                  padding: "10px 20px",
                  color: "var(--text-secondary)",
                  fontSize: "14px",
                  fontWeight: 500,
                  background: "transparent",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="rounded-lg transition-all duration-150"
                style={{
                  padding: "10px 24px",
                  background: title.trim() ? "var(--accent-gold)" : "rgba(200,169,110,0.3)",
                  color: title.trim() ? "var(--bg-app)" : "var(--text-muted)",
                  fontSize: "14px",
                  fontWeight: 600,
                  fontFamily: "var(--font-display)",
                  cursor: title.trim() ? "pointer" : "default",
                }}
                onMouseEnter={(e) => {
                  if (title.trim()) e.currentTarget.style.opacity = "0.85";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = "1";
                }}
              >
                Create
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
