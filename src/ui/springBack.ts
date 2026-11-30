import type { ID } from "../graph/types";

interface Point {
  x: number;
  y: number;
}

interface DragPoint extends Point {
  id: ID;
}

/**
 * Animates a dragged node back to its force-layout home. Frames are pushed
 * through `frame`, so the edges follow the node all the way back.
 */
export function createSpringBack(
  frame: (point: DragPoint) => void,
  done: () => void,
) {
  let handle = 0;
  return {
    run(id: ID, from: Point, target: Point) {
      cancelAnimationFrame(handle);
      const start = performance.now();
      const duration = 460;
      const tick = (time: number) => {
        const t = Math.min(1, (time - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        if (t < 1) {
          frame({
            id,
            x: from.x + (target.x - from.x) * eased,
            y: from.y + (target.y - from.y) * eased,
          });
          handle = requestAnimationFrame(tick);
          return;
        }
        done();
      };
      handle = requestAnimationFrame(tick);
    },
    cancel() {
      cancelAnimationFrame(handle);
    },
  };
}
