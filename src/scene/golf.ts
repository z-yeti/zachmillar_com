/* Hidden mini golf. Loaded only when someone finds it. */
import type { Disc, Scene } from "./index";
import { ARROWS, BOUNCE, capSpeed, clamp, EDGE, GAP, hitWalls } from "./balls";
import "./golf.css";

type Point = [number, number];

const HOLES = 5;
const BEST = "zm-golf";
/** Room for the score at the top */
const ROOF = 66;
const PULL = 170;
const POWER = 11.5;
/** How small each ball gets while it is a bumper, in page order */
const SMALL = [0.42, 0.55, 0.68, 0.68, 0.82];

const ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10);
const smooth = (u: number) => u * u * (3 - 2 * u);
const strokesText = (n: number) => `${n} ${n === 1 ? "stroke" : "strokes"}`;

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST)) || 0;
  } catch {
    return 0;
  }
};

/** Turns a rotation matrix by an angle around the axis (x, y, 0) */
const spin = (m: number[], x: number, y: number, angle: number) => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  const r = [c + x * x * k, y * x * k, -y * s, x * y * k, c + y * y * k, x * s, y * s, -x * s, c];
  const out: number[] = [];
  for (let i = 0; i < 9; i += 3)
    for (let j = 0; j < 3; j++) out.push(r[j] * m[i] + r[3 + j] * m[i + 1] + r[6 + j] * m[i + 2]);
  return out;
};

export const createGame = (scene: Scene) => {
  const { box, canvas, discs, root } = scene;

  const hud = document.createElement("div");
  hud.id = "golf";
  hud.className = "glass";
  hud.hidden = true;
  hud.innerHTML = `<p role="status"></p><button type="button" hidden>Play again</button><button type="button">Quit</button>`;
  const status = hud.querySelector("p")!;
  const [again, quit] = hud.querySelectorAll("button");
  document.body.insertAdjacentHTML("beforeend", `<svg id="aim" aria-hidden="true" hidden><line/><circle r="7"/></svg>`);
  document.body.append(hud);

  const intro = document.createElement("dialog");
  intro.id = "golf-intro";
  intro.setAttribute("aria-labelledby", "golf-title");
  intro.innerHTML = `<h2 id="golf-title"></h2><p></p>
    <p>Five holes, as few strokes as you can. Drag back anywhere, then let go to hit the ball. The other balls are bumpers.</p>
    <form method="dialog"><button class="button hot" value="play">Play</button><button class="button">Not now</button></form>`;
  document.body.append(intro);
  const aimLine = document.querySelector("#aim")!;

  const ball = {
    x: 0,
    y: 0,
    size: 50,
    vx: 0,
    vy: 0,
    ready: false,
    /** 0 is gone, 1 is full size */
    shown: 0,
    glow: 0,
    rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  };
  const hole = { x: 0, y: 0, r: 1, on: false, grown: 0, open: 0 };

  let holeNumber = 0;
  let strokes = 0;
  let best = readBest();
  let aim: Point | null = null;
  let grab: Point | null = null;
  let cues: { wait: number; run: () => void }[] = [];
  let glide: { time: number; length: number; from: number[][]; to: number[][] } | null = null;
  const loose = new Set<Disc>();

  const cue = (wait: number, run: () => void) => cues.push({ wait, run });

  const tell = () => {
    if (!game.playing) return;
    status.textContent =
      holeNumber > 1 || strokes
        ? `Hole ${holeNumber} of ${HOLES}, ${strokesText(strokes)}`
        : ball.ready
          ? "Drag back anywhere, then let go."
          : "Mini golf, five holes";
  };

  /** Slow, eased moves in and out of the game */
  const glideTo = (to: number[][], length: number) => {
    glide = { time: 0, length, to, from: discs.map((d) => [d.x, d.y, d.size]) };
    loose.clear();
    for (const d of discs) d.vx = d.vy = 0;
  };

  /** Bumpers drift a short way from where they are, with room for the ball between everything */
  const layOut = () => {
    const width = box.width;
    const floor = box.bottom - EDGE;
    const radii = discs.map((d, i) => (d.home.size * SMALL[i]) / 2);
    const reach = Math.min(width, innerHeight) * 0.34;
    const spot = (r: number): Point => [
      r + 14 + Math.random() * (width - 2 * r - 28),
      ROOF + r + 14 + Math.random() * (floor - ROOF - 2 * r - 28),
    ];
    let top = -Infinity;
    let pick!: { hole: Point; tee: Point; pins: Point[] };

    // Guess and score. 900 tries takes a few milliseconds.
    for (let i = 0; i < 900; i++) {
      const cup = spot(hole.r + 8);
      const tee: Point = holeNumber === 1 ? spot(ball.size) : [hole.x, hole.y];
      const [dx, dy] = [cup[0] - tee[0], cup[1] - tee[1]];
      let score = Math.min(Math.hypot(dx, dy), Math.min(innerHeight, width * 1.3) * 0.6) * 0.6 + Math.random() * 30;
      const crowd = (a: Point, ra: number, b: Point, rb: number, want: number) => {
        score += Math.min(0, Math.hypot(a[0] - b[0], a[1] - b[1]) - ra - rb - want) * 8;
      };

      const pins = discs.map((d, j): Point => {
        const x = clamp(d.x + (Math.random() * 2 - 1) * reach, radii[j] + 10, width - radii[j] - 10);
        const y = clamp(d.y + (Math.random() * 2 - 1) * reach, ROOF + radii[j] + 10, floor - radii[j] - 6);
        score -= Math.hypot(x - d.x, y - d.y) * 0.12;
        return [x, y];
      });
      pins.forEach((p, j) => {
        crowd(p, radii[j], cup, hole.r, ball.size * 1.2);
        crowd(p, radii[j], tee, ball.size / 2, ball.size * 0.9);
        for (let k = 0; k < j; k++) crowd(p, radii[j], pins[k], radii[k], ball.size * 1.5);
        const along = clamp(((p[0] - tee[0]) * dx + (p[1] - tee[1]) * dy) / (dx * dx + dy * dy + 1), 0, 1);
        const clear = Math.hypot(tee[0] + dx * along - p[0], tee[1] + dy * along - p[1]) - radii[j] - ball.size / 2;
        // Aim for a straight shot on the first two holes, and a bumper in the way after that
        if (holeNumber < 3 && clear < 10) score -= 300;
        if (holeNumber > 2 && clear < 0) score += 60;
      });
      if (score > top) {
        top = score;
        pick = { hole: cup, tee, pins };
      }
    }
    return pick;
  };

  const nextHole = (length: number) => {
    holeNumber++;
    const course = layOut();
    glideTo(
      course.pins.map(([x, y], i) => [x, y, discs[i].home.size * SMALL[i]]),
      length,
    );
    tell();
    cue(length * 0.62, () => {
      [hole.x, hole.y] = course.hole;
      hole.on = true;
    });
    cue(length + 0.15, () => {
      [ball.x, ball.y] = course.tee;
      ball.vx = ball.vy = 0;
      ball.ready = true;
      tell();
      scene.ripple(ball.x, ball.y, 0.45);
    });
  };

  const goHome = () => {
    root.classList.remove("golfing");
    glideTo(
      discs.map(({ home }) => [home.x, home.y, home.size]),
      2.6,
    );
  };

  const finish = () => {
    game.playing = false;
    const record = !best || strokes < best;
    const note = !best ? "First round on the board." : record ? "New best!" : `Your best is ${best}.`;
    status.textContent = `${strokesText(strokes)}. ${note}`;
    if (record) {
      best = strokes;
      try {
        localStorage.setItem(BEST, String(best));
      } catch {
        // Private windows may block storage. The round still counts.
      }
    }
    again.hidden = false;
    goHome();
  };

  const showAim = () => {
    const length = aim ? Math.hypot(...aim) : 0;
    aimLine.toggleAttribute("hidden", length < 14);
    if (!aim || length < 14) return;
    const n = [-aim[0] / length, -aim[1] / length];
    const from = ball.size / 2 + 16;
    const to = from + length * 1.3;
    const [line, dot] = aimLine.children;
    line.setAttribute("x1", String(ball.x + n[0] * from));
    line.setAttribute("y1", String(ball.y + n[1] * from));
    line.setAttribute("x2", String(ball.x + n[0] * to));
    line.setAttribute("y2", String(ball.y + n[1] * to));
    dot.setAttribute("cx", String(ball.x + n[0] * to));
    dot.setAttribute("cy", String(ball.y + n[1] * to));
  };

  const sink = () => {
    ball.ready = false;
    ball.vx = ball.vy = 0;
    aim = null;
    scene.ripple(hole.x, hole.y, 0.6);
    scene.jolt(0.12);
    cue(0.6, () => {
      hole.on = false;
      if (holeNumber === HOLES) finish();
    });
    if (holeNumber < HOLES) cue(0.9, () => nextHole(2.6));
  };

  /** Rolls the ball a little. Bumpers hold still, so the background does too. */
  const roll = (h: number) => {
    const drag = Math.exp(-h * 1.15);
    ball.vx *= drag;
    ball.vy *= drag;
    let speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 7) ball.vx = ball.vy = speed = 0;
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;
    if (speed)
      ball.rotation = spin(ball.rotation, -ball.vy / speed, ball.vx / speed, ((speed * h) / ball.size) * 2);

    for (const d of discs) {
      const [x, y] = [ball.x - d.x, ball.y - d.y];
      const dist = Math.hypot(x, y) || 1;
      const min = (ball.size + d.size) / 2 + GAP;
      if (dist >= min) continue;
      const n: Point = [x / dist, y / dist];
      ball.x = d.x + n[0] * min;
      ball.y = d.y + n[1] * min;
      const closing = ball.vx * n[0] + ball.vy * n[1];
      if (closing >= 0) continue;
      ball.vx -= (1 + BOUNCE) * closing * n[0];
      ball.vy -= (1 + BOUNCE) * closing * n[1];
      scene.onHit(d.x + (n[0] * d.size) / 2, d.y + (n[1] * d.size) / 2, -closing, n, d);
    }
    hitWalls(ball, box, scene.onHit);

    // The hole pulls when the ball is close, and takes it unless it is going too fast
    const [x, y] = [hole.x - ball.x, hole.y - ball.y];
    const dist = Math.hypot(x, y) || 1;
    if (dist < hole.r * 2.3) {
      const force = 2600 * (1 - dist / (hole.r * 2.3)) * h;
      ball.vx += (x / dist) * force;
      ball.vy += (y / dist) * force;
    }
    if (dist < hole.r * 0.8 && speed < 1500) sink();
  };

  const game = {
    playing: false,
    ball,
    hole,

    /** Says what this is before anything moves */
    invite() {
      if (game.playing) return;
      intro.querySelector("h2")!.textContent = best ? "Back for more" : "You found mini golf";
      intro.querySelector("p")!.textContent = best
        ? `Your best is ${strokesText(best)}. See if you can go lower.`
        : "Good job. Now see how low you can go.";
      intro.returnValue = "";
      // Wait for the last tap to finish, or it can land on a button
      setTimeout(() => intro.showModal(), 350);
    },

    start() {
      if (game.playing) return;
      game.playing = true;
      cues = [];
      holeNumber = strokes = 0;
      ball.size = Math.max(40, Math.round(discs[4].home.size * 0.56));
      hole.r = ball.size * 0.95;
      hud.hidden = false;
      again.hidden = true;
      root.classList.add("golfing");
      scene.jolt(0.22);
      nextHole(3);
      scene.wake();
    },

    stop() {
      const wasPlaying = game.playing;
      game.playing = false;
      cues = [];
      hole.on = ball.ready = false;
      aim = grab = null;
      hud.hidden = true;
      showAim();
      if (scene.follows(ball)) scene.follow(null);
      if (wasPlaying) goHome();
    },

    /** Stops at once, for when the window changes and everything is laid out again */
    reset() {
      game.stop();
      glide = null;
      box.top = 0;
    },

    /** Whether the game is moving this ball, rather than the usual physics */
    steers: (d: Disc) => (glide !== null || game.playing) && !loose.has(d),
    /** Someone grabbed a ball on its way home. Let them have it. */
    release: (d: Disc) => void loose.add(d),

    shownRadius: () => (ball.size / 2) * smooth(ball.shown) * (1 + 0.5 * Math.sin(ball.shown * Math.PI)),

    /** Once a frame: timers, and everything that grows, shrinks or glides */
    update(dt: number) {
      for (const c of cues) c.wait -= dt;
      const due = cues.filter((c) => c.wait <= 0);
      cues = cues.filter((c) => c.wait > 0);
      for (const c of due) c.run();

      // A phone on its side has no room for both the score and a full size name
      const spare = Math.max(0, box.bottom - discs[0].size - 2 * EDGE);
      box.top = Math.min(spare, box.top + ((hud.hidden ? 0 : ROOF) - box.top) * (1 - Math.exp(-dt * 2.5)));
      hole.grown = clamp(hole.grown + (hole.on ? dt : -dt) / 0.8, 0, 1);
      hole.open = smooth(hole.grown);
      ball.shown = clamp(ball.shown + (ball.ready ? dt / 0.45 : -dt / 0.3), 0, 1);
      const waiting = ball.ready && !aim && Math.hypot(ball.vx, ball.vy) < 20;
      ball.glow += ((waiting ? 1 : 0) - ball.glow) * (1 - Math.exp(-dt * 5));
      showAim();

      if (!glide) return;
      const { from, to, length } = glide;
      glide.time += dt;
      const u = Math.min(1, glide.time / length);
      const k = ease(u);
      discs.forEach((d, i) => {
        const at = (n: number) => from[i][n] + (to[i][n] - from[i][n]) * k;
        scene.resize(d, at(2));
        if (loose.has(d)) return;
        d.x = at(0);
        d.y = at(1);
      });
      if (u === 1) glide = null;
    },

    /** Several times a frame, so a fast ball cannot skip past a bumper */
    step(h: number) {
      if (!game.playing) return;
      if (ball.ready) roll(h);
      else if (ball.shown > 0) {
        const k = 1 - Math.exp(-h * 14);
        ball.x += (hole.x - ball.x) * k;
        ball.y += (hole.y - ball.y) * k;
      }
    },
  };

  const shoot = (vx: number, vy: number) => {
    strokes++;
    tell();
    ball.vx += vx;
    ball.vy += vy;
    capSpeed(ball);
    scene.follow(ball);
  };

  intro.addEventListener("close", () => intro.returnValue === "play" && game.start());
  intro.addEventListener("click", (e) => e.target === intro && intro.close());
  again.addEventListener("click", game.start);
  quit.addEventListener("click", game.stop);

  addEventListener("pointerdown", (e) => {
    const target = e.target as Element;
    if (!game.playing || e.button || !(target === canvas || target.closest(".disc"))) return;
    grab = [e.clientX, e.clientY];
    aim = [0, 0];
    target.setPointerCapture(e.pointerId);
  });
  addEventListener("pointermove", (e) => {
    if (!grab || !aim) return;
    const [x, y] = [e.clientX - grab[0], e.clientY - grab[1]];
    const k = Math.min(1, PULL / (Math.hypot(x, y) || 1));
    aim = [x * k, y * k];
  });
  addEventListener("pointerup", () => {
    const shot = aim;
    aim = grab = null;
    if (!shot || !game.playing || !ball.ready || Math.hypot(...shot) < 14) return;
    ball.vx = ball.vy = 0;
    shoot(-shot[0] * POWER, -shot[1] * POWER);
  });
  addEventListener("pointercancel", () => (aim = grab = null));

  addEventListener("keydown", (e) => {
    if (hud.hidden) return;
    if (e.key === "Escape") {
      if (aim) aim = grab = null;
      else game.stop();
      return;
    }
    const arrow = ARROWS[e.key];
    if (!arrow || !game.playing) return;
    e.preventDefault();
    if (ball.ready) shoot(arrow[0] * 420, arrow[1] * 420);
  });

  return game;
};

export type Game = ReturnType<typeof createGame>;
