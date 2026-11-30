import { useEffect } from "react";
import { readHashId } from "../store/hash";
import { useVault } from "../store/vault";
import { CommandPalette } from "./CommandPalette";
import { FocusView } from "./FocusView";
import { Toasts } from "./Toasts";
import { TopBar } from "./TopBar";

export function Shell() {
  const focus = useVault((s) => s.focus);
  const setPalette = useVault((s) => s.setPalette);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette(!useVault.getState().palette);
      } else if (event.key === "Escape" && useVault.getState().palette) {
        setPalette(false);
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
      <main className="stage">
        <FocusView />
      </main>
      <CommandPalette />
      <Toasts />
    </div>
  );
}
