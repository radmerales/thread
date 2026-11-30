import { useEffect, useRef, type MouseEvent } from "react";
import type { NoteNode } from "../graph/types";
import { findByTitle } from "../graph/selectors";
import { renderMarkdown } from "../graph/parseLinks";
import { useVault } from "../store/vault";
import { htmlToMarkdown } from "../editor/htmlToMarkdown";

/**
 * Single-pane live preview. The rendered markdown is directly editable; edits
 * are serialized back to markdown, so `[[links]]` create nodes as you type.
 */
export function Editor({ node }: { node: NoteNode }) {
  const write = useVault((s) => s.write);
  const focus = useVault((s) => s.focus);
  const pushToast = useVault((s) => s.pushToast);
  const area = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const last = useRef(node.body);
  const writeRef = useRef(write);
  const nodeRef = useRef(node);
  writeRef.current = write;
  nodeRef.current = node;

  const commit = () => {
    const element = area.current;
    if (!element) return;
    const markdown = htmlToMarkdown(element);
    if (markdown === last.current) return;
    last.current = markdown;
    write(node.id, markdown);
  };

  useEffect(() => {
    const element = area.current;
    if (element) element.innerHTML = renderMarkdown(node.body, useVault.getState().vault, node.id);
    last.current = node.body;
    return () => {
      clearTimeout(timer.current);
      const element = area.current;
      if (!element) return;
      const markdown = htmlToMarkdown(element);
      if (markdown !== last.current && useVault.getState().vault.nodes[nodeRef.current.id]) {
        writeRef.current(nodeRef.current.id, markdown);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id]);

  const render = () => {
    const element = area.current;
    if (!element) return;
    const vault = useVault.getState().vault;
    const current = vault.nodes[node.id];
    if (current) element.innerHTML = renderMarkdown(current.body, vault, node.id);
  };

  const onInput = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(commit, 600);
  };

  const onBlur = () => {
    clearTimeout(timer.current);
    commit();
    render();
  };

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const hit = (event.target as HTMLElement).closest<HTMLElement>("[data-wikilink]");
    if (!hit) return;
    const title = hit.dataset.wikilink ?? "";
    commit();
    if (hit.classList.contains("wl-blocked")) {
      event.preventDefault();
      pushToast(`“${title}” already has a previous note, or would loop.`, "error");
      return;
    }
    const href = hit.getAttribute("href") ?? "";
    const id = href.match(/#\/n\/([\w-]+)$/)?.[1];
    if (id) {
      event.preventDefault();
      focus(id);
      return;
    }
    if (hit.classList.contains("wl-stub")) {
      event.preventDefault();
      const target = findByTitle(useVault.getState().vault, title);
      if (target) focus(target.id);
    }
  };

  return (
    <div className="live">
      <div className="live__bar">
        <span className="kicker kicker--ink">
          <span className="kicker__dot" />
          Live preview
        </span>
        <span className="live__hint">
          Markdown · <code>[[</code> creates a node
        </span>
      </div>
      <div
        ref={area}
        className="prose live__area"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Note body"
        spellCheck
        data-placeholder="Write the note… Markdown works. Use [[another note]] to grow the tree."
        onInput={onInput}
        onBlur={onBlur}
        onClick={onClick}
        onFocus={() => {
          try {
            document.execCommand("defaultParagraphSeparator", false, "p");
          } catch {
            /* noop */
          }
        }}
      />
    </div>
  );
}
