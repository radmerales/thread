import { useEffect } from "react";
import { readHashId } from "../store/hash";
import { useVault } from "../store/vault";
import { CommandPalette } from "./CommandPalette";
import { Inspector } from "./Inspector";
import { MapView } from "./MapView";
import { Toasts } from "./Toasts";
import { TopBar } from "./TopBar";

export function Shell() {
  const focus = useVault((s) => s.focus);
  const open = useVault((s) => Boolean(s.vault.focusId));
  const setPalette = useVault((s) => s.setPalette);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette(!useVault.getState().palette);
      } else if (event.key === "Escape") {
        if (useVault.getState().palette) setPalette(false);
        else useVault.getState().close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPalette]);

  useEffect(() => {
    const onHash = () => {
      const id = readHashId();
      if (id) focus(id);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [focus]);

  return (
    <div className="app">
      <TopBar />
      <div className={`workspace${open ? " workspace--open" : ""}`}>
        <MapView />
        <Inspector />
      </div>
      <CommandPalette />
      <Toasts />
    </div>
  );
}
