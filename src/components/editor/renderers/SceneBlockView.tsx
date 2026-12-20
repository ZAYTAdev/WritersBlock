import { NodeViewWrapper, NodeViewContent } from "@tiptap/react";
import { useRef, useCallback, type KeyboardEvent } from "react";

const MODE_CONFIG: Record<
  string,
  { label: string; emoji: string; color: string }
> = {
  action: { label: "ACTION", emoji: "🎬", color: "#d4a574" },
  dialogue: { label: "DIALOGUE", emoji: "💬", color: "#7eb8da" },
  setting: { label: "SETTING", emoji: "🌍", color: "#7eda7e" },
  camera: { label: "CAMERA", emoji: "🎥", color: "#da7e7e" },
};

export default function SceneBlockView({
  node,
  updateAttributes,
  editor,
  getPos,
}: any) {
  const { mode, character } = node.attrs;
  const config = MODE_CONFIG[mode] || MODE_CONFIG.action;
  const inputRef = useRef<HTMLInputElement>(null);
  const hasCharacter = mode === "action" || mode === "dialogue";

  const handleCharacterKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        const pos = getPos();
        if (pos != null && editor) {
          editor.chain().focus().setTextSelection(pos + 1).run();
        }
      }
      if (e.key === "Tab") {
        e.preventDefault();
      }
      e.stopPropagation();
    },
    [editor, getPos]
  );

  return (
    <NodeViewWrapper
      className={`scene-block scene-block-${mode}`}
      data-scene-block=""
    >
      <div className="scene-block-header" contentEditable={false}>
        <span className="scene-block-badge" style={{ background: config.color }}>
          {config.emoji} {config.label}
        </span>
        {hasCharacter && (
          <input
            ref={inputRef}
            className="scene-block-character"
            value={character || ""}
            onChange={(e) => updateAttributes({ character: e.target.value })}
            onKeyDown={handleCharacterKeyDown}
            placeholder="Character name..."
            spellCheck={false}
          />
        )}
      </div>
      <NodeViewContent className="scene-block-content" />
    </NodeViewWrapper>
  );
}
