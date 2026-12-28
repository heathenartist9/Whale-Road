(function (root) {
  "use strict";

  var DIRS = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 }
  ];

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function key(x, y) {
    return x + "," + y;
  }

  function inBounds(s, x, y) {
    return x >= 0 && y >= 0 && x < s.w && y < s.h;
  }

  function tile(s, x, y) {
    if (!inBounds(s, x, y)) return "#";
    return s.grid[y][x];
  }

  function isWall(s, x, y) {
    var t = tile(s, x, y);
    return t === "#" || t === "~";
  }

  function isCover(s, x, y) {
    return tile(s, x, y) === "c";
  }

  function isShadow(s, x, y) {
    return tile(s, x, y) === ",";
  }

  function isLedge(s, x, y) {
    return tile(s, x, y) === "=";
  }

  function isHide(s, x, y) {
    return tile(s, x, y) === "H";
  }

  function isDoor(s, x, y) {
    return tile(s, x, y) === "+";
  }

  function walkable(s, x, y) {
    return inBounds(s, x, y) && !isWall(s, x, y);
  }

  function manhattan(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  function chebyshev(a, b) {
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  }

  function facingToward(from, to) {
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 1 : 3;
    if (dy !== 0) return dy > 0 ? 2 : 0;
    return from.facing || 0;
  }

  function occupant(s, x, y, ignorePlayer) {
    if (!ignorePlayer && s.player.x === x && s.player.y === y && !s.player.hidden) return { type: "player" };
    var i;
    for (i = 0; i < s.guards.length; i++) {
      var g = s.guards[i];
      if (g.x === x && g.y === y && !g.dead) return { type: "guard", unit: g };
    }
    if (s.target && s.target.x === x && s.target.y === y && !s.target.gone) return { type: "target", unit: s.target };
    if (s.target2 && s.target2.x === x && s.target2.y === y && !s.target2.gone) return { type: "target", unit: s.target2 };
    return null;
  }

  function bodyAt(s, x, y) {
    for (var i = 0; i < s.bodies.length; i++) {
      if (s.bodies[i].x === x && s.bodies[i].y === y && !s.bodies[i].hidden) return s.bodies[i];
    }
    return null;
  }

  function lampOn(s, x, y) {
    for (var i = 0; i < s.lamps.length; i++) {
      if (s.lamps[i].x === x && s.lamps[i].y === y) return s.lamps[i];
    }
    return null;
  }

  function lit(s, x, y) {
    for (var i = 0; i < s.lamps.length; i++) {
      var L = s.lamps[i];
      if (!L.on) continue;
      if (manhattan(L, { x: x, y: y }) <= 2) return true;
    }
    return false;
  }

  function los(s, x0, y0, x1, y1) {
    var dx = Math.abs(x1 - x0);
    var dy = Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1;
    var sy = y0 < y1 ? 1 : -1;
    var err = dx - dy;
    var x = x0;
    var y = y0;
    while (!(x === x1 && y === y1)) {
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
      if (x === x1 && y === y1) break;
      if (isWall(s, x, y)) return false;
      if (isDoor(s, x, y) && !s.openDoors[key(x, y)]) return false;
      if (isCover(s, x, y)) {
        var adjStart = manhattan({ x: x0, y: y0 }, { x: x, y: y }) <= 1;
        var adjEnd = manhattan({ x: x1, y: y1 }, { x: x, y: y }) <= 1;
        if (!adjStart && !adjEnd) return false;
      }
    }
    return true;
  }

  function inCone(guard, x, y) {
    var dx = x - guard.x;
    var dy = y - guard.y;
    if (dx === 0 && dy === 0) return false;
    var f = DIRS[guard.facing];
    var dot = dx * f.x + dy * f.y;
    if (dot <= 0) return false;
    var cross = Math.abs(dx * f.y - dy * f.x);
    return cross <= dot;
  }

  function visionRange(s, guard, x, y) {
    var range = guard.pistol ? 5 : 4;
    if (isShadow(s, x, y) && !lit(s, x, y)) range -= 2;
    if (lit(s, x, y)) range += 1;
    if (s.player.hidden && s.player.x === x && s.player.y === y) range -= 2;
    return Math.max(1, range);
  }

  function canSeeTile(s, guard, x, y) {
    if (guard.asleep || guard.dead) return false;
    if (!inCone(guard, x, y)) return false;
    var dist = chebyshev(guard, { x: x, y: y });
    if (dist > visionRange(s, guard, x, y)) return false;
    return los(s, guard.x, guard.y, x, y);
  }

  function visionTiles(s, guard) {
    var out = [];
    if (!guard || guard.asleep || guard.dead) return out;
    for (var y = 0; y < s.h; y++) {
      for (var x = 0; x < s.w; x++) {
        if (canSeeTile(s, guard, x, y)) out.push({ x: x, y: y });
      }
    }
    return out;
  }

  function parseGrid(level) {
    var grid = [];
    var lamps = [];
    var bells = [];
    for (var y = 0; y < level.tiles.length; y++) {
      var row = level.tiles[y];
      if (row.length !== level.width) {
        throw new Error("Mission " + level.id + " row " + y + " width " + row.length);
      }
      var line = [];
      for (var x = 0; x < row.length; x++) {
        var ch = row[x];
        if (ch === "L") {
          lamps.push({ x: x, y: y, on: true });
          ch = ".";
        }
        if (ch === "B") {
          bells.push({ x: x, y: y, rung: false });
          ch = ".";
        }
        line.push(ch);
      }
      grid.push(line);
    }
    if (level.lamps) {
      level.lamps.forEach(function (L) {
        if (!lamps.some(function (q) { return q.x === L.x && q.y === L.y; })) {
          lamps.push({ x: L.x, y: L.y, on: L.on !== false });
        }
      });
    }
    return { grid: grid, lamps: lamps, bells: bells };
  }

  function makeGuard(g) {
    return {
      id: g.id,
      x: g.x,
      y: g.y,
      facing: g.facing || 0,
      patrol: g.patrol.map(function (p) { return [p[0], p[1]]; }),
      patrolIndex: 0,
      state: "unaware",
      asleep: false,
      dead: false,
      pistol: !!g.pistol,
      investigate: null,
      searchTurns: 0,
      possessed: false
    };
  }

  function createGame(level, opts) {
    opts = opts || {};
    var parsed = parseGrid(level);
    var chaosHigh = !!opts.highChaos && level.id > 1;
    var guards = level.guards.map(makeGuard);
    if (chaosHigh && level.extraGuards) {
      level.extraGuards.forEach(function (g) { guards.push(makeGuard(g)); });
    }
    var rats = (level.rats || []).map(function (r) {
      return { id: r.id, x: r.x, y: r.y };
    });
    if (chaosHigh) {
      rats.push({ id: "rx", x: 1, y: Math.min(level.height - 2, 8) });
    }
    var powers = {
      shadowstep: { unlocked: true, rank: opts.shadowRank || 1 },
      darkvision: { unlocked: true, rank: opts.darkRank || 1 },
      possession: { unlocked: !!opts.possession, rank: 1 },
      timestop: { unlocked: !!opts.timestop, rank: 1 }
    };
    var s = {
      missionId: level.id,
      w: level.width,
      h: level.height,
      grid: parsed.grid,
      lamps: parsed.lamps,
      bells: parsed.bells,
      openDoors: {},
      player: {
        x: level.player.x,
        y: level.player.y,
        facing: level.player.facing || 2,
        hidden: false,
        carrying: null
      },
      guards: guards,
      rats: rats,
      target: {
        id: "t1",
        x: level.target.x,
        y: level.target.y,
        facing: level.target.facing || 0,
        name: level.target.name,
        gone: false,
        dead: false,
        asleep: false
      },
      target2: level.target2 ? {
        id: "t2",
        x: level.target2.x,
        y: level.target2.y,
        facing: level.target2.facing || 0,
        name: level.target2.name,
        gone: false,
        dead: false,
        asleep: false
      } : null,
      exit: { x: level.exit.x, y: level.exit.y },
      items: clone(level.items || []),
      notes: clone(level.notes || []),
      runes: (level.runes || []).map(function (r) { return { x: r.x, y: r.y, taken: false }; }),
      bodies: [],
      traps: [],
      inventory: clone(level.tools || { darts: 2, bolts: 3, bottles: 1, razors: 0 }),
      bag: {},
      flags: {},
      mana: level.mana || 5,
      maxMana: level.mana || 5,
      powers: powers,
      ap: 2,
      maxAp: 2,
      turn: 1,
      timeStopped: false,
      darkTurns: 0,
      possess: null,
      chaos: { kills: 0, alarms: 0, bodiesFound: 0, detected: 0, runes: 0 },
      stats: { turns: 0, detected: 0 },
      caught: false,
      won: false,
      log: [],
      selected: "move",
      highChaos: chaosHigh
    };
    s.checkpoint = snapshot(s);
    detect(s, false);
    return s;
  }

  function snapshot(s) {
    var c = clone(s);
    delete c.checkpoint;
    delete c.undoStack;
    return c;
  }

  function restore(s, snap) {
    var keepUndo = s.undoStack;
    var keepCheck = s.checkpoint;
    Object.keys(s).forEach(function (k) { delete s[k]; });
    var fresh = clone(snap);
    Object.keys(fresh).forEach(function (k) { s[k] = fresh[k]; });
    s.undoStack = keepUndo;
    s.checkpoint = keepCheck;
  }

  function pushUndo(s) {
    if (!s.undoStack) s.undoStack = [];
    s.undoStack.push(snapshot(s));
  }

  function undo(s) {
    if (!s.undoStack || !s.undoStack.length) return false;
    var snap = s.undoStack.pop();
    restore(s, snap);
    return true;
  }

  function spend(s, n) {
    if (s.ap < n) return false;
    s.ap -= n;
    return true;
  }

  function note(s, text) {
    s.log.push(text);
    if (s.log.length > 8) s.log.shift();
  }

  function pickupHere(s) {
    var p = s.player;
    s.runes.forEach(function (r) {
      if (!r.taken && r.x === p.x && r.y === p.y) {
        r.taken = true;
        s.chaos.runes += 1;
        s.maxMana += 1;
        s.mana = Math.min(s.maxMana, s.mana + 2);
        if (s.powers.shadowstep.rank < 3) s.powers.shadowstep.rank += 1;
        note(s, "You pocket a rune. Mana deepens.");
      }
    });
    s.notes.forEach(function (n) {
      if (!n.read && n.x === p.x && n.y === p.y) {
        n.read = true;
        s.lastNote = n;
        note(s, "Note: " + n.title);
      }
    });
    s.items.forEach(function (it) {
      if (it.kind === "pickup" && !it.taken && it.x === p.x && it.y === p.y) {
        if (it.needs && !s.bag[it.needs] && !s.flags[it.needs]) return;
        it.taken = true;
        s.bag[it.id] = true;
        note(s, "Taken: " + it.label);
      }
    });
  }

  function behind(attacker, victim) {
    var back = DIRS[(victim.facing + 2) % 4];
    return attacker.x === victim.x + back.x && attacker.y === victim.y + back.y;
  }

  function fromAbove(s, attacker, victim) {
    if (!isLedge(s, attacker.x, attacker.y)) return false;
    if (isLedge(s, victim.x, victim.y)) return false;
    return manhattan(attacker, victim) === 1;
  }

  function canTakedown(s, victim) {
    if (!victim || victim.gone || victim.dead || victim.asleep) return false;
    if (s.player.carrying) return false;
    return behind(s.player, victim) || fromAbove(s, s.player, victim);
  }

  function findUnit(s, x, y) {
    var i;
    for (i = 0; i < s.guards.length; i++) {
      var g = s.guards[i];
      if (!g.dead && g.x === x && g.y === y) return { kind: "guard", unit: g };
    }
    if (s.target && !s.target.gone && s.target.x === x && s.target.y === y) return { kind: "target", unit: s.target };
    if (s.target2 && !s.target2.gone && s.target2.x === x && s.target2.y === y) return { kind: "target", unit: s.target2 };
    return null;
  }

  function addBody(s, unit, lethal) {
    s.bodies.push({
      x: unit.x,
      y: unit.y,
      lethal: !!lethal,
      hidden: false,
      name: unit.name || "Guard"
    });
  }

  function eliminateTarget(s, unit, lethal) {
    unit.gone = true;
    unit.dead = !!lethal;
    unit.asleep = !lethal;
    if (lethal) s.chaos.kills += 1;
    addBody(s, unit, lethal);
    checkWinReady(s);
  }

  function targetsDone(s) {
    if (!s.target.gone) return false;
    if (s.target2 && !s.target2.gone) return false;
    return true;
  }

  function checkWinReady(s) {
    s.objectiveDone = targetsDone(s);
  }

  function finishNonlethal(s) {
    s.target.gone = true;
    s.target.asleep = true;
    if (s.target2) {
      s.target2.gone = true;
      s.target2.asleep = true;
    }
    s.flags.nonlethal = true;
    checkWinReady(s);
    note(s, "The target is removed without a blade.");
  }

  function pathfind(s, sx, sy, tx, ty, maxSteps, ignoreUnits) {
    if (sx === tx && sy === ty) return [];
    var q = [{ x: sx, y: sy, path: [] }];
    var seen = {};
    seen[key(sx, sy)] = true;
    while (q.length) {
      var cur = q.shift();
      if (cur.path.length >= maxSteps) continue;
      for (var i = 0; i < 4; i++) {
        var nx = cur.x + DIRS[i].x;
        var ny = cur.y + DIRS[i].y;
        var k = key(nx, ny);
        if (seen[k] || !walkable(s, nx, ny)) continue;
        if (!ignoreUnits && occupant(s, nx, ny, false) && !(nx === tx && ny === ty && false)) {
          if (!(nx === s.player.x && ny === s.player.y)) {
            if (occupant(s, nx, ny, true)) continue;
          }
        }
        seen[k] = true;
        var path = cur.path.concat([{ x: nx, y: ny }]);
        if (nx === tx && ny === ty) return path;
        q.push({ x: nx, y: ny, path: path });
      }
    }
    return null;
  }

  function reachable(s) {
    var out = [];
    if (s.ap <= 0 || s.possess) return out;
    var max = s.ap;
    var q = [{ x: s.player.x, y: s.player.y, d: 0 }];
    var seen = {};
    seen[key(s.player.x, s.player.y)] = true;
    while (q.length) {
      var cur = q.shift();
      if (cur.d >= max) continue;
      for (var i = 0; i < 4; i++) {
        var nx = cur.x + DIRS[i].x;
        var ny = cur.y + DIRS[i].y;
        var k = key(nx, ny);
        if (seen[k] || !walkable(s, nx, ny)) continue;
        if (occupant(s, nx, ny, true)) continue;
        seen[k] = true;
        out.push({ x: nx, y: ny, cost: cur.d + 1 });
        q.push({ x: nx, y: ny, d: cur.d + 1 });
      }
    }
    return out;
  }

  function shadowRange(s) {
    return 3 + (s.powers.shadowstep.rank || 1);
  }

  function shadowTargets(s) {
    var out = [];
    if (!s.powers.shadowstep.unlocked || s.mana < 2 || s.ap < 1) return out;
    var range = shadowRange(s);
    for (var y = 0; y < s.h; y++) {
      for (var x = 0; x < s.w; x++) {
        if (x === s.player.x && y === s.player.y) continue;
        if (!walkable(s, x, y)) continue;
        if (occupant(s, x, y, true)) continue;
        if (chebyshev(s.player, { x: x, y: y }) > range) continue;
        if (!los(s, s.player.x, s.player.y, x, y) && !isLedge(s, x, y)) continue;
        if (isLedge(s, x, y) && chebyshev(s.player, { x: x, y: y }) > range) continue;
        if (!los(s, s.player.x, s.player.y, x, y) && chebyshev(s.player, { x: x, y: y }) > 2) continue;
        out.push({ x: x, y: y });
      }
    }
    return out;
  }

  function detect(s, countDetect) {
    var saw = false;
    s.guards.forEach(function (g) {
      if (g.dead || g.asleep) return;
      if (canSeeTile(s, g, s.player.x, s.player.y) && !s.player.hidden) {
        saw = true;
        if (g.state === "unaware") {
          var close = chebyshev(g, s.player) <= 1;
          var dark = isShadow(s, s.player.x, s.player.y) && !lit(s, s.player.x, s.player.y);
          g.state = close || !dark ? "alert" : "suspicious";
          g.investigate = { x: s.player.x, y: s.player.y };
        } else {
          g.state = "alert";
          g.investigate = { x: s.player.x, y: s.player.y };
        }
      }
      s.bodies.forEach(function (b) {
        if (b.hidden || b.found) return;
        if (canSeeTile(s, g, b.x, b.y)) {
          b.found = true;
          s.chaos.bodiesFound += 1;
          g.state = "alert";
          g.investigate = { x: b.x, y: b.y };
          note(s, "A guard finds a body.");
        }
      });
      s.guards.forEach(function (other) {
        if (other === g || other.dead || !other.asleep) return;
        if (canSeeTile(s, g, other.x, other.y)) {
          other.asleep = false;
          other.state = "alert";
          g.state = "alert";
          note(s, "A sleeper is shaken awake.");
        }
      });
    });
    if (saw && countDetect) {
      s.chaos.detected += 1;
      s.stats.detected += 1;
    }
    checkCaught(s);
    return saw;
  }

  function checkCaught(s) {
    if (s.caught || s.won) return;
    for (var i = 0; i < s.guards.length; i++) {
      var g = s.guards[i];
      if (g.dead || g.asleep) continue;
      if (g.state === "alert" && manhattan(g, s.player) <= 1) {
        s.caught = true;
        note(s, "Caught.");
        return;
      }
      if (g.state === "alert" && g.pistol && canSeeTile(s, g, s.player.x, s.player.y) && chebyshev(g, s.player) <= 3) {
        s.caught = true;
        note(s, "Shot.");
        return;
      }
    }
  }

  function hear(s, x, y, loud) {
    s.guards.forEach(function (g) {
      if (g.dead || g.asleep) return;
      var d = manhattan(g, { x: x, y: y });
      if (d <= (loud ? 7 : 4)) {
        if (g.state === "unaware") g.state = "suspicious";
        if (loud && d <= 3) g.state = "alert";
        g.investigate = { x: x, y: y };
        g.searchTurns = 3;
      }
    });
  }

  function ringBell(s, bell) {
    if (bell.rung) return;
    bell.rung = true;
    s.chaos.alarms += 1;
    s.guards.forEach(function (g) {
      if (!g.dead && !g.asleep) {
        g.state = "alert";
        g.investigate = { x: s.player.x, y: s.player.y };
      }
    });
    note(s, "An alarm bell rings.");
  }

  function stepUnit(unit, nx, ny) {
    unit.facing = facingToward(unit, { x: nx, y: ny });
    unit.x = nx;
    unit.y = ny;
  }

  function nextPatrol(g) {
    if (!g.patrol.length) return { x: g.x, y: g.y };
    var dest = g.patrol[g.patrolIndex % g.patrol.length];
    if (g.x === dest[0] && g.y === dest[1]) {
      g.patrolIndex = (g.patrolIndex + 1) % g.patrol.length;
      dest = g.patrol[g.patrolIndex];
    }
    return { x: dest[0], y: dest[1] };
  }

  function moveGuard(s, g) {
    if (g.dead || g.asleep || g.possessed) return;
    var dest = null;
    if (g.state === "alert") dest = { x: s.player.x, y: s.player.y };
    else if (g.state === "suspicious" && g.investigate) dest = g.investigate;
    else dest = nextPatrol(g);

    if (g.state === "alert") {
      s.bells.forEach(function (b) {
        if (!b.rung && manhattan(g, b) <= 1) ringBell(s, b);
      });
    }

    if (g.x === dest.x && g.y === dest.y) {
      if (g.state === "suspicious") {
        g.searchTurns -= 1;
        g.facing = (g.facing + 1) % 4;
        if (g.searchTurns <= 0) {
          g.state = "unaware";
          g.investigate = null;
        }
      }
      return;
    }
    var path = pathfind(s, g.x, g.y, dest.x, dest.y, 1, true);
    if (!path || !path.length) {
      g.facing = facingToward(g, dest);
      return;
    }
    var nx = path[0].x;
    var ny = path[0].y;
    if (occupant(s, nx, ny, true) && !(nx === s.player.x && ny === s.player.y)) return;
    stepUnit(g, nx, ny);
    s.traps.forEach(function (tr) {
      if (!tr.sprung && tr.x === g.x && tr.y === g.y) {
        tr.sprung = true;
        g.dead = true;
        s.chaos.kills += 1;
        addBody(s, g, true);
        note(s, "A spring razor finds a boot.");
      }
    });
  }

  function guardPhase(s) {
    if (s.timeStopped) {
      s.timeStopped = false;
      note(s, "Time returns.");
    } else {
      s.guards.forEach(function (g) { moveGuard(s, g); });
    }
    if (s.darkTurns > 0) s.darkTurns -= 1;
    s.mana = Math.min(s.maxMana, s.mana + 1);
    detect(s, true);
    s.turn += 1;
    s.stats.turns += 1;
    s.ap = s.maxAp;
    s.player.hidden = false;
    s.checkpoint = snapshot(s);
    s.undoStack = [];
    if (s.objectiveDone && s.player.x === s.exit.x && s.player.y === s.exit.y) s.won = true;
  }

  function preview(s) {
    var c = snapshot(s);
    c.timeStopped = s.timeStopped;
    if (!c.timeStopped) c.guards.forEach(function (g) { moveGuard(c, g); });
    return c.guards.map(function (g) {
      return { id: g.id, x: g.x, y: g.y, facing: g.facing, state: g.state };
    });
  }

  function tryMove(s, x, y) {
    if (s.possess) return possessMove(s, x, y);
    var reach = reachable(s);
    var hit = reach.filter(function (t) { return t.x === x && t.y === y; })[0];
    if (!hit) return { ok: false, reason: "You cannot reach that tile." };
    pushUndo(s);
    var path = pathfind(s, s.player.x, s.player.y, x, y, s.ap, false);
    if (!path) {
      undo(s);
      return { ok: false, reason: "No path." };
    }
    for (var i = 0; i < path.length; i++) {
      s.player.facing = facingToward(s.player, path[i]);
      s.player.x = path[i].x;
      s.player.y = path[i].y;
      s.player.hidden = false;
      if (isDoor(s, s.player.x, s.player.y)) s.openDoors[key(s.player.x, s.player.y)] = true;
      if (s.player.carrying) {
        s.player.carrying.x = s.player.x;
        s.player.carrying.y = s.player.y;
      }
      s.ap -= 1;
      pickupHere(s);
      detect(s, true);
      if (s.caught) break;
    }
    if (s.objectiveDone && s.player.x === s.exit.x && s.player.y === s.exit.y) s.won = true;
    return { ok: true };
  }

  function tryShadow(s, x, y) {
    var ok = shadowTargets(s).some(function (t) { return t.x === x && t.y === y; });
    if (!ok) return { ok: false, reason: "No clear Shadowstep." };
    pushUndo(s);
    spend(s, 1);
    s.mana -= 2;
    s.player.facing = facingToward(s.player, { x: x, y: y });
    s.player.x = x;
    s.player.y = y;
    s.player.hidden = false;
    if (s.player.carrying) {
      s.player.carrying.x = x;
      s.player.carrying.y = y;
    }
    pickupHere(s);
    detect(s, true);
    if (s.objectiveDone && s.player.x === s.exit.x && s.player.y === s.exit.y) s.won = true;
    return { ok: true, sfx: "shadow" };
  }

  function tryDark(s) {
    if (!s.powers.darkvision.unlocked || s.mana < 1 || s.ap < 1) return { ok: false, reason: "Darkvision is not ready." };
    pushUndo(s);
    spend(s, 1);
    s.mana -= 1;
    s.darkTurns = 1 + (s.powers.darkvision.rank > 1 ? 1 : 0);
    note(s, "Darkvision opens.");
    return { ok: true };
  }

  function tryTime(s) {
    if (!s.powers.timestop.unlocked || s.mana < 4 || s.ap < 1) return { ok: false, reason: "Bend Time is not ready." };
    pushUndo(s);
    spend(s, 1);
    s.mana -= 4;
    s.timeStopped = true;
    note(s, "The watch hangs in place.");
    return { ok: true, sfx: "shadow" };
  }

  function tryPossess(s, x, y) {
    if (!s.powers.possession.unlocked || s.mana < 3 || s.ap < 1) return { ok: false, reason: "Possession is not ready." };
    var rat = s.rats.filter(function (r) { return r.x === x && r.y === y; })[0];
    var guard = s.guards.filter(function (g) { return !g.dead && g.x === x && g.y === y; })[0];
    if (!rat && !guard) return { ok: false, reason: "Choose a rat or a guard." };
    if (chebyshev(s.player, { x: x, y: y }) > 4) return { ok: false, reason: "Too far to possess." };
    pushUndo(s);
    spend(s, 1);
    s.mana -= 3;
    if (rat) s.possess = { kind: "rat", id: rat.id, steps: 3 };
    else {
      guard.possessed = true;
      s.possess = { kind: "guard", id: guard.id, steps: 2 };
    }
    note(s, "You slip into another body.");
    return { ok: true, sfx: "shadow" };
  }

  function possessMove(s, x, y) {
    if (!s.possess) return { ok: false };
    var unit = null;
    if (s.possess.kind === "rat") unit = s.rats.filter(function (r) { return r.id === s.possess.id; })[0];
    else unit = s.guards.filter(function (g) { return g.id === s.possess.id; })[0];
    if (!unit) { s.possess = null; return { ok: false }; }
    if (manhattan(unit, { x: x, y: y }) !== 1 || !walkable(s, x, y)) return { ok: false, reason: "The borrowed body can only step beside itself." };
    pushUndo(s);
    unit.x = x;
    unit.y = y;
    if (unit.facing !== undefined) unit.facing = facingToward(unit, { x: x, y: y });
    s.possess.steps -= 1;
    if (s.possess.kind === "rat") hear(s, x, y, false);
    if (s.possess.steps <= 0) {
      if (s.possess.kind === "guard") unit.possessed = false;
      s.possess = null;
      note(s, "You return to your own skin.");
    }
    return { ok: true };
  }

  function tryShoot(s, x, y, lethal) {
    var ammo = lethal ? "bolts" : "darts";
    if (s.inventory[ammo] <= 0 || s.ap < 1) return { ok: false, reason: "No shot left." };
    var lamp = lampOn(s, x, y);
    var unit = findUnit(s, x, y);
    if (!lamp && !unit) return { ok: false, reason: "Nothing to shoot." };
    if (chebyshev(s.player, { x: x, y: y }) > (lethal ? 5 : 4)) return { ok: false, reason: "Out of range." };
    if (!los(s, s.player.x, s.player.y, x, y)) return { ok: false, reason: "No line of sight." };
    pushUndo(s);
    spend(s, 1);
    s.inventory[ammo] -= 1;
    if (lamp) {
      lamp.on = false;
      note(s, "The lamp goes dark.");
      if (lethal) hear(s, x, y, true);
      return { ok: true, sfx: lethal ? "shot" : "dart" };
    }
    if (lethal) {
      unit.unit.dead = true;
      if (unit.kind === "guard") {
        unit.unit.asleep = false;
        s.chaos.kills += 1;
        addBody(s, unit.unit, true);
      } else eliminateTarget(s, unit.unit, true);
      hear(s, x, y, true);
      note(s, "A bolt strikes home.");
      return { ok: true, sfx: "shot" };
    }
    unit.unit.asleep = true;
    if (unit.kind === "guard") unit.unit.state = "unaware";
    else {
      unit.unit.gone = true;
      checkWinReady(s);
    }
    addBody(s, unit.unit, false);
    note(s, "Sleep takes them.");
    return { ok: true, sfx: "dart" };
  }

  function tryBottle(s, x, y) {
    if (s.inventory.bottles <= 0 || s.ap < 1) return { ok: false, reason: "No bottle left." };
    if (chebyshev(s.player, { x: x, y: y }) > 4 || !walkable(s, x, y)) return { ok: false, reason: "Cannot throw there." };
    pushUndo(s);
    spend(s, 1);
    s.inventory.bottles -= 1;
    hear(s, x, y, true);
    note(s, "Glass breaks in the dark.");
    return { ok: true, sfx: "bottle" };
  }

  function tryRazor(s, x, y) {
    if (s.inventory.razors <= 0 || s.ap < 1) return { ok: false, reason: "No razor left." };
    if (manhattan(s.player, { x: x, y: y }) !== 1 || !walkable(s, x, y)) return { ok: false, reason: "Place it on a neighboring tile." };
    pushUndo(s);
    spend(s, 1);
    s.inventory.razors -= 1;
    s.traps.push({ x: x, y: y, sprung: false });
    note(s, "A spring razor waits.");
    return { ok: true };
  }

  function tryTakedown(s, x, y, lethal) {
    var found = findUnit(s, x, y);
    if (!found) return { ok: false, reason: "No one there." };
    if (!canTakedown(s, found.unit)) return { ok: false, reason: "Get behind them, or above them." };
    var cost = lethal ? 1 : 2;
    if (s.ap < cost) return { ok: false, reason: lethal ? "Need 1 action." : "A choke takes the whole turn." };
    pushUndo(s);
    spend(s, cost);
    if (lethal) {
      found.unit.dead = true;
      if (found.kind === "guard") {
        s.chaos.kills += 1;
        addBody(s, found.unit, true);
      } else eliminateTarget(s, found.unit, true);
      note(s, "The blade is quiet. The city will not be.");
    } else {
      found.unit.asleep = true;
      if (found.kind === "guard") found.unit.state = "unaware";
      else {
        found.unit.gone = true;
        checkWinReady(s);
      }
      addBody(s, found.unit, false);
      note(s, "They fold without a sound.");
    }
    return { ok: true, sfx: "takedown" };
  }

  function tryCarry(s) {
    if (s.player.carrying) return { ok: false, reason: "Already carrying." };
    var b = bodyAt(s, s.player.x, s.player.y);
    if (!b) {
      for (var i = 0; i < 4; i++) {
        b = bodyAt(s, s.player.x + DIRS[i].x, s.player.y + DIRS[i].y);
        if (b) break;
      }
    }
    if (!b || s.ap < 1) return { ok: false, reason: "No body in reach." };
    pushUndo(s);
    spend(s, 1);
    b.carried = true;
    s.player.carrying = b;
    note(s, "You lift the body.");
    return { ok: true };
  }

  function tryHideBody(s) {
    if (!s.player.carrying) return tryCarry(s);
    if (!isHide(s, s.player.x, s.player.y) || s.ap < 1) return { ok: false, reason: "Stand on a crate, closet, or dumpster." };
    pushUndo(s);
    spend(s, 1);
    s.player.carrying.hidden = true;
    s.player.carrying.carried = false;
    s.player.carrying.x = s.player.x;
    s.player.carrying.y = s.player.y;
    s.player.carrying = null;
    note(s, "The body is hidden.");
    return { ok: true };
  }

  function tryHideSelf(s) {
    if (!isHide(s, s.player.x, s.player.y) || s.ap < 1) return { ok: false, reason: "Stand on a hiding spot." };
    pushUndo(s);
    spend(s, 1);
    s.player.hidden = true;
    note(s, "You fold into the dark.");
    return { ok: true };
  }

  function tryUse(s, x, y) {
    var lamp = lampOn(s, x, y);
    if (lamp && manhattan(s.player, lamp) <= 1 && s.ap >= 1) {
      pushUndo(s);
      spend(s, 1);
      lamp.on = !lamp.on;
      note(s, lamp.on ? "The lamp catches." : "You snuff the lamp.");
      return { ok: true };
    }
    var item = s.items.filter(function (it) { return it.x === x && it.y === y && !it.done; })[0];
    if (!item) {
      if (s.player.x === s.exit.x && s.player.y === s.exit.y && targetsDone(s)) {
        s.won = true;
        return { ok: true };
      }
      return { ok: false, reason: "Nothing to use." };
    }
    if (manhattan(s.player, item) > 1 && !(s.player.x === item.x && s.player.y === item.y)) {
      return { ok: false, reason: "Stand beside it." };
    }
    if (s.ap < 1) return { ok: false, reason: "No actions left." };
    if (item.needs && !s.bag[item.needs] && !s.flags[item.needs]) {
      return { ok: false, reason: "You still need something for this." };
    }
    pushUndo(s);
    spend(s, 1);
    if (item.kind === "pickup") {
      item.taken = true;
      item.done = true;
      s.bag[item.id] = true;
      note(s, "Taken: " + item.label);
    } else if (item.kind === "plant") {
      item.done = true;
      s.flags[item.flag] = true;
      s.bag[item.flag] = true;
      note(s, "Done: " + item.label);
    } else if (item.kind === "finish") {
      item.done = true;
      s.flags[item.flag] = true;
      finishNonlethal(s);
    }
    return { ok: true };
  }

  function interactables(s) {
    var list = [];
    s.items.forEach(function (it) {
      if (!it.taken && !it.done) list.push(it);
    });
    return list;
  }

  function endTurn(s) {
    if (s.caught || s.won) return;
    if (s.possess) {
      if (s.possess.kind === "guard") {
        var g = s.guards.filter(function (q) { return q.id === s.possess.id; })[0];
        if (g) g.possessed = false;
      }
      s.possess = null;
    }
    guardPhase(s);
  }

  function chaosScore(s) {
    return s.chaos.kills * 3 + s.chaos.alarms * 2 + s.chaos.bodiesFound * 2 + s.chaos.detected;
  }

  function chaosLevel(total) {
    return total >= 6 ? "high" : "low";
  }

  function badges(s) {
    var list = [];
    if (s.chaos.detected === 0) list.push("Ghost");
    if (s.chaos.kills === 0) list.push("Clean Hands");
    if (s.chaos.alarms === 0) list.push("Shadow");
    if (s.flags.nonlethal) list.push("Mercy");
    if (s.chaos.runes > 0) list.push("Rune-touched");
    return list;
  }

  function allVision(s) {
    var map = {};
    s.guards.forEach(function (g) {
      visionTiles(s, g).forEach(function (t) {
        map[key(t.x, t.y)] = g.state;
      });
    });
    return map;
  }

  function patrolPreview(s, g) {
    var steps = [];
    var fake = clone(g);
    for (var i = 0; i < 3; i++) {
      var dest = nextPatrol(fake);
      var path = pathfind(s, fake.x, fake.y, dest.x, dest.y, 1, true);
      if (!path || !path.length) break;
      fake.x = path[0].x;
      fake.y = path[0].y;
      steps.push({ x: fake.x, y: fake.y });
    }
    return steps;
  }

  var Engine = {
    DIRS: DIRS,
    createGame: createGame,
    clone: clone,
    snapshot: snapshot,
    restore: restore,
    undo: undo,
    tile: tile,
    walkable: walkable,
    isShadow: isShadow,
    isLedge: isLedge,
    isHide: isHide,
    isCover: isCover,
    lit: lit,
    los: los,
    visionTiles: visionTiles,
    allVision: allVision,
    reachable: reachable,
    shadowTargets: shadowTargets,
    shadowRange: shadowRange,
    canTakedown: canTakedown,
    findUnit: findUnit,
    tryMove: tryMove,
    tryShadow: tryShadow,
    tryDark: tryDark,
    tryTime: tryTime,
    tryPossess: tryPossess,
    tryShoot: tryShoot,
    tryBottle: tryBottle,
    tryRazor: tryRazor,
    tryTakedown: tryTakedown,
    tryCarry: tryCarry,
    tryHideBody: tryHideBody,
    tryHideSelf: tryHideSelf,
    tryUse: tryUse,
    endTurn: endTurn,
    preview: preview,
    patrolPreview: patrolPreview,
    detect: detect,
    chaosScore: chaosScore,
    chaosLevel: chaosLevel,
    badges: badges,
    targetsDone: targetsDone,
    interactables: interactables,
    lampOn: lampOn,
    key: key
  };

  root.AshmarkEngine = Engine;
  if (typeof module !== "undefined" && module.exports) module.exports = Engine;
})(typeof window !== "undefined" ? window : globalThis);
