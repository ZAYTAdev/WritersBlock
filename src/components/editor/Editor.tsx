import { useEffect, useState, useRef } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Underline } from "@tiptap/extension-underline";
import { TextAlign } from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Placeholder } from "@tiptap/extension-placeholder";
import { SceneBlock } from "./extensions/SceneBlock";
import { FontSize } from "./extensions/FontSize";
import Toolbar from "../layout/Toolbar";
import EditorPage from "./EditorPage";
import TabMenu from "./TabMenu";
import "../../styles/editor.css";

interface WriterEditorProps {
  onEditorReady?: (editor: Editor) => void;
  chapterId?: string;
  initialPage?: number;
  onPageChange?: (page: number) => void;
}

export default function WriterEditor({ onEditorReady, chapterId, initialPage, onPageChange }: WriterEditorProps) {
  const [tabMenuOpen, setTabMenuOpen] = useState(false);
  const [tabMenuPos, setTabMenuPos] = useState({ x: 0, y: 0 });
  const tabMenuOpenRef = useRef(false);

  useEffect(() => { tabMenuOpenRef.current = tabMenuOpen; }, [tabMenuOpen]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      TextAlign.configure({
        types: ["heading", "paragraph"],
        alignments: ["left", "center", "right", "justify"],
      }),
      TextStyle,
      Color,
      Placeholder.configure({
        placeholder: "Start writing your story...",
      }),
      SceneBlock,
      FontSize,
    ],
    content: "",
    editorProps: {
      attributes: {
        class: "tiptap-editor",
        tabindex: "-1",
      },
      handleKeyDown: (view, event) => {
        if (event.key === "Tab") {
          event.preventDefault();
          if (!tabMenuOpenRef.current) {
            let x = 400, y = 200;
            const sel = window.getSelection();
            if (sel && sel.rangeCount > 0) {
              const rect = sel.getRangeAt(0).getBoundingClientRect();
              if (rect.width > 0 || rect.height > 0) {
                x = rect.left;
                y = rect.bottom + 8;
              } else {
                const coords = view.coordsAtPos(view.state.selection.from);
                x = coords.left;
                y = coords.bottom + 8;
              }
            }
            setTabMenuPos({ x, y });
            setTabMenuOpen(true);
          }
          return true;
        }
        return false;
      },
      handleDOMEvents: {
        mousedown: (view, event) => {
          const editorEl = view.dom;
          const container = editorEl.closest(".min-h-0");
          const vpHeight = container
            ? container.getBoundingClientRect().height
            : 900;
          const editorRect = editorEl.getBoundingClientRect();
          const clickRelY = event.clientY - editorRect.top;
          const targetPage = Math.max(0, Math.floor(clickRelY / vpHeight));
          const pageTopY = targetPage * vpHeight;
          const pageBotY = pageTopY + vpHeight;

          // Page 0 with empty doc → let ProseMirror handle (shows "Start writing..." placeholder)
          if (!view.state.doc.textContent.trim() && targetPage === 0) {
            return false;
          }

          // Find the last DOM child with text on this page
          let lastTextBottomOnPage = -Infinity;
          for (let i = 0; i < editorEl.children.length; i++) {
            const child = editorEl.children[i] as HTMLElement;
            if (child.offsetTop >= pageBotY) break;
            if (
              child.offsetTop >= pageTopY &&
              child.textContent?.trim()
            ) {
              lastTextBottomOnPage = child.offsetTop + child.offsetHeight;
            }
          }

          // If click is on or above text on this page, let ProseMirror handle
          if (
            lastTextBottomOnPage > -Infinity &&
            clickRelY <= lastTextBottomOnPage + 5
          ) {
            return false;
          }

          event.preventDefault();
          event.stopPropagation();

          if (lastTextBottomOnPage > -Infinity) {
            // This page HAS text but click is below it → snap to end of last text on this page
            let lastTextEnd = -1;
            let nodeIdx = 0;
            view.state.doc.forEach((child, offset) => {
              const el = editorEl.children[nodeIdx] as HTMLElement | undefined;
              if (
                el &&
                el.offsetTop >= pageTopY &&
                el.offsetTop < pageBotY &&
                child.textContent.trim()
              ) {
                lastTextEnd = offset + child.nodeSize - 1;
              }
              nodeIdx++;
            });
            if (lastTextEnd >= 0) {
              const $t = view.state.doc.resolve(lastTextEnd);
              view.dispatch(
                view.state.tr.setSelection(
                  (view.state.selection.constructor as any).near($t)
                )
              );
            }
          } else {
            // This page has NO text → extend doc and place cursor at top of this page
            const marginTop = 60;
            const pageContentTop = pageTopY + marginTop;
            const lastChild = editorEl.lastElementChild as HTMLElement | null;
            const contentBottom = lastChild
              ? lastChild.offsetTop + lastChild.offsetHeight
              : 0;

            if (contentBottom < pageContentTop) {
              const roughParaHeight = 37;
              const linesNeeded = Math.max(
                1,
                Math.ceil((pageContentTop - contentBottom) / roughParaHeight) + 5
              );
              const { schema } = view.state;
              const tr = view.state.tr;
              const endPos = view.state.doc.content.size;
              const nodes = [];
              for (let i = 0; i < linesNeeded; i++) {
                nodes.push(schema.nodes.paragraph.create());
              }
              tr.insert(endPos, nodes);
              view.dispatch(tr);
            }

            requestAnimationFrame(() => {
              const pageContentTop = pageTopY + 60;
              const children = editorEl.children;
              let targetIdx = children.length - 1;
              for (let i = 0; i < children.length; i++) {
                const child = children[i] as HTMLElement;
                if (child.offsetTop >= pageContentTop) {
                  targetIdx = i;
                  break;
                }
              }
              const { doc } = view.state;
              let pos = 0;
              let nIdx = 0;
              doc.forEach((_node, offset) => {
                if (nIdx === targetIdx) pos = offset + 1;
                nIdx++;
              });
              if (pos > 0) {
                const $pos = view.state.doc.resolve(pos);
                view.dispatch(
                  view.state.tr.setSelection(
                    (view.state.selection.constructor as any).near($pos)
                  )
                );
              }
              view.focus();
            });

            editorEl.dispatchEvent(
              new CustomEvent("writersblock-goto-page", {
                detail: { page: targetPage },
                bubbles: true,
              })
            );
          }

          view.focus();
          return true;
        },
      },
    },
  });

  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div
        className="sticky top-0 z-30 flex justify-center py-2"
        style={{ background: "transparent" }}
      >
        <Toolbar editor={editor} />
      </div>

      <EditorPage editor={editor} chapterId={chapterId} initialPage={initialPage} onPageChange={onPageChange}>
        <EditorContent editor={editor} />
      </EditorPage>

      <TabMenu
        editor={editor}
        isOpen={tabMenuOpen}
        onClose={() => setTabMenuOpen(false)}
        position={tabMenuPos}
      />
    </div>
  );
}
