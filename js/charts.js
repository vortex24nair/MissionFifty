// Hand-drawn charts and diagrams with rough.js (global `rough`).
const NS = "http://www.w3.org/2000/svg";
const GR = "#3b3a36";
const C = { teal: "#2f8f9d", blue: "#3c7dbf", orange: "#e07a2e", red: "#c8453a", yellow: "#e8b43a", green: "#4f9a6b", pink: "#d58ab8", violet: "#7d6bb3", grey: "#9a968d" };

function text(svg, x, y, s, o = {}) {
  const t = document.createElementNS(NS, "text");
  t.setAttribute("x", x); t.setAttribute("y", y);
  t.setAttribute("font-size", o.size || 20); t.setAttribute("fill", o.color || GR);
  t.setAttribute("text-anchor", o.anchor || "start"); if (o.weight) t.setAttribute("font-weight", o.weight);
  if (o.rotate) t.setAttribute("transform", `rotate(${o.rotate} ${x} ${y})`);
  t.textContent = s; svg.appendChild(t); return t;
}
function flow(svg, d, color, cls = "") {
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", color); p.setAttribute("stroke-width", 3);
  p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-dasharray", "3 11"); p.setAttribute("class", "flowline " + cls);
  svg.appendChild(p); return p;
}
const opt = (o) => ({ roughness: 1.3, bowing: 1.2, stroke: GR, strokeWidth: 1.6, fillWeight: 1.4, hachureGap: 5, ...o });

export function aquifer(svg) {
  const rc = rough.svg(svg);
  [["falling > 0.1 m / yr", 36, C.teal], ["decline accelerating", 30, C.blue], ["falling > 0.5 m / yr", 12, C.red]].forEach(([l, v, c], i) => {
    const y = 20 + i * 66;
    text(svg, 0, y + 30, l, { size: 22 });
    svg.appendChild(rc.rectangle(200, y + 8, (v / 40) * 280, 34, opt({ fill: c, fillStyle: "hachure", hachureAngle: -40 + i * 25 })));
    text(svg, 210 + (v / 40) * 280, y + 34, v + "%", { size: 26, weight: 700 });
  });
}

export function energy(svg) {
  const rc = rough.svg(svg), H = 170, y0 = 200;
  [["latent heat (desiccant)", 2442, C.red], ["ideal compression 3:1", 151, C.teal], ["ideal compression 2:1", 95, C.teal]].forEach(([l, v, c], i) => {
    const x = 40 + i * 160, h = Math.max(6, (v / 2442) * H);
    svg.appendChild(rc.rectangle(x, y0 - h, 90, h, opt({ fill: c, fillStyle: i ? "cross-hatch" : "hachure" })));
    text(svg, x + 45, y0 - h - 10, v.toLocaleString("en-US"), { size: 26, weight: 700, anchor: "middle" });
    text(svg, x + 45, y0 + 26, l, { size: 18, anchor: "middle" });
  });
  svg.appendChild(rc.line(10, y0, 510, y0, opt({ strokeWidth: 2 })));
  text(svg, 510, 20, "kJ per kg of water, 25 °C", { size: 18, anchor: "end", color: "#6b675f" });
}

export function processDiagram(svg) {
  const rc = rough.svg(svg);
  // air
  for (let i = 0; i < 14; i++) { const x = 30 + (i * 37) % 120, y = 110 + ((i * 53) % 120); svg.appendChild(rc.circle(x, y, i % 3 ? 12 : 10, opt({ fill: i % 3 ? "#cfd8dc" : C.blue, fillStyle: "solid", roughness: 0.8, strokeWidth: 1 }))); }
  text(svg, 85, 270, "humid air", { size: 26, anchor: "middle", weight: 700 }); text(svg, 85, 294, "fan pushes it in", { size: 18, anchor: "middle", color: "#6b675f" });
  // fibres
  svg.appendChild(rc.rectangle(195, 95, 230, 140, opt({ fill: "#bfe0e3", fillStyle: "hachure", hachureGap: 8 })));
  for (let k = 0; k < 7; k++) svg.appendChild(rc.line(205, 108 + k * 19, 415, 108 + k * 19, opt({ stroke: "#c9a96a", strokeWidth: 3, roughness: 0.6 })));
  svg.appendChild(rc.ellipse(195, 165, 26, 140, opt({ fill: "#efe2c0", fillStyle: "solid" })));
  text(svg, 310, 270, "hollow fibres", { size: 26, anchor: "middle", weight: 700 }); text(svg, 310, 294, "air inside, vacuum outside", { size: 18, anchor: "middle", color: "#6b675f" });
  text(svg, 310, 80, "only H₂O gets through the wall ↑", { size: 19, anchor: "middle", color: C.red });
  // compressor
  svg.appendChild(rc.circle(540, 120, 92, opt({ fill: C.orange, fillStyle: "hachure" })));
  svg.appendChild(rc.circle(540, 120, 34, opt({ fill: "#f4f1ea", fillStyle: "solid" })));
  svg.appendChild(rc.rectangle(585, 92, 70, 56, opt({ fill: C.orange, fillStyle: "zigzag" })));
  text(svg, 560, 200, "vapour compressor", { size: 26, anchor: "middle", weight: 700 }); text(svg, 560, 224, "lifts pressure, not heat", { size: 18, anchor: "middle", color: "#6b675f" });
  // condenser
  svg.appendChild(rc.rectangle(730, 70, 150, 170, opt({ fill: "#d9d5cc", fillStyle: "hachure", hachureAngle: 90, hachureGap: 7 })));
  svg.appendChild(rc.linearPath([[745, 90], [865, 90], [865, 120], [745, 120], [745, 150], [865, 150], [865, 180], [745, 180], [745, 210], [865, 210]], opt({ stroke: "#c27a45", strokeWidth: 4, roughness: 0.8 })));
  text(svg, 805, 270, "finned condenser", { size: 26, anchor: "middle", weight: 700 }); text(svg, 805, 294, "heat out to ambient air", { size: 18, anchor: "middle", color: "#6b675f" });
  for (let k = 0; k < 4; k++) svg.appendChild(rc.path(`M${758 + k * 30} 62 q 8 -10 0 -20 q -8 -10 0 -20`, opt({ stroke: C.red, strokeWidth: 1.5 })));
  // condensate pump
  svg.appendChild(rc.circle(935, 222, 46, opt({ fill: C.yellow, fillStyle: "hachure" })));
  svg.appendChild(rc.rectangle(912, 236, 46, 18, opt({ fill: "#4a4a48", fillStyle: "solid" })));
  svg.appendChild(rc.path("M924 214 L946 222 L924 230 Z", opt({ fill: GR, fillStyle: "solid", roughness: 0.6 })));
  text(svg, 935, 160, "condensate", { size: 22, anchor: "middle", weight: 700 }); text(svg, 935, 182, "pump", { size: 22, anchor: "middle", weight: 700 });
  text(svg, 935, 282, "back to 1 atm", { size: 17, anchor: "middle", color: "#6b675f" });
  // tank
  svg.appendChild(rc.rectangle(992, 140, 100, 110, opt({ fill: "#eef4f5", fillStyle: "solid" })));
  svg.appendChild(rc.rectangle(996, 185, 92, 61, opt({ fill: C.blue, fillStyle: "hachure", stroke: "none" })));
  text(svg, 1042, 120, "50 L / day", { size: 26, anchor: "middle", weight: 700 }); text(svg, 1042, 282, "filter, UV, tap", { size: 18, anchor: "middle", color: "#6b675f" });
  flow(svg, "M140 165 C 160 165, 170 165, 188 165", "#8fb7c2");
  flow(svg, "M310 95 C 320 40, 460 30, 505 85", "#7aa7b8", "vap");
  flow(svg, "M650 110 C 690 60, 700 70, 728 95", C.orange, "vap");
  flow(svg, "M882 228 C 893 232, 900 230, 910 226", C.blue, "liq");
  flow(svg, "M960 214 C 970 200, 980 196, 990 200", C.blue, "liq");
}

export function cities(svg, pts) {
  const rc = rough.svg(svg), x0 = 70, y0 = 300, Hh = 260, lo = Math.log10(10), hi = Math.log10(5000);
  const Y = (v) => y0 - ((Math.log10(Math.max(v, 10)) - lo) / (hi - lo)) * Hh;
  svg.appendChild(rc.line(x0, y0, 1090, y0, opt({ strokeWidth: 2 })));
  svg.appendChild(rc.line(x0, y0, x0, 20, opt({ strokeWidth: 2 })));
  [10, 100, 1000].forEach((v) => { text(svg, x0 - 8, Y(v) + 6, v.toLocaleString("en-US"), { size: 18, anchor: "end" }); svg.appendChild(rc.line(x0 - 4, Y(v), 1090, Y(v), opt({ stroke: "#b9b5ac", strokeWidth: 0.8, roughness: 0.6 }))); });
  text(svg, 18, 160, "kJ per kg of water (log)", { size: 18, rotate: -90, anchor: "middle" });
  const gw = (1090 - x0) / pts.length;
  pts.forEach((p, i) => {
    const gx = x0 + i * gw + 14, bw = (gw - 34) / 3;
    svg.appendChild(rc.rectangle(gx, Y(p.least_kJ_kg), bw, y0 - Y(p.least_kJ_kg), opt({ fill: C.pink, fillStyle: "hachure" })));
    let yy = y0; const segs = [[p.sec_kJ_kg, C.orange], [p.fan_kJ_kg, C.blue], [p.cond_fan_kJ_kg, C.teal]];
    let acc = 0;
    segs.forEach(([v, c]) => { const top = Y(acc + v), bot = acc ? Y(acc) : y0; if (bot - top > 1) svg.appendChild(rc.rectangle(gx + bw + 3, top, bw, bot - top, opt({ fill: c, fillStyle: "hachure", hachureAngle: 60 }))); acc += v; });
    text(svg, gx + bw * 1.5 + 3, Y(p.tot_kJ_kg) - 8, Math.round(p.tot_kJ_kg), { size: 19, anchor: "middle", weight: 700 });
    if (p.dew_kJ_kg) { svg.appendChild(rc.rectangle(gx + 2 * bw + 6, Y(p.dew_kJ_kg), bw, y0 - Y(p.dew_kJ_kg), opt({ fill: C.green, fillStyle: "cross-hatch" }))); text(svg, gx + 2.5 * bw + 6, Y(p.dew_kJ_kg) - 8, Math.round(p.dew_kJ_kg).toLocaleString("en-US"), { size: 17, anchor: "middle" }); }
    else { const cx = gx + 2.5 * bw + 6; svg.appendChild(rc.line(cx - 10, y0 - 30, cx + 10, y0 - 10, opt({ stroke: C.red, strokeWidth: 2.4 }))); svg.appendChild(rc.line(cx + 10, y0 - 30, cx - 10, y0 - 10, opt({ stroke: C.red, strokeWidth: 2.4 }))); }
    text(svg, gx + 1.5 * bw + 3, y0 + 26, p.name.replace(" (hot, dry)", "").replace(" (summer)", ""), { size: 21, anchor: "middle", weight: 700 });
    text(svg, gx + 1.5 * bw + 3, y0 + 48, `${p.T_C} °C · ${Math.round(p.RH * 100)}%`, { size: 16, anchor: "middle", color: "#6b675f" });
  });
  const lg = [["least work", C.pink], ["compressor", C.orange], ["membrane fan", C.blue], ["condenser fan", C.teal], ["dew harvester", C.green]];
  lg.forEach(([l, c], i) => { svg.appendChild(rc.rectangle(100 + i * 190, 14, 22, 16, opt({ fill: c, fillStyle: "solid", roughness: 0.8 }))); text(svg, 128 + i * 190, 29, l, { size: 19 }); });
}

export function pvChart(svg, pts) {
  const rc = rough.svg(svg), x0 = 40, y0 = 200, max = 11, sc = 170 / max, bw = (500 - x0) / pts.length;
  svg.appendChild(rc.line(x0, y0, 530, y0, opt({ strokeWidth: 2 })));
  pts.forEach((p, i) => {
    const x = x0 + i * bw + 8, h = p.kWh_per_day * sc;
    svg.appendChild(rc.rectangle(x, y0 - h, bw - 18, h, opt({ fill: C.yellow, fillStyle: "hachure" })));
    text(svg, x + (bw - 18) / 2, y0 - h - 8, p.kWh_per_day.toFixed(1), { size: 18, anchor: "middle", weight: 700 });
    text(svg, x + (bw - 18) / 2, y0 + 20, p.name.split(" ")[0], { size: 16, anchor: "middle" });
    text(svg, x + (bw - 18) / 2, y0 + 40, `${p.pv_m2.toFixed(1)} m²`, { size: 15, anchor: "middle", color: C.blue });
  });
  const y5 = y0 - 4 * sc;
  svg.appendChild(rc.line(x0, y5, 530, y5, opt({ stroke: C.red, strokeWidth: 1.8, strokeLineDash: [8, 6] })));
  text(svg, 44, 38, "- - 5 m² on a 5 kWh/m² day ≈ 4 kWh", { size: 16, color: C.red });
  text(svg, x0, 16, "kWh per day for 50 L  ·  blue = PV area to cover it", { size: 17, color: "#6b675f" });
}

export function road(svg) {
  const rc = rough.svg(svg);
  svg.appendChild(rc.line(20, 45, 1070, 45, opt({ strokeWidth: 2.5 })));
  svg.appendChild(rc.linearPath([[1050, 30], [1080, 45], [1050, 60]], opt({ strokeWidth: 2.5 })));
  [0, 1, 2, 3].forEach((k) => svg.appendChild(rc.circle(120 + k * 275, 45, 22, opt({ fill: [C.yellow, C.teal, C.green, C.red][k], fillStyle: "solid" }))));
}

export function underline(h, color = "#e8b43a") {
  const w = h.getBoundingClientRect().width || 300;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "u-svg"); svg.setAttribute("viewBox", `0 0 ${w} 22`); svg.setAttribute("preserveAspectRatio", "none");
  const rc = rough.svg(svg);
  svg.appendChild(rc.path(`M4 14 Q ${w * 0.3} 6, ${w * 0.55} 13 T ${w - 4} 10`, { stroke: color, strokeWidth: 5, roughness: 1.6, bowing: 2 }));
  h.appendChild(svg);
}

// Cover: labels in the margins around the sketch, rough arrows to each part, and a coloured-pencil sun.
const COVER_NOTES = [
  // text, label position (x, y as fractions of the container width), side the arrow leaves from, target on the image (fractions)
  ["5 m² solar roof", [0.04, 0.025], "r", [0.30, 0.13]],
  ["finned condenser", [0.815, 0.34], "l", [0.57, 0.42]],
  ["vacuum manifold", [0.815, 0.45], "l", [0.62, 0.53]],
  ["50 L tank + tap", [0.815, 0.70], "l", [0.74, 0.80]],
  ["battery + controller", [0.0, 0.80], "t", [0.19, 0.60]],
  ["air in: intake fan", [0.27, 0.80], "t", [0.36, 0.66]],
  ["8 membrane cartridges", [0.50, 0.80], "t", [0.47, 0.53]]
];
export function coverNotes(art) {
  const img = art.querySelector("img");
  art.querySelectorAll(".cn, svg").forEach((e) => e.remove());
  const W0 = art.clientWidth; if (!W0 || !img.offsetWidth) return;
  const narrow = W0 < 560;
  art.style.paddingRight = narrow ? "3%" : ""; art.style.paddingTop = narrow ? "17%" : ""; art.style.paddingBottom = "0px";
  const W = art.clientWidth, ir = { x: img.offsetLeft, y: img.offsetTop, w: img.offsetWidth, h: img.offsetHeight };
  const fs = narrow ? 15 : W < 700 ? 18 : 20;
  const svgEl = () => { const H = art.clientHeight, v = document.createElementNS(NS, "svg"); v.setAttribute("class", "arrows"); v.setAttribute("width", W); v.setAttribute("height", H); v.setAttribute("viewBox", `0 0 ${W} ${H}`); art.appendChild(v); return v; };
  if (narrow) {
    // small screens: numbered markers on the sketch and a key underneath, so no text sits on the drawing
    let fx = 0, fy = ir.y + ir.h + 0.035 * W, rowH = 0;
    const marks = [];
    COVER_NOTES.forEach(([t, , , tgt], k) => {
      const el = document.createElement("span"); el.className = "cn"; el.style.fontSize = fs + "px";
      el.innerHTML = `<b style="display:inline-block;width:1.25em;height:1.25em;line-height:1.2em;text-align:center;border:1.6px solid ${C.red};border-radius:50%;margin-right:4px;font-size:.85em">${k + 1}</b>${t}`;
      art.appendChild(el);
      const w = el.offsetWidth, h = el.offsetHeight;
      if (fx + w > W && fx > 0) { fx = 0; fy += rowH + 6; rowH = 0; }
      el.style.left = fx + "px"; el.style.top = fy + "px"; fx += w + 16; rowH = Math.max(rowH, h);
      marks.push(tgt);
    });
    art.style.paddingBottom = Math.max(0, fy + rowH + 10 - (ir.y + ir.h)) + "px";
    const svg = svgEl(), rc = rough.svg(svg);
    marks.forEach(([tx, ty], k) => {
      const ex = ir.x + tx * ir.w, ey = ir.y + ty * ir.h;
      svg.appendChild(rc.circle(ex, ey, 20, { fill: "#f7f3ea", fillStyle: "solid", stroke: C.red, strokeWidth: 1.8, roughness: 0.8 }));
      text(svg, ex, ey + 5, String(k + 1), { size: 15, anchor: "middle", color: C.red, weight: 700 });
    });
  } else {
    // wide screens: roof label on top, right column, the rest in a row under the sketch (ordered left to right)
    const placed = [];
    let fx = 0, fy = ir.y + ir.h + 0.03 * W, rowH = 0;
    for (const [t, [lx, ly], side, tgt] of COVER_NOTES) {
      const el = document.createElement("span"); el.className = "cn"; el.textContent = t; el.style.fontSize = fs + "px";
      art.appendChild(el);
      const w = el.offsetWidth, h = el.offsetHeight;
      let x, y;
      if (side === "r") { x = lx * W; y = ly * W; }
      else if (side === "l") { x = Math.min(lx * W, W - w - 2); y = ly * W; }
      else { if (fx + w > W && fx > 0) { fx = 0; fy += rowH + 8; rowH = 0; } x = fx; y = fy; fx += w + 22; rowH = Math.max(rowH, h); }
      el.style.left = x + "px"; el.style.top = y + "px";
      placed.push({ x, y, w, h, sd: side, tgt });
    }
    art.style.paddingBottom = Math.max(0, fy + rowH + 12 - (ir.y + ir.h)) + "px";
    const svg = svgEl(), rc = rough.svg(svg);
    for (const { x, y, w, h, sd, tgt: [tx, ty] } of placed) {
      const [sx, sy] = sd === "r" ? [x + w + 6, y + h / 2] : sd === "l" ? [x - 6, y + h / 2] : [x + w / 2, y - 4];
      const ex = ir.x + tx * ir.w, ey = ir.y + ty * ir.h;
      const mx = (sx + ex) / 2 + (sd === "t" ? 14 : 0), my = (sy + ey) / 2 + (sd === "t" ? 0 : -16);
      svg.appendChild(rc.path(`M${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`, { stroke: C.red, strokeWidth: 1.6, roughness: 0.9, bowing: 1 }));
      const a = Math.atan2(ey - my, ex - mx), L = 11;
      svg.appendChild(rc.linearPath([[ex - L * Math.cos(a - 0.45), ey - L * Math.sin(a - 0.45)], [ex, ey], [ex - L * Math.cos(a + 0.45), ey - L * Math.sin(a + 0.45)]], { stroke: C.red, strokeWidth: 1.8, roughness: 0.6 }));
      svg.appendChild(rc.circle(ex, ey, 5, { fill: C.red, fillStyle: "solid", stroke: C.red, roughness: 0.4 }));
    }
  }
  const H = art.clientHeight;
  // sun in the top-right margin, clear of the roof
  const R = Math.min(0.06 * W, 42), cx = W - R * 1.85, cy = R * 1.6;
  const sun = document.createElementNS(NS, "svg");
  sun.setAttribute("class", "sun"); sun.setAttribute("width", W); sun.setAttribute("height", H); sun.setAttribute("viewBox", `0 0 ${W} ${H}`);
  art.appendChild(sun);
  const rs = rough.svg(sun);
  for (let k = 0; k < 12; k++) {
    const an = (k / 12) * Math.PI * 2, r1 = R * 1.22, r2 = R * (k % 2 ? 1.55 : 1.75);
    sun.appendChild(rs.line(cx + r1 * Math.cos(an), cy + r1 * Math.sin(an), cx + r2 * Math.cos(an), cy + r2 * Math.sin(an), { stroke: C.orange, strokeWidth: 2.2, roughness: 1.2 }));
  }
  sun.appendChild(rs.circle(cx, cy, R * 2, { fill: "#f5c542", fillStyle: "hachure", hachureGap: 3.2, fillWeight: 1.6, hachureAngle: -35, stroke: C.orange, strokeWidth: 2, roughness: 1.4 }));
  sun.appendChild(rs.circle(cx, cy, R * 1.3, { fill: C.orange, fillStyle: "hachure", hachureGap: 4, hachureAngle: 50, stroke: "none", roughness: 1.2 }));
}
