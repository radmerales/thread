import { useEffect, useState, type FormEvent } from "react";
import type { NoteNode } from "../graph/types";
import { degree, isLeaf, isRoot } from "../graph/selectors";
import { useVault } from "../store/vault";
import { Editor } from "./Editor";
import { TrashIcon, XIcon } from "./icons";

export function NoteView({ node }: { node: NoteNode }) {
  const vault = useVault((s) => s.vault);
  const rename = useVault((s) => s.rename);
  const remove = useVault((s) => s.remove);
  const tag = useVault((s) => s.tag);
  const [title, setTitle] = useState(node.title);
  const [draftTag, setDraftTag] = useState("");
  const root = isRoot(vault, node.id);
  const leaf = isLeaf(vault, node.id);
  const links = degree(vault, node.id);

  useEffect(() => setTitle(node.title), [node.title]);

  const commitTitle = () => {
    const clean = title.trim();
    if (!clean) {
      setTitle(node.title);
      return;
    }
    if (clean !== node.title) rename(node.id, clean);
  };

  const addTag = (event: FormEvent) => {
    event.preventDefault();
    if (!draftTag.trim()) return;
    tag(node.id, [...node.tags, draftTag]);
    setDraftTag("");
  };

  const status = root ? "Root" : leaf ? "End" : "Step";
  const tone = root ? "yellow" : leaf ? "teal" : "coral";

  return (
    <article className="note">
      <header className="note__head">
        <div className="note__topline">
          <span className={`kicker kicker--${tone}`}>
            <span className="kicker__dot" />
            {status} of the thread
          </span>
          <button
            type="button"
            className="icon-btn icon-btn--danger"
            title="Delete note"
            aria-label={`Delete ${node.title}`}
            onClick={() => {
              if (window.confirm(`Delete “${node.title}” and every link to it?`)) remove(node.id);
            }}
          >
            <TrashIcon />
          </button>
        </div>

        <input
          className="note__title"
          value={title}
          aria-label="Note title"
          spellCheck={false}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={commitTitle}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              setTitle(node.title);
              event.currentTarget.blur();
            }
          }}
        />

        <div className="note__meta">
          <span className="note__degree">
            {links.in} previous · {links.out} next
          </span>
          <div className="note__tags">
            {node.tags.map((item) => (
              <span className="tag" key={item}>
                {item}
                <button
                  type="button"
                  className="tag__x"
                  aria-label={`Remove tag ${item}`}
                  onClick={() => tag(node.id, node.tags.filter((t) => t !== item))}
                >
                  <XIcon />
                </button>
              </span>
            ))}
            <form className="tag-form" onSubmit={addTag}>
              <input
                value={draftTag}
                onChange={(event) => setDraftTag(event.target.value)}
                placeholder="+ tag"
                aria-label="Add a tag"
              />
            </form>
          </div>
        </div>
      </header>

      <Editor node={node} />

      <footer className="note__foot">
        <span>Arrows are links. Loops are refused. Autosaved in this browser.</span>
      </footer>
    </article>
  );
}
