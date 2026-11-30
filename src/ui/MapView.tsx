import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { layoutVault, overrideNode, applyDepthScale } from "../graph/layout";
import { childrenOf, parentsOf } from "../graph/selectors";
import type { ID } from "../graph/types";
import { useVault } from "../store/vault";
import { MapBar } from "./MapBar";
import { MapCanvas } from "./MapCanvas";
import { loadMapSettings, saveMapSettings, type MapSettings } from "./mapSettings";
import { createSpringBack } from "./springBack";
import type { Drag } from "./mapDrag";
const MIN_SCALE = 0.25;
const MAX_SCALE = 5;
const FOCUS_SCALE = 1;
const OVERVIEW_SCALE = 0.7;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export function MapView() {
  const vault = useVault((s) => s.vault);
  const focusId = useVault((s) => s.vault.focusId);
  const focus = useVault((s) => s.focus);
  const close = useVault((s) => s.close);
  const create = useVault((s) => s.create);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const [override, setOverride] = useState<{ id: ID; x: number; y: number } | null>(null);
  const [settings, setSettings] = useState<MapSettings>(loadMapSettings);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const suppress = useRef(0);
  const fitted = useRef(false);
  const lastFocus = useRef<ID | null>(null);
  const viewAnim = useRef(0);
  const viewRef = useRef(view);
  viewRef.current = view;
  const spring = useMemo(
    () => createSpringBack((point) => setOverride(point), () => setOverride(null)),
    [],
  );
  const base = useMemo(() => layoutVault(vault), [vault]);
  const layout = useMemo(
    () => (override ? overrideNode(base, override.id, override.x, override.y) : base),
    [base, override],
  );
  const scaled = useMemo(
    () => applyDepthScale(layout, settings.scaleByDepth, settings.depthFactor),
    [layout, settings],
  );
  const layoutRef = useRef(scaled);
  layoutRef.current = scaled;
  useEffect(() => saveMapSettings(settings), [settings]);
  const updateSettings = (patch: Partial<MapSettings>) =>
    setSettings((current) => ({ ...current, ...patch }));
  const related = useMemo(() => {
    if (!focusId) return { up: new Set<ID>(), down: new Set<ID>() };
    return {
      up: new Set(parentsOf(vault, focusId).map((n) => n.id)),
      down: new Set(childrenOf(vault, focusId).map((n) => n.id)),
    };
  }, [vault, focusId]);
  const stopAnimation = useCallback(() => {
    cancelAnimationFrame(viewAnim.current);
  }, []);
  const animateToView = useCallback((next: { x: number; y: number; scale: number }) => {
    cancelAnimationFrame(viewAnim.current);
    const from = viewRef.current;
    const start = performance.now();
    const duration = 380;
    const tick = (time: number) => {
      const t = Math.min(1, (time - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setView({
        x: from.x + (next.x - from.x) * eased,
        y: from.y + (next.y - from.y) * eased,
        scale: from.scale + (next.scale - from.scale) * eased,
      });
      if (t < 1) viewAnim.current = requestAnimationFrame(tick);
    };
    viewAnim.current = requestAnimationFrame(tick);
  }, []);
  const fit = useCallback(() => {
    const element = viewport.current;
    const w = element?.clientWidth || size.w;
    const h = element?.clientHeight || size.h;
    if (!w || !h || !scaled.width) return;
    const pad = 64;
    const scale = clamp(Math.min((w - pad) / scaled.width, (h - pad) / scaled.height), MIN_SCALE, 1.3);
    animateToView({ scale, x: (w - scaled.width * scale) / 2, y: (h - scaled.height * scale) / 2 });
  }, [size.w, size.h, scaled, animateToView]);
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
    if (fitted.current || !size.w || !base.nodes.length) return;
    fitted.current = true;
    if (focusId) return;
    const pad = 64;
    const whole = Math.min((size.w - pad) / base.width, (size.h - pad) / base.height);
    if (whole >= 0.55) {
      fit();
      return;
    }
    const root = base.nodes.find((n) => !vault.edges.some((e) => e.to === n.node.id)) ?? base.nodes[0];
    const scale = 0.85;
    setView({ scale, x: size.w / 2 - root.cx * scale, y: size.h / 2 - root.cy * scale });
  }, [size.w, size.h, base, focusId, fit, vault.edges]);

  useLayoutEffect(() => {
    if (focusId) lastFocus.current = focusId;
    const id = focusId ?? lastFocus.current;
    if (!id) return;
    const element = viewport.current;
    const w = element?.clientWidth ?? size.w;
    const h = element?.clientHeight ?? size.h;
    if (!w || !h) return;
    const target = layoutRef.current.nodes.find((n) => n.node.id === id);
    if (!target) return;
    const scale = focusId ? clamp(FOCUS_SCALE / target.scale, MIN_SCALE, MAX_SCALE) : OVERVIEW_SCALE;
    animateToView({ scale, x: w / 2 - target.cx * scale, y: h / 2 - target.cy * scale });
    // Only react to selection changes; the viewport is already resized here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      stopAnimation();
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
  }, [stopAnimation]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(viewAnim.current);
      spring.cancel();
    };
  }, [spring]);

  const settleBack = (id: ID, fromX: number, fromY: number) => {
    const target = base.nodes.find((node) => node.node.id === id);
    if (!target) {
      setOverride(null);
      return;
    }
    spring.run(id, { x: fromX, y: fromY }, { x: target.x, y: target.y });
  };

  const zoomBy = (factor: number) => {
    const cx = size.w / 2;
    const cy = size.h / 2;
    const scale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE);
    const wx = (cx - view.x) / view.scale;
    const wy = (cy - view.y) / view.scale;
    animateToView({ scale, x: cx - wx * scale, y: cy - wy * scale });
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    stopAnimation();
    spring.cancel();
    const hit = (event.target as Element).closest<SVGElement>(".map-node");
    const id = hit?.dataset.id;
    if (id) {
      const placed = layoutRef.current.nodes.find((n) => n.node.id === id);
      if (!placed) return;
      drag.current = {
        kind: "node",
        id,
        sx: event.clientX,
        sy: event.clientY,
        ox: placed.x,
        oy: placed.y,
        x: placed.x,
        y: placed.y,
        moved: false,
      };
    } else {
      spring.cancel();
      setOverride(null);
      drag.current = {
        kind: "pan",
        sx: event.clientX,
        sy: event.clientY,
        vx: view.x,
        vy: view.y,
        moved: false,
      };
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add("is-grabbing");
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    if (state.kind === "node") {
      const dx = (event.clientX - state.sx) / view.scale;
      const dy = (event.clientY - state.sy) / view.scale;
      if (Math.abs(dx) + Math.abs(dy) > 3) state.moved = true;
      if (!state.moved) return;
      state.x = Math.max(0, state.ox + dx);
      state.y = Math.max(0, state.oy + dy);
      setOverride({ id: state.id, x: state.x, y: state.y });
      return;
    }
    const dx = event.clientX - state.sx;
    const dy = event.clientY - state.sy;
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
    if (!state) return;
    if (state.kind === "node") {
      if (state.moved) {
        suppress.current = Date.now() + 350;
        settleBack(state.id, state.x, state.y);
      } else {
        setOverride(null);
        focus(state.id);
      }
      return;
    }
    if (!state.moved && focusId) close();
  };

  const onPointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    drag.current = null;
    event.currentTarget.classList.remove("is-grabbing");
    if (state?.kind === "node" && state.moved) settleBack(state.id, state.x, state.y);
    else setOverride(null);
  };

  return (
    <section className="map" aria-label="Mindmap">
      <MapBar
        notes={Object.keys(vault.nodes).length}
        links={vault.edges.length}
        scale={view.scale}
        onZoom={zoomBy}
        onFit={fit}
        settings={settings}
        onSettings={updateSettings}
      />
      <div
        className="map__viewport"
        ref={viewport}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <MapCanvas
          layout={scaled}
          focusId={focusId}
          view={view}
          related={related}
          onOpen={(id) => {
            if (Date.now() < suppress.current) return;
            focus(id);
          }}
          onCreate={() => create("First note")}
        />
      </div>
    </section>
  );
}
