import type { ID, NoteNode, Vault } from "./types";
export const NODE_W = 156;
export const NODE_H = 100;
export const CIRCLE_R = 28;
export const CIRCLE_CY = 28;
export const MIN_NODE_SCALE = 0.4;
const PAD = 48;
const REST = 178;
const REPULSION = 7000;
const SPRING = 0.012;
const HOME = 0.06;
const DAMPING = 0.76;

export interface PlacedNode {
  node: NoteNode;
  x: number;
  y: number;
  cx: number;
  cy: number;
  depth: number;
  scale: number;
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

interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number;
  hy: number;
}

const childrenOf = (vault: Vault): Map<ID, ID[]> => {
  const map = new Map<ID, ID[]>(Object.keys(vault.nodes).map((id) => [id, []]));
  for (const edge of vault.edges) {
    if (map.has(edge.from) && map.has(edge.to)) map.get(edge.from)!.push(edge.to);
  }
  for (const list of map.values()) {
    list.sort((a, b) => vault.nodes[a].title.localeCompare(vault.nodes[b].title));
  }
  return map;
};

/**
 * Places children at equal angles around their parent. A node with one parent
 * and two children gives the parent plus the children 120° apart.
 */
function radialHomes(vault: Vault, override?: { id: ID; x: number; y: number }): Map<ID, Body> {
  const children = childrenOf(vault);
  const parentOf = new Map<ID, ID>();
  for (const edge of vault.edges) {
    if (vault.nodes[edge.from] && vault.nodes[edge.to] && !parentOf.has(edge.to)) {
      parentOf.set(edge.to, edge.from);
    }
  }
  const ids = Object.keys(vault.nodes);
  const roots = ids.filter((id) => !parentOf.has(id));
  const homes = new Map<ID, Body>();
  const place = (id: ID, x: number, y: number) => {
    homes.set(id, { x, y, vx: 0, vy: 0, hx: x, hy: y });
  };

  if (roots.length === 1) {
    place(roots[0], 0, 0);
  } else {
    const radius = REST * 1.4;
    roots.forEach((id, index) => {
      const angle = (index / Math.max(roots.length, 1)) * Math.PI * 2;
      place(id, Math.cos(angle) * radius, Math.sin(angle) * radius);
    });
  }

  const queue = [...roots];
  const visited = new Set<ID>();
  while (queue.length) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const home = homes.get(id);
    if (!home) continue;
    const parent = parentOf.get(id);
    const parentHome = parent ? homes.get(parent) : undefined;
    const kids = (children.get(id) ?? []).filter((kid) => !visited.has(kid));
    if (!kids.length) continue;

    const base = parentHome
      ? Math.atan2(parentHome.y - home.y, parentHome.x - home.x)
      : 0;
    const slots = parentHome ? kids.length + 1 : kids.length;
    const step = (Math.PI * 2) / slots;
    kids.forEach((kid, index) => {
      const angle = parentHome ? base + step * (index + 1) : base + step * index;
      place(kid, home.x + Math.cos(angle) * REST, home.y + Math.sin(angle) * REST);
      queue.push(kid);
    });
  }

  for (const id of ids) {
    if (!homes.has(id)) place(id, 0, 0);
  }

  if (override) {
    const body = homes.get(override.id);
    if (body) {
      body.x = override.x;
      body.y = override.y;
      body.hx = override.x;
      body.hy = override.y;
    }
  }
  return homes;
}

function simulate(vault: Vault, homes: Map<ID, Body>) {
  const ids = Object.keys(vault.nodes);
  const edges = vault.edges.filter((e) => homes.has(e.from) && homes.has(e.to));
  for (let step = 0; step < 180; step += 1) {
    const fx = new Map<ID, number>(ids.map((id) => [id, 0]));
    const fy = new Map<ID, number>(ids.map((id) => [id, 0]));

    for (let i = 0; i < ids.length; i += 1) {
      const a = homes.get(ids[i])!;
      for (let j = i + 1; j < ids.length; j += 1) {
        const b = homes.get(ids[j])!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 1) continue;
        const dist = Math.sqrt(dist2);
        const force = REPULSION / (dist2 * dist);
        fx.set(ids[i], fx.get(ids[i])! - dx * force);
        fy.set(ids[i], fy.get(ids[i])! - dy * force);
        fx.set(ids[j], fx.get(ids[j])! + dx * force);
        fy.set(ids[j], fy.get(ids[j])! + dy * force);
      }
    }

    for (const edge of edges) {
      const a = homes.get(edge.from)!;
      const b = homes.get(edge.to)!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const force = (dist - REST) * SPRING;
      fx.set(edge.from, fx.get(edge.from)! + (dx / dist) * force);
      fy.set(edge.from, fy.get(edge.from)! + (dy / dist) * force);
      fx.set(edge.to, fx.get(edge.to)! - (dx / dist) * force);
      fy.set(edge.to, fy.get(edge.to)! - (dy / dist) * force);
    }

    for (const id of ids) {
      const body = homes.get(id)!;
      body.vx = (body.vx + fx.get(id)! + (body.hx - body.x) * HOME) * DAMPING;
      body.vy = (body.vy + fy.get(id)! + (body.hy - body.y) * HOME) * DAMPING;
      const speed = Math.hypot(body.vx, body.vy);
      if (speed > 8) {
        body.vx = (body.vx / speed) * 8;
        body.vy = (body.vy / speed) * 8;
      }
      body.x += body.vx;
      body.y += body.vy;
    }
  }
}

function edgePath(from: PlacedNode, to: PlacedNode): string {
  const dx = to.cx - from.cx;
  const dy = to.cy - from.cy;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const fromRadius = CIRCLE_R * from.scale;
  const toRadius = CIRCLE_R * to.scale;
  const x1 = from.cx + ux * fromRadius;
  const y1 = from.cy + uy * fromRadius;
  const x2 = to.cx - ux * toRadius;
  const y2 = to.cy - uy * toRadius;
  return `M ${x1} ${y1} L ${x2} ${y2}`;
}

function depths(vault: Vault): Map<ID, number> {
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

function pack(vault: Vault, homes: Map<ID, Body>): GraphLayout {
  const ids = Object.keys(vault.nodes);
  if (!ids.length) return { nodes: [], edges: [], width: 0, height: 0 };
  const minX = Math.min(...ids.map((id) => homes.get(id)!.x));
  const minY = Math.min(...ids.map((id) => homes.get(id)!.y));
  const offsetX = PAD - minX;
  const offsetY = PAD - minY;
  const depth = depths(vault);

  const nodes: PlacedNode[] = ids.map((id) => {
    const body = homes.get(id)!;
    const x = body.x + offsetX;
    const y = body.y + offsetY;
    return {
      node: vault.nodes[id],
      x,
      y,
      cx: x + NODE_W / 2,
      cy: y + CIRCLE_CY,
      depth: depth.get(id) ?? 0,
      scale: 1,
    };
  });
  const byId = new Map(nodes.map((node) => [node.node.id, node]));
  const edges: PlacedEdge[] = [];
  for (const edge of vault.edges) {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (from && to) edges.push({ from, to, path: edgePath(from, to) });
  }
  const width = Math.max(...nodes.map((node) => node.x + NODE_W)) + PAD;
  const height = Math.max(...nodes.map((node) => node.y + NODE_H)) + PAD;
  return { nodes, edges, width, height };
}

/** Radial force layout. Positions are recomputed, never persisted. */
export function layoutVault(vault: Vault): GraphLayout {
  const homes = radialHomes(vault);
  simulate(vault, homes);
  return pack(vault, homes);
}

/** Moves one node for a drag frame and reconnects its edges. */
export function overrideNode(layout: GraphLayout, id: ID, x: number, y: number): GraphLayout {
  if (!layout.nodes.some((node) => node.node.id === id)) return layout;
  const nodes = layout.nodes.map((node) =>
    node.node.id === id
      ? { ...node, x, y, cx: x + NODE_W / 2, cy: y + CIRCLE_CY }
      : node,
  );
  const byId = new Map(nodes.map((node) => [node.node.id, node]));
  const edges = layout.edges.map((edge) => {
    const from = byId.get(edge.from.node.id)!;
    const to = byId.get(edge.to.node.id)!;
    return { from, to, path: edgePath(from, to) };
  });
  const width = Math.max(...nodes.map((node) => node.x + NODE_W)) + PAD;
  const height = Math.max(...nodes.map((node) => node.y + NODE_H)) + PAD;
  return { nodes, edges, width, height };
}

/**
 * Scales nodes by their depth from the root. A factor of 0.8 makes each level
 * 20% smaller than its parent, with a floor so labels never vanish entirely.
 */
export function applyDepthScale(
  layout: GraphLayout,
  enabled: boolean,
  factor: number,
): GraphLayout {
  if (!enabled) return layout;
  const nodes = layout.nodes.map((node) => ({
    ...node,
    scale: Math.max(MIN_NODE_SCALE, Math.pow(factor, node.depth)),
  }));
  const byId = new Map(nodes.map((node) => [node.node.id, node]));
  const edges = layout.edges.map((edge) => {
    const from = byId.get(edge.from.node.id)!;
    const to = byId.get(edge.to.node.id)!;
    return { from, to, path: edgePath(from, to) };
  });
  return { ...layout, nodes, edges };
}
