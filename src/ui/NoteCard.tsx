import type { ReactNode } from "react";
import type { NoteNode } from "../graph/types";
import { excerpt } from "../graph/util";

interface Props {
  node: NoteNode;
  direction: "prev" | "next";
  onOpen: () => void;
  children?: ReactNode;
}

export function NoteCard({ node, direction, onOpen, children }: Props) {
  const text = excerpt(node.body, 104);
  return (
    <div className={`note-card note-card--${direction}`}>
      <button type="button" className="note-card__open" onClick={onOpen}>
        <span className="note-card__title">{node.title}</span>
        {text ? <span className="note-card__excerpt">{text}</span> : <span className="note-card__empty">Empty note</span>}
        {node.tags.length > 0 && (
          <span className="note-card__tags">
            {node.tags.slice(0, 3).map((tag) => (
              <span className="tag tag--small" key={tag}>
                {tag}
              </span>
            ))}
          </span>
        )}
      </button>
      {children && <div className="note-card__actions">{children}</div>}
    </div>
  );
}
