import { useVault } from "../store/vault";
import { childrenOf, childCandidates } from "../graph/selectors";
import { NoteCard } from "./NoteCard";
import { TitlePicker } from "./TitlePicker";
import { ArrowDownIcon, ArrowUpIcon, XIcon } from "./icons";

export function NextPanel({ id }: { id: string }) {
  const vault = useVault((s) => s.vault);
  const focus = useVault((s) => s.focus);
  const addChild = useVault((s) => s.addChild);
  const unlink = useVault((s) => s.unlink);
  const reorder = useVault((s) => s.reorder);
  const kids = childrenOf(vault, id);

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= kids.length) return;
    const ids = kids.map((kid) => kid.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder(id, ids);
  };

  return (
    <section className="panel panel--next" aria-label="Next notes">
      <header className="panel__head">
        <h2 className="kicker kicker--teal">
          <span className="kicker__dot" />
          Next
        </h2>
        <span className="panel__count">{kids.length}</span>
      </header>

      <div className="panel__list">
        {kids.length === 0 ? (
          <p className="panel__empty">This is a leaf. Write what happens next.</p>
        ) : (
          kids.map((note, index) => (
            <NoteCard
              key={note.id}
              node={note}
              direction="next"
              onOpen={() => focus(note.id)}
            >
              <button
                type="button"
                className="icon-btn icon-btn--tiny"
                title="Move up"
                aria-label={`Move ${note.title} up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUpIcon />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--tiny"
                title="Move down"
                aria-label={`Move ${note.title} down`}
                disabled={index === kids.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDownIcon />
              </button>
              <button
                type="button"
                className="icon-btn icon-btn--tiny"
                title="Unlink"
                aria-label={`Unlink ${note.title}`}
                onClick={() => unlink(id, note.id)}
              >
                <XIcon />
              </button>
            </NoteCard>
          ))
        )}
      </div>

      <TitlePicker
        label="Add a next note"
        placeholder="What comes next?"
        options={childCandidates(vault, id)}
        onSubmit={(title) => addChild(id, title)}
      />
    </section>
  );
}
