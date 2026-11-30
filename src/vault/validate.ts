import type { Edge, ID, NoteNode, Vault } from "../graph/types";
import { findCycle } from "../graph/cycle";
import { cleanTitle, normTitle, now } from "../graph/util";

export type Validated =
  | { ok: true; vault: Vault; warnings: string[] }
  | { ok: false; error: string };

const num = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

export function validateVault(input: unknown): Validated {
  if (!input || typeof input !== "object") return { ok: false, error: "Not a vault file." };
  const raw = input as Record<string, unknown>;
  if (!raw.nodes || typeof raw.nodes !== "object") {
    return { ok: false, error: "No notes found in this file." };
  }

  const nodes: Record<ID, NoteNode> = {};
  const titles = new Set<string>();
  const time = now();

  for (const [id, value] of Object.entries(raw.nodes as Record<string, unknown>)) {
    if (!value || typeof value !== "object" || !id) continue;
    const n = value as Record<string, unknown>;
    if (typeof n.title !== "string" || !n.title.trim()) continue;
    const title = cleanTitle(n.title);
    if (titles.has(normTitle(title))) continue;
    titles.add(normTitle(title));
    nodes[id] = {
      id,
      title,
      body: typeof n.body === "string" ? n.body : "",
      tags: Array.isArray(n.tags) ? n.tags.filter((t): t is string => typeof t === "string") : [],
      createdAt: num(n.createdAt, time),
      updatedAt: num(n.updatedAt, time),
    };
  }

  if (!Object.keys(nodes).length) return { ok: false, error: "No readable notes in this file." };

  const warnings: string[] = [];
  const seen = new Set<string>();
  const parents = new Set<string>();
  let edges: Edge[] = [];
  for (const value of Array.isArray(raw.edges) ? raw.edges : []) {
    if (!value || typeof value !== "object") continue;
    const e = value as Record<string, unknown>;
    const from = String(e.from ?? "");
    const to = String(e.to ?? "");
    if (!nodes[from] || !nodes[to] || from === to) continue;
    const key = `${from}>${to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (parents.has(to)) {
      warnings.push("Removed an extra previous note; each note has one parent.");
      continue;
    }
    parents.add(to);
    edges.push({
      from,
      to,
      order: num(e.order, edges.length),
      origin: e.origin === "manual" ? "manual" : "body",
    });
  }

  let cycle = findCycle(edges);
  let guard = 0;
  while (cycle && guard < 100) {
    guard += 1;
    const from = cycle[cycle.length - 1];
    const to = cycle[0];
    edges = edges.filter((e) => !(e.from === from && e.to === to));
    warnings.push("Removed a link that formed a cycle.");
    cycle = findCycle(edges);
  }

  const focusId =
    typeof raw.focusId === "string" && nodes[raw.focusId] ? raw.focusId : null;

  return {
    ok: true,
    vault: { version: 1, nodes, edges, focusId },
    warnings,
  };
}
