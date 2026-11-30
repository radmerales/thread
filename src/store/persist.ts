import { get, set } from "idb-keyval";
import type { Vault } from "../graph/types";
import { validateVault } from "../vault/validate";

const KEY = "thread:vault:llm-v1";

export async function loadVault(): Promise<Vault | null> {
  try {
    const raw = await get(KEY);
    if (!raw) return null;
    const result = validateVault(raw);
    return result.ok ? result.vault : null;
  } catch {
    return null;
  }
}

let pending: Vault | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function flush() {
  if (!pending) return;
  const value = pending;
  pending = null;
  set(KEY, value).catch(() => undefined);
}

export function saveVault(vault: Vault) {
  pending = vault;
  clearTimeout(timer);
  timer = setTimeout(flush, 300);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flush);
  window.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}
