import { describe, expect, it } from "vitest";
import { findCycle, reaches, wouldCycle } from "./cycle";
import type { Edge } from "./types";

const edge = (from: string, to: string): Edge => ({ from, to, order: 0, origin: "manual" });

describe("DAG guards", () => {
  it("allows diamonds", () => {
    const edges = [edge("a", "b"), edge("a", "c"), edge("b", "d"), edge("c", "d")];
    expect(wouldCycle(edges, "d", "a")).toBe(true);
    expect(wouldCycle(edges, "a", "d")).toBe(false);
    expect(findCycle(edges)).toBeNull();
    expect(reaches(edges, "a", "d")).toBe(true);
    expect(reaches(edges, "d", "a")).toBe(false);
  });

  it("refuses an edge that closes a loop", () => {
    const edges = [edge("a", "b"), edge("b", "c")];
    expect(wouldCycle(edges, "c", "a")).toBe(true);
    expect(wouldCycle(edges, "a", "c")).toBe(false);
  });

  it("refuses self links", () => {
    expect(wouldCycle([], "a", "a")).toBe(true);
  });

  it("finds a cycle in corrupt data", () => {
    const cycle = findCycle([edge("a", "b"), edge("b", "c"), edge("c", "a")]);
    expect(cycle).not.toBeNull();
    expect(new Set(cycle)).toEqual(new Set(["a", "b", "c"]));
  });

  it("reports no cycle for an empty graph", () => {
    expect(findCycle([])).toBeNull();
  });
});
