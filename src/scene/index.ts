/* The petals behind every page, and the bouncing balls on Home. */
import { ARROWS, type Body, type Box, capSpeed, type OnHit, solve } from "./balls";
import ballsSource from "./balls.glsl?raw";
import { createGL, type Uniforms } from "./gl";
import glitchSource from "./glitch.glsl?raw";
import patternSource from "./pattern.glsl?raw";
import petalsSource from "./petals.glsl?raw";
import pullSource from "./pull.glsl?raw";

export interface Disc extends Body {
  el: HTMLElement;
  /** Where it rests, and its full size, as laid out by the CSS */
  home: { x: number; y: number; size: number };
  held: boolean;
  dragged: boolean;
  target: { x: number; y: number };
  /** Recent speed of a dragged ball, kept so letting go throws it */
  throwX: number;
  throwY: number;
  lastX: number;
  lastY: number;
  /** Squash on impact: angle, amount, and how fast that changes */
  angle: number;
  squash: number;
  squashSpeed: number;
  turn: number;
  hover: number;
}

const root = document.documentElement;
const canvas = document.querySelector<HTMLCanvasElement>("#scene")!;
const nav = document.querySelector("header")!;
const sheet = document.querySelector<HTMLElement>(".sheet");
const still = matchMedia("(prefers-reduced-motion: reduce)");
/** How far a click may wander before it counts as a drag */
const SLIP = 12;
const PALETTE = ["base", "deep", "mid", "hot", "cool", "sun", "ink"];

/** One quiet line on Home when a setting holds the site back */
const tip = document.querySelector<HTMLElement>("#tip");
const tell = (text: string) => {
  if (!tip) return;
  tip.querySelector("span")!.textContent = text;
  tip.hidden = false;
};
const TOLD = "zm-tip";
tip?.querySelector("button")!.addEventListener("click", () => {
  tip.hidden = true;
  try {
    localStorage.setItem(TOLD, "1");
  } catch {
    // Private windows may block storage. The note comes back next time.
  }
});
const told = () => {
  try {
    return !!localStorage.getItem(TOLD);
  } catch {
    return false;
  }
};

const start = (screen: NonNullable<ReturnType<typeof createGL>>) => {
  const { gl } = screen;
  const pattern = screen.pass(petalsSource + patternSource);
  const ballPass = screen.pass(petalsSource + ballsSource);
  const pull = screen.pass(pullSource);
  const glitch = screen.pass(glitchSource);
  const back = screen.target();
  const front = screen.target();
  let field = screen.target(screen.float);
  let nextField = screen.target(screen.float);

  const box: Box = { width: 0, top: 0, bottom: 0 };
  let height = 0;
  let ratio = 1;
  let time = 0;
  let scroll = 0;
  let lastScroll = 0;
  let zap = 0;
  let shownZap = -1;
  let lastRipple = 0;
  let ripples: { x: number; y: number; power: number }[] = [];
  let palette: Record<string, number[]> = {};

  /** The ball that is bending the background right now, held or thrown */
  let mover: (Body & { el?: HTMLElement }) | null = null;
  let moverLast: { x: number; y: number } | null = null;
  const smear = [0, 0];
  let smearPower = 0;

  const discs: Disc[] = [...document.querySelectorAll<HTMLElement>(".disc")].map((el) => ({
    el,
    home: { x: 0, y: 0, size: 0 },
    x: 0,
    y: 0,
    size: 0,
    vx: 0,
    vy: 0,
    held: false,
    dragged: false,
    target: { x: 0, y: 0 },
    throwX: 0,
    throwY: 0,
    lastX: 0,
    lastY: 0,
    angle: 0,
    squash: 0,
    squashSpeed: 0,
    turn: 0,
    hover: 0,
  }));
  const onHome = discs.length > 0;

  /** The golf game, once someone finds it. It plugs in here and nothing loads before that. */
  let game: import("./golf").Game | null = null;

  const resize = (disc: Disc, size: number) => {
    disc.size = size;
    disc.el.style.setProperty("--d", `${size}px`);
  };

  const place = () => {
    for (const { el } of discs) el.style.removeProperty("--d");
    root.classList.remove("live");
    box.width = canvas.clientWidth;
    height = canvas.clientHeight;
    box.bottom = nav.getBoundingClientRect().top - 4;
    const homes = discs.map(({ el }) => el.getBoundingClientRect());
    root.classList.add("live");
    discs.forEach((d, i) => {
      const { left, top, width } = homes[i];
      d.home = { x: left + width / 2, y: top + width / 2, size: width };
      d.x = d.lastX = d.home.x;
      d.y = d.lastY = d.home.y;
      d.vx = d.vy = d.angle = d.squash = d.squashSpeed = 0;
      resize(d, width);
    });
    solve(discs, box);
    fit();
    put();
  };

  const fit = () => {
    ratio = screen.size(1.5);
    for (const t of [back, front, field, nextField]) t.size();
  };

  const put = () => {
    for (const d of discs) {
      const squash =
        Math.abs(d.squash) > 0.002
          ? ` rotate(${d.angle}rad) scale(${1 - d.squash}, ${1 + d.squash * 0.6}) rotate(${-d.angle}rad)`
          : "";
      d.el.style.setProperty("--at", `translate(${d.x - d.size / 2}px, ${d.y - d.size / 2}px)${squash}`);
    }
  };

  const jolt = (power: number) => {
    zap = still.matches ? 0 : Math.max(zap, power);
  };

  const ripple = (x: number, y: number, power: number) => ripples.push({ x, y, power });

  const onHit: OnHit<Body> = (x, y, speed, normal, ...hit) => {
    if (speed < 90 || still.matches) return;
    const force = Math.min(1, speed / 1300);
    const calm = game?.playing ? 0.3 : 1;
    for (const d of hit as Partial<Disc>[]) {
      if (d.squashSpeed === undefined) continue;
      d.angle = Math.atan2(normal[1], normal[0]);
      d.squashSpeed += force * 3.4 * (1 - (d.size! / box.width) * 0.6);
    }
    jolt(force * 0.38 * calm);
    if (speed > 260 && time - lastRipple > 0.12) {
      lastRipple = time;
      ripple(x, y, (0.25 + force * 0.75) * calm);
    }
  };

  const move = (dt: number) => {
    game?.update(dt);
    const steps = 5;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      for (const d of discs) {
        if (game?.steers(d)) continue;
        if (d.held) {
          const k = 1 - Math.exp(-h * 42);
          d.x += (d.target.x - d.x) * k;
          d.y += (d.target.y - d.y) * k;
          d.vx = d.throwX;
          d.vy = d.throwY;
          continue;
        }
        const drag = Math.exp(-h * 0.75);
        d.vx *= drag;
        d.vy *= drag;
        if (Math.hypot(d.vx, d.vy) < 7) d.vx = d.vy = 0;
        d.x += d.vx * h;
        d.y += d.vy * h;
      }
      solve(discs, box, onHit);
      game?.step(h);
    }
    for (const d of discs) {
      d.turn += dt * ((d === discs[0] ? -0.05 : 0.16) + d.hover * 0.7 + (d.vx / d.size) * 0.9);
      d.throwX += ((d.x - d.lastX) / dt - d.throwX) * 0.35;
      d.throwY += ((d.y - d.lastY) / dt - d.throwY) * 0.35;
      d.lastX = d.x;
      d.lastY = d.y;
      d.squashSpeed += (-420 * d.squash - 13 * d.squashSpeed) * dt;
      d.squash = Math.max(-0.12, Math.min(0.12, d.squash + d.squashSpeed * dt));
    }
  };

  /* What the shaders read: 5 balls, the golf hole, 2 ripples */
  const sources = new Float32Array(32);
  const details = new Float32Array(20);

  const fill = () => {
    sources.fill(0);
    const set = (i: number, x: number, y: number, r: number, power: number) =>
      sources.set([x * ratio, y * ratio, r * ratio, power], i * 4);

    if (onHome) discs.forEach((d, i) => set(i, d.x, d.y, (d.home.size / 2) * (1 - Math.abs(d.squash)), 1));
    else if (sheet) {
      const { left, right } = sheet.getBoundingClientRect();
      set(0, left, height * 0.3, 20, 1);
      set(1, right, height * 0.62, 20, 1);
    }
    if (game?.hole.open) set(5, game.hole.x, game.hole.y, game.hole.r, game.hole.open);
    ripples.slice(-2).forEach((r, i) => set(6 + i, r.x, r.y, 14, r.power));

    discs.forEach((d, i) => {
      const hover = i > 0 && !game?.playing && d.el.matches(":hover, :focus-visible") ? 1 : 0;
      d.hover += (hover - d.hover) * (still.matches ? 1 : 0.16);
      details.set([d.angle, d.squash, (d.size / 2) * ratio, d.turn], i * 4);
    });
  };

  const paint = (u: Uniforms) => {
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.px, ratio);
    gl.uniform1f(u.t, time);
    gl.uniform1f(u.sc, scroll);
    gl.uniform4fv(u.s, sources);
    for (const name in palette) gl.uniform3fv(u[name], palette[name]);
  };

  const draw = (dt = 0) => {
    fill();
    paint(pattern());
    screen.draw(back);
    let image = back;

    if (onHome) {
      const bends = dt > 0 && screen.float;
      if (bends) {
        const u = pull();
        const m = mover ?? discs[0];
        const from = moverLast ?? m;
        screen.texture(0, field);
        gl.uniform1i(u.old, 0);
        gl.uniform2f(u.res, canvas.width, canvas.height);
        gl.uniform2f(u.vel, smear[0] * ratio, -smear[1] * ratio);
        gl.uniform2f(u.p0, from.x * ratio, canvas.height - from.y * ratio);
        gl.uniform2f(u.p1, m.x * ratio, canvas.height - m.y * ratio);
        gl.uniform1f(u.rad, (m.size / 2) * ratio);
        gl.uniform1f(u.px, ratio);
        gl.uniform1f(u.hit, smearPower);
        gl.uniform1f(u.dt, dt);
        screen.draw(nextField);
        [field, nextField] = [nextField, field];
      }
      const u = ballPass();
      paint(u);
      screen.texture(0, back);
      screen.texture(1, field);
      gl.uniform1i(u.under, 0);
      gl.uniform1i(u.pull, 1);
      gl.uniform1f(u.on, bends ? 1 : 0);
      gl.uniform4fv(u.b, details);
      gl.uniform1fv(u.hov, discs.map((d) => d.hover));
      const b = game?.ball;
      gl.uniform4f(u.gb, (b?.x ?? 0) * ratio, (b?.y ?? 0) * ratio, (game?.shownRadius() ?? 0) * ratio, b?.glow ?? 0);
      if (b) gl.uniformMatrix3fv(u.gm, false, b.rotation);
      screen.draw(front);
      image = front;
    }

    const u = glitch();
    screen.texture(0, image);
    gl.uniform1i(u.a, 0);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.px, ratio);
    gl.uniform1f(u.g, zap);
    gl.uniform1f(u.t, time);
    gl.uniform1f(u.lite, root.dataset.theme === "light" ? 1 : 0);
    screen.draw();

    // The headings split along with the picture
    const shown = Math.round((0.1 + zap * 0.9) * 50) / 50;
    if (shown !== shownZap) root.style.setProperty("--g", String((shownZap = shown)));
  };

  const smearFrom = () => {
    smearPower = 0;
    if (!mover) {
      smear[0] *= 0.97;
      smear[1] *= 0.97;
      return;
    }
    const from = moverLast ?? mover;
    const x = mover.x - from.x;
    const y = mover.y - from.y;
    const speed = Math.hypot(x, y);
    const isGolfBall = mover === game?.ball;
    smear[0] += (x - smear[0]) * 0.35;
    smear[1] += (y - smear[1]) * 0.35;
    smearPower = Math.min(1, speed / 7) * (isGolfBall ? 0.45 : 1);
    jolt(Math.min(isGolfBall ? 0.05 : 0.2, speed / 110));
  };

  let running = 0;
  let last = 0;
  /** When the window last changed width */
  let turned = -Infinity;
  const loop = (now: number) => {
    running = requestAnimationFrame(loop);
    // Reading does not need 60 frames a second
    if (!onHome && now - last < 30) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    time += dt;

    const page = scrollY / 420;
    zap = Math.max(zap * Math.exp(-dt * 3.4), Math.min(0.55, Math.abs(page - lastScroll) * 0.5));
    if (zap < 0.004) zap = 0;
    lastScroll = page;
    scroll += (page - scroll) * (1 - Math.exp(-dt * 8));
    for (const r of ripples) r.power *= Math.exp(-dt * 0.9);
    ripples = ripples.filter((r) => r.power > 0.02);

    if (onHome) {
      move(dt);
      put();
      smearFrom();
    }
    draw(dt);
    if (mover) {
      moverLast = { x: mover.x, y: mover.y };
      if (!mover.held && Math.abs(mover.vx) + Math.abs(mover.vy) < 20) mover = moverLast = null;
    }
  };

  /** Draws one frame when motion is reduced, or keeps the loop going */
  const wake = () => {
    if (!still.matches) {
      running ||= requestAnimationFrame(loop);
      return;
    }
    cancelAnimationFrame(running);
    running = 0;
    time = 4;
    zap = 0;
    scroll = scrollY / 420;
    put();
    draw();
  };

  const follow = (body: Body | null) => {
    mover = body;
    moverLast = body && { x: body.x, y: body.y };
  };

  const api = {
    root,
    canvas,
    box,
    discs,
    jolt,
    ripple,
    onHit,
    follow,
    wake,
    /** Whether this body is the one bending the background */
    follows: (body: Body) => mover === body,
    resize,
  };

  const golf = async () => {
    if (still.matches) return tell("You found mini golf, but it needs motion and reduced motion is on.");
    game ??= (await import("./golf")).createGame(api);
    game.invite();
  };

  for (const d of discs) {
    const { el } = d;
    let grab: { x: number; y: number; startX: number; startY: number } | null = null;

    // Links have a native drag that would steal this one
    el.draggable = false;
    el.addEventListener("dragstart", (e) => e.preventDefault());
    for (const type of ["pointerenter", "pointerleave", "focus", "blur"]) el.addEventListener(type, wake);

    el.addEventListener("pointerdown", (e) => {
      if (e.button || game?.playing) return;
      grab = { x: e.clientX - d.x, y: e.clientY - d.y, startX: e.clientX, startY: e.clientY };
      el.setPointerCapture(e.pointerId);
      d.dragged = false;
      d.target = { x: d.x, y: d.y };
      d.held = true;
      game?.release(d);
      follow(d);
      wake();
    });
    el.addEventListener("pointermove", (e) => {
      if (!grab) return;
      if (Math.hypot(e.clientX - grab.startX, e.clientY - grab.startY) > SLIP) d.dragged = true;
      if (!d.dragged) return;
      d.target = { x: e.clientX - grab.x, y: e.clientY - grab.y };
      if (still.matches) {
        d.x = d.target.x;
        d.y = d.target.y;
        solve(discs, box);
        wake();
      }
    });
    const letGo = () => {
      if (!grab) return;
      grab = null;
      d.held = false;
      const thrown = d.dragged && !still.matches;
      d.vx = thrown ? d.throwX * 1.1 : 0;
      d.vy = thrown ? d.throwY * 1.1 : 0;
      capSpeed(d);
    };
    el.addEventListener("pointerup", letGo);
    el.addEventListener("pointercancel", letGo);

    // A drag, or a shot in the game, is not a click
    el.addEventListener(
      "click",
      (e) => {
        if (!d.dragged && !game?.playing) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        d.dragged = false;
      },
      true,
    );

    el.addEventListener("keydown", (e) => {
      const arrow = ARROWS[e.key];
      if (!arrow || game?.playing) return;
      e.preventDefault();
      if (still.matches) {
        d.x += arrow[0] * 24;
        d.y += arrow[1] * 24;
        solve(discs, box);
      } else {
        game?.release(d);
        d.vx += arrow[0] * 420;
        d.vy += arrow[1] * 420;
        capSpeed(d);
      }
      wake();
    });
  }

  if (onHome) {
    // Not click: iPhones merge quick taps into one
    let taps = 0;
    let lastTap = 0;
    discs[0].el.addEventListener("pointerup", () => {
      if (game?.playing || discs[0].dragged) return;
      const now = performance.now();
      taps = now - lastTap < 1500 ? taps + 1 : 1;
      lastTap = now;
      jolt(0.12 + taps * 0.1);
      if (taps === 3) {
        taps = 0;
        void golf();
      }
    });
    let typed = "";
    addEventListener("keydown", (e) => {
      if (e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed === "fore") void golf();
    });
    console.log("%cfore!", "font-weight: bold", "Type it on the home page. Or tap my name three times.");
  }

  addEventListener("pointerdown", (e) => {
    if (game?.playing || (e.target as Element).closest(".disc, nav, .sheet, .corner, dialog")) return;
    ripple(e.clientX, e.clientY, 1.3);
    jolt(0.45);
    wake();
  });
  canvas.addEventListener("pointermove", (e) => {
    const r = ripples.at(-1);
    if (e.buttons && r && !game?.playing) Object.assign(r, { x: e.clientX, y: e.clientY, power: 1.3 });
  });

  const recolor = () => {
    const css = getComputedStyle(root);
    palette = Object.fromEntries(
      PALETTE.map((name) => {
        const hex = css.getPropertyValue(`--${name}`).trim();
        return [name, [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)];
      }),
    );
  };
  new MutationObserver(() => {
    recolor();
    jolt(0.7);
    wake();
  }).observe(root, { attributeFilter: ["data-theme"] });

  // Not the window's resize event. Some iPhone browsers send it before the page has its new size,
  // and send nothing after.
  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === box.width && clientHeight === height) return;
    if (clientWidth !== box.width) turned = performance.now();
    // A phone's address bar changes the height a little. Keep the balls where they are.
    // Turning a phone can also end with a small change, and that one needs a new layout.
    if (performance.now() - turned > 1000 && Math.abs(clientHeight - height) < 120) {
      height = clientHeight;
      box.bottom = nav.getBoundingClientRect().top - 4;
      fit();
    } else {
      game?.reset();
      place();
    }
    // Resizing clears the canvas, so draw before the browser shows it
    draw();
    wake();
  }).observe(canvas);
  addEventListener("scroll", wake, { passive: true });
  still.addEventListener("change", () => {
    game?.reset();
    place();
    wake();
  });

  // Phones can drop the graphics context. Show the plain look until it comes back.
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    root.classList.remove("live");
  });
  canvas.addEventListener("webglcontextrestored", () => location.reload());

  recolor();
  place();
  jolt(0.5);
  wake();
  return api;
};

export type Scene = ReturnType<typeof start>;

// Without WebGL the page keeps its plain CSS look
const screen = createGL(canvas);
if (screen) start(screen);
if (!told()) {
  if (!screen) tell("This site looks better with WebGL, but it's off in your browser.");
  else if (still.matches) tell("This site is more fun with motion, but reduced motion is on.");
}
