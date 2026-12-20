import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Editor } from "@tiptap/react";

interface TabMenuProps {
  editor: Editor | null;
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number };
}

const MENU_ITEMS = [
  { id: "indent", label: "Indent", emoji: "⇥" },
  { id: "action", label: "Action", emoji: "🎬" },
  { id: "dialogue", label: "Dialogue", emoji: "💬" },
  { id: "setting", label: "Setting", emoji: "🌍" },
  { id: "camera", label: "Camera", emoji: "🎥" },
];

export default function TabMenu({
  editor,
  isOpen,
  onClose,
  position,
}: TabMenuProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) setActiveIndex(0);
  }, [isOpen]);

  const handleSelect = useCallback(
    (id: string) => {
      if (!editor) return;

      if (id === "indent") {
        editor.chain().focus().insertContent("    ").run();
      } else {
        editor.chain().focus().setSceneBlock({ mode: id }).run();
      }
      onClose();
    },
    [editor, onClose]
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          e.stopPropagation();
          setActiveIndex((i) => (i + 1) % MENU_ITEMS.length);
          break;
        case "ArrowUp":
          e.preventDefault();
          e.stopPropagation();
          setActiveIndex(
            (i) => (i - 1 + MENU_ITEMS.length) % MENU_ITEMS.length
          );
          break;
        case "Enter":
          e.preventDefault();
          e.stopPropagation();
          handleSelect(MENU_ITEMS[activeIndex].id);
          break;
        case "Escape":
          e.preventDefault();
          e.stopPropagation();
          onClose();
          editor?.commands.focus();
          break;
        case "Tab":
          e.preventDefault();
          e.stopPropagation();
          onClose();
          editor?.commands.focus();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, activeIndex, handleSelect, onClose, editor]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const timer = setTimeout(
      () => document.addEventListener("mousedown", handleClick),
      0
    );
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleClick);
    };
  }, [isOpen, onClose]);

  const clampedX = Math.max(8, Math.min(position.x, window.innerWidth - 200));
  const clampedY =
    position.y + 240 > window.innerHeight
      ? position.y - 248
      : position.y;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, y: -6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.96 }}
          transition={{ duration: 0.12, ease: "easeOut" }}
          className="tab-menu"
          style={{
            position: "fixed",
            left: `${clampedX}px`,
            top: `${clampedY}px`,
            zIndex: 100,
          }}
        >
          <div className="tab-menu-header">Insert Block</div>
          {MENU_ITEMS.map((item, index) => (
            <div
              key={item.id}
              className={`tab-menu-item ${index === activeIndex ? "tab-menu-item-active" : ""}`}
              onClick={() => handleSelect(item.id)}
              onMouseEnter={() => setActiveIndex(index)}
            >
              <span className="tab-menu-emoji">{item.emoji}</span>
              <span className="tab-menu-label">{item.label}</span>
            </div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
