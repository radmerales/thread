import { useRef, type ChangeEvent } from "react";
import { firstRoot } from "../graph/selectors";
import { useVault } from "../store/vault";
import { exportJson, exportMarkdown } from "../vault/exportJson";
import { importJsonFile } from "../vault/importJson";
import { DownloadIcon, PlusIcon, SearchIcon, UploadIcon } from "./icons";

export function TopBar() {
  const vault = useVault((s) => s.vault);
  const trail = useVault((s) => s.trail);
  const focus = useVault((s) => s.focus);
  const jumpTrail = useVault((s) => s.jumpTrail);
  const create = useVault((s) => s.create);
  const replaceVault = useVault((s) => s.replaceVault);
  const pushToast = useVault((s) => s.pushToast);
  const setPalette = useVault((s) => s.setPalette);
  const menu = useRef<HTMLDetailsElement>(null);

  const start = Math.max(0, trail.length - 3);

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const result = await importJsonFile(file);
    if (!result.ok) {
      pushToast(result.error, "error");
      return;
    }
    const count = Object.keys(result.vault.nodes).length;
    if (!window.confirm(`Replace this vault with ${count} notes from “${file.name}”?`)) return;
    replaceVault(result.vault);
    result.warnings.forEach((message) => pushToast(message, "info"));
  };

  return (
    <header className="topbar">
      <button
        type="button"
        className="brand"
        title="Jump to a root"
        onClick={() => {
          const root = firstRoot(vault);
          if (root) focus(root.id);
        }}
      >
        <span className="brand__mark">T</span>
        <span className="brand__name">Thread</span>
      </button>

      <nav className="trail" aria-label="Trail">
        {trail.slice(start).map((id, index) => {
          const note = vault.nodes[id];
          if (!note) return null;
          return (
            <span className="trail__step" key={`${id}-${start + index}`}>
              {start + index > 0 && <span className="trail__sep">/</span>}
              <button type="button" className="trail__item" onClick={() => jumpTrail(start + index)}>
                {note.title}
              </button>
            </span>
          );
        })}
      </nav>

      <div className="topbar__tools">
        <button type="button" className="search-btn" onClick={() => setPalette(true)}>
          <SearchIcon />
          <span>Search</span>
          <kbd>⌘K</kbd>
        </button>

        <details className="menu" ref={menu}>
          <summary className="icon-btn" title="Export" aria-label="Export">
            <DownloadIcon />
          </summary>
          <div className="menu__pop">
            <button
              type="button"
              onClick={() => {
                exportJson(vault);
                menu.current?.removeAttribute("open");
              }}
            >
              JSON backup
            </button>
            <button
              type="button"
              onClick={() => {
                exportMarkdown(vault);
                menu.current?.removeAttribute("open");
              }}
            >
              Markdown
            </button>
          </div>
        </details>

        <label className="icon-btn" title="Import JSON" aria-label="Import JSON">
          <UploadIcon />
          <input type="file" accept=".json,application/json" hidden onChange={importFile} />
        </label>

        <button type="button" className="btn btn--primary" onClick={() => create()}>
          <PlusIcon /> New
        </button>
      </div>
    </header>
  );
}
