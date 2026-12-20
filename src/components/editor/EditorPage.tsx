import { type ReactNode, useRef, useState, useEffect, useCallback } from "react";
import type { Editor } from "@tiptap/react";

const PAGE_MARGIN_TOP = 60;
const PAGE_MARGIN_BOTTOM = 60;

interface EditorPageProps {
  children: ReactNode;
  editor: Editor | null;
  chapterId?: string;
  initialPage?: number;
  onPageChange?: (page: number) => void;
}

export default function EditorPage({ children, chapterId, initialPage, onPageChange }: EditorPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(900);
  const [contentPageCount, setContentPageCount] = useState(0);
  const calculatingRef = useRef(false);
  const wheelCooldownRef = useRef(false);
  const skipCursorFollowRef = useRef(false);
  const currentPageRef = useRef(0);
  const pageCountRef = useRef(1);

  currentPageRef.current = currentPage;
  pageCountRef.current = pageCount;

  // Reset to saved page when chapter changes
  useEffect(() => {
    setCurrentPage(initialPage ?? 0);
    setPageCount(1);
    setContentPageCount(0);
    skipCursorFollowRef.current = false;
  }, [chapterId]);

  // Notify parent when page changes
  useEffect(() => {
    onPageChange?.(currentPage);
  }, [currentPage]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const h = entries[0].contentRect.height;
      if (h > 0) setViewportHeight(h);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const calculatePageBreaks = useCallback(() => {
    if (calculatingRef.current) return;
    calculatingRef.current = true;

    const wrapper = wrapperRef.current;
    if (!wrapper) { calculatingRef.current = false; return; }

    const editorEl = wrapper.querySelector(".tiptap-editor") as HTMLElement | null;
    if (!editorEl) { calculatingRef.current = false; return; }

    // Measure viewport directly from the DOM so we never use a stale closure value
    const container = containerRef.current;
    const vh = container ? container.getBoundingClientRect().height : viewportHeight;
    if (vh <= PAGE_MARGIN_TOP + PAGE_MARGIN_BOTTOM) {
      calculatingRef.current = false;
      return;
    }

    // --- Fix page-boundary crossings ---
    // Pause ProseMirror's DOM observer so it doesn't re-render nodes we modify
    const pmEditor = (editorEl as any).editor;
    const domObs = pmEditor?.view?.domObserver;
    if (domObs) domObs.stop();

    const children = Array.from(editorEl.children) as HTMLElement[];
    for (const child of children) {
      if (child.dataset.pagebreakMargin) {
        child.style.marginTop = "";
        delete child.dataset.pagebreakMargin;
      }
    }

    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      for (const child of children) {
        if (child.dataset.pagebreakMargin) continue;
        const top = child.offsetTop;
        const height = child.offsetHeight;
        if (height <= 0) continue;

        const page = Math.floor(top / vh);
        const deadStart = (page + 1) * vh - PAGE_MARGIN_BOTTOM;
        const deadEnd = (page + 1) * vh + PAGE_MARGIN_TOP;

        if (top + height > deadStart && top < deadEnd) {
          const margin = deadEnd - top;
          if (margin > 0 && margin < vh) {
            child.style.marginTop = `${margin}px`;
            child.dataset.pagebreakMargin = String(margin);
            changed = true;
          }
        }
      }
      if (!changed) break;
    }

    if (domObs) domObs.start();

    // --- Calculate page count after margins ---
    const lastBlock = editorEl.lastElementChild as HTMLElement | null;
    const contentHeight = lastBlock
      ? lastBlock.offsetTop + lastBlock.offsetHeight
      : 0;
    const contentPages = Math.max(1, Math.ceil(contentHeight / vh));
    const finalPages = Math.max(contentPages + 1, currentPageRef.current + 2);
    setPageCount(finalPages);
    setContentPageCount(contentPages);

    editorEl.style.minHeight = `${finalPages * vh}px`;

    calculatingRef.current = false;

    requestAnimationFrame(() => {
      if (skipCursorFollowRef.current) return;
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editorEl.contains(sel.anchorNode)) {
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        const editorRect = editorEl.getBoundingClientRect();
        if (rect.top !== 0 || rect.bottom !== 0) {
          const contentY = rect.top - editorRect.top;
          const targetPage = Math.max(0, Math.min(
            Math.floor(contentY / vh),
            finalPages - 1
          ));
          if (targetPage !== currentPageRef.current) {
            setCurrentPage(targetPage);
          }
        }
      }
    });
  }, [viewportHeight]);

  // Observers for content changes
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    let rafId: number | null = null;
    const scheduleCalc = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => { rafId = null; calculatePageBreaks(); });
    };
    let mutObs: MutationObserver | null = null;
    const wait = () => {
      const el = wrapper.querySelector(".tiptap-editor");
      if (el) {
        mutObs = new MutationObserver(scheduleCalc);
        mutObs.observe(el, { childList: true, subtree: true, characterData: true });
        scheduleCalc();
      } else { requestAnimationFrame(wait); }
    };
    wait();
    return () => { if (rafId) cancelAnimationFrame(rafId); mutObs?.disconnect(); };
  }, [calculatePageBreaks]);

  // Follow cursor on selection changes (arrow keys, clicks)
  useEffect(() => {
    const checkCursor = () => {
      if (skipCursorFollowRef.current) return;
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const editorEl = wrapper.querySelector(".tiptap-editor") as HTMLElement | null;
      if (!editorEl) return;
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !editorEl.contains(sel.anchorNode)) return;
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      const editorRect = editorEl.getBoundingClientRect();
      if (rect.top === 0 && rect.bottom === 0) return;
      const contentY = rect.top - editorRect.top;
      const targetPage = Math.max(0, Math.min(
        Math.floor(contentY / viewportHeight),
        pageCountRef.current - 1
      ));
      if (targetPage !== currentPageRef.current) {
        setCurrentPage(targetPage);
      }
    };
    document.addEventListener("selectionchange", checkCursor);
    return () => document.removeEventListener("selectionchange", checkCursor);
  }, [viewportHeight]);

  // Wheel = instant page flip
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (wheelCooldownRef.current) return;
      if (e.deltaY > 0) {
        skipCursorFollowRef.current = true;
        if (currentPageRef.current >= pageCountRef.current - 1) {
          setPageCount(p => p + 1);
        }
        setCurrentPage(p => p + 1);
        wheelCooldownRef.current = true;
        setTimeout(() => { wheelCooldownRef.current = false; }, 200);
      } else if (e.deltaY < 0 && currentPageRef.current > 0) {
        skipCursorFollowRef.current = true;
        setCurrentPage(p => p - 1);
        wheelCooldownRef.current = true;
        setTimeout(() => { wheelCooldownRef.current = false; }, 200);
      }
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  // Clear wheel-navigation flag on user interaction so cursor follow resumes
  useEffect(() => {
    const clearSkip = () => { skipCursorFollowRef.current = false; };
    document.addEventListener("mousedown", clearSkip);
    document.addEventListener("keydown", clearSkip);
    return () => {
      document.removeEventListener("mousedown", clearSkip);
      document.removeEventListener("keydown", clearSkip);
    };
  }, []);

  // Handle goto-page events from the click-to-write handler
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const handler = (e: Event) => {
      const page = (e as CustomEvent).detail.page;
      skipCursorFollowRef.current = true;
      setCurrentPage(page);
    };
    wrapper.addEventListener("writersblock-goto-page", handler);
    return () => wrapper.removeEventListener("writersblock-goto-page", handler);
  }, []);

  // Prevent ProseMirror scrollIntoView from scrolling the container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const reset = () => {
      if (el.scrollTop !== 0) el.scrollTop = 0;
      if (el.scrollLeft !== 0) el.scrollLeft = 0;
    };
    el.addEventListener("scroll", reset);
    return () => el.removeEventListener("scroll", reset);
  }, []);

  // Keep editor min-height in sync with page count (wheel can create pages without triggering calculatePageBreaks)
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const editorEl = wrapper.querySelector(".tiptap-editor") as HTMLElement | null;
    if (!editorEl) return;
    const needed = pageCount * viewportHeight;
    if (parseFloat(editorEl.style.minHeight || "0") < needed) {
      editorEl.style.minHeight = `${needed}px`;
    }
  }, [pageCount, viewportHeight]);

  // Clamp currentPage — skip when page count hasn't been calculated yet
  useEffect(() => {
    if (contentPageCount > 0 && currentPage >= pageCount) {
      setCurrentPage(Math.max(0, pageCount - 1));
    }
  }, [pageCount, currentPage, contentPageCount]);

  const maskGradient =
    viewportHeight > 0
      ? `repeating-linear-gradient(to bottom, transparent 0px, transparent ${PAGE_MARGIN_TOP}px, black ${PAGE_MARGIN_TOP}px, black ${viewportHeight - PAGE_MARGIN_BOTTOM}px, transparent ${viewportHeight - PAGE_MARGIN_BOTTOM}px, transparent ${viewportHeight}px)`
      : "none";

  return (
    <div
      ref={containerRef}
      className="flex-1 min-h-0"
      style={{
        background: "var(--bg-app)",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <div className="flex justify-center" style={{ padding: "0 32px" }}>
        <div
          className="relative w-full"
          style={{ maxWidth: "min(900px, 60vw)", minWidth: "580px" }}
        >
          <div
            style={{
              position: "relative",
              transform: `translateY(-${currentPage * viewportHeight}px)`,
            }}
          >
            {/* Page frames */}
            {Array.from({ length: pageCount }, (_, i) => (
              <div
                key={i}
                style={{
                  height: viewportHeight,
                  background: "var(--bg-paper)",
                  boxShadow: "var(--shadow-paper)",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    bottom: "24px",
                    right: "32px",
                    fontSize: "12px",
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-display)",
                    pointerEvents: "none",
                  }}
                >
                  {i + 1}
                </div>
                {i > 0 && i >= contentPageCount && (
                  <div
                    style={{
                      position: "absolute",
                      top: `${PAGE_MARGIN_TOP}px`,
                      left: "72px",
                      color: "var(--text-muted)",
                      fontFamily: "var(--font-display)",
                      fontSize: "16px",
                      fontStyle: "italic",
                      pointerEvents: "none",
                    }}
                  >
                    Continue your story...
                  </div>
                )}
              </div>
            ))}

            {/* Editor overlay */}
            <div
              ref={wrapperRef}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                zIndex: 1,
                maskImage: maskGradient,
                WebkitMaskImage: maskGradient,
              }}
            >
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
