import { useVault } from "../store/vault";
import { parentsOf, parentCandidates } from "../graph/selectors";
import { NoteCard } from "./NoteCard";
import { TitlePicker } from "./TitlePicker";

export function PrevPanel({ id }: { id: string }) {
  const vault = useVault((s) => s.vault);
  const focus = useVault((s) => s.focus);
  const addParent = useVault((s) => s.addParent);
  const parents = parentsOf(vault, id);

  return (
    <section className="panel panel--prev" aria-label="Previous notes">
      <header className="panel__head">
        <h2 className="kicker kicker--coral">
          <span className="kicker__dot" />
          Previous
        </h2>
        <span className="panel__count">{parents.length}</span>
      </header>

      <div className="panel__list">
        {parents.length === 0 ? (
          <p className="panel__empty">This is a root. Nothing points here yet.</p>
        ) : (
          parents.map((note) => (
            <NoteCard
              key={note.id}
              node={note}
              direction="prev"
              onOpen={() => focus(note.id)}
            />
          ))
        )}
      </div>

      <TitlePicker
        label="Link a previous note"
        placeholder="Link from…"
        options={parentCandidates(vault, id)}
        onSubmit={(title) => addParent(id, title)}
      />
    </section>
  );
}
