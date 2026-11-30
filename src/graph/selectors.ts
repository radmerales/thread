import type { ID, NoteNode, Vault } from "./types";
import { wouldCycle } from "./cycle";
import { normTitle } from "./util";

export const noteOf = (vault: Vault, id: ID | null): NoteNode | undefined =>
  id ? vault.nodes[id] : undefined;

export const notes = (vault: Vault): NoteNode[] => Object.values(vault.nodes);

export const findByTitle = (vault: Vault, title: string): NoteNode | undefined => {
  const wanted = normTitle(title);
  return notes(vault).find((n) => normTitle(n.title) === wanted);
};

export const parentsOf = (vault: Vault, id: ID): NoteNode[] =>
  vault.edges
    .filter((e) => e.to === id)
    .sort((a, b) => a.order - b.order)
    .map((e) => vault.nodes[e.from])
    .filter(Boolean);

export const childrenOf = (vault: Vault, id: ID): NoteNode[] =>
  vault.edges
    .filter((e) => e.from === id)
    .sort((a, b) => a.order - b.order)
    .map((e) => vault.nodes[e.to])
    .filter(Boolean);

export const isRoot = (vault: Vault, id: ID) => !vault.edges.some((e) => e.to === id);
export const isLeaf = (vault: Vault, id: ID) => !vault.edges.some((e) => e.from === id);
export const degree = (vault: Vault, id: ID) => ({
  in: vault.edges.filter((e) => e.to === id).length,
  out: vault.edges.filter((e) => e.from === id).length,
});

export function firstRoot(vault: Vault): NoteNode | undefined {
  return notes(vault).find((n) => isRoot(vault, n.id)) ?? notes(vault)[0];
}

/** Targets that can become children of `from` without creating a cycle. */
export function childCandidates(vault: Vault, from: ID, query = "", limit = 8): NoteNode[] {
  const existing = new Set(childrenOf(vault, from).map((n) => n.id));
  return searchNotes(vault, query, limit * 3)
    .filter((n) => !existing.has(n.id) && !wouldCycle(vault.edges, from, n.id))
    .slice(0, limit);
}

/** Targets that can become parents of `to` without creating a cycle. */
export function parentCandidates(vault: Vault, to: ID, query = "", limit = 8): NoteNode[] {
  const existing = new Set(parentsOf(vault, to).map((n) => n.id));
  return searchNotes(vault, query, limit * 3)
    .filter((n) => !existing.has(n.id) && !wouldCycle(vault.edges, n.id, to))
    .slice(0, limit);
}

export interface SearchHit {
  node: NoteNode;
  score: number;
}

export function searchHits(vault: Vault, query: string, limit = 20): SearchHit[] {
  const q = query.trim().toLowerCase();
  const all = notes(vault);
  const hits: SearchHit[] = [];
  for (const node of all) {
    if (!q) {
      hits.push({ node, score: 0 });
      continue;
    }
    const title = node.title.toLowerCase();
    let score = -1;
    if (title === q) score = 0;
    else if (title.startsWith(q)) score = 1;
    else if (title.includes(q)) score = 2;
    else if (node.tags.some((t) => t.toLowerCase().includes(q))) score = 3;
    else if (node.body.toLowerCase().includes(q)) score = 4;
    if (score >= 0) hits.push({ node, score });
  }
  const order = new Map(all.map((n, i) => [n.id, i]));
  return hits
    .sort((a, b) => a.score - b.score || (order.get(a.node.id) ?? 0) - (order.get(b.node.id) ?? 0))
    .slice(0, limit);
}

export const searchNotes = (vault: Vault, query: string, limit = 20): NoteNode[] =>
  searchHits(vault, query, limit).map((h) => h.node);
