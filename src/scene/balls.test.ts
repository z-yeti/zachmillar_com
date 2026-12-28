import assert from "node:assert/strict";
import { test } from "node:test";
import { type Body, EDGE, hitWalls, solve } from "./balls.ts";

const box = { width: 1280, top: 0, bottom: 720 };
const ball = (x: number, y: number, size: number, vx = 0, vy = 0): Body => ({ x, y, size, vx, vy });

test("a head-on hit swaps the direction of equal balls", () => {
  const a = ball(400, 300, 100, 500);
  const b = ball(500, 300, 100, -500);
  let hits = 0;
  solve([a, b], box, () => hits++);
  assert.ok(a.vx < 0 && b.vx > 0);
  assert.equal(hits, 1);
});

test("a wall sends a ball back slower", () => {
  const b = ball(1270, 300, 100, 500);
  hitWalls(b, box, () => {});
  assert.equal(b.x, 1280 - 50 - EDGE);
  assert.ok(b.vx < 0 && b.vx > -500);
});

test("balls never overlap or leave the box", () => {
  const balls = [ball(400, 300, 480), ball(410, 300, 240, 2000, 900), ball(900, 100, 150, -2000), ball(400, 310, 170), ball(0, 0, 96, -900, -900)];
  for (let i = 0; i < 2000; i++) {
    for (const b of balls) {
      b.x += b.vx / 300;
      b.y += b.vy / 300;
    }
    solve(balls, box, () => {});
    balls.forEach((a, j) => {
      const r = a.size / 2;
      assert.ok(a.x >= r && a.x <= box.width - r && a.y >= r && a.y <= box.bottom - r, `step ${i}`);
      for (const b of balls.slice(j + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= (a.size + b.size) / 2, `step ${i}`);
    });
  }
});
