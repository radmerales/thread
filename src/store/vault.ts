import { create } from "zustand";
import type { ID, Vault } from "../graph/types";
import {
  createNote,
  deleteNote,
  linkChild,
  linkParent,
  removeEdge,
  renameNote,
  reorderChildren,
  setBody,
  setTags,
  type MutationResult,
} from "../graph/mutations";
import { firstRoot } from "../graph/selectors";
import { uniqueTitle } from "../graph/util";
import { seedVault } from "../vault/seed";
import { readHashId, writeHashId } from "./hash";
import { loadVault, saveVault } from "./persist";

export type EditorMode = "write" | "split" | "preview";
export interface Toast {
  id: number;
  message: string;
  kind: "error" | "info";
}

const EMPTY: Vault = { version: 1, nodes: {}, edges: [], focusId: null };
let toastId = 0;
let booting = false;

interface Store {
  ready: boolean;
  vault: Vault;
  trail: ID[];
  toasts: Toast[];
  palette: boolean;
  editorMode: EditorMode;
  bootstrap: () => Promise<void>;
  focus: (id: ID, record?: boolean) => void;
  jumpTrail: (index: number) => void;
  create: (title?: string) => void;
  remove: (id: ID) => void;
  rename: (id: ID, title: string) => void;
  write: (id: ID, body: string) => void;
  addChild: (from: ID, title: string) => void;
  addParent: (to: ID, title: string) => void;
  unlink: (from: ID, to: ID) => void;
  reorder: (from: ID, ordered: ID[]) => void;
  tag: (id: ID, tags: string[]) => void;
  replaceVault: (vault: Vault) => void;
  setPalette: (open: boolean) => void;
  setEditorMode: (mode: EditorMode) => void;
  pushToast: (message: string, kind?: Toast["kind"]) => void;
  dismiss: (id: number) => void;
}

export const useVault = create<Store>((set, get) => {
  const apply = (result: MutationResult, focusId?: ID) => {
    if (!result.ok) {
      get().pushToast(result.error, "error");
      return false;
    }
    set({ vault: result.vault });
    saveVault(result.vault);
    result.warnings?.forEach((message) => get().pushToast(message, "info"));
    if (focusId) get().focus(focusId);
    return true;
  };

  const go = (id: ID, record = true) => {
    const { vault, trail } = get();
    if (!vault.nodes[id] || vault.focusId === id) return;
    set({
      vault: { ...vault, focusId: id },
      trail: record ? [...trail, id].slice(-30) : trail,
    });
    saveVault(get().vault);
    writeHashId(id);
  };

  return {
    ready: false,
    vault: EMPTY,
    trail: [],
    toasts: [],
    palette: false,
    editorMode: "split",

    bootstrap: async () => {
      if (get().ready || booting) return;
      booting = true;
      const loaded = await loadVault();
      const vault = loaded ?? seedVault();
      const fromHash = readHashId();
      let focusId = vault.focusId;
      if (fromHash && vault.nodes[fromHash]) focusId = fromHash;
      if (!focusId || !vault.nodes[focusId]) focusId = firstRoot(vault)?.id ?? null;
      set({ ready: true, vault: { ...vault, focusId }, trail: focusId ? [focusId] : [] });
      saveVault(get().vault);
      if (focusId) writeHashId(focusId);
      void navigator.storage?.persist?.();
    },

    focus: go,

    jumpTrail: (index) => {
      const { vault, trail } = get();
      const id = trail[index];
      if (!id || !vault.nodes[id]) return;
      set({ vault: { ...vault, focusId: id }, trail: trail.slice(0, index + 1) });
      saveVault(get().vault);
      writeHashId(id);
    },

    create: (title) => {
      const { vault } = get();
      const base = title?.trim() || "Untitled";
      const result = createNote(vault, uniqueTitle(vault, base));
      if (result.ok && result.nodeId) apply(result, result.nodeId);
    },

    remove: (id) => {
      const result = deleteNote(get().vault, id);
      if (!result.ok) {
        get().pushToast(result.error, "error");
        return;
      }
      const focusId = result.vault.focusId;
      set({ vault: result.vault, trail: focusId ? [focusId] : [] });
      saveVault(result.vault);
      writeHashId(focusId);
    },

    rename: (id, title) => apply(renameNote(get().vault, id, title)),
    write: (id, body) => apply(setBody(get().vault, id, body)),
    addChild: (from, title) => apply(linkChild(get().vault, from, title)),
    addParent: (to, title) => apply(linkParent(get().vault, to, title)),
    unlink: (from, to) => apply(removeEdge(get().vault, from, to)),
    reorder: (from, ordered) => apply(reorderChildren(get().vault, from, ordered)),
    tag: (id, tags) => apply(setTags(get().vault, id, tags)),

    replaceVault: (vault) => {
      const focusId =
        vault.focusId && vault.nodes[vault.focusId]
          ? vault.focusId
          : (firstRoot(vault)?.id ?? null);
      set({ vault: { ...vault, focusId }, trail: focusId ? [focusId] : [] });
      saveVault(get().vault);
      writeHashId(focusId);
      get().pushToast("Vault replaced.", "info");
    },

    setPalette: (open) => set({ palette: open }),
    setEditorMode: (mode) => set({ editorMode: mode }),

    pushToast: (message, kind = "info") => {
      const id = (toastId += 1);
      set((state) => ({ toasts: [...state.toasts, { id, message, kind }].slice(-3) }));
      setTimeout(() => get().dismiss(id), 3600);
    },

    dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  };
});
