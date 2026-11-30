import { describe, expect, it } from "vitest";
import {
  addEdge,
  createNote,
  deleteNote,
  linkChild,
  linkParent,
  renameNote,
  setBody,
  type MutationResult,
} from "./mutations";
import { childrenOf, findByTitle, parentsOf } from "./selectors";
import type { Vault } from "./types";

const empty = (): Vault => ({ version: 1, nodes: {}, edges: [], focusId: null });

function ok(result: MutationResult) {
  if (!result.ok) throw new Error(result.error);
  return result;
}

function note(vault: Vault, title: string) {
  return ok(createNote(vault, title));
}

describe("mutations", () => {
  it("creates unique titles and refuses duplicates", () => {
    const a = note(empty(), "Alpha");
    expect(a.nodeId).toBeTruthy();
    expect(createNote(a.vault, "alpha").ok).toBe(false);
  });

  it("links a child and refuses a cycle", () => {
    let vault = empty();
    const a = note(vault, "A");
    vault = a.vault;
    const b = note(vault, "B");
    vault = b.vault;
    const c = note(vault, "C");
    vault = c.vault;

    vault = ok(addEdge(vault, a.nodeId!, b.nodeId!)).vault;
    vault = ok(addEdge(vault, b.nodeId!, c.nodeId!)).vault;

    const loop = addEdge(vault, c.nodeId!, a.nodeId!);
    expect(loop.ok).toBe(false);
    expect(vault.edges).toHaveLength(2);
  });

  it("allows a diamond with two parents", () => {
    let vault = empty();
    const a = note(vault, "A");
    const b = note(a.vault, "B");
    const c = note(b.vault, "C");
    const d = note(c.vault, "D");
    vault = d.vault;
    vault = ok(addEdge(vault, a.nodeId!, b.nodeId!)).vault;
    vault = ok(addEdge(vault, a.nodeId!, c.nodeId!)).vault;
    vault = ok(addEdge(vault, b.nodeId!, d.nodeId!)).vault;
    vault = ok(addEdge(vault, c.nodeId!, d.nodeId!)).vault;
    expect(parentsOf(vault, d.nodeId!).map((n) => n.title)).toEqual(["B", "C"]);
  });

  it("creates stubs for typed child titles", () => {
    const a = note(empty(), "A");
    const result = ok(linkChild(a.vault, a.nodeId!, "Brand new"));
    expect(findByTitle(result.vault, "Brand new")).toBeTruthy();
    expect(childrenOf(result.vault, a.nodeId!)).toHaveLength(1);
  });

  it("links a previous note", () => {
    const a = note(empty(), "A");
    const b = note(a.vault, "B");
    const result = ok(linkParent(b.vault, b.nodeId!, "A"));
    expect(parentsOf(result.vault, b.nodeId!).map((n) => n.title)).toEqual(["A"]);
  });

  it("syncs body links into edges and drops removed ones", () => {
    let vault = empty();
    const a = note(vault, "A");
    vault = a.vault;
    const b = note(vault, "B");
    vault = b.vault;

    vault = ok(setBody(vault, a.nodeId!, "Go to [[B]].")).vault;
    expect(childrenOf(vault, a.nodeId!)).toHaveLength(1);
    expect(vault.edges[0].origin).toBe("body");

    vault = ok(setBody(vault, a.nodeId!, "Nothing links now.")).vault;
    expect(childrenOf(vault, a.nodeId!)).toHaveLength(0);
  });

  it("leaves a cycle-closing body link as a mention", () => {
    let vault = empty();
    const a = note(vault, "A");
    vault = a.vault;
    const b = note(vault, "B");
    vault = b.vault;
    vault = ok(addEdge(vault, a.nodeId!, b.nodeId!)).vault;

    const result = ok(setBody(vault, b.nodeId!, "Back to [[A]]."));
    expect(result.warnings?.length).toBe(1);
    expect(result.vault.edges).toHaveLength(1);
  });

  it("rewrites references on rename, keeping aliases", () => {
    let vault = empty();
    const a = note(vault, "Old");
    vault = a.vault;
    const b = note(vault, "B");
    vault = b.vault;
    vault = ok(setBody(vault, b.nodeId!, "See [[old|the old one]].")).vault;

    vault = ok(renameNote(vault, a.nodeId!, "New")).vault;
    expect(vault.nodes[b.nodeId!].body).toContain("[[New|the old one]]");
    expect(vault.nodes[a.nodeId!].title).toBe("New");
    expect(vault.edges).toHaveLength(1);
  });

  it("cleans incident edges and moves focus on delete", () => {
    let vault = empty();
    const a = note(vault, "A");
    vault = a.vault;
    const b = note(vault, "B");
    vault = b.vault;
    vault = ok(addEdge(vault, a.nodeId!, b.nodeId!)).vault;
    vault = { ...vault, focusId: b.nodeId! };

    const result = ok(deleteNote(vault, b.nodeId!));
    expect(result.vault.edges).toHaveLength(0);
    expect(result.vault.focusId).toBe(a.nodeId);
  });
});
