import type { NoteNode, Vault } from "./types";

export const NODE_W = 196;
export const NODE_H = 76;
const GAP_X = 84;
const GAP_Y = 18;
const PAD = 48;

export interface PlacedNode {
  node: NoteNode;
  x: number;
  y: number;
  depth: number;
}

export interface PlacedEdge {
  from: PlacedNode;
  to: PlacedNode;
  path: string;
}

export interface GraphLayout {
  nodes: PlacedNode[];
  edges: PlacedEdge[];
  width: number;
  height: number;
}

/**
 * Layered DAG layout: depth is the longest path from a root, and each layer is
 * ordered by the average position of its parents to keep branches together.
 */
export function layoutVault(vault: Vault): GraphLayout {
  const ids = Object.keys(vault.nodes);
  if (!ids.length) return { nodes: [], edges: [], width: 0, height: 0 };

  const parents = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  const indegree = new Map<string, number>();
  for (const id of ids) {
    parents.set(id, []);
    children.set(id, []);
    indegree.set(id, 0);
  }
  for (const edge of vault.edges) {
    if (!vault.nodes[edge.from] || !vault.nodes[edge.to]) continue;
    children.get(edge.from)!.push(edge.to);
    parents.get(edge.to)!.push(edge.from);
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
  }

  const depth = new Map<string, number>(ids.map((id) => [id, 0]));
  const pending = new Map(indegree);
  const queue = ids.filter((id) => (indegree.get(id) ?? 0) === 0);
  while (queue.length) {
    const id = queue.shift()!;
    for (const child of children.get(id) ?? []) {
      depth.set(child, Math.max(depth.get(child) ?? 0, (depth.get(id) ?? 0) + 1));
      pending.set(child, (pending.get(child) ?? 1) - 1);
      if (pending.get(child) === 0) queue.push(child);
    }
  }

  const maxDepth = Math.max(...ids.map((id) => depth.get(id) ?? 0));
  const layers: string[][] = Array.from({ length: maxDepth + 1 }, () => []);
  for (const id of ids) layers[depth.get(id) ?? 0].push(id);
  layers[0].sort((a, b) => vault.nodes[a].title.localeCompare(vault.nodes[b].title));

  const order = new Map<string, number>();
  for (let d = 1; d < layers.length; d += 1) {
    const score = new Map<string, number>();
    for (const id of layers[d]) {
      const positions = (parents.get(id) ?? [])
        .map((parent) => order.get(parent))
        .filter((value): value is number => value !== undefined);
      score.set(
        id,
        positions.length
          ? positions.reduce((sum, value) => sum + value, 0) / positions.length
          : Number.MAX_SAFE_INTEGER,
      );
    }
    layers[d].sort(
      (a, b) =>
        (score.get(a) ?? 0) - (score.get(b) ?? 0) ||
        vault.nodes[a].title.localeCompare(vault.nodes[b].title),
    );
  }
  layers.forEach((layer) => layer.forEach((id, index) => order.set(id, index)));

  const heights = layers.map((layer) => layer.length * NODE_H + Math.max(0, layer.length - 1) * GAP_Y);
  const tallest = Math.max(...heights);
  const placed: PlacedNode[] = [];
  layers.forEach((layer, d) => {
    const offset = (tallest - heights[d]) / 2;
    layer.forEach((id, index) => {
      placed.push({
        node: vault.nodes[id],
        depth: d,
        x: PAD + d * (NODE_W + GAP_X),
        y: offset + index * (NODE_H + GAP_Y),
      });
    });
  });

  const byId = new Map(placed.map((item) => [item.node.id, item]));
  const edges: PlacedEdge[] = [];
  for (const edge of vault.edges) {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to) continue;
    const x1 = from.x + NODE_W;
    const y1 = from.y + NODE_H / 2;
    const x2 = to.x;
    const y2 = to.y + NODE_H / 2;
    const bend = Math.max(36, (x2 - x1) * 0.5);
    edges.push({
      from,
      to,
      path: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`,
    });
  }

  const width = PAD * 2 + (maxDepth + 1) * NODE_W + maxDepth * GAP_X;
  return { nodes: placed, edges, width, height: PAD * 2 + tallest };
}
