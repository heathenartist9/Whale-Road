import * as THREE from "./three.module.min.js";

const KEY = "cybertruck-sim-v1";
const HALF = 480;
const SIZE = 960;
const N = 220;
const WATER_Y = 0.08;
const T = { GRASS: 0, DIRT: 1, ROAD: 2, CONCRETE: 3, SAND: 4, ROCK: 5, WATER: 6 };

const LAKE = { x: -80, z: -150, rx: 155, rz: 125 };
const TOWN = { x: 168, z: 42 };
const SPAWN = { x: 168, z: 118, yaw: Math.PI };
const STRIP_Z = 336;
const STRIP_X0 = -150;
const FINISH_X = STRIP_X0 + 402.34;

const MODES = {
  chill: { label: "Chill", force: 15500, top: 34, brake: 12, drain: 0.62, drag: 1.05 },
  sport: { label: "Sport", force: 27500, top: 50, brake: 16, drain: 1, drag: 0.9 },
  beast: { label: "Beast", force: 43000, top: 66, brake: 18, drain: 1.42, drag: 0.8 },
  offroad: { label: "Off-Road", force: 31000, top: 27, brake: 14, drain: 1.05, drag: 1.12 },
};
const RIDES = {
  low: { label: "Low", clear: 0.02 },
  med: { label: "Med", clear: 0.14 },
  high: { label: "High", clear: 0.28 },
  lift: { label: "Off-Road", clear: 0.44 },
};
const MODE_ORDER = ["chill", "sport", "beast", "offroad"];
const RIDE_ORDER = ["low", "med", "high", "lift"];
const CAM_ORDER = ["chase", "cockpit", "cine"];
const CAM_LABEL = { chase: "Chase", cockpit: "Cockpit", cine: "Cinema" };

const UPGRADES = {
  battery: [
    { id: "stock", name: "Standard pack", kwh: 100, price: 0 },
    { id: "long", name: "Long range", kwh: 140, price: 600 },
    { id: "max", name: "Texoma max", kwh: 185, price: 1200 },
  ],
  tires: [
    { id: "street", name: "Street", on: 1.06, off: 0.76, price: 0 },
    { id: "allterrain", name: "All-terrain", on: 1, off: 1.02, price: 450 },
    { id: "mud", name: "Red dirt mud", on: 0.92, off: 1.2, price: 900 },
  ],
  motors: [
    { id: "dual", name: "Dual motor", mul: 1, top: 1, drain: 1, price: 0 },
    { id: "tri", name: "Tri motor", mul: 1.22, top: 1.05, drain: 1.08, price: 700 },
    { id: "quad", name: "Quad beast", mul: 1.5, top: 1.12, drain: 1.18, price: 1500 },
  ],
  lightbar: [
    { id: "white", name: "White", color: "#e8f1ff", price: 0 },
    { id: "amber", name: "Amber", color: "#ffb020", price: 150 },
    { id: "blue", name: "Lake blue", color: "#3ec6ff", price: 150 },
    { id: "red", name: "Tail red", color: "#ff3355", price: 150 },
  ],
  wrap: [
    { id: "steel", name: "Brushed steel", price: 0 },
    { id: "black", name: "Matte black", price: 280 },
    { id: "camo", name: "Cedar camo", price: 360 },
    { id: "dirt", name: "Oklahoma red dirt", price: 320 },
  ],
};

const DEFAULT_SAVE = {
  credits: 0,
  battery: 100,
  mode: "chill",
  ride: "med",
  owned: {
    battery: ["stock"],
    tires: ["street"],
    motors: ["dual"],
    lightbar: ["white"],
    wrap: ["steel"],
  },
  equipped: { battery: "stock", tires: "street", motors: "dual", lightbar: "white", wrap: "steel" },
  settings: { quality: "low", sound: true, vibration: true, tilt: false, timeCycle: true },
  stats: { miles: 0, missions: 0, earned: 0, bestHill: null, bestTrail: null, bestDrag: null, dragWins: 0 },
  timeOfDay: 0.7,
  pos: null,
};

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}
function hash2(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise2(x, z) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const fx = x - x0;
  const fz = z - z0;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(x0, z0);
  const b = hash2(x0 + 1, z0);
  const c = hash2(x0, z0 + 1);
  const d = hash2(x0 + 1, z0 + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function fbm(x, z) {
  return noise2(x, z) * 0.56 + noise2(x * 2.07 + 4, z * 2.07) * 0.28 + noise2(x * 4.3 + 9, z * 4.3) * 0.16;
}
let seed = 1337;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

function mergeSave(base, extra) {
  if (Array.isArray(base)) return Array.isArray(extra) ? extra.slice() : base.slice();
  if (base && typeof base === "object") {
    const out = {};
    for (const k of Object.keys(base)) out[k] = mergeSave(base[k], extra ? extra[k] : undefined);
    return out;
  }
  return extra === undefined ? base : extra;
}
function loadSave() {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem(KEY) || "null");
  } catch (e) {
    data = null;
  }
  const save = mergeSave(DEFAULT_SAVE, data);
  for (const cat of Object.keys(UPGRADES)) {
    if (!save.owned[cat].includes(save.equipped[cat])) save.equipped[cat] = UPGRADES[cat][0].id;
  }
  if (!MODES[save.mode]) save.mode = "chill";
  if (!RIDES[save.ride]) save.ride = "med";
  return save;
}

const save = loadSave();
const H = new Float32Array(N * N);
const TYPE = new Uint8Array(N * N);
const LAND = {};
const veh = {
  x: SPAWN.x, z: SPAWN.z, y: 6, yaw: SPAWN.yaw, speed: 0, vLat: 0, yawRate: 0, vy: 0,
  steer: 0, mode: save.mode, ride: save.ride, crab: false, massMul: 1, wheelRoll: 0,
  slip: 0, loose: false, depth: 0, throttle: false, braking: false, pinned: false,
  wasAir: false, frontAngle: 0, rearAngle: 0,
};
const guide = { on: false, x: 0, z: 0 };
const mission = { id: null, time: 0, hold: 0 };
let screen = "title";
let backTo = "title";
let camMode = "chase";
let lampMode = "auto";
let alt = 0.3;
let charging = false;
let ready = false;
let camSnap = true;
let audio = null;
let audioFailed = false;
let toastMode = "";
let toastUntil = 0;
let toastMsg = "";
let lastSave = 0;
let emitAcc = 0;
let rumbleAt = 0;
let whPerM = 0.0032;
let orbit = 0.55;

const held = Object.create(null);
let gasOn = false;
let brakeOn = false;
let touching = false;
let touchSteer = 0;
let tiltSteer = 0;
let tiltZero = null;
let lastTiltRaw = 0;
let steerPointer = null;

const canvas = $("view");
const titleStat = $("title-stat");
const objTitle = $("obj-title");
const objDetail = $("obj-detail");
const toastEl = $("toast");
const arrowWrap = $("arrow-wrap");
const arrowEl = $("arrow");
const arrowDist = $("arrow-dist");

function showErr(msg) {
  console.error(msg);
  const n = $("err");
  n.hidden = false;
  n.textContent = String(msg);
  $("loading").hidden = true;
}
function saveGame() {
  save.pos = { x: veh.x, z: veh.z, yaw: veh.yaw };
  save.mode = veh.mode;
  save.ride = veh.ride;
  save.crab = false;
  save.battery = clamp(save.battery, 0, batteryMax());
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch (e) {}
}
function item(cat, id) {
  return UPGRADES[cat].find((u) => u.id === id);
}
function batteryMax() {
  return item("battery", save.equipped.battery).kwh;
}
function motorSpec() {
  return item("motors", save.equipped.motors);
}
function tireSpec() {
  return item("tires", save.equipped.tires);
}

function toast(msg, mode = "temp") {
  toastMsg = msg;
  toastMode = mode;
  if (toastEl.textContent !== msg) toastEl.textContent = msg;
  toastEl.classList.add("show");
  if (mode === "temp") toastUntil = performance.now() + 2400;
  else toastUntil = Infinity;
}
function clearSticky() {
  if (toastMode === "sticky") {
    toastMode = "temp";
    toastUntil = performance.now() + 350;
  }
}
function popup(text) {
  const el = document.createElement("div");
  el.className = "popup";
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
function setText(el, text) {
  if (el._t !== text) {
    el._t = text;
    el.textContent = text;
  }
}
function setObj(title, detail, big) {
  setText(objTitle, title);
  setText(objDetail, detail || "");
  objTitle.classList.toggle("big", !!big);
}
function vibrate(pattern) {
  try {
    if (!save.settings.vibration || !navigator.vibrate) return;
    navigator.vibrate(pattern);
  } catch (e) {}
}
function blip(freq, dur) {
  if (!audio || !save.settings.sound) return;
  const o = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  o.type = "square";
  o.frequency.value = freq;
  g.gain.value = 0.045;
  o.connect(g);
  g.connect(audio.master);
  o.start();
  const t = audio.ctx.currentTime;
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.stop(t + dur + 0.02);
}

function go(next, ret) {
  if (ret) backTo = ret;
  if (screen === "drive" && next !== "drive") {
    veh.speed = 0;
    veh.vLat = 0;
    veh.yawRate = 0;
  }
  screen = next;
  document.body.classList.remove("s-title", "s-drive", "s-garage", "s-missions", "s-settings", "s-pause");
  document.body.classList.add("s-" + (next === "drive" ? "drive" : next));
  $("title").hidden = next !== "title";
  $("panel-pause").hidden = next !== "pause";
  $("panel-missions").hidden = next !== "missions";
  $("panel-garage").hidden = next !== "garage";
  $("panel-settings").hidden = next !== "settings";
  if (next === "title") renderTitle();
  if (next === "garage") renderGarage();
  if (next === "missions") renderMissions();
  if (next === "settings") renderSettings();
  if (next === "pause") {
    $("btn-retry").hidden = !mission.id;
    $("btn-abandon").hidden = !mission.id;
    setText($("pause-stat"), `${save.stats.miles.toFixed(1)} mi · ${save.credits} cr`);
  }
  camSnap = true;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function renderTitle() {
  const s = save.stats;
  setText(titleStat, `${s.miles.toFixed(1)} mi  ·  ${s.missions} jobs  ·  ${save.credits} cr`);
}

const MISSION_LIST = [
  ["tow", "Boat ramp", "Tow the bass boat up the Red Bluff ramp.", 400],
  ["cargo", "Bed cargo", "A heavy load in the bed. Feel it sit.", 320],
  ["hill", "Cedar climb", "Timed run up the ridge west of town.", 250],
  ["trail", "Red dirt gates", "Hit the off-road checkpoints in order.", 360],
  ["drag", "Quarter mile", "Beat the local on the strip north of town.", 500],
  ["town", "Town run", "Three stops around Red Bluff.", 220],
];

function renderMissions() {
  const body = $("missions-body");
  body.innerHTML = "";
  for (const [id, name, detail, reward] of MISSION_LIST) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mission";
    b.id = "mission-" + id;
    const best = bestLine(id);
    b.innerHTML = `<span><b>${name}</b><small>${detail}${best ? " · " + best : ""}</small></span><span class="price">${reward} cr</span>`;
    b.addEventListener("click", () => startMission(id));
    body.appendChild(b);
  }
}
function bestLine(id) {
  const s = save.stats;
  if (id === "hill" && s.bestHill) return `best ${s.bestHill.toFixed(1)}s`;
  if (id === "trail" && s.bestTrail) return `best ${s.bestTrail.toFixed(1)}s`;
  if (id === "drag" && s.bestDrag) return `best ${s.bestDrag.toFixed(2)}s · ${s.dragWins} wins`;
  return "";
}
function renderGarage() {
  setText($("garage-credits"), `${save.credits} credits`);
  const body = $("garage-body");
  body.innerHTML = "";
  const labels = { battery: "Battery", tires: "Tires", motors: "Motors", lightbar: "Light bar", wrap: "Wrap" };
  for (const cat of Object.keys(UPGRADES)) {
    const h = document.createElement("h2");
    h.textContent = labels[cat];
    body.appendChild(h);
    for (const u of UPGRADES[cat]) {
      const owned = save.owned[cat].includes(u.id);
      const eq = save.equipped[cat] === u.id;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "up" + (eq ? " on" : "");
      b.dataset.act = cat + ":" + u.id;
      let tag = u.price ? `${u.price} cr` : "Stock";
      if (eq) tag = "Equipped";
      else if (owned) tag = "Owned";
      b.innerHTML = `<span><b>${u.name}</b></span><span class="${owned ? "owned" : "price"}">${tag}</span>`;
      body.appendChild(b);
    }
  }
}
function renderSettings() {
  const q = save.settings.quality;
  const body = $("settings-body");
  body.innerHTML = `
    <p>Graphics. Low is the right call on an older phone.</p>
    <div class="seg" id="qual-seg">
      ${["low", "med", "high"].map((id) => `<button type="button" data-q="${id}" class="${q === id ? "on" : ""}">${id}</button>`).join("")}
    </div>
    <label class="row">Sound <input type="checkbox" id="set-sound" ${save.settings.sound ? "checked" : ""}></label>
    <label class="row">Vibration <input type="checkbox" id="set-vib" ${save.settings.vibration ? "checked" : ""}></label>
    <label class="row">Day and night cycle <input type="checkbox" id="set-cycle" ${save.settings.timeCycle ? "checked" : ""}></label>
    <label class="row">Time of day <input type="range" id="set-time" min="0" max="1000" value="${Math.round(save.timeOfDay * 1000)}"></label>
    <p>Controls. The left side of the screen steers. Gas and brake sit on the right. Tilt uses the phone's motion sensor. iPhone asks permission on the button below.</p>
    <button type="button" id="set-tilt">${save.settings.tilt ? "Tilt steering on" : "Enable tilt steering"}</button>
    <button type="button" id="set-center" ${save.settings.tilt ? "" : "hidden"}>Recenter tilt</button>
  `;
  body.querySelectorAll("[data-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      save.settings.quality = btn.dataset.q;
      applyQuality();
      saveGame();
      renderSettings();
    });
  });
  $("set-sound").addEventListener("change", (e) => {
    save.settings.sound = e.target.checked;
    if (save.settings.sound) ensureAudio();
    saveGame();
  });
  $("set-vib").addEventListener("change", (e) => {
    save.settings.vibration = e.target.checked;
    saveGame();
  });
  $("set-cycle").addEventListener("change", (e) => {
    save.settings.timeCycle = e.target.checked;
    saveGame();
  });
  $("set-time").addEventListener("input", (e) => {
    save.timeOfDay = Number(e.target.value) / 1000;
  });
  $("set-tilt").addEventListener("click", () => requestTilt());
  const center = $("set-center");
  if (center) center.addEventListener("click", () => { tiltZero = lastTiltRaw; toast("Tilt recentered"); });
}

async function requestTilt() {
  try {
    if (save.settings.tilt) {
      save.settings.tilt = false;
      saveGame();
      renderSettings();
      return;
    }
    const E = window.DeviceOrientationEvent;
    if (E && typeof E.requestPermission === "function") {
      const res = await E.requestPermission();
      if (res !== "granted") {
        toast("Tilt permission denied");
        save.settings.tilt = false;
        saveGame();
        renderSettings();
        return;
      }
    }
    window.addEventListener("deviceorientation", onOrient);
    tiltZero = null;
    save.settings.tilt = true;
    saveGame();
    toast("Tilt the phone to steer");
    renderSettings();
  } catch (err) {
    toast("Tilt is not available here");
    save.settings.tilt = false;
    saveGame();
    renderSettings();
  }
}
function onOrient(e) {
  if (!save.settings.tilt || screen !== "drive" || touching) return;
  const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  let raw = e.gamma;
  if (ang === 90 || ang === -270) raw = e.beta;
  else if (ang === -90 || ang === 270) raw = -(e.beta || 0);
  if (raw == null || Number.isNaN(raw)) return;
  lastTiltRaw = raw;
  if (tiltZero == null) tiltZero = raw;
  // Positive device tilt is the right side down. Steer is positive for a left turn.
  tiltSteer = clamp(-(raw - tiltZero) / 26, -1, 1);
}

function ixToWorld(ix) { return -HALF + (ix / (N - 1)) * SIZE; }
function izToWorld(iz) { return -HALF + (iz / (N - 1)) * SIZE; }
function sample(x, z) {
  const fx = ((x + HALF) / SIZE) * (N - 1);
  const fz = ((z + HALF) / SIZE) * (N - 1);
  if (fx < 0 || fz < 0 || fx > N - 1 || fz > N - 1) return 8;
  const x0 = Math.floor(fx);
  const z0 = Math.floor(fz);
  const x1 = Math.min(x0 + 1, N - 1);
  const z1 = Math.min(z0 + 1, N - 1);
  const tx = fx - x0;
  const tz = fz - z0;
  const h00 = H[z0 * N + x0];
  const h10 = H[z0 * N + x1];
  const h01 = H[z1 * N + x0];
  const h11 = H[z1 * N + x1];
  return lerp(lerp(h00, h10, tx), lerp(h01, h11, tx), tz);
}
function sampleType(x, z) {
  let ix = Math.round(((x + HALF) / SIZE) * (N - 1));
  let iz = Math.round(((z + HALF) / SIZE) * (N - 1));
  ix = clamp(ix, 0, N - 1);
  iz = clamp(iz, 0, N - 1);
  return TYPE[iz * N + ix];
}
function lakeFactor(x, z) {
  const dx = (x - LAKE.x) / LAKE.rx;
  const dz = (z - LAKE.z) / LAKE.rz;
  let d = dx * dx + dz * dz;
  d += (fbm(x * 0.012 + 3, z * 0.012) - 0.48) * 0.22;
  return smoothstep(1.02, 0.38, d);
}
function baseHeight(x, z) {
  let h = 4.1 + fbm(x * 0.0032, z * 0.0032) * 4.2 + fbm(x * 0.01 + 8, z * 0.01) * 1.3;
  const hx = (x + 230) / 175;
  const hz = (z - 210) / 150;
  h += Math.exp(-(hx * hx + hz * hz)) * 18;
  const rx = (x + 160) / 70;
  const rz = (z - 230) / 42;
  h += Math.exp(-(rx * rx + rz * rz)) * 12;
  const edge = Math.min(HALF - Math.abs(x), HALF - Math.abs(z));
  if (edge < 46) h += (1 - edge / 46) * 16;
  h = Math.max(h, 2.4);
  const lf = lakeFactor(x, z);
  if (lf > 0) h = lerp(h, lerp(0.15, -3.5, lf), smoothstep(0, 0.5, lf));
  const tdx = (x - TOWN.x) / 108;
  const tdz = (z - TOWN.z) / 86;
  const tk = smoothstep(1, 0.28, Math.sqrt(tdx * tdx + tdz * tdz));
  if (tk > 0) h = lerp(h, 6.4, tk);
  return h;
}
function stampPoly(points, width, type, blend) {
  const ys = points.map((p) => (p.y == null ? baseHeight(p.x, p.z) : p.y));
  if (points[0].y == null) {
    for (let pass = 0; pass < 2; pass++) {
      const copy = ys.slice();
      for (let i = 1; i < ys.length - 1; i++) ys[i] = copy[i] * 0.5 + copy[i - 1] * 0.25 + copy[i + 1] * 0.25;
    }
  }
  for (let s = 0; s < points.length - 1; s++) {
    const x0 = points[s].x, z0 = points[s].z, y0 = ys[s];
    const x1 = points[s + 1].x, z1 = points[s + 1].z, y1 = ys[s + 1];
    const minx = Math.min(x0, x1) - width, maxx = Math.max(x0, x1) + width;
    const minz = Math.min(z0, z1) - width, maxz = Math.max(z0, z1) + width;
    const ix0 = clamp(Math.floor(((minx + HALF) / SIZE) * (N - 1)), 0, N - 1);
    const ix1 = clamp(Math.ceil(((maxx + HALF) / SIZE) * (N - 1)), 0, N - 1);
    const iz0 = clamp(Math.floor(((minz + HALF) / SIZE) * (N - 1)), 0, N - 1);
    const iz1 = clamp(Math.ceil(((maxz + HALF) / SIZE) * (N - 1)), 0, N - 1);
    const vx = x1 - x0, vz = z1 - z0;
    const len2 = vx * vx + vz * vz || 1;
    for (let iz = iz0; iz <= iz1; iz++) {
      for (let ix = ix0; ix <= ix1; ix++) {
        const x = ixToWorld(ix), z = izToWorld(iz);
        let t = ((x - x0) * vx + (z - z0) * vz) / len2;
        t = clamp(t, 0, 1);
        const px = x0 + vx * t, pz = z0 + vz * t;
        const dist = Math.hypot(x - px, z - pz);
        if (dist > width) continue;
        const inner = width * 0.62;
        const k = dist <= inner ? 1 : 1 - (dist - inner) / (width - inner);
        const y = lerp(y0, y1, t);
        const i = iz * N + ix;
        const bk = (blend == null ? 1 : blend) * k;
        H[i] = H[i] * (1 - bk) + y * bk;
        if (dist < width * 0.78) TYPE[i] = type;
      }
    }
  }
}

function buildTerrain() {
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const x = ixToWorld(ix), z = izToWorld(iz);
      H[iz * N + ix] = baseHeight(x, z);
      TYPE[iz * N + ix] = T.GRASS;
    }
  }
  const roadY = (x, z, y) => ({ x, z, y });
  stampPoly([roadY(40, 42, 6.4), roadY(168, 42, 6.4), roadY(310, 42, 6.4)], 11, T.ROAD, 1);
  stampPoly([roadY(168, 42, 6.4), roadY(168, 200, 6.4), roadY(168, STRIP_Z, 6.4), roadY(-160, STRIP_Z, 6.4), roadY(300, STRIP_Z, 6.4)], 12, T.ROAD, 1);
  stampPoly([roadY(230, 42, 6.4), roadY(268, 92, 6.4)], 8, T.CONCRETE, 1);
  stampPoly([
    roadY(130, 18, 6.4), roadY(96, -8, 6.4), roadY(70, -30, 4.2), roadY(42, -54, 1.5), roadY(16, -78, -0.35),
  ], 12, T.CONCRETE, 1);
  stampPoly([
    { x: 24, z: 132 }, { x: -20, z: 158 }, { x: -90, z: 196 }, { x: -170, z: 230 }, { x: -250, z: 268 }, { x: -320, z: 318 },
  ], 11, T.DIRT, 0.8);
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const i = iz * N + ix;
      const x = ixToWorld(ix), z = izToWorld(iz);
      const h = H[i];
      if (TYPE[i] === T.GRASS && h < 1.15 && h > -0.25 && lakeFactor(x, z) > 0.05) TYPE[i] = T.SAND;
      if (h < -0.2 && TYPE[i] !== T.CONCRETE) TYPE[i] = T.WATER;
      if (TYPE[i] === T.GRASS && h > 16) TYPE[i] = T.ROCK;
    }
  }
  let peak = { h: -99, x: 0, z: 0 };
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const x = ixToWorld(ix), z = izToWorld(iz);
      if (x > -20 || z < 120 || z > 360) continue;
      const h = H[iz * N + ix];
      if (h > peak.h) peak = { h, x, z };
    }
  }
  let sx = peak.x;
  const sz = peak.z;
  for (let i = 0; i < 46 && sample(sx, sz) > peak.h - 11; i++) sx += 8;
  LAND.hillTop = peak;
  LAND.hillStart = { x: sx, z: sz, yaw: Math.atan2(peak.x - sx, peak.z - sz) };
  LAND.charger = { x: 268, z: 96 };
  LAND.rampTop = { x: 118, z: 8 };
  LAND.rampStart = { x: 48, z: -46, yaw: Math.atan2(118 - 48, 8 - (-46)) };
  LAND.trail = [
    { x: -20, z: 158 }, { x: -90, z: 196 }, { x: -170, z: 230 }, { x: -250, z: 268 }, { x: -320, z: 318 },
  ];
  LAND.stops = [
    { x: 108, z: 42, name: "Feed store" },
    { x: 96, z: 4, name: "Boat dock" },
    { x: 262, z: 84, name: "Charge stall" },
  ];
  LAND.cargoFrom = { x: 196, z: 78, yaw: Math.PI };
  LAND.cargoTo = { x: 210, z: 42, name: "Hardware" };
}

const palCache = {};
function pal(hex) {
  if (!palCache[hex]) {
    const c = new THREE.Color(hex);
    palCache[hex] = [c.r, c.g, c.b];
  }
  return palCache[hex];
}
function tint(hex, k) {
  const c = pal(hex);
  return [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)];
}

let renderer, scene, camera, terrain, waterMat, skyGeo, sun, hemi, ambient, fill;
let sunDisc, moonDisc, cloudMat, clouds = [];
let truck, ai, trailer, beacon, blob, spots = [], barLight;
let dust = [], splash = [];
let boats = [];
let gates = [];
let obstacles = [];
let cargoBoxes = [];
const camPos = new THREE.Vector3();
const lookPos = new THREE.Vector3();
const _v = new THREE.Vector3();
const skyTop = new THREE.Color();
const skyHor = new THREE.Color();
const sunDir = new THREE.Vector3();
let brushMap, camoMap, envMap;

function makeBrush() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  for (let y = 0; y < 128; y++) {
    const v = 150 + Math.sin(y * 0.9) * 28 + ((y * 17) % 13);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(0, y, 128, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  if (THREE.NoColorSpace) t.colorSpace = THREE.NoColorSpace;
  return t;
}
function makeCamo() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#6d6c44";
  g.fillRect(0, 0, 256, 256);
  const cols = ["#3e4a2c", "#8d7d4c", "#2a3122", "#a08a5c", "#4a4030"];
  for (let i = 0; i < 36; i++) {
    g.fillStyle = cols[i % cols.length];
    g.beginPath();
    const x = (i * 53) % 256, y = (i * 97) % 256;
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) g.lineTo(x + ((i * (k + 3) * 29) % 80) - 40, y + ((i * (k + 5) * 17) % 60) - 30);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}
function makePlate() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#8d4634";
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#f3efe4";
  g.font = "700 64px Trebuchet MS, Segoe UI, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("TEXOMA", 128, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeEnv() {
  const cols = ["#b7c9d6", "#a9bcc9", "#d7e7f2", "#6a5344", "#c5d5df", "#b3c0c6"];
  const images = cols.map((hex) => {
    const c = document.createElement("canvas");
    c.width = c.height = 8;
    const g = c.getContext("2d");
    g.fillStyle = hex;
    g.fillRect(0, 0, 8, 8);
    return c;
  });
  const tex = new THREE.CubeTexture(images);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
function pushTri(arr, a, b, c) {
  arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
}
function pushQuad(arr, a, b, c, d) {
  pushTri(arr, a, b, c);
  pushTri(arr, a, c, d);
}
function loopGeometry(pts) {
  const R = pts.map((p) => [p.hw, p.y, p.z]);
  const L = pts.map((p) => [-p.hw, p.y, p.z]);
  const pos = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    pushQuad(pos, R[i], R[j], L[j], L[i]);
  }
  for (let i = 1; i < n - 1; i++) pushTri(pos, R[0], R[i], R[i + 1]);
  for (let i = 1; i < n - 1; i++) pushTri(pos, L[0], L[i + 1], L[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function quadMesh(a, b, c, d, material) {
  const pos = [];
  pushQuad(pos, a, b, c, d);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.userData.shadow = true;
  return m;
}

const BODY_PTS = [
  { z: 2.62, y: 0.5, hw: 1 },
  { z: 2.7, y: 0.8, hw: 1 },
  { z: 0.05, y: 1.8, hw: 1 },
  { z: -1.05, y: 1.74, hw: 1 },
  { z: -1.5, y: 1.46, hw: 1 },
  { z: -2.72, y: 1.05, hw: 1 },
  { z: -2.78, y: 0.5, hw: 1 },
  { z: -1.1, y: 0.42, hw: 1 },
  { z: 1.3, y: 0.42, hw: 1 },
  { z: 2.42, y: 0.46, hw: 1 },
];
const WHEEL_SPEC = [
  { lx: -1.05, lz: 1.66, front: true },
  { lx: 1.05, lz: 1.66, front: true },
  { lx: -1.05, lz: -1.66, front: false },
  { lx: 1.05, lz: -1.66, front: false },
];

function buildTruck(bodyMat, opts) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const shell = new THREE.Mesh(loopGeometry(BODY_PTS), bodyMat);
  shell.userData.shadow = true;
  body.add(shell);
  const slabR = quadMesh([1.02, 0.5, 2.35], [1.02, 1.24, 0.5], [1.02, 1.18, -1.2], [1.02, 0.46, -2.55], bodyMat);
  const slabL = quadMesh([-1.02, 0.46, -2.55], [-1.02, 1.18, -1.2], [-1.02, 1.24, 0.5], [-1.02, 0.5, 2.35], bodyMat);
  body.add(slabR, slabL);
  const glassMat = opts.glass;
  const sideR = quadMesh([1.03, 1.28, 0.46], [1.03, 1.66, 0.06], [1.03, 1.56, -0.78], [1.03, 1.2, -1.0], glassMat);
  const sideL = quadMesh([-1.03, 1.2, -1.0], [-1.03, 1.56, -0.78], [-1.03, 1.66, 0.06], [-1.03, 1.28, 0.46], glassMat);
  const wind = quadMesh([-0.88, 1.42, 1.2], [0.88, 1.42, 1.2], [0.8, 1.72, 0.4], [-0.8, 1.72, 0.4], glassMat);
  wind.position.y = 0.03;
  wind.position.z = 0.03;
  body.add(sideR, sideL, wind);
  const under = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 4.3), opts.under);
  under.position.set(0, 0.48, 0.05);
  body.add(under);
  for (const spec of WHEEL_SPEC) {
    const flare = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.92), bodyMat);
    flare.position.set(Math.sign(spec.lx) * 1.14, 0.84, spec.lz);
    flare.userData.shadow = true;
    body.add(flare);
  }
  const theta = Math.atan2(0.41, 1.22);
  for (let i = 0; i < 3; i++) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.035, 0.06), opts.trim);
    const t = (i + 1) / 4;
    seam.position.set(0, lerp(1.46, 1.08, t) + 0.03, lerp(-1.55, -2.55, t));
    seam.rotation.x = -theta;
    body.add(seam);
  }
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.35), bodyMat);
  spine.position.set(0, 1.32, -2.05);
  spine.rotation.x = -theta;
  body.add(spine);
  const headMat = opts.head;
  const drl = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.045, 0.04), headMat);
  drl.position.set(0, 0.74, 2.74);
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.05), headMat);
  hlL.position.set(-0.62, 0.78, 2.74);
  const hlR = hlL.clone();
  hlR.position.x = 0.62;
  body.add(drl, hlL, hlR);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.1, 0.05), opts.tail);
  tail.position.set(0, 0.8, -2.82);
  body.add(tail);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.1), opts.bar);
  bar.position.set(0, 1.9, -0.2);
  body.add(bar);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.02), opts.plate);
  plate.position.set(0, 0.6, -2.82);
  body.add(plate);
  for (const s of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.08), bodyMat);
    stalk.position.set(s * 1.08, 1.32, 0.62);
    body.add(stalk);
  }
  const wheels = [];
  for (const spec of WHEEL_SPEC) {
    const pivot = new THREE.Group();
    const spin = new THREE.Group();
    pivot.add(spin);
    const tire = new THREE.Mesh(opts.tireGeo, opts.tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(opts.rimGeo, opts.rimMat);
    rim.rotation.z = Math.PI / 2;
    spin.add(tire, rim);
    pivot.position.set(spec.lx, 0.42, spec.lz);
    root.add(pivot);
    wheels.push({ pivot, spin, lx: spec.lx, lz: spec.lz, front: spec.front });
  }
  return { root, body, wheels, tailMat: opts.tail, headMat, barMat: opts.bar, bodyMat };
}

function paintTerrain() {
  const positions = new Float32Array(N * N * 3);
  const colors = new Float32Array(N * N * 3);
  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const i = iz * N + ix;
      const x = ixToWorld(ix), z = izToWorld(iz);
      const o = i * 3;
      positions[o] = x;
      positions[o + 1] = H[i];
      positions[o + 2] = z;
      const n = 0.92 + noise2(x * 0.08, z * 0.08) * 0.16;
      let col;
      const tp = TYPE[i];
      if (tp === T.ROAD) col = tint("#5a6168", n);
      else if (tp === T.CONCRETE) col = tint("#b7b4ae", n);
      else if (tp === T.DIRT) col = tint("#c4622a", n);
      else if (tp === T.SAND) col = tint("#cbb892", n);
      else if (tp === T.ROCK) col = tint("#7d756c", n);
      else if (tp === T.WATER) col = tint("#1a3e42", n);
      else if (noise2(x * 0.02, z * 0.02) > 0.62) col = tint("#8a4a2a", n);
      else if (noise2(x * 0.015 + 2, z * 0.015) < 0.42) col = tint("#8a8642", n);
      else col = tint("#4f6a34", n);
      colors[o] = col[0];
      colors[o + 1] = col[1];
      colors[o + 2] = col[2];
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const idx = new Uint16Array((N - 1) * (N - 1) * 6);
  let k = 0;
  for (let iz = 0; iz < N - 1; iz++) {
    for (let ix = 0; ix < N - 1; ix++) {
      const a = iz * N + ix;
      const b = a + N;
      const d = a + 1;
      const c = b + 1;
      idx[k++] = a; idx[k++] = b; idx[k++] = d;
      idx[k++] = b; idx[k++] = c; idx[k++] = d;
    }
  }
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  terrain = new THREE.Mesh(geo, mat);
  terrain.receiveShadow = true;
  scene.add(terrain);
}

function scatter() {
  const cedarGeo = new THREE.ConeGeometry(1.15, 3.4, 5);
  const oakGeo = new THREE.SphereGeometry(1.15, 6, 5);
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.1, 5);
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const treeMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const oakMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6a4a32 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const trees = [];
  const rocks = [];
  let guard = 0;
  while (trees.length < 180 && guard < 5000) {
    guard++;
    const x = (rnd() - 0.5) * SIZE * 0.92;
    const z = (rnd() - 0.5) * SIZE * 0.92;
    const h = sample(x, z);
    const tp = sampleType(x, z);
    if (h < 0.7 || h > 15) continue;
    if (tp === T.ROAD || tp === T.CONCRETE || tp === T.DIRT || tp === T.WATER) continue;
    if (Math.hypot(x - TOWN.x, z - TOWN.z) < 78) continue;
    if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 16) continue;
    if (LAND.trail.some((g) => (g.x - x) ** 2 + (g.z - z) ** 2 < 144)) continue;
    let ok = true;
    for (let i = Math.max(0, trees.length - 24); i < trees.length; i++) {
      const p = trees[i];
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < 42) { ok = false; break; }
    }
    if (!ok) continue;
    trees.push({ x, z, h, s: 0.75 + rnd() * 1.15, oak: rnd() > 0.62, shade: 0.75 + rnd() * 0.4 });
  }
  trees.sort((a, b) => (a.x - SPAWN.x) ** 2 + (a.z - SPAWN.z) ** 2 - ((b.x - SPAWN.x) ** 2 + (b.z - SPAWN.z) ** 2));
  guard = 0;
  while (rocks.length < 110 && guard < 4000) {
    guard++;
    const x = (rnd() - 0.5) * SIZE * 0.9;
    const z = (rnd() - 0.5) * SIZE * 0.9;
    const h = sample(x, z);
    const tp = sampleType(x, z);
    if (tp === T.ROAD || tp === T.CONCRETE || tp === T.WATER) continue;
    const shore = h > -0.2 && h < 1.4;
    const high = h > 8;
    if (!shore && !high && rnd() > 0.35) continue;
    if (h < -0.3) continue;
    rocks.push({ x, z, h, s: 0.35 + rnd() * (high ? 1.5 : 0.7), shade: 0.8 + rnd() * 0.35 });
  }
  const dummy = new THREE.Object3D();
  const cedar = new THREE.InstancedMesh(cedarGeo, treeMat, trees.length);
  const oaks = new THREE.InstancedMesh(oakGeo, oakMat, trees.length);
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  let oakCount = 0;
  let cedarCount = 0;
  const cedarList = [];
  const oakList = [];
  trees.forEach((t) => (t.oak ? oakList : cedarList).push(t));
  function placeTree(mesh, list, foliage) {
    list.forEach((t, i) => {
      dummy.position.set(t.x, t.h + (foliage ? 1.7 * t.s : 0.45), t.z);
      dummy.scale.set(t.s, t.s * (foliage ? 1 : 1), t.s);
      dummy.rotation.set(0, t.s * 3, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      const col = foliage
        ? new THREE.Color().setRGB(0.22 * t.shade, 0.38 * t.shade, 0.16 * t.shade)
        : new THREE.Color(0x6a4a32);
      mesh.setColorAt(i, col);
    });
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  // Rebuild properly: separate instanced meshes sized to each list.
  cedar.count = 0;
  placeTree(new THREE.InstancedMesh(cedarGeo, treeMat, Math.max(1, cedarList.length)), cedarList, true);
  placeTree(new THREE.InstancedMesh(oakGeo, oakMat, Math.max(1, oakList.length)), oakList, true);
  const trunkAll = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  trees.forEach((t, i) => {
    dummy.position.set(t.x, t.h + 0.45, t.z);
    dummy.scale.set(t.s, 1, t.s);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    trunkAll.setMatrixAt(i, dummy.matrix);
  });
  trunkAll.instanceMatrix.needsUpdate = true;
  trunkAll.frustumCulled = false;
  scene.add(trunkAll);
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
  rocks.forEach((r, i) => {
    dummy.position.set(r.x, r.h + r.s * 0.35, r.z);
    dummy.scale.set(r.s * (0.8 + (i % 5) * 0.08), r.s * 0.7, r.s);
    dummy.rotation.set(r.s, r.s * 2, 0);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);
    rockMesh.setColorAt(i, new THREE.Color().setRGB(0.42 * r.shade, 0.36 * r.shade, 0.3 * r.shade));
    if (r.s > 1.15) obstacles.push({ x: r.x, z: r.z, r: r.s * 0.85 });
  });
  rockMesh.instanceMatrix.needsUpdate = true;
  if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
  rockMesh.frustumCulled = false;
  scene.add(rockMesh);
  window.__trees = { cedarList, oakList, trees, rockMesh };
  // Quality uses the combined foliage count by hiding distant ones: store lists on meshes via count.
  scene.userData.cedar = scene.children[scene.children.length - 3];
  LAND._treeMeshes = { trunks: trunkAll, rocks: rockMesh };
  LAND._treeCount = trees.length;
  LAND._rockCount = rocks.length;
  trees.forEach((t) => obstacles.push({ x: t.x, z: t.z, r: 0.48 }));
}

function buildTown() {
  const buildings = [
    { x: 86, z: 78, w: 16, d: 10, h: 5.2, color: 0x8d4634 },
    { x: 112, z: 86, w: 12, d: 8, h: 4, color: 0xd8c7a4 },
    { x: 214, z: 86, w: 18, d: 11, h: 5.6, color: 0x6b4f3d },
    { x: 252, z: 16, w: 12, d: 9, h: 3.8, color: 0xc96b45 },
    { x: 196, z: 12, w: 11, d: 8, h: 3.5, color: 0x3d5c66 },
    { x: 78, z: 14, w: 13, d: 8, h: 4, color: 0xefe6d6 },
    { x: 214, z: 124, w: 8, d: 8, h: 16, color: 0xb7b1a6 },
    { x: 42, z: 70, w: 9, d: 7, h: 3.2, color: 0x8a5a3c },
  ];
  const windowMat = new THREE.MeshLambertMaterial({ color: 0x14202c, emissive: 0xffb56a, emissiveIntensity: 0.05 });
  LAND.windowMat = windowMat;
  const wins = [];
  for (const b of buildings) {
    const gy = sample(b.x, b.z);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), new THREE.MeshLambertMaterial({ color: b.color }));
    mesh.position.set(b.x, gy + b.h / 2, b.z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.4, 0.28, b.d + 0.4), new THREE.MeshLambertMaterial({ color: 0x4a4038 }));
    roof.position.set(b.x, gy + b.h + 0.1, b.z);
    scene.add(roof);
    obstacles.push({ x: b.x, z: b.z, r: Math.hypot(b.w, b.d) * 0.42 });
    for (let i = 0; i < 3; i++) {
      wins.push({ x: b.x, y: gy + 1.4 + (i % 2) * 1.3, z: b.z + b.d / 2 + 0.06, rx: 0 });
      wins.push({ x: b.x + b.w / 2 + 0.06, y: gy + 1.6, z: b.z - 2 + i * 2, rx: Math.PI / 2 });
    }
  }
  const winGeo = new THREE.PlaneGeometry(0.7, 0.85);
  const winMesh = new THREE.InstancedMesh(winGeo, windowMat, wins.length);
  const dummy = new THREE.Object3D();
  wins.forEach((w, i) => {
    dummy.position.set(w.x, w.y, w.z);
    dummy.rotation.set(0, w.rx, 0);
    dummy.updateMatrix();
    winMesh.setMatrixAt(i, dummy.matrix);
  });
  winMesh.instanceMatrix.needsUpdate = true;
  winMesh.frustumCulled = false;
  scene.add(winMesh);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(8, 0.3, 5), new THREE.MeshLambertMaterial({ color: 0xd0d6dc }));
  const gy = sample(LAND.charger.x, LAND.charger.z);
  canopy.position.set(LAND.charger.x, gy + 3.1, LAND.charger.z);
  scene.add(canopy);
  for (const s of [-3, 3]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3, 0.28), new THREE.MeshLambertMaterial({ color: 0x888f96 }));
    p.position.set(LAND.charger.x + s, gy + 1.5, LAND.charger.z);
    scene.add(p);
  }
  const screenM = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.08), new THREE.MeshStandardMaterial({ color: 0x123, emissive: 0x39d2ff, emissiveIntensity: 0.8 }));
  screenM.position.set(LAND.charger.x, gy + 1.5, LAND.charger.z + 2.2);
  scene.add(screenM);
  LAND.chargeScreen = screenM;

  // ramp rails
  const rails = [
    [{ x: 130, z: 18 }, { x: 16, z: -78 }],
  ];
  const railMat = new THREE.MeshStandardMaterial({ color: 0xc5ccd2, metalness: 0.6, roughness: 0.4 });
  for (const [a, b] of rails) {
    for (const side of [-1, 1]) {
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      const mx = (a.x + b.x) / 2 + Math.cos(yaw) * 5.2 * side;
      const mz = (a.z + b.z) / 2 - Math.sin(yaw) * 5.2 * side;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, len), railMat);
      rail.position.set(mx, sample(mx, mz) + 0.35, mz);
      rail.rotation.y = yaw;
      scene.add(rail);
    }
  }
  const dock = new THREE.Mesh(new THREE.BoxGeometry(3, 0.18, 12), new THREE.MeshLambertMaterial({ color: 0x8a6a42 }));
  dock.position.set(88, Math.max(0.35, sample(88, -8) + 0.15), -6);
  scene.add(dock);

  const boatGeo = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 3.1), new THREE.MeshLambertMaterial({ color: 0xe6e0d2 }));
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.9, 4), new THREE.MeshLambertMaterial({ color: 0xe6e0d2 }));
  bow.rotation.x = -Math.PI / 2;
  bow.position.z = 1.7;
  bow.position.y = 0.05;
  boatGeo.add(hull, bow);
  let tries = 0;
  while (boats.length < 3 && tries < 500) {
    tries++;
    const a = rnd() * Math.PI * 2;
    const rad = 0.25 + rnd() * 0.4;
    const x = LAKE.x + Math.cos(a) * LAKE.rx * rad;
    const z = LAKE.z + Math.sin(a) * LAKE.rz * rad * 0.8;
    if (sample(x, z) < -1.2) {
      const g = boatGeo.clone();
      g.position.set(x, 0.22, z);
      g.rotation.y = rnd() * 6;
      scene.add(g);
      boats.push(g);
    }
  }
}

function buildCourse() {
  const postGeo = new THREE.BoxGeometry(0.22, 3.1, 0.22);
  const postMat = new THREE.MeshLambertMaterial({ color: 0xd5dbe2 });
  const barGeo = new THREE.BoxGeometry(6.4, 0.16, 0.16);
  LAND.trail.forEach((p, i) => {
    const g = new THREE.Group();
    const a = new THREE.Mesh(postGeo, postMat);
    const b = new THREE.Mesh(postGeo, postMat);
    a.position.x = -3.1;
    b.position.x = 3.1;
    a.position.y = b.position.y = 1.5;
    const bar = new THREE.Mesh(barGeo, postMat);
    bar.position.y = 2.9;
    const glowMat = new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xffb020, emissiveIntensity: 0.25 });
    const glow = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.08, 0.08), glowMat);
    glow.position.y = 2.6;
    g.add(a, b, bar, glow);
    const next = LAND.trail[i + 1] || { x: p.x - 40, z: p.z + 20 };
    g.position.set(p.x, sample(p.x, p.z), p.z);
    g.rotation.y = Math.atan2(next.x - p.x, next.z - p.z);
    g.userData.glow = glowMat;
    scene.add(g);
    gates.push(g);
  });
  const checker = makeChecker();
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.4), new THREE.MeshBasicMaterial({ map: checker, side: THREE.DoubleSide }));
  banner.position.set(FINISH_X, 6.4 + 2.2, STRIP_Z);
  banner.rotation.y = Math.PI / 2;
  scene.add(banner);
  const lights = new THREE.Group();
  lights.position.set(STRIP_X0 - 6, sample(STRIP_X0, STRIP_Z + 16) + 2.2, STRIP_Z + 16);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.2), new THREE.MeshLambertMaterial({ color: 0x222 }));
  pole.position.y = -0.4;
  lights.add(pole);
  LAND.startLamps = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0x550000, emissiveIntensity: 0.2 }));
    m.position.set((i - 1) * 0.55, 0.9, 0);
    lights.add(m);
    LAND.startLamps.push(m);
  }
  scene.add(lights);
  beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 16, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
  );
  beacon.visible = false;
  scene.add(beacon);
}

function makeChecker() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 32;
  const g = c.getContext("2d");
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 16; x++) {
      g.fillStyle = (x + y) % 2 ? "#111" : "#eee";
      g.fillRect(x * 8, y * 8, 8, 8);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildTrailer() {
  const root = new THREE.Group();
  const hitch = new THREE.Group();
  root.add(hitch);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb7bcc2, metalness: 0.7, roughness: 0.45 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 3.2), steel);
  frame.position.set(0, 0.55, -0.3);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 2.3), steel);
  tongue.position.set(0, 0.58, 1.7);
  hitch.add(frame, tongue);
  const bunkMat = new THREE.MeshLambertMaterial({ color: 0x6a4a32 });
  for (const x of [-0.45, 0.45]) {
    const bunk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 2.4), bunkMat);
    bunk.position.set(x, 0.7, -0.2);
    hitch.add(bunk);
  }
  const hullMat = new THREE.MeshLambertMaterial({ color: 0xe7e1d4 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.4, 3.6), hullMat);
  hull.position.set(0, 1.05, -0.2);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.15, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.position.set(0, 1.12, 1.7);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.37, 0.08, 2.4), new THREE.MeshLambertMaterial({ color: 0x8d4634 }));
  stripe.position.set(0, 1.05, -0.2);
  const consoleM = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.45), new THREE.MeshLambertMaterial({ color: 0x222 }));
  consoleM.position.set(0, 1.28, -0.35);
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.28), new THREE.MeshLambertMaterial({ color: 0x1a1a1a }));
  motor.position.set(0, 0.85, -1.85);
  hitch.add(hull, bow, stripe, consoleM, motor);
  const wheels = [];
  const tireGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  for (const x of [-0.78, 0.78]) {
    const w = new THREE.Mesh(tireGeo, tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.32, -0.15);
    root.add(w);
    wheels.push(w);
  }
  root.visible = false;
  scene.add(root);
  trailer = { root, hitch, wheels, on: false, yaw: 0, spin: 0, x: 0, z: 0 };
}

function buildParticles() {
  const geo = new THREE.PlaneGeometry(0.7, 0.7);
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x8a5a3a, transparent: true, opacity: 0.7, depthWrite: false }));
    m.visible = false;
    m.renderOrder = 3;
    scene.add(m);
    dust.push({ m, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  }
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xd5eef2, transparent: true, opacity: 0.65, depthWrite: false }));
    m.visible = false;
    m.renderOrder = 3;
    scene.add(m);
    splash.push({ m, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  }
}
function emitPuff(list, x, y, z, hex) {
  const p = list.find((q) => q.life <= 0);
  if (!p) return;
  p.life = 0.5;
  p.x = x; p.y = y; p.z = z;
  p.vx = (Math.random() - 0.5) * 1.4;
  p.vz = (Math.random() - 0.5) * 1.4;
  p.vy = 0.8 + Math.random() * 1.4;
  p.m.visible = true;
  p.m.material.color.setHex(hex);
  p.m.material.opacity = 0.7;
  p.m.scale.setScalar(1);
}

function surfaceAt(x, z) {
  const tp = sampleType(x, z);
  const depth = WATER_Y - sample(x, z);
  let mu = 0.86;
  let loose = true;
  if (tp === T.ROAD) { mu = 1.14; loose = false; }
  else if (tp === T.CONCRETE) { mu = 1.05; loose = false; }
  else if (tp === T.DIRT) mu = 0.74;
  else if (tp === T.SAND) mu = 0.52;
  else if (tp === T.ROCK) mu = 0.8;
  else if (tp === T.WATER) mu = 0.4;
  if (depth > 0.08) { mu *= 0.55; loose = true; }
  const tire = tireSpec();
  mu *= loose ? tire.off : tire.on;
  if (veh.mode === "offroad" && loose) mu *= 1.16;
  return { mu, loose, depth, type: tp };
}

function wheelWorld(lx, lz) {
  const fx = Math.sin(veh.yaw), fz = Math.cos(veh.yaw);
  const rx = Math.cos(veh.yaw), rz = -Math.sin(veh.yaw);
  return { x: veh.x + rx * lx + fx * lz, z: veh.z + rz * lx + fz * lz };
}

function desiredSteer() {
  // Positive steer is a left turn: it increases yaw, and yaw swings the nose
  // toward screen-left in the chase camera.
  if (touching) return touchSteer;
  if (held.ArrowLeft || held.KeyA) return 1;
  if (held.ArrowRight || held.KeyD) return -1;
  if (save.settings.tilt && screen === "drive") return tiltSteer;
  return 0;
}

function rearSteerAngle(front, speed) {
  if (veh.crab) return front;
  const mph = Math.abs(speed) * 2.2369362920544;
  const sign = Math.sign(front);
  if (!sign) return 0;
  const opp = Math.min((10 * Math.PI) / 180, Math.abs(front) * 0.45);
  const same = Math.min((3.5 * Math.PI) / 180, Math.abs(front) * 0.16);
  const counter = 1 - smoothstep(10, 30, mph);
  const inPhase = smoothstep(30, 55, mph);
  return sign * (-opp * counter + same * inPhase);
}

function step(dt) {
  const inputSteer = desiredSteer();
  veh.steer += (inputSteer - veh.steer) * Math.min(1, dt * 8);
  const throttle = gasOn || held.KeyW || held.ArrowUp;
  const brakeHeld = brakeOn || held.Space || held.KeyS || held.ArrowDown;
  const surf = surfaceAt(veh.x, veh.z);
  const mode = MODES[veh.mode];
  const motor = motorSpec();
  const mass = 3000 * veh.massMul;
  const frontAngle = veh.steer * (veh.crab ? 0.52 : 0.42);
  const rearAngle = rearSteerAngle(frontAngle, veh.speed);
  veh.frontAngle = frontAngle;
  veh.rearAngle = rearAngle;
  veh.throttle = !!throttle && !veh.pinned;
  veh.braking = !!brakeHeld;
  veh.loose = surf.loose;
  veh.depth = surf.depth;

  let driveAccel = 0;
  const wantFwd = throttle && !veh.pinned;
  const wantRev = brakeHeld && !throttle && veh.speed <= 0.5 && !veh.pinned;
  if (wantFwd) driveAccel += (mode.force * motor.mul) / mass;
  else if (wantRev) driveAccel -= (mode.force * motor.mul * 0.38) / mass;
  if (save.battery <= 0) driveAccel *= 0.12;
  const maxA = surf.mu * 9.81 * (veh.crab ? 0.85 : 1);
  let slip = 0;
  if (Math.abs(driveAccel) > maxA) {
    slip = (Math.abs(driveAccel) - maxA) / maxA;
    driveAccel = Math.sign(driveAccel) * maxA;
  }
  veh.slip = slip;
  let brakeA = 0;
  if (brakeHeld && !wantFwd && !wantRev && Math.abs(veh.speed) > 0.2) {
    brakeA = -Math.sign(veh.speed) * mode.brake;
  }
  const fx = Math.sin(veh.yaw), fz = Math.cos(veh.yaw);
  const ahead = sample(veh.x + fx * 2.2, veh.z + fz * 2.2);
  const behind = sample(veh.x - fx * 2.2, veh.z - fz * 2.2);
  const grade = (ahead - behind) / 4.4;
  const dragA = -veh.speed * Math.abs(veh.speed) * 0.00055 * mode.drag - veh.speed * 0.05;
  const gravA = -9.81 * grade * 0.78;
  if (!veh.pinned) {
    veh.speed += (driveAccel + brakeA + dragA + gravA) * dt;
    const top = mode.top * motor.top;
    if (veh.speed > top) veh.speed = top;
    if (veh.speed < -8) veh.speed = -8;
    if (veh.crab) veh.speed = clamp(veh.speed, -11, 11);
    if (surf.depth > 0.08) veh.speed *= Math.max(0.15, 1 - dt * (1.1 + surf.depth));
    if (brakeHeld && !wantFwd && !wantRev && Math.abs(veh.speed) < mode.brake * dt + 0.08) veh.speed = 0;
    if (!veh.crab) {
      const yawDesired = Math.abs(veh.speed) > 0.35 ? (veh.speed * (Math.tan(frontAngle) - Math.tan(rearAngle))) / 3.65 : 0;
      const follow = 1 - Math.exp(-dt * (2.4 + surf.mu * 5));
      veh.yawRate += (yawDesired - veh.yawRate) * follow;
      veh.yaw += veh.yawRate * dt;
      const latTarget = (1 - Math.min(surf.mu, 1.05)) * veh.speed * Math.sin(frontAngle) * 0.9;
      veh.vLat += (latTarget - veh.vLat) * Math.min(1, dt * 3.2);
      const rx = Math.cos(veh.yaw), rz = -Math.sin(veh.yaw);
      veh.x += (Math.sin(veh.yaw) * veh.speed + rx * veh.vLat) * dt;
      veh.z += (Math.cos(veh.yaw) * veh.speed + rz * veh.vLat) * dt;
    } else {
      veh.yawRate = 0;
      veh.vLat = 0;
      const my = veh.yaw + frontAngle;
      veh.x += Math.sin(my) * veh.speed * dt;
      veh.z += Math.cos(my) * veh.speed * dt;
    }
  } else {
    veh.speed = 0;
    veh.vLat = 0;
    veh.yawRate = 0;
    veh.x = veh.pinX;
    veh.z = veh.pinZ;
    veh.yaw = veh.pinYaw;
  }

  const B = 450;
  if (Math.abs(veh.x) > B) { veh.x = Math.sign(veh.x) * B; veh.speed *= 0.4; }
  if (Math.abs(veh.z) > B) { veh.z = Math.sign(veh.z) * B; veh.speed *= 0.4; }

  for (const o of obstacles) {
    const dx = veh.x - o.x, dz = veh.z - o.z;
    const min = o.r + 1.25;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      const push = min - d;
      veh.x += (dx / d) * push;
      veh.z += (dz / d) * push;
      veh.speed *= 0.84;
      if (!o.hit) { vibrate(12); o.hit = true; }
    } else o.hit = false;
  }
  if (mission.id === "drag" && ai && ai.root.visible) {
    const dx = veh.x - ai.x, dz = veh.z - ai.z;
    const min = 2.5;
    if (dx * dx + dz * dz < min * min) veh.speed *= 0.9;
  }

  if (surf.depth > 1.15) {
    toast("Too deep — the Texoma shallows end here", "sticky");
    let bx = veh.x, bz = veh.z, bh = sample(veh.x, veh.z);
    for (const [ox, oz] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) {
      const h = sample(veh.x + ox, veh.z + oz);
      if (h > bh) { bh = h; bx = veh.x + ox; bz = veh.z + oz; }
    }
    veh.x += (bx - veh.x) * Math.min(1, dt * 2.4);
    veh.z += (bz - veh.z) * Math.min(1, dt * 2.4);
    veh.speed *= 0.9;
  } else if (toastMsg.startsWith("Too deep")) clearSticky();

  const grounds = WHEEL_SPEC.map((w) => sample(wheelWorld(w.lx, w.lz).x, wheelWorld(w.lx, w.lz).z));
  const avg = (grounds[0] + grounds[1] + grounds[2] + grounds[3]) / 4;
  const err = avg - veh.y;
  veh.vy += err * 48 * dt;
  veh.vy *= Math.exp(-6.2 * dt);
  veh.vy = clamp(veh.vy, -12, 10);
  if (!veh.wasAir && err > -0.08 && veh.vy < -3.1) {
    veh.vy = -veh.vy * 0.38;
    vibrate(16);
  }
  veh.wasAir = err < -0.28;
  veh.y += veh.vy * dt;
  if (veh.y < avg - 2) { veh.y = avg; veh.vy = 0; }
  veh._grounds = grounds;

  const spin = veh.speed / 0.42 + slip * 16 * (wantFwd || wantRev ? 1 : 0) * Math.sign(driveAccel || veh.speed || 1);
  veh.wheelRoll += spin * dt;
  if ((wantFwd || wantRev) && Math.abs(veh.speed) < 1.5) veh.wheelRoll += dt * (8 + slip * 20) * (wantRev ? -1 : 1);

  // battery
  const maxK = batteryMax();
  if (save.battery > 0 && screen === "drive") save.battery -= 0.012 * dt;
  if (wantFwd && save.battery > 0) {
    const load = mode.drain * motor.drain * (0.035 + Math.abs(veh.speed) * 0.0014);
    save.battery -= load * dt;
    const meters = Math.abs(veh.speed) * dt;
    if (meters > 0.01) whPerM = whPerM * 0.99 + (load / Math.max(0.5, Math.abs(veh.speed))) * 0.01;
  }
  if (brakeHeld && Math.abs(veh.speed) > 3 && save.battery < maxK) {
    save.battery += 0.28 * Math.min(1, Math.abs(veh.speed) / 28) * dt;
  }
  const cdx = veh.x - LAND.charger.x, cdz = veh.z - LAND.charger.z;
  charging = cdx * cdx + cdz * cdz < 64 && Math.abs(veh.speed) < 1.3 && save.battery < maxK - 0.05;
  if (charging) {
    save.battery = Math.min(maxK, save.battery + maxK * 0.13 * dt);
    toast(`Charging ${Math.round((save.battery / maxK) * 100)}%`, "sticky");
  } else if (toastMsg.startsWith("Charging")) clearSticky();
  if (save.battery < 0) save.battery = 0;
  if (save.battery === 0 && wantFwd) toast("Battery empty — limp home to the charger");
  save.stats.miles += Math.abs(veh.speed) * dt / 1609.344;

  if (surf.loose && Math.abs(veh.speed) > 8) {
    const now = performance.now();
    if (now - rumbleAt > 280) { vibrate(8); rumbleAt = now; }
  }
}

function updateTrailer(dt) {
  if (!trailer.on) {
    trailer.root.visible = false;
    return;
  }
  trailer.root.visible = true;
  const fx = Math.sin(veh.yaw), fz = Math.cos(veh.yaw);
  const hx = veh.x - fx * 3.05;
  const hz = veh.z - fz * 3.05;
  const hy = veh.y + 0.62;
  let rel = wrapAngle(veh.yaw - trailer.yaw);
  trailer.yaw += Math.sin(rel) * clamp(veh.speed, -8, 8) * dt * 0.7;
  rel = wrapAngle(veh.yaw - trailer.yaw);
  if (Math.abs(rel) > 1.35) trailer.yaw = veh.yaw - Math.sign(rel) * 1.35;
  const tx = Math.sin(trailer.yaw), tz = Math.cos(trailer.yaw);
  const axleX = hx - tx * 2.45;
  const axleZ = hz - tz * 2.45;
  const axleY = sample(axleX, axleZ);
  trailer.x = axleX;
  trailer.z = axleZ;
  trailer.root.position.set(axleX, axleY, axleZ);
  trailer.root.rotation.y = trailer.yaw;
  trailer.hitch.rotation.x = clamp(Math.atan2(hy - (axleY + 0.55), 2.45), -0.35, 0.45);
  trailer.spin += veh.speed / 0.32 * dt;
  for (const w of trailer.wheels) w.rotation.x = trailer.spin;
}

function parkAt(x, z, yaw) {
  veh.x = x; veh.z = z; veh.yaw = yaw || 0;
  veh.speed = 0; veh.vLat = 0; veh.yawRate = 0; veh.vy = 0;
  veh.y = sample(x, z);
  veh.pinned = false;
}
function resetTown() {
  cleanupMission();
  parkAt(SPAWN.x, SPAWN.z, SPAWN.yaw);
  go("drive");
  toast("Back on the Red Bluff main street");
}

function cleanupMission() {
  mission.id = null;
  mission.time = 0;
  mission.hold = 0;
  veh.pinned = false;
  veh.massMul = 1;
  if (trailer) trailer.on = false;
  if (ai) ai.root.visible = false;
  for (const box of cargoBoxes) box.visible = false;
  for (const g of gates) g.userData.glow.emissiveIntensity = 0.2;
  if (LAND.startLamps) for (const l of LAND.startLamps) l.material.emissiveIntensity = 0.15;
  guide.on = false;
}
function finishMission(pay, label) {
  save.credits += pay;
  save.stats.missions += 1;
  save.stats.earned += pay;
  popup(`+${pay} cr`);
  toast(label || "Job done");
  blip(880, 0.12);
  vibrate([20, 40, 20]);
  cleanupMission();
  saveGame();
  setObj("Red Bluff", "Paid. Menu has more work.");
}
function startMission(id) {
  cleanupMission();
  mission.id = id;
  mission.time = 0;
  mission.hold = 0;
  if (id === "tow") {
    parkAt(LAND.rampStart.x, LAND.rampStart.z, LAND.rampStart.yaw);
    trailer.on = true;
    trailer.yaw = veh.yaw;
    veh.massMul = 1.45;
    setObj("Boat ramp", "Pull the boat up onto the pad");
  } else if (id === "cargo") {
    parkAt(LAND.cargoFrom.x, LAND.cargoFrom.z, LAND.cargoFrom.yaw);
    veh.massMul = 1.72;
    for (const box of cargoBoxes) box.visible = true;
    setObj("Bed cargo", "Haul the crates to the hardware store");
  } else if (id === "hill") {
    parkAt(LAND.hillStart.x, LAND.hillStart.z, LAND.hillStart.yaw);
    setObj("Cedar climb", "Reach the ridge");
  } else if (id === "trail") {
    const a = LAND.trail[0];
    const sx = a.x + 36;
    const sz = a.z - 22;
    parkAt(sx, sz, Math.atan2(a.x - sx, a.z - sz));
    mission.gate = 0;
    setObj("Red dirt", "Gate 1 of " + LAND.trail.length);
  } else if (id === "drag") {
    parkAt(STRIP_X0, STRIP_Z - 4, Math.PI / 2);
    veh.pinX = STRIP_X0; veh.pinZ = STRIP_Z - 4; veh.pinYaw = Math.PI / 2;
    veh.pinned = true;
    mission.count = 3.4;
    mission.playerDone = false;
    mission.aiDone = false;
    mission.inLane = true;
    ai.x = STRIP_X0;
    ai.z = STRIP_Z + 5;
    ai.speed = 0;
    ai.root.visible = true;
    setObj("Quarter mile", "3", true);
  } else if (id === "town") {
    parkAt(168, 70, Math.PI);
    mission.stop = 0;
    setObj("Town run", LAND.stops[0].name);
  }
  go("drive");
  saveGame();
}
function updateMission(dt) {
  if (!mission.id || screen !== "drive") return;
  mission.time += dt;
  if (mission.id === "tow") {
    guide.on = true; guide.x = LAND.rampTop.x; guide.z = LAND.rampTop.z;
    const dx = trailer.x - LAND.rampTop.x, dz = trailer.z - LAND.rampTop.z;
    if (dx * dx + dz * dz < 12 * 12 && Math.abs(veh.speed) < 2) {
      mission.hold += dt;
      setObj("Boat ramp", `Hold steady · ${Math.round(clamp(mission.hold / 0.85, 0, 1) * 100)}%`);
      if (mission.hold > 0.85) finishMission(400, "Boat's up. Nice and straight.");
    } else {
      mission.hold = 0;
      setObj("Boat ramp", "Pull the boat up onto the pad");
    }
  } else if (mission.id === "cargo") {
    guide.on = true; guide.x = LAND.cargoTo.x; guide.z = LAND.cargoTo.z;
    const dx = veh.x - LAND.cargoTo.x, dz = veh.z - LAND.cargoTo.z;
    if (dx * dx + dz * dz < 9 * 9 && Math.abs(veh.speed) < 1.4) {
      mission.hold += dt;
      setObj("Bed cargo", "Unloading…");
      if (mission.hold > 0.7) finishMission(320, "Hardware signed for the crates.");
    } else mission.hold = 0;
  } else if (mission.id === "hill") {
    guide.on = true; guide.x = LAND.hillTop.x; guide.z = LAND.hillTop.z;
    const dx = veh.x - LAND.hillTop.x, dz = veh.z - LAND.hillTop.z;
    setObj("Cedar climb", `${mission.time.toFixed(1)}s`);
    if (dx * dx + dz * dz < 16 * 16) {
      const bonus = mission.time < 40 ? 150 : 0;
      if (!save.stats.bestHill || mission.time < save.stats.bestHill) save.stats.bestHill = mission.time;
      finishMission(250 + bonus, bonus ? `Ridge in ${mission.time.toFixed(1)}s. Bonus.` : `Ridge in ${mission.time.toFixed(1)}s.`);
    }
  } else if (mission.id === "trail") {
    const g = LAND.trail[mission.gate];
    guide.on = true; guide.x = g.x; guide.z = g.z;
    gates.forEach((gate, i) => {
      gate.userData.glow.emissive.setHex(i < mission.gate ? 0x44cc88 : i === mission.gate ? 0xffb020 : 0x889099);
      gate.userData.glow.emissiveIntensity = i === mission.gate ? 2.2 : 0.25;
    });
    const dx = veh.x - g.x, dz = veh.z - g.z;
    setObj("Red dirt", `Gate ${mission.gate + 1} of ${LAND.trail.length} · ${mission.time.toFixed(1)}s`);
    if (dx * dx + dz * dz < 9 * 9) {
      blip(620, 0.06);
      vibrate(10);
      mission.gate++;
      if (mission.gate >= LAND.trail.length) {
        const bonus = mission.time < 70 ? 120 : 0;
        if (!save.stats.bestTrail || mission.time < save.stats.bestTrail) save.stats.bestTrail = mission.time;
        finishMission(360 + bonus, `Gates clear in ${mission.time.toFixed(1)}s.`);
      }
    }
  } else if (mission.id === "drag") {
    guide.on = true; guide.x = FINISH_X; guide.z = STRIP_Z;
    if (mission.count > 0) {
      mission.count -= dt;
      const n = Math.ceil(mission.count);
      setObj("Quarter mile", mission.count > 0.35 ? String(Math.min(3, n)) : "GO", true);
      const lit = mission.count > 2.3 ? 0 : mission.count > 1.3 ? 1 : mission.count > 0.35 ? 2 : 3;
      LAND.startLamps.forEach((l, i) => {
        const on = i < lit || lit === 3;
        l.material.emissive.set(lit === 3 ? 0x33ff66 : 0xff3030);
        l.material.emissiveIntensity = on ? 2.4 : 0.15;
      });
      if (mission.count <= 0) {
        veh.pinned = false;
        blip(880, 0.1);
        mission.t0 = mission.time;
      }
      return;
    }
    ai.speed = Math.min(46, ai.speed + 7.6 * dt);
    ai.x += ai.speed * dt;
    ai.root.position.set(ai.x, sample(ai.x, ai.z), ai.z);
    ai.root.rotation.y = Math.PI / 2;
    ai.roll += ai.speed / 0.42 * dt;
    for (const w of ai.built.wheels) {
      w.spin.rotation.x = ai.roll;
      w.pivot.rotation.y = 0;
      w.pivot.position.y = 0.42;
    }
    if (veh.x < FINISH_X) mission.inLane = Math.abs(veh.z - (STRIP_Z - 4)) < 20 || Math.abs(veh.z - STRIP_Z) < 16;
    if (!mission.playerDone && veh.x >= FINISH_X && mission.inLane) {
      mission.playerDone = true;
      mission.playerTime = mission.time - mission.t0;
    }
    if (!mission.aiDone && ai.x >= FINISH_X) {
      mission.aiDone = true;
      mission.aiTime = mission.time - mission.t0;
    }
    const show = mission.playerDone ? mission.playerTime : mission.time - mission.t0;
    setObj("Quarter mile", `${show.toFixed(2)}s`, false);
    if (mission.playerDone && mission.aiDone) {
      const win = mission.playerTime <= mission.aiTime;
      if (win) save.stats.dragWins += 1;
      if (!save.stats.bestDrag || mission.playerTime < save.stats.bestDrag) save.stats.bestDrag = mission.playerTime;
      finishMission(win ? 500 : 120, win
        ? `You ${mission.playerTime.toFixed(2)}s · local ${mission.aiTime.toFixed(2)}s`
        : `Local got you ${mission.aiTime.toFixed(2)} to ${mission.playerTime.toFixed(2)}`);
    } else if (mission.playerDone) {
      setObj("Quarter mile", `You ${mission.playerTime.toFixed(2)}s · local still rolling`, false);
    }
  } else if (mission.id === "town") {
    const stop = LAND.stops[mission.stop];
    guide.on = true; guide.x = stop.x; guide.z = stop.z;
    setObj("Town run", `${stop.name} · stop ${mission.stop + 1} of 3`);
    const dx = veh.x - stop.x, dz = veh.z - stop.z;
    if (dx * dx + dz * dz < 8 * 8 && Math.abs(veh.speed) < 1.3) {
      mission.hold += dt;
      if (mission.hold > 0.65) {
        mission.hold = 0;
        mission.stop++;
        blip(540, 0.05);
        if (mission.stop >= LAND.stops.length) finishMission(220, "Red Bluff's squared away.");
      }
    } else mission.hold = 0;
  }
}

function updateTruckVisual() {
  const clear = RIDES[veh.ride].clear;
  const sag = (veh.massMul - 1) * 0.08;
  truck.root.position.set(veh.x, veh.y, veh.z);
  truck.root.rotation.set(0, veh.yaw, 0);
  truck.body.position.y = Math.max(0, clear - sag);
  const g = veh._grounds || [veh.y, veh.y, veh.y, veh.y];
  const frontH = (g[0] + g[1]) / 2;
  const rearH = (g[2] + g[3]) / 2;
  const leftH = (g[0] + g[2]) / 2;
  const rightH = (g[1] + g[3]) / 2;
  const pitch = clamp((rearH - frontH) / 3.5, -0.18, 0.18);
  const roll = clamp((leftH - rightH) / 2.1, -0.2, 0.2) - clamp(veh.steer * veh.speed * 0.004, -0.1, 0.1);
  truck.body.rotation.x += (pitch - truck.body.rotation.x) * 0.2;
  truck.body.rotation.z += (roll - truck.body.rotation.z) * 0.2;
  const R = 0.42;
  for (const w of truck.wheels) {
    const p = wheelWorld(w.lx, w.lz);
    const ground = sample(p.x, p.z);
    const desired = R + (ground - veh.y);
    w.pivot.position.y = clamp(desired, R - 0.04, R + clear + 0.12);
    w.pivot.rotation.y = w.front ? veh.frontAngle : veh.rearAngle;
    w.spin.rotation.x = veh.wheelRoll;
  }
  const night = clamp(-alt, 0, 1);
  const lamps = lightsOn();
  truck.headMat.emissiveIntensity = lamps ? 2.4 : 0.15;
  truck.barMat.emissiveIntensity = lamps ? 2.6 : 0.45;
  truck.tailMat.emissiveIntensity = veh.braking ? 3.2 : lamps ? 1.3 : 0.25;
  const q = save.settings.quality;
  for (const s of spots) {
    const on = q !== "low" && lamps;
    s.visible = on;
    s.intensity = on ? 80 : 0;
  }
  if (barLight) {
    barLight.intensity = q !== "low" && lamps && night > 0.25 ? 8 : 0;
    barLight.color.copy(truck.barMat.color);
  }
  blob.position.set(veh.x, sample(veh.x, veh.z) + 0.22, veh.z);
  blob.visible = q !== "high";
}

function lightsOn() {
  if (lampMode === "on") return true;
  if (lampMode === "off") return false;
  return alt < 0.2;
}

function updateSky(dt) {
  if (save.settings.timeCycle && (screen === "drive" || screen === "title" || screen === "garage")) {
    save.timeOfDay = (save.timeOfDay + dt / 200) % 1;
  }
  const t = save.timeOfDay;
  alt = Math.sin((t - 0.25) * Math.PI * 2);
  const day = clamp(alt, 0, 1);
  const night = clamp(-alt, 0, 1);
  const warm = clamp((0.5 - alt) / 0.5, 0, 1) * (1 - night);
  skyTop.set("#6e9ec4").lerp(new THREE.Color("#c46a3a"), warm).lerp(new THREE.Color("#070b14"), night);
  skyHor.set("#d5e3ec").lerp(new THREE.Color("#f0b07a"), warm * 0.85).lerp(new THREE.Color("#1a2230"), night);
  const pos = skyGeo.attributes.position;
  const col = skyGeo.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const ny = pos.getY(i) / 740;
    const k = clamp((ny + 0.02) / 0.72, 0, 1);
    col.setXYZ(i, lerp(skyHor.r, skyTop.r, k), lerp(skyHor.g, skyTop.g, k), lerp(skyHor.b, skyTop.b, k));
  }
  col.needsUpdate = true;
  scene.fog.color.copy(skyHor);
  hemi.color.copy(skyTop);
  hemi.groundColor.set("#6a4a32").lerp(new THREE.Color("#14110e"), night);
  sun.color.set("#fff2dc").lerp(new THREE.Color("#ffb27a"), warm);
  sun.intensity = 1.8 + day * 2.2;
  hemi.intensity = 0.85 + day * 0.9;
  ambient.intensity = 0.42 + day * 0.18;
  const az = t * Math.PI * 2;
  sunDir.set(Math.cos(az), Math.max(0.18, alt), Math.sin(az)).normalize();
  sun.position.set(veh.x + sunDir.x * 90, veh.y + sunDir.y * 90, veh.z + sunDir.z * 90);
  sun.target.position.set(veh.x, veh.y, veh.z);
  fill.intensity = 1.15 + night * 0.15;
  fill.position.set(veh.x - sunDir.x * 60, veh.y + 24, veh.z - sunDir.z * 60);
  if (fill.target) fill.target.position.set(veh.x, veh.y, veh.z);
  sunDisc.visible = alt > -0.02;
  moonDisc.visible = alt < 0.12;
  if (waterMat) {
    waterMat.uniforms.uTime.value += dt;
    waterMat.uniforms.uDeep.value.set("#0d3a44").lerp(new THREE.Color("#071820"), night);
    waterMat.uniforms.uShallow.value.set("#3e98a0").lerp(new THREE.Color("#163843"), night);
  }
  if (cloudMat) cloudMat.color.set("#f4f7f8").lerp(new THREE.Color("#2a3340"), night);
  if (LAND.windowMat) LAND.windowMat.emissiveIntensity = night > 0.35 ? 1.5 : 0.05;
  for (const c of clouds) {
    c.position.x += dt * 2.4;
    if (c.position.x > HALF) c.position.x = -HALF;
  }
  for (let i = 0; i < boats.length; i++) {
    boats[i].position.y = 0.2 + Math.sin(performance.now() * 0.001 + i) * 0.08;
    boats[i].rotation.z = Math.sin(performance.now() * 0.0008 + i) * 0.04;
  }
}

function updateCamera(dt) {
  const fx = Math.sin(veh.yaw), fz = Math.cos(veh.yaw);
  const rx = Math.cos(veh.yaw), rz = -Math.sin(veh.yaw);
  let fov = 62;
  const browsing = screen === "title" || screen === "garage" || screen === "missions" || screen === "settings";
  if (browsing) {
    orbit += dt * (screen === "garage" ? 0.16 : 0.26);
    const rad = screen === "garage" ? 7.4 : 8.8;
    camTarget.set(veh.x + Math.sin(orbit) * rad, veh.y + 2.85, veh.z + Math.cos(orbit) * rad * 0.9);
    lookT.set(veh.x, veh.y + 1.2, veh.z);
    fov = 50;
  } else if (camMode === "cockpit") {
    const cy = veh.y + 1.58 + RIDES[veh.ride].clear * 0.25;
    camTarget.set(veh.x + fx * 0.95, cy, veh.z + fz * 0.95);
    lookT.set(camTarget.x + fx * 14, cy - 0.38, camTarget.z + fz * 14);
    fov = 74;
  } else if (camMode === "cine") {
    const dist = 11.5 + Math.min(2, Math.abs(veh.speed) * 0.04);
    camTarget.set(veh.x - fx * dist + rx * 2.6, veh.y + 4.3, veh.z - fz * dist + rz * 2.6);
    lookT.set(veh.x + fx * 7, veh.y + 1.25, veh.z + fz * 7);
    fov = 50;
  } else {
    const extra = trailer && trailer.on ? 4.6 : 0;
    const dist = 6.2 + extra + Math.min(2.2, Math.abs(veh.speed) * 0.045);
    camTarget.set(
      veh.x - fx * dist + rx * veh.steer * 0.4,
      veh.y + 2.35 + (trailer && trailer.on ? 0.85 : 0) + RIDES[veh.ride].clear,
      veh.z - fz * dist + rz * veh.steer * 0.4
    );
    const gy = sample(camTarget.x, camTarget.z);
    if (camTarget.y < gy + 1.05) camTarget.y = gy + 1.05;
    lookT.set(veh.x + fx * 3.5, veh.y + 1.1, veh.z + fz * 3.5);
    fov = 64;
  }
  const k = camSnap ? 1 : 1 - Math.exp(-dt * (browsing ? 2.4 : camMode === "cine" ? 1.25 : camMode === "cockpit" ? 8 : 3.6));
  camPos.lerp(camTarget, k);
  lookPos.lerp(lookT, k);
  camera.position.copy(camPos);
  camera.lookAt(lookPos);
  if (Math.abs(camera.fov - fov) > 0.2) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camSnap = false;
  sky.position.copy(camera.position);
  _v.copy(sunDir).multiplyScalar(500);
  sunDisc.position.copy(camera.position).add(_v);
  sunDisc.lookAt(camera.position);
  _v.copy(sunDir).multiplyScalar(-500);
  moonDisc.position.copy(camera.position).add(_v);
  moonDisc.lookAt(camera.position);
}
const camTarget = new THREE.Vector3();
const lookT = new THREE.Vector3();

function updateParticles(dt) {
  emitAcc += dt;
  if (screen === "drive" && emitAcc > 0.045) {
    emitAcc = 0;
    if ((veh.loose || veh.slip > 0.2) && Math.abs(veh.speed) > 2) {
      for (const w of truck.wheels) {
        if (w.front) continue;
        const p = wheelWorld(w.lx, w.lz);
        emitPuff(dust, p.x, sample(p.x, p.z) + 0.3, p.z, veh.loose ? 0x8a4a28 : 0x9a9a90);
      }
    }
    if (veh.depth > 0.08 && Math.abs(veh.speed) > 1.4) {
      emitPuff(splash, veh.x, WATER_Y + 0.2, veh.z, 0xd5f2f4);
    }
  }
  for (const list of [dust, splash]) {
    for (const p of list) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y += p.vy * dt;
      p.vy -= dt * 2.2;
      p.m.position.set(p.x, p.y, p.z);
      p.m.lookAt(camera.position);
      p.m.material.opacity = Math.max(0, p.life * 1.3);
      p.m.scale.setScalar(0.6 + (0.5 - p.life));
      if (p.life <= 0) p.m.visible = false;
    }
  }
}

function updateGuide() {
  if (mission.id || screen !== "drive") return;
  if (save.battery / batteryMax() < 0.18) {
    guide.on = true;
    guide.x = LAND.charger.x;
    guide.z = LAND.charger.z;
    setObj("Low battery", "Red Bluff charger is marked");
  } else if (objTitle.textContent === "Low battery") {
    guide.on = false;
    setObj("Red Bluff", "Explore, or open Menu for work");
  } else {
    guide.on = false;
  }
}

function updateHUD() {
  const mph = Math.abs(veh.speed) * 2.23694;
  const spd = String(Math.round(mph));
  setText($("speed"), spd);
  setText($("cluster-speed"), spd);
  const maxK = batteryMax();
  const pct = Math.round((save.battery / maxK) * 100);
  setText($("hud-bat"), pct + "%");
  setText($("cluster-bat"), pct + "%");
  setText($("cluster-mode"), MODES[veh.mode].label.toUpperCase());
  const range = whPerM > 0.0001 ? save.battery / whPerM / 1609 : 0;
  setText($("hud-range"), range > 0.2 ? `~${range.toFixed(0)} mi` : "— mi");
  setText($("hud-credits"), `${save.credits} cr`);
  $("battery-fill").style.width = pct + "%";
  $("battery").classList.toggle("low", pct < 18);
  $("battery").classList.toggle("mid", pct >= 18 && pct < 40);
  $("battery").classList.toggle("charge", charging);
  setText($("hud-gear"), veh.speed < -0.4 ? "R" : "F");
  setText($("btn-mode").querySelector("strong"), MODES[veh.mode].label);
  setText($("btn-ride").querySelector("strong"), RIDES[veh.ride].label);
  setText($("btn-cam").querySelector("strong"), CAM_LABEL[camMode]);
  setText($("btn-crab").querySelector("strong"), veh.crab ? "On" : "Off");
  $("btn-crab").classList.toggle("on", veh.crab);
  $("crab-flag").hidden = !veh.crab;
  setText($("btn-lights").querySelector("strong"), lampMode === "auto" ? "Auto" : lampMode === "on" ? "On" : "Off");
  document.body.dataset.cam = camMode;
  if (guide.on && screen === "drive") {
    arrowWrap.hidden = false;
    const dx = guide.x - veh.x, dz = guide.z - veh.z;
    const ang = Math.atan2(dx, dz) - veh.yaw;
    arrowEl.style.transform = `rotate(${ang}rad)`;
    setText(arrowDist, `${Math.round(Math.hypot(dx, dz))} m`);
  } else arrowWrap.hidden = true;
  if (beacon) {
    beacon.visible = guide.on && screen === "drive";
    if (beacon.visible) {
      beacon.position.set(guide.x, sample(guide.x, guide.z) + 8, guide.z);
      beacon.material.opacity = 0.22 + Math.sin(performance.now() * 0.005) * 0.1;
    }
  }
  if (toastMode === "temp" && performance.now() > toastUntil) toastEl.classList.remove("show");
}

function updateAudio() {
  if (!audio) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime;
  const vol = save.settings.sound && screen === "drive" ? 1 : 0;
  const freq = 48 + Math.abs(veh.speed) * 3.2 + (veh.throttle ? 58 : 0) + veh.slip * 36;
  audio.osc.frequency.setTargetAtTime(Math.max(30, freq), t, 0.05);
  audio.og.gain.setTargetAtTime(vol * (0.012 + (veh.throttle ? 0.05 : 0.008) + Math.min(0.03, Math.abs(veh.speed) * 0.0008)), t, 0.06);
  audio.filt.frequency.setTargetAtTime(200 + (veh.throttle ? 780 : 90) + Math.abs(veh.speed) * 7, t, 0.05);
  audio.osc2.frequency.setTargetAtTime(freq * 2, t, 0.05);
  audio.og2.gain.setTargetAtTime(vol * (veh.throttle ? 0.02 : 0.005), t, 0.06);
  const tire = vol * Math.min(0.09, Math.abs(veh.speed) * (veh.loose ? 0.0024 : 0.0004) * (1 + veh.slip));
  audio.ng.gain.setTargetAtTime(tire, t, 0.08);
  audio.nf.frequency.setTargetAtTime(veh.loose ? 680 : 1500, t, 0.1);
  const spl = vol * (veh.depth > 0.08 ? Math.min(0.1, Math.abs(veh.speed) * 0.0035) : 0);
  audio.sg.gain.setTargetAtTime(spl, t, 0.08);
}
function ensureAudio() {
  if (audio || audioFailed) {
    if (audio && audio.ctx.state === "suspended") audio.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    const og = ctx.createGain();
    og.gain.value = 0;
    osc.connect(filt); filt.connect(og); og.connect(master); osc.start();
    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    const og2 = ctx.createGain();
    og2.gain.value = 0;
    osc2.connect(og2); og2.connect(master); osc2.start();
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = "bandpass";
    nf.Q.value = 0.7;
    const ng = ctx.createGain();
    ng.gain.value = 0;
    noise.connect(nf); nf.connect(ng); ng.connect(master);
    const sf = ctx.createBiquadFilter();
    sf.type = "lowpass";
    sf.frequency.value = 420;
    const sg = ctx.createGain();
    sg.gain.value = 0;
    noise.connect(sf); sf.connect(sg); sg.connect(master);
    noise.start();
    audio = { ctx, master, osc, filt, og, osc2, og2, nf, ng, sg };
    if (ctx.state === "suspended") ctx.resume();
  } catch (e) {
    audioFailed = true;
  }
}

function applyWrap(id) {
  const m = truck.bodyMat;
  m.map = null;
  m.roughnessMap = null;
  if (id === "steel") {
    m.color.set("#e7ebef"); m.metalness = 0.42; m.roughness = 0.34; m.roughnessMap = brushMap; m.envMapIntensity = 0.55;
  } else if (id === "black") {
    m.color.set("#17191c"); m.metalness = 0.5; m.roughness = 0.78; m.envMapIntensity = 0.35;
  } else if (id === "camo") {
    m.color.set("#ffffff"); m.map = camoMap; m.metalness = 0.12; m.roughness = 0.88; m.envMapIntensity = 0.2;
  } else {
    m.color.set("#8a4a2c"); m.metalness = 0.22; m.roughness = 0.84; m.roughnessMap = brushMap; m.envMapIntensity = 0.25;
  }
  m.needsUpdate = true;
}
function applyLightbar() {
  const hex = item("lightbar", save.equipped.lightbar).color;
  truck.barMat.color.set(hex);
  truck.barMat.emissive.set(hex);
}
function applyUpgrades() {
  applyWrap(save.equipped.wrap);
  applyLightbar();
  if (save.battery > batteryMax()) save.battery = batteryMax();
}
function buyOrEquip(cat, id) {
  const u = item(cat, id);
  const owned = save.owned[cat].includes(id);
  if (!owned) {
    if (save.credits < u.price) { toast("Not enough credits"); return; }
    save.credits -= u.price;
    save.owned[cat].push(id);
  }
  save.equipped[cat] = id;
  applyUpgrades();
  saveGame();
  renderGarage();
  toast(owned ? "Equipped" : "Bought and equipped");
}

function applyQuality() {
  const q = save.settings.quality;
  const cap = q === "high" ? 2 : q === "med" ? 1.5 : 1;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  scene.fog.near = q === "low" ? 50 : 70;
  scene.fog.far = q === "high" ? 560 : q === "med" ? 400 : 300;
  renderer.shadowMap.enabled = q === "high";
  sun.castShadow = q === "high";
  truck.root.traverse((o) => { if (o.isMesh && o.userData.shadow) o.castShadow = q === "high"; });
  blob.visible = q !== "high";
}

function bindPedal(el, set) {
  const down = (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    set(true);
    el.classList.add("hot");
    ensureAudio();
  };
  const up = (e) => {
    set(false);
    el.classList.remove("hot");
  };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("lostpointercapture", up);
}
function bindUI() {
  $("btn-drive").addEventListener("click", () => { ensureAudio(); go("drive"); });
  $("btn-garage").addEventListener("click", () => go("garage", "title"));
  $("btn-missions").addEventListener("click", () => go("missions", "title"));
  $("btn-settings").addEventListener("click", () => go("settings", "title"));
  $("btn-menu").addEventListener("click", () => go("pause", "drive"));
  $("btn-resume").addEventListener("click", () => go("drive"));
  $("btn-open-missions").addEventListener("click", () => go("missions", "pause"));
  $("btn-open-garage").addEventListener("click", () => go("garage", "pause"));
  $("btn-open-settings").addEventListener("click", () => go("settings", "pause"));
  $("btn-retry").addEventListener("click", () => { if (mission.id) startMission(mission.id); });
  $("btn-abandon").addEventListener("click", () => { abandon(); go("drive"); });
  $("btn-reset-town").addEventListener("click", () => resetTown());
  $("btn-title").addEventListener("click", () => go("title"));
  $("missions-back").addEventListener("click", () => go(backTo === "pause" ? "pause" : backTo));
  $("garage-back").addEventListener("click", () => go(backTo === "pause" ? "pause" : "title"));
  $("settings-back").addEventListener("click", () => { saveGame(); go(backTo === "pause" ? "pause" : "title"); });
  $("garage-body").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const [cat, id] = b.dataset.act.split(":");
    buyOrEquip(cat, id);
  });
  $("btn-cam").addEventListener("click", () => cycleCam());
  $("btn-mode").addEventListener("click", () => cycleMode());
  $("btn-ride").addEventListener("click", () => cycleRide());
  $("btn-crab").addEventListener("click", () => { veh.crab = !veh.crab; toast(veh.crab ? "Crab walk" : "Crab walk off"); });
  $("btn-lights").addEventListener("click", () => {
    lampMode = lampMode === "auto" ? "on" : lampMode === "on" ? "off" : "auto";
    toast(lampMode === "auto" ? "Lamps auto" : lampMode === "on" ? "Lamps on" : "Lamps off");
  });
  bindPedal($("pedal-gas"), (v) => { gasOn = v; });
  bindPedal($("pedal-brake"), (v) => { brakeOn = v; });
  const zone = $("steer-zone");
  const steerFromX = (clientX) => {
    const wheel = $("wheel").getBoundingClientRect();
    const center = wheel.left + wheel.width / 2;
    return clamp((center - clientX) / 70, -1, 1);
  };
  zone.addEventListener("pointerdown", (e) => {
    steerPointer = e.pointerId;
    touching = true;
    touchSteer = steerFromX(e.clientX);
    zone.setPointerCapture(e.pointerId);
    ensureAudio();
  });
  zone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== steerPointer) return;
    touchSteer = steerFromX(e.clientX);
  });
  const endSteer = (e) => {
    if (e.pointerId !== steerPointer) return;
    steerPointer = null;
    touching = false;
    touchSteer = 0;
  };
  zone.addEventListener("pointerup", endSteer);
  zone.addEventListener("pointercancel", endSteer);
  window.addEventListener("keydown", (e) => {
    held[e.code] = true;
    if (screen === "drive" && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    ensureAudio();
    if (e.code === "KeyC") cycleCam();
    if (e.code === "KeyM") cycleMode();
    if (e.code === "KeyR") cycleRide();
    if (e.code === "KeyX") { veh.crab = !veh.crab; toast(veh.crab ? "Crab walk" : "Crab walk off"); }
    if (e.code === "KeyL") { lampMode = lampMode === "auto" ? "on" : lampMode === "on" ? "off" : "auto"; }
    if (e.code === "Escape") {
      if (screen === "drive") go("pause", "drive");
      else if (screen !== "title") go(screen === "pause" ? "drive" : backTo);
    }
  });
  window.addEventListener("keyup", (e) => { held[e.code] = false; });
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applyQuality();
  });
  document.addEventListener("touchmove", (e) => {
    if (e.target.closest(".panel")) return;
    e.preventDefault();
  }, { passive: false });
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(); });
  window.addEventListener("pagehide", () => saveGame());
}
function cycleCam() {
  camMode = CAM_ORDER[(CAM_ORDER.indexOf(camMode) + 1) % CAM_ORDER.length];
  camSnap = true;
}
function cycleMode() {
  veh.mode = MODE_ORDER[(MODE_ORDER.indexOf(veh.mode) + 1) % MODE_ORDER.length];
  save.mode = veh.mode;
  toast("Drive mode: " + MODES[veh.mode].label);
}
function cycleRide() {
  veh.ride = RIDE_ORDER[(RIDE_ORDER.indexOf(veh.ride) + 1) % RIDE_ORDER.length];
  save.ride = veh.ride;
  toast("Ride height: " + (veh.ride === "lift" ? "Off-road" : RIDES[veh.ride].label));
}
function abandon() {
  cleanupMission();
  toast("Mission left on the table");
  setObj("Red Bluff", "Explore, or open Menu for work");
}

let sky;
function boot() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd5e3ec, 60, 300);
  camera = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.12, 800);
  hemi = new THREE.HemisphereLight(0xd5e7f2, 0x6a4a32, 1);
  ambient = new THREE.AmbientLight(0xffffff, 0.3);
  sun = new THREE.DirectionalLight(0xfff2dc, 3);
  sun.target = new THREE.Object3D();
  scene.add(sun.target);
  const sc = sun.shadow.camera;
  sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 2; sc.far = 180;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  fill = new THREE.DirectionalLight(0xd5e2ea, 1.1);
  fill.position.set(-40, 30, -20);
  fill.target = new THREE.Object3D();
  scene.add(fill.target);
  scene.add(hemi, ambient, sun, fill);

  brushMap = makeBrush();
  camoMap = makeCamo();
  envMap = makeEnv();
  scene.environment = envMap;
  if ("environmentIntensity" in scene) scene.environmentIntensity = 0.7;

  buildTerrain();
  paintTerrain();

  skyGeo = new THREE.SphereGeometry(740, 18, 12);
  const skyColors = new Float32Array(skyGeo.attributes.position.count * 3);
  skyGeo.setAttribute("color", new THREE.BufferAttribute(skyColors, 3));
  sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -2;
  sky.frustumCulled = false;
  scene.add(sky);
  sunDisc = new THREE.Mesh(new THREE.CircleGeometry(16, 18), new THREE.MeshBasicMaterial({ color: 0xffe1b0, fog: false, depthWrite: false }));
  sunDisc.renderOrder = -1;
  moonDisc = new THREE.Mesh(new THREE.CircleGeometry(8, 16), new THREE.MeshBasicMaterial({ color: 0xdfe7ef, fog: false, depthWrite: false }));
  moonDisc.renderOrder = -1;
  scene.add(sunDisc, moonDisc);

  cloudMat = new THREE.MeshLambertMaterial({ color: 0xf4f7f8 });
  const puff = new THREE.SphereGeometry(7, 6, 5);
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Mesh(puff, cloudMat);
      m.scale.set(1.7, 0.55, 1);
      m.position.set(k * 9, (k % 2) * 1.5, (k - 1) * 3);
      g.add(m);
    }
    g.position.set(-300 + i * 140, 78 + (i % 3) * 10, -120 + (i % 2) * 180);
    scene.add(g);
    clouds.push(g);
  }

  const waterGeo = new THREE.PlaneGeometry(430, 340, 36, 28);
  waterGeo.rotateX(-Math.PI / 2);
  waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color("#3e98a0") },
      uDeep: { value: new THREE.Color("#0d3a44") },
    },
    vertexShader: `
      uniform float uTime;
      varying float vW;
      void main() {
        vec3 p = position;
        vW = sin(p.x * 0.08 + uTime * 1.3) * 0.5 + cos(p.z * 0.06 + uTime * 0.9) * 0.5;
        p.y += vW * 0.16;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      varying float vW;
      void main() {
        float f = clamp(vW * 0.5 + 0.55, 0.0, 1.0);
        gl_FragColor = vec4(mix(uDeep, uShallow, f), 0.74);
      }
    `,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(LAKE.x, WATER_Y, LAKE.z);
  water.renderOrder = 2;
  scene.add(water);

  scatter();
  buildTown();
  buildCourse();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe7ebef, metalness: 0.42, roughness: 0.34, roughnessMap: brushMap, envMapIntensity: 0.55 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x10161c, metalness: 0.15, roughness: 0.08, transparent: true, opacity: 0.72, envMapIntensity: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const under = new THREE.MeshStandardMaterial({ color: 0x1c1e20, metalness: 0.4, roughness: 0.8 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x2a2e32, metalness: 0.6, roughness: 0.5 });
  const head = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, emissive: 0xf4f7ff, emissiveIntensity: 0.2 });
  const tail = new THREE.MeshStandardMaterial({ color: 0x3a0004, emissive: 0xff2233, emissiveIntensity: 0.4 });
  const bar = new THREE.MeshStandardMaterial({ color: 0xe8f1ff, emissive: 0xe8f1ff, emissiveIntensity: 0.5 });
  const plateMat = new THREE.MeshStandardMaterial({ map: makePlate(), roughness: 0.6, metalness: 0.1 });
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 14);
  const rimGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.34, 10);
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb7bcc2, metalness: 0.85, roughness: 0.35 });
  const opts = { glass, under, trim, head, tail, bar, plate: plateMat, tireGeo, rimGeo, tireMat, rimMat };
  truck = buildTruck(bodyMat, opts);
  scene.add(truck.root);
  const aiMat = bodyMat.clone();
  aiMat.color.set("#3a2a28");
  aiMat.metalness = 0.4;
  aiMat.roughness = 0.7;
  aiMat.roughnessMap = null;
  const aiBuilt = buildTruck(aiMat, { ...opts, head: head.clone(), tail: tail.clone(), bar: bar.clone() });
  aiBuilt.root.visible = false;
  scene.add(aiBuilt.root);
  ai = { root: aiBuilt.root, built: aiBuilt, x: 0, z: 0, speed: 0, roll: 0 };

  for (const spec of [
    [0, 1.55, -1.7, 0.7],
    [-0.32, 1.42, -2.15, 0.55],
    [0.34, 1.4, -2.25, 0.5],
  ]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(spec[3], spec[3] * 0.8, spec[3]), new THREE.MeshLambertMaterial({ color: 0x8a5a32 }));
    box.position.set(spec[0], spec[1], spec[2]);
    box.visible = false;
    truck.body.add(box);
    cargoBoxes.push(box);
  }

  buildTrailer();
  buildParticles();

  const blobCanvas = document.createElement("canvas");
  blobCanvas.width = blobCanvas.height = 64;
  const bg = blobCanvas.getContext("2d");
  const grd = bg.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, "rgba(0,0,0,0.5)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  bg.fillStyle = grd;
  bg.fillRect(0, 0, 64, 64);
  const blobTex = new THREE.CanvasTexture(blobCanvas);
  blob = new THREE.Mesh(new THREE.CircleGeometry(2.4, 16), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.renderOrder = 1;
  scene.add(blob);

  for (const side of [-0.55, 0.55]) {
    const spot = new THREE.SpotLight(0xfff2dd, 0, 34, Math.PI / 7, 0.45, 1.2);
    const target = new THREE.Object3D();
    target.position.set(side, 0.35, 14);
    spot.position.set(side, 0.9, 2.5);
    spot.target = target;
    truck.root.add(spot, target);
    spots.push(spot);
  }
  barLight = new THREE.PointLight(0xfff2dd, 0, 12, 2);
  barLight.position.set(0, 2.0, -0.2);
  truck.body.add(barLight);

  const crabWasOn = save.crab === true;
  save.crab = false;
  veh.crab = false;
  if (save.pos && Number.isFinite(save.pos.x)) {
    parkAt(save.pos.x, save.pos.z, save.pos.yaw || 0);
    if (WATER_Y - sample(veh.x, veh.z) > 1.1) parkAt(SPAWN.x, SPAWN.z, SPAWN.yaw);
  } else parkAt(SPAWN.x, SPAWN.z, SPAWN.yaw);
  save.battery = clamp(save.battery, 0, batteryMax());
  applyUpgrades();
  applyQuality();
  bindUI();
  renderTitle();
  setObj("Red Bluff", "Explore, or open Menu for work");
  if (crabWasOn) saveGame();
  if (save.settings.tilt) {
    window.addEventListener("deviceorientation", onOrient);
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  $("loading").hidden = true;
  ready = true;
  window.__sim = {
    get ready() { return ready; },
    get x() { return veh.x; },
    get z() { return veh.z; },
    get y() { return veh.y; },
    get speed() { return veh.speed; },
    get yaw() { return veh.yaw; },
    get steer() { return veh.steer; },
    get front() { return veh.frontAngle; },
    get rear() { return veh.rearAngle; },
    get crab() { return veh.crab; },
    get mph() { return Math.abs(veh.speed) * 2.2369362920544; },
    get screen() { return screen; },
    get mission() { return mission.id; },
    get credits() { return save.credits; },
    get battery() { return save.battery; },
    get settings() { return save.settings; },
    get miles() { return save.stats.miles; },
    sample,
    save: saveGame,
  };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    updateSky(dt);
    if (screen === "drive") step(dt);
    updateTrailer(dt);
    updateMission(dt);
    if (screen === "drive") updateGuide();
    updateTruckVisual();
    updateParticles(dt);
    updateCamera(dt);
    updateHUD();
    updateAudio();
    const wheel = $("wheel");
    wheel.style.transform = `rotate(${-veh.steer * 70}deg)`;
    if (screen === "drive" && now - lastSave > 8000) {
      lastSave = now;
      saveGame();
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

try {
  boot();
} catch (err) {
  showErr(err && err.stack ? err.stack : err);
}
