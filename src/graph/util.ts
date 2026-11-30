import type { Vault } from "./types";

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const now = () => Date.now();

export const cleanTitle = (title: string) => title.trim().replace(/\s+/g, " ");
export const normTitle = (title: string) => cleanTitle(title).toLowerCase();

export function uniqueTitle(vault: Vault, wanted: string): string {
  const base = cleanTitle(wanted) || "Untitled";
  const taken = new Set(Object.values(vault.nodes).map((n) => normTitle(n.title)));
  if (!taken.has(normTitle(base))) return base;
  let i = 2;
  while (taken.has(normTitle(`${base} ${i}`))) i += 1;
  return `${base} ${i}`;
}
