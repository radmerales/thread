import type { ID, NoteNode, Vault } from "./types";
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

/** Shortest depth from any root, following edges forward. */
export function depths(vault: Vault): Map<ID, number> {
  const ids = Object.keys(vault.nodes);
  const result = new Map<ID, number>(ids.map((id) => [id, 0]));
  const parentOf = new Map<ID, ID>();
  for (const edge of vault.edges) {
    if (vault.nodes[edge.from] && vault.nodes[edge.to] && !parentOf.has(edge.to)) {
      parentOf.set(edge.to, edge.from);
    }
  }
  const queue = ids.filter((id) => !parentOf.has(id));
  const seen = new Set<ID>(queue);
  while (queue.length) {
    const id = queue.shift()!;
    for (const edge of vault.edges) {
      if (edge.from !== id || seen.has(edge.to) || !vault.nodes[edge.to]) continue;
      seen.add(edge.to);
      result.set(edge.to, (result.get(id) ?? 0) + 1);
      queue.push(edge.to);
    }
  }
  return result;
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
