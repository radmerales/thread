import type { Edge, ID } from "./types";

/** Adjacency list over every node touched by an edge. */
export function forward(edges: Edge[]): Map<ID, ID[]> {
  const adj = new Map<ID, ID[]>();
  for (const edge of edges) {
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    if (!adj.has(edge.to)) adj.set(edge.to, []);
    adj.get(edge.from)!.push(edge.to);
  }
  return adj;
}

/** True when `to` is reachable from `from` following edge direction. */
export function reaches(edges: Edge[], from: ID, to: ID): boolean {
  if (from === to) return true;
  const adj = forward(edges);
  const seen = new Set<ID>();
  const stack = [from];
  while (stack.length) {
    const id = stack.pop()!;
    if (id === to) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const next of adj.get(id) ?? []) stack.push(next);
  }
  return false;
}

/** A `from -> to` edge is illegal when it would close a loop. */
export function wouldCycle(edges: Edge[], from: ID, to: ID): boolean {
  if (from === to) return true;
  return reaches(edges, to, from);
}

/** Returns one cycle as a node path (last node loops back to first), or null. */
export function findCycle(edges: Edge[]): ID[] | null {
  const adj = forward(edges);
  const state = new Map<ID, 1 | 2>();
  const stack: ID[] = [];

  const visit = (id: ID): ID[] | null => {
    state.set(id, 1);
    stack.push(id);
    for (const next of adj.get(id) ?? []) {
      const seen = state.get(next);
      if (seen === 1) return stack.slice(stack.indexOf(next));
      if (!seen) {
        const found = visit(next);
        if (found) return found;
      }
    }
    state.set(id, 2);
    stack.pop();
    return null;
  };

  for (const id of adj.keys()) {
    if (!state.has(id)) {
      const found = visit(id);
      if (found) return found;
    }
  }
  return null;
}
