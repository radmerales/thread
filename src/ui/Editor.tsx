import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import type { NoteNode } from "../graph/types";
import { childCandidates } from "../graph/selectors";
import { renderMarkdown } from "../graph/parseLinks";
import { useVault } from "../store/vault";

interface Props {
  node: NoteNode;
}

type LinkEdit = { start: number; end: number; query: string };

function linkAt(text: string, caret: number): LinkEdit | null {
  const before = text.slice(0, caret);
  const match = before.match(/\[\[([^\]\n]*)$/);
  if (!match) return null;
  return { start: caret - match[1].length - 2, end: caret, query: match[1] };
}

const MODES = ["write", "split", "preview"] as const;

export function Editor({ node }: Props) {
  const vault = useVault((s) => s.vault);
  const mode = useVault((s) => s.editorMode);
  const setMode = useVault((s) => s.setEditorMode);
  const write = useVault((s) => s.write);
  const addChild = useVault((s) => s.addChild);
  const pushToast = useVault((s) => s.pushToast);

  const [text, setText] = useState(node.body);
  const [caret, setCaret] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  const area = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef(text);
  const nodeRef = useRef(node);
  const writeRef = useRef(write);
  bodyRef.current = text;
  nodeRef.current = node;
  writeRef.current = write;

  useEffect(() => {
    return () => {
      const current = nodeRef.current;
      const exists = useVault.getState().vault.nodes[current.id];
      if (exists && bodyRef.current !== current.body) {
        writeRef.current(current.id, bodyRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (text === node.body) return;
    const timer = setTimeout(() => write(node.id, text), 450);
    return () => clearTimeout(timer);
  }, [text, node.body, node.id, write]);

  const link = caret === null ? null : linkAt(text, caret);
  const suggestions = link ? childCandidates(vault, node.id, link.query, 5) : [];
  const show = Boolean(link && suggestions.length);
  const chosen = suggestions[Math.min(active, Math.max(suggestions.length - 1, 0))];

  const choose = (title: string) => {
    if (!link) return;
    const inserted = `[[${title}]]`;
    setText(text.slice(0, link.start) + inserted + text.slice(link.end));
    setCaret(null);
    const position = link.start + inserted.length;
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(position, position);
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!show) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      if (chosen) choose(chosen.title);
    } else if (event.key === "Escape") {
      setCaret(null);
    }
  };

  const onPreviewClick = (event: MouseEvent<HTMLDivElement>) => {
    const hit = (event.target as HTMLElement).closest<HTMLElement>("[data-wikilink]");
    if (!hit) return;
    const title = hit.dataset.wikilink ?? "";
    if (hit.classList.contains("wl-stub")) {
      event.preventDefault();
      addChild(node.id, title);
    } else if (hit.classList.contains("wl-blocked")) {
      event.preventDefault();
      pushToast(`“${title}” would create a cycle, so no edge was added.`, "error");
    }
  };

  const preview = useMemo(() => renderMarkdown(text, vault, node.id), [text, vault, node.id]);

  return (
    <div className="editor">
      <div className="editor__bar">
        <div className="seg" role="group" aria-label="Editor mode">
          {MODES.map((item) => (
            <button
              key={item}
              type="button"
              className={mode === item ? "is-on" : ""}
              aria-pressed={mode === item}
              onClick={() => setMode(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <span className="editor__hint">
          Type <code>[[</code> to link
        </span>
      </div>

      <div className={`editor__body editor__body--${mode}`}>
        {mode !== "preview" && (
          <div className="editor__pane editor__pane--write">
            <textarea
              ref={area}
              value={text}
              spellCheck
              aria-label="Note body"
              placeholder="Write the next step… Markdown works. Use [[another note]] to link forward."
              onChange={(event) => {
                setText(event.target.value);
                setCaret(event.target.selectionStart);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              onKeyUp={(event) => setCaret(event.currentTarget.selectionStart)}
              onClick={(event) => setCaret(event.currentTarget.selectionStart)}
              onBlur={() => {
                if (text !== node.body) write(node.id, text);
              }}
            />
            {show && (
              <div className="link-pop" role="listbox" aria-label="Link suggestions">
                {suggestions.map((note, index) => (
                  <button
                    key={note.id}
                    type="button"
                    role="option"
                    aria-selected={index === Math.min(active, suggestions.length - 1)}
                    className={index === Math.min(active, suggestions.length - 1) ? "is-on" : ""}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      choose(note.title);
                    }}
                  >
                    {note.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {mode !== "write" && (
          <div className="editor__pane editor__pane--preview">
            {text.trim() ? (
              <div
                className="prose"
                onClick={onPreviewClick}
                dangerouslySetInnerHTML={{ __html: preview }}
              />
            ) : (
              <p className="editor__blank">Nothing written yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
