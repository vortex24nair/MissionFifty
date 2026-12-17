// Clickable globes painted in coloured pencil from the recovered world_map.py grids.
import * as THREE from "three";
import { createSketch } from "./sketch3d.js";
import { loadData, NX, NY, SC_EXTRA, SC_WIN, SC_LABEL, TECH, TECH_LABEL, TECH_RGB, extraVal, zeroVal, cellOf } from "./data.js";

const TW = 2048, TH = 1024, PAPER = [247, 243, 234];
const RAMP = [[0, [250, 236, 170]], [0.3, [240, 190, 90]], [0.6, [224, 122, 46]], [0.85, [170, 70, 30]], [1, [100, 40, 20]]];
const VMAX = 25;
const ZRAMP = [[0, [198, 222, 238]], [0.5, [106, 160, 210]], [1, [32, 78, 148]]];
export const ZERO_RGB = [60, 125, 191], NONE_RGB = [150, 148, 142];

function ramp(stops, t) {
  t = Math.max(0, Math.min(1, t));
  for (let k = 1; k < stops.length; k++) if (t <= stops[k][0]) {
    const [t0, a] = stops[k - 1], [t1, b] = stops[k], u = (t - t0) / (t1 - t0);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }
  return stops[stops.length - 1][1];
}
export const extraRGB = (v) => ramp(RAMP, Math.pow(v / VMAX, 0.6));
export const rampCSS = (which) => `linear-gradient(90deg, ${(which === "zero" ? ZRAMP : RAMP).map(([t, c]) => `rgb(${c.map(Math.round)}) ${t * 100}%`).join(",")})`;

// ---------- one-time texture helpers ----------
let shared = null;
function sharedFields(topo) {
  if (shared) return shared;
  const cell = new Int32Array(TW * TH), grain = new Float32Array(TW * TH), stroke = new Float32Array(TW * TH), wave = new Float32Array(TW * TH);
  const G = 64, lo = new Float32Array((G + 1) * (G / 2 + 1)).map(() => Math.random());
  const vn = (x, y) => { const gx = (x / TW) * G, gy = (y / TH) * (G / 2), i = gx | 0, j = gy | 0, fx = gx - i, fy = gy - j, w = G + 1;
    const a = lo[j * w + i], b = lo[j * w + i + 1], c = lo[(j + 1) * w + i], d = lo[(j + 1) * w + i + 1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  for (let y = 0; y < TH; y++) {
    const lat = 90 - ((y + 0.5) / TH) * 180;
    for (let x = 0; x < TW; x++) {
      const k = y * TW + x, lon = ((x + 0.5) / TW) * 360 - 180, n = vn(x, y);
      cell[k] = cellOf(lon, lat);
      grain[k] = Math.random();
      stroke[k] = 0.5 + 0.5 * Math.sin((x * 0.72 + y * 0.69) * 1.05 + n * 9);
      wave[k] = 0.5 + 0.5 * Math.sin(y * 0.55 + Math.sin(x * 0.02) * 3 + n * 6);
    }
  }
  // land mask (to draw unmapped land, e.g. Antarctica, as hatched paper)
  const mc = document.createElement("canvas"); mc.width = TW; mc.height = TH;
  const mx = mc.getContext("2d", { willReadFrequently: true });
  const proj = d3.geoEquirectangular().scale(TW / (2 * Math.PI)).translate([TW / 2, TH / 2]);
  const path = d3.geoPath(proj, mx);
  const land = topojson.feature(topo, topo.objects.land || topo.objects.countries);
  mx.fillStyle = "#fff"; mx.beginPath(); path(land); mx.fill();
  const md = mx.getImageData(0, 0, TW, TH).data, landMask = new Uint8Array(TW * TH);
  for (let i = 0; i < landMask.length; i++) landMask[i] = md[i * 4] > 127 ? 1 : 0;
  shared = { cell, grain, stroke, wave, landMask, proj,
    coast: topojson.mesh(topo, topo.objects.countries, (a, b) => a === b),
    borders: topojson.mesh(topo, topo.objects.countries, (a, b) => a !== b),
    countries: topojson.feature(topo, topo.objects.countries).features };
  return shared;
}

function paintBase(F, colorOf) {
  const c = document.createElement("canvas"); c.width = TW; c.height = TH;
  const x = c.getContext("2d"), img = x.createImageData(TW, TH), o = img.data;
  for (let k = 0; k < TW * TH; k++) {
    const ci = F.cell[k], col = ci >= 0 ? colorOf(ci) : null;
    let r = PAPER[0], g = PAPER[1], b = PAPER[2];
    const gr = F.grain[k], st = F.stroke[k];
    if (col) {
      const [cr, cg, cb, cov = 1, cross = 0] = col;
      let a = cov * (0.6 + 0.27 * st + 0.13 * gr);
      if (cross) a *= ((k % TW) + ((k / TW) | 0)) % 7 < 2 || ((k % TW) - ((k / TW) | 0) + 7000) % 7 < 2 ? 1 : 0.25;
      r = r * (1 - a) + cr * a; g = g * (1 - a) + cg * a; b = b * (1 - a) + cb * a;
    } else if (F.landMask[k]) {
      const a = (((k % TW) + ((k / TW) | 0)) % 9 < 2 ? 0.28 : 0.04) * (0.6 + 0.4 * gr);
      r = r * (1 - a) + 110 * a; g = g * (1 - a) + 108 * a; b = b * (1 - a) + 102 * a;
    } else {
      const a = 0.08 + 0.1 * F.wave[k] * (0.5 + 0.5 * gr);
      r = r * (1 - a) + 120 * a; g = g * (1 - a) + 170 * a; b = b * (1 - a) + 205 * a;
    }
    const t = 0.965 + 0.035 * gr;
    o[k * 4] = r * t; o[k * 4 + 1] = g * t; o[k * 4 + 2] = b * t; o[k * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const path = d3.geoPath(F.proj, x);
  x.lineJoin = "round";
  x.strokeStyle = "rgba(60,58,54,.18)"; x.lineWidth = 0.8; x.setLineDash([4, 6]);
  x.beginPath(); path(d3.geoGraticule().step([30, 30])()); x.stroke(); x.setLineDash([]);
  x.strokeStyle = "rgba(55,53,50,.35)"; x.lineWidth = 0.9; x.beginPath(); path(F.borders); x.stroke();
  for (const [dx, dy, w, al] of [[0, 0, 1.7, 0.8], [0.9, -0.7, 1, 0.35]]) {
    x.save(); x.translate(dx, dy); x.strokeStyle = `rgba(45,43,40,${al})`; x.lineWidth = w; x.beginPath(); path(F.coast); x.stroke(); x.restore();
  }
  return c;
}

// ---------- specs ----------
const pct = (x) => `${Math.round(x)}%`;
function median(a) { if (!a.length) return null; a.sort((p, q) => p - q); return a[a.length >> 1]; }

export function cellSpecs(D, ci) {
  const L = D.L, ext = {}, win = {}, real = {};
  SC_EXTRA.forEach((s) => (ext[s] = extraVal(L["extra_" + s][ci])));
  SC_WIN.forEach((s) => { win[s] = TECH[L["winall_" + s][ci]] || null; real[s] = TECH[L["winreal_" + s][ci]] || null; });
  return { ext, win, real, zero: zeroVal(L.zerofrac[ci]) };
}

export function countrySpecs(D, idx) {
  const cells = D.byCountry[idx], L = D.L;
  let A = 0, cover = 0, none = 0, zAll = 0, zSome = 0;
  const wWorst = [], wMean = [], awh = {};
  SC_WIN.forEach((s) => (awh[s] = 0));
  for (const ci of cells) {
    const w = D.cosw[(ci / NX) | 0]; A += w;
    const v = extraVal(L.extra_worst[ci]), m = extraVal(L.extra_mean[ci]);
    if (v === 0) cover += w; if (v === "none") none += w;
    if (typeof v === "number") wWorst.push(v); if (typeof m === "number") wMean.push(m);
    const z = zeroVal(L.zerofrac[ci]); if (z >= 99.9) zAll += w; if (z > 0) zSome += w;
    SC_WIN.forEach((s) => { const t = TECH[L["winall_" + s][ci]]; if (t === "Dew" || t === "CCLAWH" || t === "Desiccant") awh[s] += w; });
  }
  const km2 = A * (0.5 * 111.32) ** 2;
  SC_WIN.forEach((s) => (awh[s] = (100 * awh[s]) / A));
  return { name: D.names[idx], cells: cells.length, km2, cover: (100 * cover) / A, none: (100 * none) / A, zAll: (100 * zAll) / A, zSome: (100 * zSome) / A,
    medWorst: median(wWorst), medMean: median(wMean), awh };
}

function bar(label, v, max = VMAX) {
  if (v === null) return `<span>${label}</span><i class="n" style="width:30%"></i><span>no data</span>`;
  if (v === "none") return `<span>${label}</span><i class="n" style="width:100%"></i><span>can't run</span>`;
  if (v === 0) return `<span>${label}</span><i class="z" style="width:12px"></i><span>0 · sun</span>`;
  return `<span>${label}</span><i style="width:${Math.max(4, Math.min(100, (100 * v) / max))}%"></i><span>${v >= 50 ? "≥50" : v.toFixed(1)} kWh</span>`;
}
const chip = (t) => t ? `<span class="chip"><span class="sw" style="background-color:rgb(${TECH_RGB[t]})"></span>${TECH_LABEL[t]}</span>` : '<span class="chip">no data</span>';

export function specsHTML(D, lon, lat, ci, cidx, mode) {
  const where = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? "E" : "W"}`;
  if (ci < 0 || (!D.L.extra_mean[ci] && !D.L.winall_best[ci])) {
    return `<div class="note blue"><h3>${where}</h3><p>No result here: ocean, or outside the mapped band (60°S–85°N). Try a spot on land.</p></div>`;
  }
  const c = cellSpecs(D, ci);
  let h = `<div class="note${mode === "win" ? "" : " blue"}"><h3>${cidx >= 0 ? D.names[cidx] : "Unnamed land"}</h3><p class="small muted" style="margin:0 0 4px">${where} · one 0.5° cell</p>`;
  if (mode === "win") {
    h += `<b class="hand" style="font-size:1.25rem">least extra power here, all options</b><div style="display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;margin:4px 0 8px">`;
    SC_WIN.forEach((s) => (h += `<span class="small">${SC_LABEL[s]}</span>${chip(c.win[s])}`));
    h += `</div><b class="hand" style="font-size:1.2rem">CCLAWH extra power after 5 m² PV</b><div class="bars-mini">${bar("worst", c.ext.worst)}${bar("mean", c.ext.mean)}${bar("best", c.ext.best)}</div>`;
  } else {
    h += `<b class="hand" style="font-size:1.25rem">extra power after 5 m² PV, for 50 L/day</b><div class="bars-mini">`;
    SC_EXTRA.forEach((s) => (h += bar(SC_LABEL[s].replace(" month", ""), c.ext[s])));
    h += `</div><p style="margin:4px 0">Sun covers everything ${c.zero === null ? "–" : `<b>${pct(c.zero)}</b>`} of the year. Best option in the hottest month: ${chip(c.win.hottest)}</p>`;
  }
  h += `</div>`;
  if (cidx >= 0) {
    const s = countrySpecs(D, cidx);
    h += `<div class="note r" style="margin-top:14px"><b class="hand" style="font-size:1.35rem">across ${s.name}</b> <span class="small muted">(${s.cells} cells ≈ ${Math.round(s.km2).toLocaleString("en-US")} km²)</span><ul style="margin:4px 0 0;padding-left:18px;font-size:.92rem">`;
    h += `<li>Worst month: sun alone covers CCLAWH on <b>${pct(s.cover)}</b> of the land${s.medWorst !== null ? `; median extra <b>${s.medWorst.toFixed(1)} kWh/day</b>` : ""}${s.none > 0.5 ? `; can't run on ${pct(s.none)}` : ""}.</li>`;
    if (s.medMean !== null) h += `<li>Annual mean: median extra <b>${s.medMean.toFixed(1)} kWh/day</b>.</li>`;
    h += `<li>Zero extra power all year on <b>${pct(s.zAll)}</b>; in some months on ${pct(s.zSome)}.</li>`;
    h += `<li>Air harvesting beats piped desalination on: ${SC_WIN.map((k) => `${SC_LABEL[k].replace(" month", "")} <b>${pct(s.awh[k])}</b>`).join(", ")}.</li></ul></div>`;
  }
  return h;
}

// ---------- globe viewer ----------
export async function createGlobe(container, { mode, onPick }) {
  const D = await loadData();
  const topo = await (await fetch("vendor/countries-110m.json")).json();
  const F = sharedFields(topo);
  const S = createSketch(container, { raw: true, fov: 30, near: 0.1, far: 20, lineWidth: 1.4 });
  const { scene, camera, controls } = S;
  controls.enablePan = false; controls.minDistance = 1.6; controls.maxDistance = 6; controls.autoRotate = true; controls.autoRotateSpeed = 0.5; controls.rotateSpeed = 0.6;
  const ll = (lon, lat, r) => { const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180; return new THREE.Vector3(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, -Math.sin(a) * Math.cos(b) * r); };
  camera.position.copy(ll(25, 18, 4.15)); controls.target.set(0, 0, 0);
  controls.addEventListener("start", () => (controls.autoRotate = false));

  const tc = document.createElement("canvas"); tc.width = TW; tc.height = TH;
  const tx = tc.getContext("2d");
  const tex = new THREE.CanvasTexture(tc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 80), new THREE.MeshBasicMaterial({ map: tex }));
  scene.add(globe);
  const pin = new THREE.Group();
  pin.add(new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.1, 12).rotateX(Math.PI).translate(0, 0.05, 0), new THREE.MeshBasicMaterial({ color: 0xc8453a })));
  pin.add(new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10).translate(0, 0.11, 0), new THREE.MeshBasicMaterial({ color: 0xc8453a })));
  pin.visible = false; globe.add(pin);

  let base = null, selected = -1, layerKey = null;
  const pathT = d3.geoPath(F.proj, tx);
  function compose() {
    tx.drawImage(base, 0, 0);
    if (selected >= 0) {
      const name = D.names[selected], feat = F.countries.find((f) => f.properties.name === name);
      if (feat) {
        tx.fillStyle = "rgba(200,69,58,.13)"; tx.beginPath(); pathT(feat); tx.fill();
        for (const [dx, dy, w, a] of [[0, 0, 3.4, 0.85], [1.3, -1, 1.6, 0.5]]) { tx.save(); tx.translate(dx, dy); tx.strokeStyle = `rgba(200,69,58,${a})`; tx.lineWidth = w; tx.beginPath(); pathT(feat); tx.stroke(); tx.restore(); }
      }
    }
    tex.needsUpdate = true;
  }
  const cacheTex = {};
  function setLayer(key) {
    layerKey = key;
    if (!cacheTex[key]) {
      let colorOf;
      if (key === "zero") {
        const Z = D.L.zerofrac;
        colorOf = (ci) => { const z = zeroVal(Z[ci]); if (z === null) return null; if (z === 0) return [214, 200, 172, 0.55]; return [...ramp(ZRAMP, z / 100), 1]; };
      } else if (key.startsWith("extra_")) {
        const E = D.L[key];
        colorOf = (ci) => { const v = extraVal(E[ci]); if (v === null) return null; if (v === "none") return [...NONE_RGB, 0.9, 1]; if (v === 0) return [...ZERO_RGB, 1]; return [...extraRGB(v), 1]; };
      } else {
        const W = D.L[key];
        colorOf = (ci) => { const t = TECH[W[ci]]; if (!t) return null; return [...TECH_RGB[t], 1, t === "None can deliver" ? 1 : 0]; };
      }
      cacheTex[key] = paintBase(F, colorOf);
    }
    base = cacheTex[key]; compose();
  }

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let down = null;
  const cv = S.renderer.domElement;
  cv.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
  cv.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) { down = null; return; }
    down = null;
    const r = cv.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const h = ray.intersectObject(globe)[0];
    if (!h) return;
    pickAt(h.uv.x * 360 - 180, h.uv.y * 180 - 90);
  });
  function pickAt(lon, lat) {
    controls.autoRotate = false;
    const ci = cellOf(lon, lat), cidx = ci >= 0 && D.L.country[ci] ? D.L.country[ci] - 1 : -1;
    selected = cidx; compose();
    pin.visible = true; pin.position.copy(ll(lon, lat, 1)); pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pin.position.clone().normalize());
    onPick(specsHTML(D, lon, lat, ci, cidx, mode));
  }
  S.onFrame = () => {};
  return { S, setLayer, pickAt, get layer() { return layerKey; }, D };
}
