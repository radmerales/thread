import { noteOf } from "../graph/selectors";
import { useVault } from "../store/vault";
import { InspectorLinks } from "./InspectorLinks";
import { NoteView } from "./NoteView";
import { XIcon } from "./icons";

export function Inspector() {
  const vault = useVault((s) => s.vault);
  const close = useVault((s) => s.close);
  const note = noteOf(vault, vault.focusId);

  if (!note) return null;

  return (
    <aside className="inspector" aria-label="Open note">
      <div className="inspector__bar">
        <span className="kicker kicker--ink">
          <span className="kicker__dot" />
          Open note
        </span>
        <button
          type="button"
          className="icon-btn icon-btn--tiny"
          onClick={close}
          title="Close note"
          aria-label="Close note"
        >
          <XIcon />
        </button>
      </div>
      <div className="inspector__scroll">
        <NoteView key={note.id} node={note} />
        <InspectorLinks id={note.id} />
      </div>
    </aside>
  );
}
