import type { ID } from "../graph/types";

export type Drag =
  | { kind: "pan"; sx: number; sy: number; vx: number; vy: number; moved: boolean }
  | {
      kind: "node";
      id: ID;
      sx: number;
      sy: number;
      ox: number;
      oy: number;
      x: number;
      y: number;
      moved: boolean;
    };
