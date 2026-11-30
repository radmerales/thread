export type ID = string;

export interface NoteNode {
  id: ID;
  title: string;
  body: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export type EdgeOrigin = "body" | "manual";

export interface Edge {
  from: ID;
  to: ID;
  order: number;
  origin: EdgeOrigin;
}

export interface Vault {
  version: 1;
  nodes: Record<ID, NoteNode>;
  edges: Edge[];
  focusId: ID | null;
}
