import { childrenOf, parentCandidates, parentsOf, childCandidates } from "../graph/selectors";
import { useVault } from "../store/vault";
import { TitlePicker } from "./TitlePicker";
import { ArrowDownIcon, ArrowUpIcon, XIcon } from "./icons";

interface Props {
  id: string;
}

export function InspectorLinks({ id }: Props) {
  const vault = useVault((s) => s.vault);
  const focus = useVault((s) => s.focus);
  const addParent = useVault((s) => s.addParent);
  const addChild = useVault((s) => s.addChild);
  const unlink = useVault((s) => s.unlink);
  const parents = parentsOf(vault, id);
  const children = childrenOf(vault, id);

  return (
    <div className="links">
      <section className="links__group">
        <h3 className="kicker kicker--prev">
          <span className="kicker__dot" />
          Previous
          <span className="links__count">{parents.length}</span>
        </h3>
        <div className="links__rows">
          {parents.length === 0 && <p className="links__empty">Root — nothing points here.</p>}
          {parents.map((note) => (
            <div className="link-row" key={note.id}>
              <ArrowUpIcon className="link-row__icon" />
              <button type="button" className="link-row__open" onClick={() => focus(note.id)}>
                {note.title}
              </button>
              <button
                type="button"
                className="link-row__x"
                title="Unlink"
                aria-label={`Unlink ${note.title}`}
                onClick={() => unlink(note.id, id)}
              >
                <XIcon />
              </button>
            </div>
          ))}
        </div>
        <TitlePicker
          label="Link a previous note"
          placeholder="Link from…"
          options={parentCandidates(vault, id)}
          onSubmit={(title) => addParent(id, title)}
        />
      </section>

      <section className="links__group">
        <h3 className="kicker kicker--next">
          <span className="kicker__dot" />
          Next
          <span className="links__count">{children.length}</span>
        </h3>
        <div className="links__rows">
          {children.length === 0 && <p className="links__empty">Leaf — nothing comes after.</p>}
          {children.map((note) => (
            <div className="link-row" key={note.id}>
              <ArrowDownIcon className="link-row__icon" />
              <button type="button" className="link-row__open" onClick={() => focus(note.id)}>
                {note.title}
              </button>
              <button
                type="button"
                className="link-row__x"
                title="Unlink"
                aria-label={`Unlink ${note.title}`}
                onClick={() => unlink(id, note.id)}
              >
                <XIcon />
              </button>
            </div>
          ))}
        </div>
        <TitlePicker
          label="Add a next note"
          placeholder="What comes next?"
          options={childCandidates(vault, id)}
          onSubmit={(title) => addChild(id, title)}
        />
      </section>
    </div>
  );
}
