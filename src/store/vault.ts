import { create } from "zustand";
import type { ID, Vault } from "../graph/types";
import {
  createNote,
  deleteNote,
  linkChild,
  linkParent,
  removeEdge,
  renameNote,
  setBody,
  setTags,
  type MutationResult,
} from "../graph/mutations";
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
  toasts: Toast[];
  palette: boolean;
  editorMode: EditorMode;
  bootstrap: () => Promise<void>;
  focus: (id: ID) => void;
  close: () => void;
  create: (title?: string) => void;
  remove: (id: ID) => void;
  rename: (id: ID, title: string) => void;
  write: (id: ID, body: string) => void;
  addChild: (from: ID, title: string) => void;
  addParent: (to: ID, title: string) => void;
  unlink: (from: ID, to: ID) => void;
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

  const go = (id: ID) => {
    const { vault } = get();
    if (!vault.nodes[id] || vault.focusId === id) return;
    set({ vault: { ...vault, focusId: id } });
    saveVault(get().vault);
    writeHashId(id);
  };

  return {
    ready: false,
    vault: EMPTY,
    toasts: [],
    palette: false,
    editorMode: "preview",

    bootstrap: async () => {
      if (get().ready || booting) return;
      booting = true;
      const loaded = await loadVault();
      const vault = loaded ?? seedVault();
      const fromHash = readHashId();
      let focusId = vault.focusId;
      if (fromHash && vault.nodes[fromHash]) focusId = fromHash;
      if (focusId && !vault.nodes[focusId]) focusId = null;
      set({ ready: true, vault: { ...vault, focusId } });
      saveVault(get().vault);
      writeHashId(focusId);
      void navigator.storage?.persist?.();
    },

    focus: go,

    close: () => {
      const { vault } = get();
      if (!vault.focusId) return;
      set({ vault: { ...vault, focusId: null } });
      saveVault(get().vault);
      writeHashId(null);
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
      set({ vault: result.vault });
      saveVault(result.vault);
      writeHashId(focusId);
    },

    rename: (id, title) => apply(renameNote(get().vault, id, title)),
    write: (id, body) => apply(setBody(get().vault, id, body)),
    addChild: (from, title) => apply(linkChild(get().vault, from, title)),
    addParent: (to, title) => apply(linkParent(get().vault, to, title)),
    unlink: (from, to) => apply(removeEdge(get().vault, from, to)),
    tag: (id, tags) => apply(setTags(get().vault, id, tags)),

    replaceVault: (vault) => {
      const focusId = vault.focusId && vault.nodes[vault.focusId] ? vault.focusId : null;
      set({ vault: { ...vault, focusId } });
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
