import { createBook } from "./book.js";
import * as charts from "./charts.js";
import { SC_EXTRA, SC_WIN, SC_LABEL, TECH_LABEL, TECH_RGB } from "./data.js";

// ===== Settings: edit these two lines =====
const CONTACT_EMAIL = "ishan24nair@gmail.com";        // your email address
const FORMSPREE_ENDPOINT = "";                   // optional, e.g. "https://formspree.io/f/abcdwxyz"
// ==========================================

document.getElementById("year").textContent = new Date().getFullYear();
const em = document.getElementById("email-link"); em.textContent = CONTACT_EMAIL; em.href = "mailto:" + CONTACT_EMAIL;

const designs = fetch("data/design_points.json").then((r) => r.json()).then((a) => a.filter((d) => d.feasible));
const lazy = {};           // page index -> { start, stop } once built
let book;

function countUp(page) {
  page.querySelectorAll("[data-count]").forEach((el) => {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length, t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 1300); el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(dec) + (el.dataset.suffix || ""); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

async function ensure(i) {
  if (lazy[i]) return lazy[i];
  if (i === 3) lazy[i] = initModule();
  else if (i === 5) lazy[i] = initGlobeA();
  else if (i === 6) lazy[i] = initGlobeB();
  return lazy[i];
}

function onShow(i, page) {
  countUp(page);
  for (const [k, p] of Object.entries(lazy)) Promise.resolve(p).then((v) => v && (+k === i ? v.start() : v.stop()));
  if ([3, 5, 6].includes(i)) ensure(i).then((v) => v && book.current === i && v.start());
}

// ---------- module page ----------
async function initModule() {
  const { createModuleViewer } = await import("./module3d.js");
  const pts = await designs;
  const host = document.getElementById("module-viewer"), list = document.getElementById("parts"), card = document.getElementById("m-info");
  const v = createModuleViewer(host, {
    onParts(parts) {
      list.innerHTML = parts.map(([id, n], k) => `<li><button type="button" data-id="${id}"><span>${k + 1}</span>${n}</button></li>`).join("");
      list.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => v.focus(b.dataset.id)));
    },
    onFocus(id, p) {
      list.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.id === id));
      if (!id) { card.hidden = true; return; }
      card.innerHTML = `<button class="x" aria-label="Close">×</button><h3>${p.name}</h3><div class="tagline">${p.tag}</div><p style="font-size:.93rem">${p.body}</p>
        <dl>${p.specs.map(([k, val]) => `<dt>${k}</dt><dd>${val}</dd>`).join("")}</dl>${p.note ? `<p class="small muted">${p.note}</p>` : ""}
        <div class="nav"><button class="pill" data-n="-1">← prev</button><button class="pill" data-n="1">next →</button></div>`;
      card.hidden = false;
      card.querySelector(".x").onclick = () => v.focus(null);
      card.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => v.next(+b.dataset.n)));
    }
  });
  const pick = document.querySelector(".design-pick");
  pts.forEach((d, k) => {
    const b = document.createElement("button"); b.className = "pill" + (k === 2 ? " on" : ""); b.type = "button";
    b.textContent = d.name.replace(" (hot, dry)", "").replace(" (summer)", "");
    b.title = `${d.T_C} °C, ${Math.round(d.RH * 100)}% RH`;
    b.onclick = () => { pick.querySelectorAll(".pill").forEach((x) => x.classList.toggle("on", x === b)); v.build(d); };
    pick.appendChild(b);
  });
  v.build(pts[2]);
  const tog = (id, fn) => { const b = document.getElementById(id); b.onclick = () => { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); fn(on); }; };
  tog("m-explode", (on) => v.explode(on)); tog("m-flow", (on) => v.flow(on)); tog("m-labels", (on) => v.labels(on)); tog("m-rotate", (on) => v.spin(on));
  document.getElementById("m-reset").onclick = () => v.focus(null);
  const rot = document.getElementById("m-rot"), pan = document.getElementById("m-pan"), hint = document.getElementById("m-hint");
  const setMode = (m) => {
    v.mode(m);
    rot.classList.toggle("on", m === "rotate"); pan.classList.toggle("on", m === "pan");
    rot.setAttribute("aria-pressed", m === "rotate"); pan.setAttribute("aria-pressed", m === "pan");
    hint.textContent = m === "pan" ? "drag to move · scroll to zoom · click a part" : "drag to turn · scroll to zoom · click a part";
  };
  rot.onclick = () => setMode("rotate"); pan.onclick = () => setMode("pan");
  setMode("rotate");
  if (new URLSearchParams(location.search).has("debug")) window.__module = v;
  return { start: () => v.S.start(), stop: () => v.S.stop() };
}

// ---------- globes ----------
function legendExtra(el) {
  import("./globe.js").then(({ rampCSS }) => {
    el.innerHTML = `<span><span class="sw" style="background-color:#3c7dbf"></span> sun covers it: 0 extra</span>
      <span>0 <span class="ramp" style="display:inline-block;vertical-align:middle;background:${rampCSS("extra")}"></span> 25+ kWh/day extra</span>
      <span><span class="sw" style="background:repeating-linear-gradient(45deg,#96948e 0 2px,transparent 2px 5px)"></span> can't run</span>
      <span class="small muted">(scale is power 0.6, like the original maps)</span>`;
  });
}
function legendZero(el) {
  import("./globe.js").then(({ rampCSS }) => {
    el.innerHTML = `<span><span class="sw" style="background-color:#d6c8ac"></span> never zero</span><span>0% <span class="ramp" style="display:inline-block;vertical-align:middle;background:${rampCSS("zero")}"></span> 100% of the year at zero extra power</span>`;
  });
}
function legendWin(el, real) {
  const keys = real ? ["CCLAWH", "Dew", "Desiccant", "None can deliver"] : ["CCLAWH", "Dew", "Desiccant", "Reversible AWH", "SWRO"];
  el.innerHTML = keys.map((t) => `<span><span class="sw" style="background-color:rgb(${TECH_RGB[t]})"></span> ${TECH_LABEL[t]}</span>`).join("");
}

async function initGlobeA() {
  const { createGlobe } = await import("./globe.js");
  const specs = document.getElementById("ga-specs"), ctrl = document.getElementById("ga-ctrl"), leg = document.getElementById("ga-legend");
  const g = await createGlobe(document.getElementById("globe-a"), { mode: "extra", onPick: (h) => (specs.innerHTML = h) });
  const keys = [...SC_EXTRA.map((s) => ["extra_" + s, SC_LABEL[s]]), ["zero", "share of year at zero"]];
  keys.forEach(([k, l], i) => {
    const b = document.createElement("button"); b.className = "pill" + (i === 0 ? " on" : ""); b.type = "button"; b.textContent = l;
    b.onclick = () => { ctrl.querySelectorAll(".pill").forEach((x) => x.classList.toggle("on", x === b)); g.setLayer(k); k === "zero" ? legendZero(leg) : legendExtra(leg); };
    ctrl.appendChild(b);
  });
  g.setLayer("extra_worst"); legendExtra(leg);
  return { start: () => g.S.start(), stop: () => g.S.stop() };
}

async function initGlobeB() {
  const { createGlobe } = await import("./globe.js");
  const specs = document.getElementById("gb-specs"), ctrl = document.getElementById("gb-ctrl"), leg = document.getElementById("gb-legend");
  const g = await createGlobe(document.getElementById("globe-b"), { mode: "win", onPick: (h) => (specs.innerHTML = h) });
  let sc = "hottest", real = false;
  const apply = () => { g.setLayer((real ? "winreal_" : "winall_") + sc); legendWin(leg, real); };
  SC_WIN.forEach((s) => {
    const b = document.createElement("button"); b.className = "pill" + (s === sc ? " on" : ""); b.type = "button"; b.textContent = SC_LABEL[s]; b.dataset.s = s;
    b.onclick = () => { sc = s; ctrl.querySelectorAll("[data-s]").forEach((x) => x.classList.toggle("on", x === b)); apply(); };
    ctrl.appendChild(b);
  });
  const t = document.createElement("button"); t.className = "pill"; t.type = "button"; t.setAttribute("aria-pressed", "false"); t.textContent = "air harvesters only";
  t.style.marginLeft = "12px";
  t.onclick = () => { real = !real; t.setAttribute("aria-pressed", real); apply(); };
  ctrl.appendChild(t);
  apply();
  return { start: () => g.S.start(), stop: () => g.S.stop() };
}

// ---------- static charts ----------
async function drawCharts() {
  await document.fonts.ready;
  charts.aquifer(document.getElementById("ch-aquifer"));
  charts.energy(document.getElementById("ch-energy"));
  charts.processDiagram(document.getElementById("ch-process"));
  charts.road(document.getElementById("ch-road"));
  const pts = await designs;
  charts.cities(document.getElementById("ch-cities"), pts);
  charts.pvChart(document.getElementById("ch-pv"), pts);
  const by = Object.fromEntries(pts.map((p) => [p.name.split(" ")[0], p]));
  const n = (x) => Math.round(x).toLocaleString("en-US");
  document.getElementById("city-notes").innerHTML = [
    `Humid tropics are cheapest: ${n(by.Manaus.tot_kJ_kg)} kJ/kg in Manaus, a ${by.Manaus.kWh_per_day.toFixed(1)} kWh day.`,
    `Hot, dry air costs most per litre (${n(by.Riyadh.tot_kJ_kg)} kJ/kg in Riyadh) but the compressor is working nearest its limit there: 2nd-law efficiency ${by.Riyadh.eta_II.toFixed(0)}%.`,
    `In Denver the dew harvester needs ${n(by.Denver.dew_kJ_kg)} kJ/kg, about ${(by.Denver.dew_kJ_kg / by.Denver.tot_kJ_kg).toFixed(0)}× the current design; below freezing it can't run at all.`,
    `Cartridges grow as air gets drier or colder: ${by.Manaus.d_sh_m.toFixed(2)} m shells in Manaus, ${by.Yakutsk.d_sh_m.toFixed(2)} m in Yakutsk.`
  ].map((s) => `<li>${s}</li>`).join("");
  document.querySelectorAll("h2.ul").forEach((h) => charts.underline(h));
  const art = document.getElementById("cover-art");
  const drawCover = () => charts.coverNotes(art);
  const img = art.querySelector("img");
  img.complete ? drawCover() : img.addEventListener("load", drawCover);
  let to; new ResizeObserver(() => { clearTimeout(to); to = setTimeout(drawCover, 120); }).observe(art);
}

book = createBook({ onShow });
drawCharts();

// ---------- contact ----------
const form = document.getElementById("contact-form"), msg = document.getElementById("form-msg");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form));
  msg.className = "form-msg";
  if (!d.name.trim() || !d.message.trim() || !/^\S+@\S+\.\S+$/.test(d.email)) { msg.textContent = "add your name, a real email and a message ✎"; msg.classList.add("err"); return; }
  if (FORMSPREE_ENDPOINT) {
    msg.textContent = "sending…";
    try {
      const r = await fetch(FORMSPREE_ENDPOINT, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(d) });
      if (!r.ok) throw 0;
      form.reset(); msg.textContent = "sent! thank you ✓"; msg.classList.add("ok");
    } catch { msg.textContent = `couldn't send, email ${CONTACT_EMAIL} instead`; msg.classList.add("err"); }
    return;
  }
  location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Mission Fifty: " + d.role)}&body=${encodeURIComponent(`${d.message}\n\n— ${d.name}\n${d.email}`)}`;
  msg.textContent = "opening your email app…"; msg.classList.add("ok");
});
