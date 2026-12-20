import { useState, useEffect, useCallback, useRef } from "react";
import { type Editor } from "@tiptap/react";
import { motion } from "framer-motion";

interface ToolbarProps {
  editor: Editor | null;
}

function ToolbarButton({
  onClick,
  isActive,
  title,
  children,
  wide,
}: {
  onClick: () => void;
  isActive?: boolean;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const lit = isActive || hovered;

  return (
    <button
      onClick={onClick}
      title={title}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative flex items-center justify-center rounded-md transition-all duration-150"
      style={{
        width: wide ? "auto" : "32px",
        height: "32px",
        padding: wide ? "0 8px" : undefined,
        color: lit ? "var(--text-heading)" : "var(--text-toolbar)",
        background: isActive
          ? "rgba(200, 169, 110, 0.18)"
          : hovered
            ? "var(--bg-toolbar-hover)"
            : "transparent",
        fontSize: "13px",
        fontFamily: "var(--font-display)",
        fontWeight: isActive ? 700 : 400,
        boxShadow: isActive
          ? "0 0 0 1.5px var(--accent-gold), inset 0 1px 2px rgba(0,0,0,0.2)"
          : "none",
      }}
    >
      {children}
      {isActive && (
        <div
          style={{
            position: "absolute",
            bottom: "1px",
            left: "50%",
            transform: "translateX(-50%)",
            width: "4px",
            height: "4px",
            borderRadius: "50%",
            background: "var(--accent-gold)",
          }}
        />
      )}
    </button>
  );
}

function Divider() {
  return (
    <div
      style={{
        width: "1px",
        height: "20px",
        margin: "0 4px",
        background: "var(--border-subtle)",
      }}
    />
  );
}

function useEditorState(editor: Editor | null) {
  const [, setTick] = useState(0);
  const forceUpdate = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!editor) return;
    editor.on("transaction", forceUpdate);
    return () => {
      editor.off("transaction", forceUpdate);
    };
  }, [editor, forceUpdate]);
}

const TEXT_COLORS = [
  { name: "Default", value: "" },
  { name: "Gold", value: "#e8c89a" },
  { name: "Warm White", value: "#f0e6d2" },
  { name: "Crimson", value: "#e06060" },
  { name: "Sky Blue", value: "#7eb8da" },
  { name: "Emerald", value: "#7eda7e" },
  { name: "Violet", value: "#b07edc" },
  { name: "Amber", value: "#dab07e" },
  { name: "Muted", value: "#8a7560" },
];

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32];

function ColorPicker({
  editor,
  isOpen,
  onClose,
  anchorRef,
}: {
  editor: Editor;
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        ref.current &&
        !ref.current.contains(e.target as Node) &&
        anchorRef.current &&
        !anchorRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener("mousedown", handler), 0);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen, onClose, anchorRef]);

  if (!isOpen) return null;

  const rect = anchorRef.current?.getBoundingClientRect();
  const x = rect ? rect.left : 0;
  const y = rect ? rect.bottom + 6 : 0;

  return (
    <div
      ref={ref}
      style={{
        position: "fixed",
        left: x,
        top: y,
        zIndex: 110,
        background: "var(--bg-toolbar)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "10px",
        padding: "8px",
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: "4px",
        width: "140px",
      }}
    >
      {TEXT_COLORS.map((c) => (
        <button
          key={c.name}
          title={c.name}
          onClick={() => {
            if (c.value) {
              editor.chain().focus().setColor(c.value).run();
            } else {
              editor.chain().focus().unsetColor().run();
            }
            onClose();
          }}
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "6px",
            border: "2px solid transparent",
            background: c.value || "var(--text-primary)",
            cursor: "pointer",
            transition: "border-color 0.1s",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.borderColor = "var(--accent-gold)")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.borderColor = "transparent")
          }
        />
      ))}
    </div>
  );
}

function FontSizeDropdown({
  editor,
  isOpen,
  onClose,
  anchorRef,
}: {
  editor: Editor;
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        ref.current &&
        !ref.current.contains(e.target as Node) &&
        anchorRef.current &&
        !anchorRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener("mousedown", handler), 0);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen, onClose, anchorRef]);

  if (!isOpen) return null;

  const rect = anchorRef.current?.getBoundingClientRect();
  const x = rect ? rect.left : 0;
  const y = rect ? rect.bottom + 6 : 0;

  return (
    <div
      ref={ref}
      style={{
        position: "fixed",
        left: x,
        top: y,
        zIndex: 110,
        background: "var(--bg-toolbar)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "10px",
        padding: "4px",
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        minWidth: "80px",
      }}
    >
      {FONT_SIZES.map((size) => (
        <button
          key={size}
          onClick={() => {
            if (size === 16) {
              editor.chain().focus().unsetFontSize().run();
            } else {
              editor.chain().focus().setFontSize(`${size}px`).run();
            }
            onClose();
          }}
          style={{
            display: "block",
            width: "100%",
            padding: "5px 12px",
            borderRadius: "6px",
            border: "none",
            background: "transparent",
            color: "var(--text-primary)",
            fontFamily: "var(--font-display)",
            fontSize: "13px",
            textAlign: "left",
            cursor: "pointer",
            transition: "background 0.1s",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.background = "var(--bg-toolbar-hover)")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.background = "transparent")
          }
        >
          {size}px{size === 16 ? " (default)" : ""}
        </button>
      ))}
    </div>
  );
}

function BlockTypeDropdown({
  editor,
  isOpen,
  onClose,
  anchorRef,
}: {
  editor: Editor;
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (
        ref.current &&
        !ref.current.contains(e.target as Node) &&
        anchorRef.current &&
        !anchorRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener("mousedown", handler), 0);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen, onClose, anchorRef]);

  if (!isOpen) return null;

  const rect = anchorRef.current?.getBoundingClientRect();
  const x = rect ? rect.left : 0;
  const y = rect ? rect.bottom + 6 : 0;

  const items = [
    {
      label: "Paragraph",
      action: () => editor.chain().focus().setParagraph().run(),
    },
    {
      label: "Heading 1",
      action: () =>
        editor.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      label: "Heading 2",
      action: () =>
        editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Heading 3",
      action: () =>
        editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: "Blockquote",
      action: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Action",
      action: () =>
        editor.chain().focus().setSceneBlock({ mode: "action" }).run(),
    },
    {
      label: "Dialogue",
      action: () =>
        editor.chain().focus().setSceneBlock({ mode: "dialogue" }).run(),
    },
    {
      label: "Setting",
      action: () =>
        editor.chain().focus().setSceneBlock({ mode: "setting" }).run(),
    },
    {
      label: "Camera",
      action: () =>
        editor.chain().focus().setSceneBlock({ mode: "camera" }).run(),
    },
  ];

  return (
    <div
      ref={ref}
      style={{
        position: "fixed",
        left: x,
        top: y,
        zIndex: 110,
        background: "var(--bg-toolbar)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "10px",
        padding: "4px",
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        minWidth: "130px",
      }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          onClick={() => {
            item.action();
            onClose();
          }}
          style={{
            display: "block",
            width: "100%",
            padding: "5px 12px",
            borderRadius: "6px",
            border: "none",
            background: "transparent",
            color: "var(--text-primary)",
            fontFamily: "var(--font-display)",
            fontSize: "13px",
            textAlign: "left",
            cursor: "pointer",
            transition: "background 0.1s",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.background = "var(--bg-toolbar-hover)")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.background = "transparent")
          }
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function getBlockLabel(editor: Editor): string {
  if (editor.isActive("heading", { level: 1 })) return "H1";
  if (editor.isActive("heading", { level: 2 })) return "H2";
  if (editor.isActive("heading", { level: 3 })) return "H3";
  if (editor.isActive("blockquote")) return "Quote";
  if (editor.isActive("sceneBlock", { mode: "action" })) return "Action";
  if (editor.isActive("sceneBlock", { mode: "dialogue" })) return "Dialogue";
  if (editor.isActive("sceneBlock", { mode: "setting" })) return "Setting";
  if (editor.isActive("sceneBlock", { mode: "camera" })) return "Camera";
  return "Para";
}

function getActiveColor(editor: Editor): string {
  const attrs = editor.getAttributes("textStyle");
  return (attrs?.color as string) || "";
}

export default function Toolbar({ editor }: ToolbarProps) {
  useEditorState(editor);
  const [colorOpen, setColorOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const colorBtnRef = useRef<HTMLButtonElement | null>(null);
  const sizeBtnRef = useRef<HTMLButtonElement | null>(null);
  const blockBtnRef = useRef<HTMLButtonElement | null>(null);

  if (!editor) return null;

  const activeColor = getActiveColor(editor);
  const blockLabel = getBlockLabel(editor);

  return (
    <>
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="flex items-center select-none"
        style={{
          gap: "2px",
          padding: "4px 10px",
          height: "44px",
          borderRadius: "12px",
          background: "var(--bg-toolbar)",
          boxShadow: "var(--shadow-toolbar)",
          border: "1px solid var(--border-subtle)",
          maxWidth: "fit-content",
          margin: "0 auto",
        }}
      >
        {/* Block type indicator */}
        <ToolbarButton
          onClick={() => {
            setBlockOpen((p) => !p);
            setColorOpen(false);
            setSizeOpen(false);
          }}
          title="Block type"
          wide
        >
          <span
            ref={blockBtnRef as any}
            style={{ fontSize: "11px", letterSpacing: "0.02em" }}
          >
            {blockLabel} ▾
          </span>
        </ToolbarButton>

        <Divider />

        {/* Undo / Redo */}
        <ToolbarButton
          onClick={() => editor.chain().focus().undo().run()}
          title="Undo (Ctrl+Z)"
        >
          ↶
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().redo().run()}
          title="Redo (Ctrl+Y)"
        >
          ↷
        </ToolbarButton>

        <Divider />

        {/* Clear formatting */}
        <ToolbarButton
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
          title="Clear formatting"
        >
          ⌧
        </ToolbarButton>

        <Divider />

        {/* Text style */}
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive("bold")}
          title="Bold (Ctrl+B)"
        >
          <span style={{ fontWeight: 700 }}>B</span>
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive("italic")}
          title="Italic (Ctrl+I)"
        >
          <span style={{ fontStyle: "italic" }}>I</span>
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive("strike")}
          title="Strikethrough"
        >
          <span style={{ textDecoration: "line-through" }}>S</span>
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive("underline")}
          title="Underline (Ctrl+U)"
        >
          <span
            style={{ textDecoration: "underline", textUnderlineOffset: "3px" }}
          >
            U
          </span>
        </ToolbarButton>

        <Divider />

        {/* Text color */}
        <button
          ref={colorBtnRef}
          onClick={() => {
            setColorOpen((p) => !p);
            setSizeOpen(false);
            setBlockOpen(false);
          }}
          title="Text color"
          className="relative flex items-center justify-center rounded-md transition-all duration-150"
          style={{
            width: "32px",
            height: "32px",
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "var(--text-toolbar)",
            fontFamily: "var(--font-display)",
            fontSize: "14px",
            fontWeight: 700,
          }}
        >
          A
          <div
            style={{
              position: "absolute",
              bottom: "3px",
              left: "50%",
              transform: "translateX(-50%)",
              width: "14px",
              height: "3px",
              borderRadius: "1px",
              background: activeColor || "var(--text-primary)",
            }}
          />
        </button>

        {/* Font size */}
        <button
          ref={sizeBtnRef}
          onClick={() => {
            setSizeOpen((p) => !p);
            setColorOpen(false);
            setBlockOpen(false);
          }}
          title="Font size"
          className="flex items-center justify-center rounded-md transition-all duration-150"
          style={{
            height: "32px",
            padding: "0 6px",
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: "var(--text-toolbar)",
            fontFamily: "var(--font-display)",
            fontSize: "11px",
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            style={{ marginRight: "2px" }}
          >
            <text
              x="1"
              y="11"
              fontSize="10"
              fontWeight="600"
              fill="currentColor"
              fontFamily="var(--font-display)"
            >
              T
            </text>
            <text
              x="8"
              y="13"
              fontSize="7"
              fontWeight="600"
              fill="currentColor"
              fontFamily="var(--font-display)"
            >
              T
            </text>
          </svg>
          ▾
        </button>

        <Divider />

        {/* Alignment */}
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          isActive={editor.isActive({ textAlign: "left" })}
          title="Align left"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M2 3h12M2 6h8M2 9h12M2 12h6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          isActive={editor.isActive({ textAlign: "center" })}
          title="Align center"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M2 3h12M4 6h8M2 9h12M5 12h6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          isActive={editor.isActive({ textAlign: "right" })}
          title="Align right"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M2 3h12M6 6h8M2 9h12M8 12h6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign("justify").run()}
          isActive={editor.isActive({ textAlign: "justify" })}
          title="Justify"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M2 3h12M2 6h12M2 9h12M2 12h12"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </ToolbarButton>

        <Divider />

        {/* Blockquote + HR */}
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          isActive={editor.isActive("blockquote")}
          title="Blockquote"
        >
          ❝
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          title="Horizontal rule"
        >
          ―
        </ToolbarButton>
      </motion.div>

      {/* Popups rendered outside toolbar for proper layering */}
      <ColorPicker
        editor={editor}
        isOpen={colorOpen}
        onClose={() => setColorOpen(false)}
        anchorRef={colorBtnRef}
      />
      <FontSizeDropdown
        editor={editor}
        isOpen={sizeOpen}
        onClose={() => setSizeOpen(false)}
        anchorRef={sizeBtnRef}
      />
      <BlockTypeDropdown
        editor={editor}
        isOpen={blockOpen}
        onClose={() => setBlockOpen(false)}
        anchorRef={blockBtnRef}
      />
    </>
  );
}
