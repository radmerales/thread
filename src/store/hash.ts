const HASH = /^#\/n\/([\w-]+)$/;

export const readHashId = (): string | null =>
  typeof location === "undefined" ? null : (location.hash.match(HASH)?.[1] ?? null);

export function writeHashId(id: string | null) {
  if (typeof history === "undefined") return;
  const next = id ? `#/n/${id}` : location.pathname;
  history.replaceState(null, "", next);
}
