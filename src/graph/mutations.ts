import type { EdgeOrigin, ID, NoteNode, Vault } from "./types";
import { wouldCycle } from "./cycle";
import { extractLinks } from "./parseLinks";
import { childrenOf, findByTitle, parentsOf } from "./selectors";
import { cleanTitle, normTitle, now, uid, uniqueTitle } from "./util";

export type MutationResult =
  | { ok: true; vault: Vault; nodeId?: ID; warnings?: string[] }
  | { ok: false; error: string };

const fail = (error: string): MutationResult => ({ ok: false, error });
const nextOrder = (vault: Vault, from: ID) =>
  vault.edges.filter((e) => e.from === from).reduce((max, e) => Math.max(max, e.order), -1) + 1;

export function createNote(
  vault: Vault,
  title: string,
  body = "",
  tags: string[] = [],
): MutationResult {
  const clean = cleanTitle(title);
  if (!clean) return fail("Give the note a title.");
  if (findByTitle(vault, clean)) return fail(`“${clean}” already exists.`);
  const id = uid();
  const time = now();
  const node: NoteNode = { id, title: clean, body, tags, createdAt: time, updatedAt: time };
  return { ok: true, vault: { ...vault, nodes: { ...vault.nodes, [id]: node } }, nodeId: id };
}

/** Resolves a title to an existing note, or creates a stub for it. */
function ensureNote(vault: Vault, title: string): [Vault, NoteNode, boolean] {
  const clean = cleanTitle(title);
  const existing = findByTitle(vault, clean);
  if (existing) return [vault, existing, false];
  const time = now();
  const node: NoteNode = {
    id: uid(),
    title: uniqueTitle(vault, clean),
    body: "",
    tags: [],
    createdAt: time,
    updatedAt: time,
  };
  return [{ ...vault, nodes: { ...vault.nodes, [node.id]: node } }, node, true];
}

export function addEdge(
  vault: Vault,
  from: ID,
  to: ID,
  origin: EdgeOrigin = "manual",
): MutationResult {
  if (!vault.nodes[from] || !vault.nodes[to]) return fail("Unknown note.");
  if (from === to) return fail("A note cannot follow itself.");
  if (vault.edges.some((e) => e.from === from && e.to === to)) {
    return fail("Those notes are already linked.");
  }
  if (wouldCycle(vault.edges, from, to)) return fail("That link would create a cycle.");
  const edge = { from, to, order: nextOrder(vault, from), origin };
  return { ok: true, vault: { ...vault, edges: [...vault.edges, edge] } };
}

export function linkChild(vault: Vault, from: ID, title: string): MutationResult {
  const [withNode, target, created] = ensureNote(vault, title);
  const result = addEdge(withNode, from, target.id, "manual");
  if (!result.ok) return result;
  return {
    ...result,
    nodeId: target.id,
    warnings: created ? [`Created “${target.title}”.`] : undefined,
  };
}

export function linkParent(vault: Vault, to: ID, title: string): MutationResult {
  const [withNode, target, created] = ensureNote(vault, title);
  const result = addEdge(withNode, target.id, to, "manual");
  if (!result.ok) return result;
  return {
    ...result,
    nodeId: target.id,
    warnings: created ? [`Created “${target.title}”.`] : undefined,
  };
}

/** Saves the body and rebuilds this note's outgoing body links as edges. */
export function setBody(vault: Vault, id: ID, body: string): MutationResult {
  const existing = vault.nodes[id];
  if (!existing) return fail("Unknown note.");
  let next: Vault = {
    ...vault,
    nodes: { ...vault.nodes, [id]: { ...existing, body, updatedAt: now() } },
  };
  const warnings: string[] = [];
  const targets = new Set<ID>();
  for (const title of extractLinks(body)) {
    const [withNode, target] = ensureNote(next, title);
    next = withNode;
    targets.add(target.id);
  }

  next = {
    ...next,
    edges: next.edges.filter(
      (e) => !(e.from === id && e.origin === "body" && !targets.has(e.to)),
    ),
  };

  for (const to of targets) {
    if (next.edges.some((e) => e.from === id && e.to === to)) continue;
    if (wouldCycle(next.edges, id, to)) {
      warnings.push(`“${next.nodes[to].title}” would loop back, so it stays a mention.`);
      continue;
    }
    next = {
      ...next,
      edges: [
        ...next.edges,
        { from: id, to, order: nextOrder(next, id), origin: "body" as const },
      ],
    };
  }
  return { ok: true, vault: next, warnings };
}

/** Renames a note and rewrites every `[[old title]]` reference. */
export function renameNote(vault: Vault, id: ID, title: string): MutationResult {
  const node = vault.nodes[id];
  if (!node) return fail("Unknown note.");
  const clean = cleanTitle(title);
  if (!clean) return fail("Give the note a title.");
  const clash = findByTitle(vault, clean);
  if (clash && clash.id !== id) return fail(`“${clean}” already exists.`);
  if (normTitle(clean) === normTitle(node.title)) return { ok: true, vault };

  const escaped = node.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const reference = new RegExp(`\\[\\[\\s*${escaped}\\s*(\\|[^\\]]*)?\\]\\]`, "gi");
  const nodes: Record<ID, NoteNode> = {};
  for (const [key, current] of Object.entries(vault.nodes)) {
    if (key === id) {
      nodes[key] = { ...current, title: clean, updatedAt: now() };
    } else if (current.body.includes("[[")) {
      nodes[key] = {
        ...current,
        body: current.body.replace(reference, (_m, alias?: string) => `[[${clean}${alias ?? ""}]]`),
      };
    } else {
      nodes[key] = current;
    }
  }
  return { ok: true, vault: { ...vault, nodes } };
}

export function deleteNote(vault: Vault, id: ID): MutationResult {
  if (!vault.nodes[id]) return fail("Unknown note.");
  const fallback =
    parentsOf(vault, id)[0]?.id ??
    childrenOf(vault, id)[0]?.id ??
    Object.keys(vault.nodes).find((key) => key !== id) ??
    null;
  const nodes = { ...vault.nodes };
  delete nodes[id];
  const edges = vault.edges.filter((e) => e.from !== id && e.to !== id);
  return {
    ok: true,
    vault: { ...vault, nodes, edges, focusId: vault.focusId === id ? fallback : vault.focusId },
  };
}

export function removeEdge(vault: Vault, from: ID, to: ID): MutationResult {
  return {
    ok: true,
    vault: { ...vault, edges: vault.edges.filter((e) => !(e.from === from && e.to === to)) },
  };
}

export function reorderChildren(vault: Vault, from: ID, ordered: ID[]): MutationResult {
  const rank = new Map(ordered.map((id, index) => [id, index]));
  const edges = vault.edges.map((e) =>
    e.from === from && rank.has(e.to) ? { ...e, order: rank.get(e.to)! } : e,
  );
  return { ok: true, vault: { ...vault, edges } };
}

export function setTags(vault: Vault, id: ID, tags: string[]): MutationResult {
  const node = vault.nodes[id];
  if (!node) return fail("Unknown note.");
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const tag of tags) {
    const value = tag.trim().replace(/\s+/g, "-").toLowerCase().slice(0, 24);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    clean.push(value);
  }
  return {
    ok: true,
    vault: { ...vault, nodes: { ...vault.nodes, [id]: { ...node, tags: clean, updatedAt: now() } } },
  };
}
