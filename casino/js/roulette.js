(function (global) {
  "use strict";
  const GC = global.GC;

  const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const REDS = { 1: 1, 3: 1, 5: 1, 7: 1, 9: 1, 12: 1, 14: 1, 16: 1, 18: 1, 19: 1, 21: 1, 23: 1, 25: 1, 27: 1, 30: 1, 32: 1, 34: 1, 36: 1 };

  let root = null;
  let chip = 25;
  let bets = [];
  let history = [];
  let lastBets = [];
  let spinning = false;
  let mode = "straight";
  let pending = [];
  let callout = "Place bets, then spin.";
  let angle = 0;
  let ballAngle = 0;
  let ballR = 0.78;
  let raf = 0;
  let canvas, ctx;
  let settled = [];
  let winNumShown = null;

  function colorOf(n) {
    if (n === 0) return "green";
    return REDS[n] ? "red" : "black";
  }

  function pocketColor(n) {
    if (n === 0) return "#0d7a3e";
    return REDS[n] ? "#b4232c" : "#161616";
  }

  function drawWheel() {
    if (!canvas || !ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const R = w * 0.48;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const slice = (Math.PI * 2) / 37;
    for (let i = 0; i < 37; i++) {
      const a0 = i * slice - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, a0, a0 + slice);
      ctx.closePath();
      ctx.fillStyle = pocketColor(WHEEL[i]);
      ctx.fill();
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.save();
      ctx.rotate(a0 + slice / 2);
      ctx.fillStyle = "#f6efe4";
      ctx.font = "bold " + Math.floor(w * 0.045) + "px Palatino, serif";
      ctx.textAlign = "center";
      ctx.fillText(String(WHEEL[i]), R * 0.82, 4);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = "#3a2a12";
    ctx.fill();
    ctx.strokeStyle = "#f0d78c";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    const br = R * ballR;
    const bx = cx + Math.cos(ballAngle) * br;
    const by = cy + Math.sin(ballAngle) * br;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(5, w * 0.022), 0, Math.PI * 2);
    ctx.fillStyle = "#f4efe2";
    ctx.fill();
    ctx.strokeStyle = "#cbbba4";
    ctx.stroke();
  }

  function resizeCanvas() {
    if (!canvas) return;
    const size = Math.floor(Math.min(196, root.clientWidth - 24) * (window.devicePixelRatio || 1));
    canvas.width = size;
    canvas.height = size;
    canvas.style.width = size / (window.devicePixelRatio || 1) + "px";
    canvas.style.height = size / (window.devicePixelRatio || 1) + "px";
    drawWheel();
  }

  function totalBet() {
    return bets.reduce((s, b) => s + b.amount, 0);
  }

  function spotKey(kind, numbers, spot) {
    if (spot) return spot;
    if (kind === "Straight") return "s-" + numbers[0];
    if (kind === "Split") {
      const a = Math.min(numbers[0], numbers[1]);
      const b = Math.max(numbers[0], numbers[1]);
      return "sp-" + a + "-" + b;
    }
    if (kind === "Corner") return "c-" + Math.min.apply(null, numbers);
    if (kind === "Street") return "st-" + Math.min.apply(null, numbers);
    return "out-" + kind;
  }

  function place(kind, numbers, payout, spot) {
    if (spinning) return;
    if (!GC.takeBet(chip)) {
      GC.toast("Not enough bankroll.");
      return;
    }
    settled = [];
    winNumShown = null;
    bets.push({ kind, numbers: numbers.slice(), payout, amount: chip, denom: chip, spot: spotKey(kind, numbers, spot) });
    GC.AudioFX.chip();
    callout = kind + " " + numbers.join(" · ") + " (" + payout + ":1) — " + GC.money(chip);
    render(true);
  }

  function undo() {
    if (spinning || !bets.length) return;
    const last = bets.pop();
    GC.addBankroll(last.amount);
    settled = [];
    render(true);
  }

  function clearBets() {
    if (spinning) return;
    const t = totalBet();
    bets = [];
    pending = [];
    settled = [];
    winNumShown = null;
    if (t) GC.addBankroll(t);
    render(true);
  }

  function doubleBets() {
    if (spinning || !bets.length) return;
    const t = totalBet();
    if (!GC.takeBet(t)) {
      GC.toast("Not enough bankroll to double.");
      return;
    }
    bets = bets.concat(bets.map((b) => Object.assign({}, b, { numbers: b.numbers.slice() })));
    settled = [];
    render(true);
  }

  function rebet() {
    if (spinning || !lastBets.length) return;
    const t = lastBets.reduce((s, b) => s + b.amount, 0);
    if (!GC.canAfford(t)) {
      GC.toast("Not enough bankroll to rebet.");
      return;
    }
    settled = [];
    winNumShown = null;
    lastBets.forEach((b) => {
      GC.takeBet(b.amount);
      bets.push({ kind: b.kind, numbers: b.numbers.slice(), payout: b.payout, amount: b.amount, denom: b.denom, spot: b.spot });
    });
    render(true);
  }

  function adjacent(a, b) {
    if (a === 0) return b >= 1 && b <= 3;
    if (b === 0) return a >= 1 && a <= 3;
    const ra = Math.ceil(a / 3);
    const rb = Math.ceil(b / 3);
    const ca = (a - 1) % 3;
    const cb = (b - 1) % 3;
    return (ra === rb && Math.abs(ca - cb) === 1) || (ca === cb && Math.abs(ra - rb) === 1);
  }

  function isCorner(nums) {
    if (nums.length !== 4) return false;
    const s = nums.slice().sort((a, b) => a - b);
    const a = s[0];
    if (a < 1 || a > 32) return false;
    if (a % 3 === 0) return false;
    return s[0] + 1 === s[1] && s[0] + 3 === s[2] && s[0] + 4 === s[3];
  }

  function onNumber(n) {
    if (spinning) return;
    place("Straight", [n], 35);
  }

  function settle(winNum) {
    let payout = 0;
    const lines = [];
    bets.forEach((b) => {
      if (b.numbers.indexOf(winNum) !== -1) {
        const pay = b.amount * (b.payout + 1);
        payout += pay;
        lines.push(b.kind + " +" + GC.money(b.amount * b.payout));
      }
    });
    const stake = totalBet();
    if (payout) GC.addBankroll(payout);
    const net = payout - stake;
    GC.recordPlay("roulette", net, Math.max(0, net));
    lastBets = bets.map((b) => ({ kind: b.kind, numbers: b.numbers.slice(), payout: b.payout, amount: b.amount, denom: b.denom, spot: b.spot }));
    settled = bets.map((b) => ({
      kind: b.kind,
      numbers: b.numbers.slice(),
      payout: b.payout,
      amount: b.amount,
      denom: b.denom,
      spot: b.spot,
      win: b.numbers.indexOf(winNum) !== -1,
    }));
    winNumShown = winNum;
    bets = [];
    history.unshift(winNum);
    history = history.slice(0, 12);
    const col = colorOf(winNum);
    callout =
      "Winning pocket " +
      winNum +
      " " +
      col.toUpperCase() +
      (lines.length ? " · " + lines.join(" · ") + " · Net " + (net >= 0 ? "+" : "") + GC.money(net) : " · No winning bets · Net " + GC.money(net));
    if (net > 0) GC.AudioFX.win();
    else GC.AudioFX.lose();
  }

  function spin() {
    if (spinning) return;
    if (!bets.length) {
      GC.toast("Place a bet first.");
      return;
    }
    spinning = true;
    const winNum = Math.floor(Math.random() * 37);
    const idx = WHEEL.indexOf(winNum);
    const slice = (Math.PI * 2) / 37;
    const start = performance.now();
    const dur = 4200;
    const startAngle = angle;
    const startBall = ballAngle;
    const targetAngle = startAngle + Math.PI * 8 + Math.random() * Math.PI;
    const pocketAngle = idx * slice + slice / 2 - Math.PI / 2;
    const targetBall = targetAngle + pocketAngle;
    let lastTick = 0;
    GC.AudioFX.spin();

    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      angle = startAngle + (targetAngle - startAngle) * ease;
      ballAngle = startBall - (startBall + Math.PI * 10 - targetBall) * ease;
      ballR = 0.86 - 0.22 * ease;
      if (now - lastTick > 90 + t * 180) {
        GC.AudioFX.tick();
        lastTick = now;
      }
      drawWheel();
      if (t < 1) raf = requestAnimationFrame(frame);
      else {
        ballR = 0.62;
        angle = targetAngle;
        ballAngle = targetBall;
        drawWheel();
        GC.AudioFX.drop();
        settle(winNum);
        spinning = false;
        render(true);
      }
    }
    raf = requestAnimationFrame(frame);
    render(true);
  }

  function numBtn(n) {
    return '<button class="num ' + colorOf(n) + '" data-num="' + n + '" type="button">' + n + "</button>";
  }

  function render(keepCanvas) {
    if (!root) return;
    if (!keepCanvas || !root.querySelector("#roulette-canvas")) {
      let nums = "";
      for (let row = 0; row < 12; row++) {
        const a = row * 3 + 1;
        nums += numBtn(a) + numBtn(a + 1) + numBtn(a + 2);
        const col = 3 - (row % 3);
        // columns: 3,6,9... / 2,5,8 / 1,4,7 — after each row of 3, show column bet for that row's right? 
        // Standard: each row is 1,2,3 then 2:1 for column of 3s.
        nums += '<button class="zone col-bet" data-out="col' + ((row % 3) + 1) + '" type="button">2:1</button>';
      }
      // Wait, column mapping: after row of 1,2,3 the 2:1 is column 3 (numbers 3,6,9).
      // I'll rebuild more carefully below.
      root.innerHTML =
        '<div class="felt roulette-felt">' +
        '<div class="wheel-wrap"><canvas id="roulette-canvas" width="280" height="280"></canvas></div>' +
        '<div class="history">' +
        history.map((n) => '<span class="hist-pill ' + colorOf(n) + '">' + n + "</span>").join("") +
        "</div>" +
        '<div class="banner">' +
        callout +
        '</div><div class="center"><span class="status-pill" id="rt-status">' +
        callout +
        "</span></div>" +
        '<div class="rt-board" id="rt-board">' +
        '<div class="rt-zero">' +
        numBtn(0) +
        "</div>" +
        '<div class="rt-grid" id="rt-grid"></div>' +
        '<div class="rt-hotspots" id="rt-hotspots"></div></div>' +
        '<div class="out-row">' +
        '<button class="zone" data-out="d1" type="button"><span class="lbl">1st 12</span><span class="sub">2:1</span></button>' +
        '<button class="zone" data-out="d2" type="button"><span class="lbl">2nd 12</span><span class="sub">2:1</span></button>' +
        '<button class="zone" data-out="d3" type="button"><span class="lbl">3rd 12</span><span class="sub">2:1</span></button></div>' +
        '<div class="even-row">' +
        '<button class="zone" data-out="low" type="button">1–18</button>' +
        '<button class="zone" data-out="even" type="button">Even</button>' +
        '<button class="zone" data-out="red" type="button">Red</button>' +
        '<button class="zone" data-out="black" type="button">Black</button>' +
        '<button class="zone" data-out="odd" type="button">Odd</button>' +
        '<button class="zone" data-out="high" type="button">19–36</button></div>' +
        '<div class="small muted center">On table ' +
        GC.money(totalBet()) +
        "</div></div>" +
        '<div class="action-dock">' +
        GC.chipButtons(chip) +
        '<div class="ctrl-3">' +
        '<button class="btn" id="rt-undo" type="button">Undo</button>' +
        '<button class="btn" id="rt-clear" type="button">Clear</button>' +
        '<button class="btn" id="rt-double" type="button">2x Double</button></div>' +
        '<div class="ctrl-3" style="margin-top:6px">' +
        '<button class="btn" id="rt-rebet" type="button">Rebet</button>' +
        '<button class="btn gold" id="rt-spin" type="button" style="grid-column:span 2">Spin</button></div></div>';

      const grid = root.querySelector("#rt-grid");
      let html = "";
      for (let row = 0; row < 12; row++) {
        const a = 1 + row * 3;
        html += numBtn(a) + numBtn(a + 1) + numBtn(a + 2);
        html += '<button class="zone col-bet" data-out="col3" type="button">2:1</button>';
      }
      // That's wrong - all column buttons would be col3. Need three column buttons at bottom instead for mobile.
      html = "";
      for (let n = 1; n <= 36; n++) html += numBtn(n);
      html +=
        '<button class="zone col-bet" data-out="col1" type="button">2:1<br>1</button>' +
        '<button class="zone col-bet" data-out="col2" type="button">2:1<br>2</button>' +
        '<button class="zone col-bet" data-out="col3" type="button">2:1<br>3</button>' +
        '<span></span>';
      grid.style.gridTemplateColumns = "repeat(3, 1fr)";
      html = "";
      for (let n = 1; n <= 36; n++) html += numBtn(n);
      grid.innerHTML = html;
      const cols = document.createElement("div");
      cols.className = "out-row";
      cols.innerHTML =
        '<button class="zone" data-out="col1" type="button"><span class="lbl">Column 1</span><span class="sub">2:1</span></button>' +
        '<button class="zone" data-out="col2" type="button"><span class="lbl">Column 2</span><span class="sub">2:1</span></button>' +
        '<button class="zone" data-out="col3" type="button"><span class="lbl">Column 3</span><span class="sub">2:1</span></button>';
      grid.after(cols);
    } else {
      const ban = root.querySelector(".banner");
      if (ban) ban.textContent = callout;
      const pill = root.querySelector("#rt-status");
      if (pill) pill.textContent = callout;
      const hist = root.querySelector(".history");
      if (hist) hist.innerHTML = history.map((n) => '<span class="hist-pill ' + colorOf(n) + '">' + n + "</span>").join("");
    }

    canvas = root.querySelector("#roulette-canvas");
    ctx = canvas ? canvas.getContext("2d") : null;
    resizeCanvas();
    layoutHotspots();
    paintChips();
    bind();
  }

  function layoutHotspots() {
    const board = root.querySelector("#rt-board");
    const layer = root.querySelector("#rt-hotspots");
    if (!board || !layer) return;
    const br = board.getBoundingClientRect();
    function center(n) {
      const el = root.querySelector('[data-num="' + n + '"]');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - br.left, y: r.top + r.height / 2 - br.top, right: r.right - br.left };
    }
    let html = "";
    function spot(cls, x, y, attrs, cue) {
      html +=
        '<button class="rt-hotspot ' +
        cls +
        '" type="button" style="left:' +
        x +
        "px;top:" +
        y +
        'px" ' +
        attrs +
        ">" +
        cue +
        "</button>";
    }
    for (let n = 1; n <= 36; n++) {
      const a = center(n);
      if (!a) continue;
      if (n % 3 !== 0) {
        const b = center(n + 1);
        if (b) spot("split", (a.x + b.x) / 2, a.y, 'data-split="' + n + "-" + (n + 1) + '"', '<span class="cue"></span>');
      }
      if (n <= 33) {
        const b = center(n + 3);
        if (b) spot("split", a.x, (a.y + b.y) / 2, 'data-split="' + n + "-" + (n + 3) + '"', '<span class="cue"></span>');
      }
      if (n <= 32 && n % 3 !== 0) {
        const b = center(n + 1);
        const c = center(n + 3);
        const d = center(n + 4);
        if (b && c && d) {
          spot(
            "corner",
            (a.x + b.x + c.x + d.x) / 4,
            (a.y + b.y + c.y + d.y) / 4,
            'data-corner="' + n + "-" + (n + 1) + "-" + (n + 3) + "-" + (n + 4) + '"',
            '<span class="cue"></span>'
          );
        }
      }
      if (n % 3 === 0) {
        spot("street", Math.min(a.right - 6, br.width - 16), a.y, 'data-street="' + (n - 2) + "-" + (n - 1) + "-" + n + '"', '<span class="cue">ST</span>');
      }
    }
    const z = center(0);
    [1, 2, 3].forEach((n) => {
      const a = center(n);
      if (z && a) spot("split", (z.x + a.x) / 2, (z.y + a.y) / 2, 'data-split="0-' + n + '"', '<span class="cue"></span>');
    });
    layer.innerHTML = html;
  }

  function aggregate(list) {
    const map = {};
    list.forEach((b) => {
      const key = b.spot || spotKey(b.kind, b.numbers);
      if (!map[key]) map[key] = { amount: 0, denom: b.denom || b.amount, count: 0, win: false, kind: b.kind, numbers: b.numbers };
      map[key].amount += b.amount;
      map[key].count += 1;
      map[key].denom = b.denom || map[key].denom;
      if (b.win) map[key].win = true;
    });
    return map;
  }

  function paintChips() {
    if (!root) return;
    root.querySelectorAll(".felt-chip").forEach((el) => el.remove());
    root.querySelectorAll(".num.sel, .zone.sel").forEach((el) => el.classList.remove("sel"));
    const source = bets.length ? bets : settled;
    const map = aggregate(source);
    Object.keys(map).forEach((key) => {
      const info = map[key];
      let host = null;
      let pos = "";
      if (key.indexOf("s-") === 0) {
        host = root.querySelector('[data-num="' + key.slice(2) + '"]');
      } else if (key.indexOf("sp-") === 0) {
        const parts = key.split("-");
        const a = Number(parts[1]);
        const b = Number(parts[2]);
        host = root.querySelector('[data-num="' + a + '"]');
        if (a === 0) pos = "edge-split-v";
        else if (Math.ceil(a / 3) === Math.ceil(b / 3)) pos = "edge-split";
        else pos = "edge-split-v";
      } else if (key.indexOf("c-") === 0) {
        host = root.querySelector('[data-num="' + key.slice(2) + '"]');
        pos = "edge-corner";
      } else if (key.indexOf("st-") === 0) {
        host = root.querySelector('[data-num="' + (Number(key.slice(3)) + 2) + '"]');
        pos = "edge-split";
      } else if (key.indexOf("out-") === 0) {
        host = root.querySelector('[data-out="' + key.slice(4) + '"]');
      }
      if (!host) return;
      host.insertAdjacentHTML("beforeend", GC.feltChip(info.amount, info.denom, { count: info.count, win: info.win, pos: pos }));
      if (info.win) host.classList.add("sel");
    });
    if (winNumShown !== null) {
      const hit = root.querySelector('[data-num="' + winNumShown + '"]');
      if (hit) hit.classList.add("sel");
    }
    const table = root.querySelector(".small.muted.center");
    if (table) table.textContent = "On table " + GC.money(totalBet());
  }

  function range(a, b) {
    const out = [];
    for (let i = a; i <= b; i++) out.push(i);
    return out;
  }

  function bind() {
    root.querySelectorAll("[data-chip]").forEach((btn) => {
      btn.onclick = () => {
        chip = Number(btn.getAttribute("data-chip"));
        render(false);
      };
    });
    root.querySelectorAll("[data-num]").forEach((btn) => {
      btn.onclick = () => onNumber(Number(btn.getAttribute("data-num")));
    });
    root.querySelectorAll("[data-split]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const nums = btn.getAttribute("data-split").split("-").map(Number);
        place("Split", nums, 17);
      };
    });
    root.querySelectorAll("[data-corner]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const nums = btn.getAttribute("data-corner").split("-").map(Number);
        place("Corner", nums, 8);
      };
    });
    root.querySelectorAll("[data-street]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const nums = btn.getAttribute("data-street").split("-").map(Number);
        place("Street", nums, 11);
      };
    });
    root.querySelectorAll("[data-out]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.getAttribute("data-out");
        if (k === "red") place("Red", range(1, 36).filter((n) => REDS[n]), 1, "out-red");
        else if (k === "black") place("Black", range(1, 36).filter((n) => !REDS[n]), 1, "out-black");
        else if (k === "even") place("Even", range(1, 36).filter((n) => n % 2 === 0), 1, "out-even");
        else if (k === "odd") place("Odd", range(1, 36).filter((n) => n % 2 === 1), 1, "out-odd");
        else if (k === "low") place("1-18", range(1, 18), 1, "out-low");
        else if (k === "high") place("19-36", range(19, 36), 1, "out-high");
        else if (k === "d1") place("Dozen", range(1, 12), 2, "out-d1");
        else if (k === "d2") place("Dozen", range(13, 24), 2, "out-d2");
        else if (k === "d3") place("Dozen", range(25, 36), 2, "out-d3");
        else if (k === "col1") place("Column", range(1, 36).filter((n) => n % 3 === 1), 2, "out-col1");
        else if (k === "col2") place("Column", range(1, 36).filter((n) => n % 3 === 2), 2, "out-col2");
        else if (k === "col3") place("Column", range(1, 36).filter((n) => n % 3 === 0), 2, "out-col3");
      };
    });
    const bindBtn = (id, fn) => {
      const el = root.querySelector(id);
      if (el) el.onclick = fn;
    };
    bindBtn("#rt-undo", undo);
    bindBtn("#rt-clear", clearBets);
    bindBtn("#rt-double", doubleBets);
    bindBtn("#rt-rebet", rebet);
    bindBtn("#rt-spin", spin);
  }

  function mount(el) {
    root = el;
    render(false);
  }
  function unmount() {
    cancelAnimationFrame(raf);
    spinning = false;
    root = null;
  }

  global.GCRoulette = { mount, unmount, _spin: spin, WHEEL, _layout: layoutHotspots };
})(window);
