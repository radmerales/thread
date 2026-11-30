import { useEffect, useState, type KeyboardEvent } from "react";
import type { NoteNode } from "../graph/types";
import { searchHits } from "../graph/selectors";
import { useVault } from "../store/vault";
import { PlusIcon, SearchIcon } from "./icons";

type Item = { kind: "new" } | { kind: "note"; node: NoteNode };

export function CommandPalette() {
  const open = useVault((s) => s.palette);
  const setOpen = useVault((s) => s.setPalette);
  const vault = useVault((s) => s.vault);
  const focus = useVault((s) => s.focus);
  const create = useVault((s) => s.create);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
  }, [open]);

  if (!open) return null;

  const hits = searchHits(vault, query, 8);
  const items: Item[] = [
    ...hits.map((hit) => ({ kind: "note" as const, node: hit.node })),
    { kind: "new" },
  ];
  const current = Math.min(active, items.length - 1);

  const run = (item: Item) => {
    setOpen(false);
    if (item.kind === "new") create(query.trim() || undefined);
    else focus(item.node.id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + items.length) % items.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(items[current]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search notes">
        <div className="palette__input">
          <SearchIcon />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search notes, or type a new title…"
            aria-label="Search notes"
          />
          <kbd>esc</kbd>
        </div>

        <div className="palette__list">
          {items.map((item, index) => {
            const on = index === current;
            const label =
              item.kind === "new"
                ? `New note${query.trim() ? ` “${query.trim()}”` : ""}`
                : item.node.title;
            const meta =
              item.kind === "new"
                ? "Create"
                : `${item.node.tags.slice(0, 2).join(" · ") || "note"}`;
            return (
              <button
                key={item.kind === "new" ? "new" : item.node.id}
                type="button"
                className={`palette__item${on ? " is-on" : ""}`}
                onMouseEnter={() => setActive(index)}
                onClick={() => run(item)}
              >
                <span className="palette__icon">{item.kind === "new" ? <PlusIcon /> : label.slice(0, 1)}</span>
                <span className="palette__label">{label}</span>
                <span className="palette__meta">{meta}</span>
              </button>
            );
          })}
        </div>

        <footer className="palette__foot">
          <span>↑↓ move</span>
          <span>↵ open</span>
          <span>⌘K toggle</span>
        </footer>
      </div>
    </div>
  );
}
