import { noteOf } from "../graph/selectors";
import { useVault } from "../store/vault";
import { NextPanel } from "./NextPanel";
import { NoteView } from "./NoteView";
import { PrevPanel } from "./PrevPanel";
import { PlusIcon } from "./icons";

export function FocusView() {
  const vault = useVault((s) => s.vault);
  const create = useVault((s) => s.create);
  const note = noteOf(vault, vault.focusId);

  if (!note) {
    return (
      <div className="empty">
        <p className="kicker kicker--yellow">
          <span className="kicker__dot" />
          Empty vault
        </p>
        <h1>Start a thread.</h1>
        <p>Every note is a step. Link forward, and the graph stays a DAG.</p>
        <button type="button" className="btn btn--primary" onClick={() => create("First note")}>
          <PlusIcon /> New note
        </button>
      </div>
    );
  }

  return (
    <div className="focus">
      <PrevPanel id={note.id} />
      <NoteView key={note.id} node={note} />
      <NextPanel id={note.id} />
    </div>
  );
}
