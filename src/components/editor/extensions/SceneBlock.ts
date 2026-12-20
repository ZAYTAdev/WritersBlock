import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import SceneBlockView from "../renderers/SceneBlockView";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    sceneBlock: {
      setSceneBlock: (attrs: { mode: string; character?: string }) => ReturnType;
    };
  }
}

export const SceneBlock = Node.create({
  name: "sceneBlock",
  group: "block",
  content: "inline*",
  defining: true,

  addAttributes() {
    return {
      mode: {
        default: "action",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-mode") || "action",
        renderHTML: (attributes: Record<string, any>) => ({
          "data-mode": attributes.mode,
        }),
      },
      character: {
        default: "",
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-character") || "",
        renderHTML: (attributes: Record<string, any>) => {
          if (!attributes.character) return {};
          return { "data-character": attributes.character };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-scene-block]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes({ "data-scene-block": "" }, HTMLAttributes),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SceneBlockView);
  },

  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        if (!editor.isActive("sceneBlock")) return false;

        const { empty } = editor.state.selection;
        const { $from } = editor.state.selection;
        const node = $from.parent;

        if (node.textContent === "" && empty) {
          return editor.chain().setNode("paragraph").run();
        }

        return false;
      },
      Backspace: ({ editor }) => {
        if (!editor.isActive("sceneBlock")) return false;

        const { $from, empty } = editor.state.selection;
        const node = $from.parent;

        if (node.textContent === "" && $from.parentOffset === 0 && empty) {
          return editor.chain().setNode("paragraph").run();
        }

        return false;
      },
    };
  },

  addCommands() {
    return {
      setSceneBlock:
        (attrs: { mode: string; character?: string }) =>
        ({ commands }) => {
          return commands.setNode(this.name, attrs);
        },
    };
  },
});
