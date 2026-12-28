#!/usr/bin/env node
"use strict";

const E = require("./engine.js");
const L = require("./levels.js");

function hash(s) {
  return [
    s.player.x, s.player.y, s.ap, s.mana,
    s.guards.map((g) => [g.x, g.y, g.facing, g.state, g.patrolIndex, g.asleep ? 1 : 0, g.dead ? 1 : 0].join(",")).join(";"),
    s.items.map((i) => (i.taken || i.done ? 1 : 0)).join(""),
    Object.keys(s.bag).sort().join(","),
    Object.keys(s.flags).sort().join(","),
    s.target.gone ? 1 : 0,
    s.target2 && s.target2.gone ? 1 : 0,
    s.objectiveDone ? 1 : 0,
    s.caught ? 1 : 0,
    s.won ? 1 : 0,
    s.chaos.kills, s.chaos.detected
  ].join("|");
}

function cloneGame(s) {
  const c = E.createGame({
    id: s.missionId, width: s.w, height: s.h, tiles: [],
    player: { x: 0, y: 0 }, exit: { x: 0, y: 0 }, target: { x: 0, y: 0 },
    guards: [], items: [], notes: [], runes: [], tools: {}
  }, {});
  E.restore(c, E.snapshot(s));
  c.w = s.w; c.h = s.h;
  return c;
}

function restoreFull(dst, snap, src) {
  const fresh = JSON.parse(JSON.stringify(snap));
  Object.keys(dst).forEach((k) => delete dst[k]);
  Object.keys(fresh).forEach((k) => { dst[k] = fresh[k]; });
  dst.w = src.w; dst.h = src.h;
}

function applyClone(level, opts, snap) {
  const g = E.createGame(level, opts);
  E.restore(g, snap);
  return g;
}

function neighbors(g, mode) {
  const acts = [];
  if (g.caught || g.won) return acts;
  if (g.ap > 0) {
    E.reachable(g).forEach((t) => acts.push({ t: "move", x: t.x, y: t.y }));
    E.shadowTargets(g).forEach((t) => acts.push({ t: "shadow", x: t.x, y: t.y }));
    const consider = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) consider.push({ x, y });
    consider.forEach((p) => {
      const unit = E.findUnit(g, p.x, p.y);
      if (unit && E.canTakedown(g, unit.unit)) {
        if (mode === "lethal") acts.push({ t: "blade", x: p.x, y: p.y });
        else acts.push({ t: "choke", x: p.x, y: p.y });
      }
      if (mode === "lethal" && unit && E.los(g, g.player.x, g.player.y, p.x, p.y)) {
        acts.push({ t: "bolt", x: p.x, y: p.y });
      }
      const item = g.items.find((it) => it.x === p.x && it.y === p.y && !it.taken && !it.done);
      if (item) acts.push({ t: "use", x: p.x, y: p.y });
    });
  }
  acts.push({ t: "end" });
  return acts;
}

function apply(g, a) {
  if (a.t === "move") return E.tryMove(g, a.x, a.y);
  if (a.t === "shadow") return E.tryShadow(g, a.x, a.y);
  if (a.t === "blade") return E.tryTakedown(g, a.x, a.y, true);
  if (a.t === "choke") return E.tryTakedown(g, a.x, a.y, false);
  if (a.t === "bolt") return E.tryShoot(g, a.x, a.y, true);
  if (a.t === "use") return E.tryUse(g, a.x, a.y);
  if (a.t === "end") { E.endTurn(g); return { ok: true }; }
  return { ok: false };
}

function solve(level, mode, opts) {
  const start = E.createGame(level, opts || {});
  const q = [{ snap: E.snapshot(start), path: [] }];
  const seen = new Set([hash(start)]);
  let steps = 0;
  const limit = 80000;
  while (q.length && steps < limit) {
    const cur = q.shift();
    steps++;
    const g = applyClone(level, opts || {}, cur.snap);
    if (g.won) return { ok: true, path: cur.path, steps, kills: g.chaos.kills, detected: g.chaos.detected, flags: g.flags };
    if (g.caught || g.turn > 40) continue;
    const acts = neighbors(g, mode);
    for (const a of acts) {
      const n = applyClone(level, opts || {}, cur.snap);
      const res = apply(n, a);
      if (!res.ok) continue;
      if (n.caught) continue;
      if (mode === "ghost" && (n.chaos.kills > 0 || n.chaos.detected > 0 || n.chaos.alarms > 0)) continue;
      const h = hash(n);
      if (seen.has(h)) continue;
      seen.add(h);
      q.push({ snap: E.snapshot(n), path: cur.path.concat([a]) });
    }
  }
  return { ok: false, steps, seen: seen.size };
}

function main() {
  const only = process.argv[2] ? Number(process.argv[2]) : 0;
  let failed = 0;
  for (const level of L.LEVELS) {
    if (only && level.id !== only) continue;
    for (const mode of ["ghost", "lethal"]) {
      const t0 = Date.now();
      const res = solve(level, mode, { possession: true, timestop: true });
      const ms = Date.now() - t0;
      if (res.ok) {
        console.log("OK  M" + level.id, mode, "len", res.path.length, "kills", res.kills, "detected", res.detected, "flags", JSON.stringify(res.flags), ms + "ms");
      } else {
        failed++;
        console.log("FAIL M" + level.id, mode, "searched", res.steps, "seen", res.seen, ms + "ms");
      }
    }
  }
  process.exit(failed ? 1 : 0);
}

if (require.main === module) main();
module.exports = { solve };
