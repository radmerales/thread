import { describe, expect, it } from "vitest";
import {
  addEdge,
  createNote,
  deleteNote,
  renameNote,
  setBody,
  type MutationResult,
} from "./mutations";
import { childrenOf, findByTitle } from "./selectors";
import type { Vault } from "./types";

const empty = (): Vault => ({ version: 1, nodes: {}, edges: [], focusId: null });

function ok(result: MutationResult) {
  if (!result.ok) throw new Error(result.error);
  return result;
}

function note(vault: Vault, title: string) {
  return ok(createNote(vault, title));
}

function chain(): { vault: Vault; ids: Record<string, string> } {
  let vault = empty();
  const ids: Record<string, string> = {};
  for (const title of ["A", "B", "C"]) {
    const result = note(vault, title);
    vault = result.vault;
    ids[title] = result.nodeId!;
  }
  return { vault, ids };
}

describe("tree mutations", () => {
  it("creates unique titles and refuses duplicates", () => {
    const a = note(empty(), "Alpha");
    expect(a.nodeId).toBeTruthy();
    expect(createNote(a.vault, "alpha").ok).toBe(false);
  });

  it("allows a node to branch into several children", () => {
    let { vault, ids } = chain();
    vault = ok(addEdge(vault, ids.A, ids.B)).vault;
    vault = ok(addEdge(vault, ids.A, ids.C)).vault;
    expect(childrenOf(vault, ids.A).map((n) => n.title)).toEqual(["B", "C"]);
  });

  it("refuses a child that already has a parent", () => {
    let { vault, ids } = chain();
    vault = ok(addEdge(vault, ids.A, ids.C)).vault;
    const second = addEdge(vault, ids.B, ids.C);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toMatch(/previous note/i);
    expect(vault.edges).toHaveLength(1);
  });

  it("refuses a cycle", () => {
    let { vault, ids } = chain();
    vault = ok(addEdge(vault, ids.A, ids.B)).vault;
    vault = ok(addEdge(vault, ids.B, ids.C)).vault;
    expect(addEdge(vault, ids.C, ids.A).ok).toBe(false);
    expect(addEdge(vault, ids.B, ids.A).ok).toBe(false);
  });

  it("creates stubs while typing links", () => {
    let vault = empty();
    const a = note(vault, "A");
    vault = a.vault;
    const result = ok(setBody(vault, a.nodeId!, "Next is [[B]]."));
    expect(findByTitle(result.vault, "B")).toBeTruthy();
    expect(childrenOf(result.vault, a.nodeId!)).toHaveLength(1);
  });

  it("removes body edges when the link is deleted", () => {
    let vault = empty();
    const a = note(vault, "A");
    vault = a.vault;
    vault = ok(setBody(vault, a.nodeId!, "Go to [[B]].")).vault;
    vault = ok(setBody(vault, a.nodeId!, "Nothing links now.")).vault;
    expect(childrenOf(vault, a.nodeId!)).toHaveLength(0);
  });

  it("leaves a link to an already-parented note as a mention", () => {
    let { vault, ids } = chain();
    vault = ok(addEdge(vault, ids.A, ids.B)).vault;
    vault = ok(addEdge(vault, ids.B, ids.C)).vault;
    const result = ok(setBody(vault, ids.A, "Also [[C]]."));
    expect(result.warnings?.length).toBe(1);
    expect(result.vault.edges).toHaveLength(2);
  });

  it("leaves a cycle-closing body link as a mention", () => {
    let { vault, ids } = chain();
    vault = ok(addEdge(vault, ids.A, ids.B)).vault;
    const result = ok(setBody(vault, ids.B, "Back to [[A]]."));
    expect(result.warnings?.length).toBe(1);
    expect(result.vault.edges).toHaveLength(1);
  });

  it("rewrites references on rename, keeping aliases", () => {
    let { vault, ids } = chain();
    vault = ok(setBody(vault, ids.B, "See [[a|the first]].")).vault;
    vault = ok(renameNote(vault, ids.A, "Alpha")).vault;
    expect(vault.nodes[ids.B].body).toContain("[[Alpha|the first]]");
    expect(vault.nodes[ids.A].title).toBe("Alpha");
  });

  it("cleans incident edges and moves focus on delete", () => {
    let { vault, ids } = chain();
    vault = ok(addEdge(vault, ids.A, ids.B)).vault;
    vault = { ...vault, focusId: ids.B };
    const result = ok(deleteNote(vault, ids.B));
    expect(result.vault.edges).toHaveLength(0);
    expect(result.vault.focusId).toBe(ids.A);
  });
});
