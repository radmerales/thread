import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { NODE_H, NODE_W, layoutVault } from "../graph/layout";
import { childrenOf, parentsOf } from "../graph/selectors";
import type { ID } from "../graph/types";
import { useVault } from "../store/vault";
import { MapNode, type Relation } from "./MapNode";
import { PlusIcon } from "./icons";

const MIN_SCALE = 0.25;
const MAX_SCALE = 1.8;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function MapView() {
  const vault = useVault((s) => s.vault);
  const focusId = useVault((s) => s.vault.focusId);
  const focus = useVault((s) => s.focus);
  const close = useVault((s) => s.close);
  const create = useVault((s) => s.create);
  const layout = useMemo(() => layoutVault(vault), [vault]);

  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);
  const fitted = useRef(false);

  const related = useMemo(() => {
    if (!focusId) return { up: new Set<ID>(), down: new Set<ID>() };
    return {
      up: new Set(parentsOf(vault, focusId).map((n) => n.id)),
      down: new Set(childrenOf(vault, focusId).map((n) => n.id)),
    };
  }, [vault, focusId]);

  const degrees = useMemo(() => {
    const counts = new Map<ID, { prev: number; next: number }>();
    for (const id of Object.keys(vault.nodes)) counts.set(id, { prev: 0, next: 0 });
    for (const edge of vault.edges) {
      const from = counts.get(edge.from);
      const to = counts.get(edge.to);
      if (from) from.next += 1;
      if (to) to.prev += 1;
    }
    return counts;
  }, [vault.nodes, vault.edges]);

  const fit = useCallback(() => {
    const element = viewport.current;
    const w = element?.clientWidth || size.w;
    const h = element?.clientHeight || size.h;
    if (!w || !h || !layout.width) return;
    const pad = 64;
    const scale = clamp(Math.min((w - pad) / layout.width, (h - pad) / layout.height), MIN_SCALE, 1.3);
    setView({ scale, x: (w - layout.width * scale) / 2, y: (h - layout.height * scale) / 2 });
  }, [size.w, size.h, layout]);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => setSize({ w: element.clientWidth, h: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (fitted.current || !size.w || !layout.nodes.length) return;
    fitted.current = true;
    const pad = 64;
    const whole = Math.min((size.w - pad) / layout.width, (size.h - pad) / layout.height);
    if (whole >= 0.55) {
      fit();
      return;
    }
    const target =
      layout.nodes.find((n) => n.node.id === focusId) ??
      layout.nodes.find((n) => n.depth === 0) ??
      layout.nodes[0];
    const scale = 0.85;
    setView({
      scale,
      x: size.w / 2 - (target.x + NODE_W / 2) * scale,
      y: size.h / 2 - (target.y + NODE_H / 2) * scale,
    });
  }, [size.w, size.h, layout, focusId, fit]);

  useEffect(() => {
    if (!focusId || !size.w) return;
    const target = layout.nodes.find((n) => n.node.id === focusId);
    if (!target) return;
    setView((current) => {
      const margin = 28;
      const left = target.x * current.scale + current.x;
      const top = target.y * current.scale + current.y;
      const right = left + NODE_W * current.scale;
      const bottom = top + NODE_H * current.scale;
      if (left >= margin && top >= margin && right <= size.w - margin && bottom <= size.h - margin) {
        return current;
      }
      return {
        ...current,
        x: size.w / 2 - (target.x + NODE_W / 2) * current.scale,
        y: size.h / 2 - (target.y + NODE_H / 2) * current.scale,
      };
    });
  }, [focusId, layout, size.w, size.h]);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;
      setView((current) => {
        const scale = clamp(current.scale * Math.exp(-event.deltaY * 0.0012), MIN_SCALE, MAX_SCALE);
        const wx = (mx - current.x) / current.scale;
        const wy = (my - current.y) / current.scale;
        return { scale, x: mx - wx * scale, y: my - wy * scale };
      });
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  const zoomBy = (factor: number) => {
    setView((current) => {
      const cx = size.w / 2;
      const cy = size.h / 2;
      const scale = clamp(current.scale * factor, MIN_SCALE, MAX_SCALE);
      const wx = (cx - current.x) / current.scale;
      const wy = (cy - current.y) / current.scale;
      return { scale, x: cx - wx * scale, y: cy - wy * scale };
    });
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest(".map-node")) return;
    drag.current = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add("is-grabbing");
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) state.moved = true;
    setView((current) => ({ ...current, x: state.vx + dx, y: state.vy + dy }));
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    drag.current = null;
    event.currentTarget.classList.remove("is-grabbing");
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (state && !state.moved) close();
  };

  const relationOf = (id: ID): Relation =>
    id === focusId ? "selected" : related.up.has(id) ? "up" : related.down.has(id) ? "down" : "idle";

  return (
    <section className="map" aria-label="Mindmap">
      <div className="map__bar">
        <span className="kicker kicker--ink">
          <span className="kicker__dot" />
          Mindmap
          <span className="map__stats">
            {Object.keys(vault.nodes).length} notes · {vault.edges.length} links
          </span>
        </span>
        <div className="map__tools">
          <button type="button" className="map__tool" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out">
            −
          </button>
          <span className="map__zoom">{Math.round(view.scale * 100)}%</span>
          <button type="button" className="map__tool" onClick={() => zoomBy(1.2)} aria-label="Zoom in">
            +
          </button>
          <button type="button" className="map__tool map__tool--wide" onClick={fit} title="Fit all notes">
            Fit
          </button>
        </div>
      </div>

      <div
        className="map__viewport"
        ref={viewport}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(event) => {
          drag.current = null;
          event.currentTarget.classList.remove("is-grabbing");
        }}
        onDoubleClick={fit}
      >
        {layout.nodes.length > 0 && (
          <div
            className="map__plane"
            style={{ width: layout.width, height: layout.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
          >
            <svg
              className="map__edges"
              width={layout.width}
              height={layout.height}
              aria-hidden="true"
            >
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" className="map__arrow" />
                </marker>
                <marker id="arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" className="map__arrow map__arrow--hot" />
                </marker>
              </defs>
              {layout.edges.map((edge) => {
                const hot = edge.from.node.id === focusId || edge.to.node.id === focusId;
                return (
                  <path
                    key={`${edge.from.node.id}-${edge.to.node.id}`}
                    d={edge.path}
                    className={`map-edge${hot ? " is-hot" : ""}`}
                    markerEnd={`url(#${hot ? "arrow-hot" : "arrow"})`}
                  />
                );
              })}
            </svg>

            {layout.nodes.map((placed) => {
              const relation = relationOf(placed.node.id);
              const counts = degrees.get(placed.node.id) ?? { prev: 0, next: 0 };
              return (
                <MapNode
                  key={placed.node.id}
                  placed={placed}
                  relation={relation}
                  dim={Boolean(focusId) && relation === "idle"}
                  prev={counts.prev}
                  next={counts.next}
                  onOpen={() => focus(placed.node.id)}
                />
              );
            })}
          </div>
        )}

        {!layout.nodes.length && (
          <div className="map__empty">
            <p className="kicker kicker--ink">
              <span className="kicker__dot" />
              Empty vault
            </p>
            <h1>Start a thread.</h1>
            <p>Every note is a step. Click a node to open it here on the map.</p>
            <button type="button" className="btn btn--primary" onClick={() => create("First note")}>
              <PlusIcon /> New note
            </button>
          </div>
        )}

        {layout.nodes.length > 0 && (
          <p className="map__hint">Drag to pan · Scroll to zoom · Click a note to open</p>
        )}
      </div>
    </section>
  );
}
