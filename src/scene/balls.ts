/* Ball physics. Weight goes with area, walls and other balls bounce, nothing overlaps. */
export interface Body {
  x: number;
  y: number;
  /** Diameter */
  size: number;
  vx: number;
  vy: number;
  held?: boolean;
}

export interface Box {
  width: number;
  top: number;
  bottom: number;
}

type Normal = [number, number];
/** Called on every bounce: where, how fast, which way, and who was hit */
export type OnHit<T> = (x: number, y: number, speed: number, normal: Normal, ...hit: T[]) => void;

/** Space kept to the walls and between balls */
export const EDGE = 6;
export const GAP = 7;
export const BOUNCE = 0.86;
const TOP_SPEED = 2400;

export const ARROWS: Record<string, [number, number] | undefined> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

export const capSpeed = (b: Body) => {
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > TOP_SPEED) {
    b.vx *= TOP_SPEED / speed;
    b.vy *= TOP_SPEED / speed;
  }
};

export const hitWalls = <T extends Body>(b: T, box: Box, onHit?: OnHit<NoInfer<T>>) => {
  const r = b.size / 2 + EDGE;
  const axes = [
    ["x", "vx", r, box.width - r],
    ["y", "vy", r + box.top, box.bottom - r],
  ] as const;
  for (const [pos, vel, low, high] of axes) {
    if (b[pos] >= low && b[pos] <= high) continue;
    const side = b[pos] < low ? -1 : 1;
    b[pos] = low > high ? (low + high) / 2 : side < 0 ? low : high;
    if (!onHit || b[vel] * side <= 0) continue;
    const n: Normal = pos === "x" ? [1, 0] : [0, 1];
    onHit(b.x + n[0] * side * r, b.y + n[1] * side * r, Math.abs(b[vel]), n, b);
    b[vel] *= -BOUNCE;
  }
};

/** Pushes balls apart and into the box. With onHit they also bounce. */
export const solve = <T extends Body>(balls: T[], box: Box, onHit?: OnHit<NoInfer<T>>) => {
  for (let pass = 0; pass < 14; pass++) {
    for (let i = 0; i < balls.length; i++)
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i];
        const b = balls[j];
        const min = (a.size + b.size) / 2 + GAP;
        let x = b.x - a.x;
        let y = b.y - a.y;
        let dist = Math.hypot(x, y);
        if (dist >= min) continue;
        if (dist < 0.01) [x, y, dist] = [1, 0, 1];
        const n: Normal = [x / dist, y / dist];

        // A held ball shoves the rest, but gives way when they are pinned to a wall
        const give = (q: T) => (q.held ? (pass < 7 ? 0.05 : 12) : 1) / q.size;
        const push = (min - dist) / (give(a) + give(b));
        a.x -= n[0] * push * give(a);
        a.y -= n[1] * push * give(a);
        b.x += n[0] * push * give(b);
        b.y += n[1] * push * give(b);

        if (!onHit || pass > 0) continue;
        const closing = (b.vx - a.vx) * n[0] + (b.vy - a.vy) * n[1];
        if (closing >= 0) continue;
        const ia = (a.held ? 0.02 : 1) / a.size ** 2;
        const ib = (b.held ? 0.02 : 1) / b.size ** 2;
        const impulse = (-(1 + BOUNCE) * closing) / (ia + ib);
        a.vx -= impulse * ia * n[0];
        a.vy -= impulse * ia * n[1];
        b.vx += impulse * ib * n[0];
        b.vy += impulse * ib * n[1];
        capSpeed(a);
        capSpeed(b);
        onHit(a.x + (n[0] * a.size) / 2, a.y + (n[1] * a.size) / 2, -closing, n, a, b);
      }
    balls.forEach((b) => hitWalls(b, box, pass === 0 ? onHit : undefined));
  }
};
