// The CCLAWH unit, built from one design point of the user's optimiser (data/design_points.json) and drawn in pencil.
import * as THREE from "three";
import { CSS2DObject } from "../vendor/addons/CSS2DRenderer.js";
import { createSketch } from "./sketch3d.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const f0 = (x) => Math.round(x).toLocaleString("en-US");
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
const PAPER = 0xf4f1ea;

// ---------- part text, filled from the design point ----------
export function partInfo(d) {
  const rows = d.cond_rows || 4, side = Math.sqrt(d.cond_face_m2 || 1.5);
  return {
    pv: { name: "Solar roof", tag: "5 m² is what the world maps assume",
      body: "Three panels, 5 m² in all, form the unit's roof, tilted toward the sun and shading the machinery below. They run at 20% module efficiency and an 80% performance ratio. A battery (90% round trip) carries the night-time load; whatever the panels can't supply on a given day is the 'extra power' on the globes.",
      specs: [["Area", "5 m² (3 panels)"], ["Load here", `${f1(d.kWh_per_day)} kWh/day`], ["To run fully on sun*", `${f1(d.pv_m2)} m²`]],
      note: "*at 5 kWh/m²/day of sun, the model's sizing rule" },
    battery: { name: "Battery + controller", tag: "Day-to-night buffer",
      body: "Stores daytime solar for the hours without sun (90% round trip in the map model) and runs the fans, compressor and pump from DC.",
      specs: [["Round trip", "90%"], ["Daily load", `${f1(d.kWh_per_day)} kWh`]] },
    fan: { name: "Membrane air fan", tag: "Pushes humid air through the fibre bores",
      body: "Moves outside air into the inlet headers and through the inside of every hollow fibre. Its pressure drop is the fibre-lumen friction (Darcy–Weisbach plus entry and exit losses) plus 100 Pa of filters and ducting.",
      specs: [["Airflow", `${f0(d.airflow_m3_h)} m³/h`], ["Pressure drop", `${f0(d.dP_air_Pa)} Pa`], ["Fan efficiency", "60%"], ["Fan work", `${f0(d.fan_kJ_kg)} kJ/kg water`]] },
    membranes: { name: "8 hollow-fibre cartridges", tag: "Vapour through, air blocked",
      body: `Bui et al. (2022) PEI/PVA–LiCl fibres, ${d.d_o_mm} mm outside, ${d.d_i_mm} mm bore, 3,395 GPU, selectivity 4,240 (modelled as perfectly selective). Humid air flows inside the fibres; the shell side is held under vacuum, so only water vapour crosses the wall. L/D is fixed at 2 and packing at 0.8; the optimiser picks the shell diameter and how much of the vapour to take out.`,
      specs: [["Cartridges", `${d.n_par} in parallel`], ["Shell Ø × length", `${f2(d.d_sh_m)} × ${f2(d.L_m)} m`], ["Fibres each", f0(d.fibres_per_module)], ["Membrane area", `${f0(d.membrane_area_m2)} m²`], ["Vapour recovered", `${f0(d.R * 100)}% per pass`]] },
    manifold: { name: "Vacuum manifold", tag: "Collects the permeate vapour",
      body: "Joins the shell sides of all eight cartridges and carries pure water vapour to the compressor. The optimiser runs it at the allowed limit: permeate pressure = 0.85 × the vapour pressure of the air leaving the fibres.",
      specs: [["Permeate pressure", `${f0(d.p_perm_Pa)} Pa`], ["Pressure ratio limit", "0.85"]] },
    compressor: { name: "Water-vapour compressor", tag: "The heart of the system, and the open problem",
      body: "One stage, 70% isentropic efficiency. It lifts the vapour from the manifold to the saturation pressure 2 K above ambient (never below 1 °C), so it condenses on an air-cooled coil. It pays for the pressure lift, not the phase change.",
      specs: [["Suction → discharge", `${f0(d.p_perm_Pa)} → ${f0(d.p_cond_Pa)} Pa`], ["Pressure ratio", f1(d.pressure_ratio)], ["Condensing at", `${f1(d.T_cond_C)} °C`], ["Work (incl. pump)", `${f0(d.sec_kJ_kg)} kJ/kg`]] },
    condenser: { name: "Finned-tube condenser", tag: "Rejects the latent heat to outside air",
      body: `${rows} rows of 9.5 mm tubes at 25.4 × 22 mm pitch, aluminium fins 0.15 mm thick every 2 mm. Sized for the lowest fan power with a face no larger than 2 m² and a face velocity of at least 0.5 m/s (fins drawn at ¼ density here).`,
      specs: [["Face", `${f2(d.cond_face_m2)} m² (${f2(side)} m square)`], ["Face velocity", `${f2(d.cond_v_face)} m/s`], ["Heat rejected", `${f2(d.heat_rejected_kW)} kW`], ["Fan work", `${f1(d.cond_fan_kJ_kg)} kJ/kg`]] },
    pump: { name: "Condensate pump", tag: "Back to atmospheric pressure",
      body: "Water condenses at the low condensing pressure; this small pump (50% efficient in the model) lifts it to 101 kPa and on to the tank. Its work is tiny and is counted with the compressor's.",
      specs: [["From", `${f0(d.p_cond_Pa)} Pa`], ["To", "101,325 Pa"]] },
    tank: { name: "Tank + tap", tag: "One person's 50 litres a day",
      body: "Treated water collects here (carbon, UV and remineralising stages sit in the outlet line). 50 L/day per person is the UN basic-needs minimum.",
      specs: [["Yield", "50 L/day"], ["Energy per litre", `${f0(d.tot_kJ_kg)} kJ (${f2(d.tot_kJ_kg / 3600)} kWh)`]] },
    frame: { name: "Prototype 1 (whole unit)", tag: `Designed for ${d.name}: ${d.T_C} °C, ${Math.round(d.RH * 100)}% RH`,
      body: "The optimiser's best design for this climate's annual mean at 50 L/day. Second-law efficiency = least possible work ÷ actual work, both per kg of water.",
      specs: [["Total energy", `${f0(d.tot_kJ_kg)} kJ/kg`], ["Least possible work", `${f1(d.least_kJ_kg)} kJ/kg`], ["2nd-law efficiency", `${f1(d.eta_II)}%`], ["Dew harvester", d.dew_kJ_kg ? `${f0(d.dew_kJ_kg)} kJ/kg` : "can't run here"]] }
  };
}
const ORDER = ["frame", "pv", "battery", "fan", "membranes", "manifold", "compressor", "condenser", "pump", "tank"];

// ---------- geometry ----------
function mesh(geo, color, pos, rot) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
  if (pos) m.position.copy(pos);
  if (rot) m.rotation.set(...rot);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cylZ = (r1, r2, h, s = 28, open = false, t0 = 0, tl = Math.PI * 2) => new THREE.CylinderGeometry(r1, r2, h, s, 1, open, t0, tl).rotateX(Math.PI / 2);
const cylX = (r1, r2, h, s = 28) => new THREE.CylinderGeometry(r1, r2, h, s).rotateZ(Math.PI / 2);
const cylY = (r1, r2, h, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
function pipe(pts, r, color) {
  const c = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.1);
  const m = mesh(new THREE.TubeGeometry(c, pts.length * 14, r, 10), color);
  m.userData.curve = c; return m;
}
function fan(dia, depth, color = 0x4a4a48) {
  const g = new THREE.Group(), R = dia / 2;
  const sh = new THREE.Shape(); sh.moveTo(-R - 0.02, -R - 0.02); sh.lineTo(R + 0.02, -R - 0.02); sh.lineTo(R + 0.02, R + 0.02); sh.lineTo(-R - 0.02, R + 0.02);
  const hole = new THREE.Path(); hole.absarc(0, 0, R * 0.97, 0, Math.PI * 2, true); sh.holes.push(hole);
  const s = mesh(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 40 }), 0x8f8c85); s.position.z = -depth / 2; g.add(s);
  const rotor = new THREE.Group(); g.add(rotor);
  rotor.add(mesh(cylZ(R * 0.22, R * 0.22, depth * 0.9, 24), 0x6d6a64));
  const bs = new THREE.Shape();
  bs.moveTo(0, R * 0.2); bs.quadraticCurveTo(R * 0.45, R * 0.5, R * 0.18, R * 0.93); bs.quadraticCurveTo(-R * 0.12, R * 0.75, -R * 0.15, R * 0.22); bs.closePath();
  const bg = new THREE.ExtrudeGeometry(bs, { depth: 0.004, bevelEnabled: false });
  for (let i = 0; i < 6; i++) { const b = mesh(bg, color); b.rotation.z = (i / 6) * Math.PI * 2; b.rotation.y = 0.3; rotor.add(b); }
  return { g, rotor };
}

export function buildUnit(d) {
  const root = new THREE.Group(), parts = {}, rotors = [];
  const P = (id) => (parts[id] = parts[id] || new THREE.Group());
  const dsh = d.d_sh_m, Lm = d.L_m, a = Math.sqrt(d.cond_face_m2 || 1.5);
  const base = 0.14, p = dsh * 1.18, Wr = 4 * p, Hr = 2 * p;
  const rx0 = -Wr / 2 - 0.25, zr = 0.15;                  // rack left edge, rack centre z
  const zf = zr + Lm / 2, zb = zr - Lm / 2;                // rack front / back faces

  // --- membrane cartridges
  const mem = P("membranes");
  const centers = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) centers.push(V(rx0 + p / 2 + i * p, base + p / 2 + j * p, zr));
  const fibreGeo = cylZ(0.0035, 0.0035, Lm * 0.96, 5);
  centers.forEach((c, k) => {
    const cut = k === 4;                                   // top-left cartridge is drawn cut open
    const r = dsh / 2;
    mem.add(mesh(cut ? cylZ(r, r, Lm, 36, true, Math.PI * 0.15, Math.PI * 1.45) : cylZ(r, r, Lm, 36), 0xbfe0e3, c));
    for (const s of [-1, 1]) {
      const zc = c.z + s * (Lm / 2 + 0.03);
      mem.add(mesh(cylZ(r * 1.06, r * 1.06, 0.03, 36), 0xcfcbc2, V(c.x, c.y, c.z + s * (Lm / 2 + 0.005))));
      mem.add(mesh(cylZ(r * 0.98, r * 0.4, 0.07, 28), 0xdedad1, V(c.x, c.y, zc + s * 0.03)));
      mem.add(mesh(cylZ(r * 0.22, r * 0.22, 0.06, 20), 0xdedad1, V(c.x, c.y, zc + s * 0.09)));
      for (let b = 0; b < 8; b++) { const an = (b / 8) * Math.PI * 2; mem.add(mesh(cylZ(0.006, 0.006, 0.04, 6), 0x8f8c85, V(c.x + Math.cos(an) * r * 1.0, c.y + Math.sin(an) * r * 1.0, c.z + s * (Lm / 2 + 0.005)))); }
    }
    for (const zz of [-Lm * 0.25, Lm * 0.25]) mem.add(mesh(new THREE.TorusGeometry(r * 1.01, 0.006, 6, 40), 0x2f8f9d, V(c.x, c.y, c.z + zz)));
    if (cut) {
      const n = 150, inst = new THREE.InstancedMesh(fibreGeo, new THREE.MeshBasicMaterial({ color: 0xefe2c0 }), n);
      const m4 = new THREE.Matrix4();
      for (let q = 0; q < n; q++) { const rr = Math.sqrt(Math.random()) * r * 0.9, an = Math.random() * Math.PI * 2; m4.makeTranslation(c.x + Math.cos(an) * rr, c.y + Math.sin(an) * rr, c.z); inst.setMatrixAt(q, m4); }
      mem.add(inst);
    }
  });
  // rack cradles
  for (const zz of [zb + 0.06, zf - 0.06]) mem.add(mesh(box(Wr + 0.04, 0.03, 0.05), 0x9a968d, V(rx0 + Wr / 2, base - 0.005, zz)));

  // --- vacuum manifold (top row ports up, bottom row ports down) + riser to the compressor
  const man = P("manifold"), yTop = base + Hr + 0.07, yBot = base - 0.045, xr = rx0 + Wr + 0.12;
  centers.forEach((c, k) => {
    const up = k >= 4, y1 = c.y + (up ? dsh / 2 : -dsh / 2), y2 = up ? yTop : yBot;
    man.add(mesh(cylY(0.018, 0.018, Math.abs(y2 - y1), 12), 0xc27a45, V(c.x, (y1 + y2) / 2, c.z - Lm * 0.3)));
  });
  man.add(mesh(cylX(0.032, 0.032, xr - rx0 + 0.02, 18), 0xc27a45, V((rx0 + xr) / 2 + 0.02, yTop, zr - Lm * 0.3)));
  man.add(mesh(cylX(0.032, 0.032, xr - rx0 + 0.02, 18), 0xc27a45, V((rx0 + xr) / 2 + 0.02, yBot, zr - Lm * 0.3)));
  man.add(mesh(cylY(0.034, 0.034, yTop - yBot, 18), 0xc27a45, V(xr + 0.02, (yTop + yBot) / 2, zr - Lm * 0.3)));

  // --- compressor
  const cmp = P("compressor"), cx = xr + 0.42, cy = base + 0.3, cz = zr - Lm * 0.3;
  cmp.add(mesh(cylX(0.1, 0.1, 0.3, 32), 0xe07a2e, V(cx + 0.17, cy, cz)));
  const fins = new THREE.InstancedMesh(cylX(0.112, 0.112, 0.006, 32), new THREE.MeshBasicMaterial({ color: 0xd8d4cb }), 10);
  const m4 = new THREE.Matrix4(); for (let i = 0; i < 10; i++) { m4.makeTranslation(cx + 0.05 + i * 0.024, cy, cz); fins.setMatrixAt(i, m4); }
  cmp.add(fins);
  cmp.add(mesh(new THREE.TorusGeometry(0.1, 0.045, 16, 48).rotateY(Math.PI / 2), 0xd9d5cc, V(cx - 0.02, cy, cz)));
  cmp.add(mesh(cylX(0.11, 0.11, 0.02, 40), 0xb9b5ac, V(cx + 0.01, cy, cz)));
  const imp = new THREE.Group(); imp.position.set(cx - 0.05, cy, cz); cmp.add(imp);
  imp.add(mesh(new THREE.ConeGeometry(0.035, 0.06, 20).rotateZ(Math.PI / 2), 0xc27a45, V(-0.02, 0, 0)));
  for (let i = 0; i < 9; i++) { const an = (i / 9) * Math.PI * 2, b = mesh(box(0.004, 0.07, 0.016), 0xc27a45, V(0, Math.cos(an) * 0.038, Math.sin(an) * 0.038)); b.rotation.x = an; imp.add(b); }
  rotors.push({ o: imp, axis: "x", speed: 24 });
  cmp.add(mesh(cylY(0.028, 0.028, 0.16, 16), 0xd9d5cc, V(cx - 0.02, cy + 0.13, cz + 0.07)));
  cmp.add(mesh(box(0.38, 0.04, 0.22), 0x6d6a64, V(cx + 0.12, cy - 0.12, cz)));
  cmp.add(mesh(cylX(0.034, 0.034, 0.1, 16), 0xc27a45, V(cx - 0.1, cy, cz)));
  // suction line from riser
  man.add(pipe([V(xr + 0.02, cy, cz), V(xr + 0.12, cy, cz), V(cx - 0.15, cy, cz)], 0.03, 0xc27a45));

  // --- condenser (behind the rack)
  const cond = P("condenser"), czc = zb - 0.42, cdep = (d.cond_rows || 4) * 0.022 + 0.02, cxm = rx0 + Wr / 2 + 0.25;
  const ybot = base;
  const nfin = Math.round(a / 0.008), finI = new THREE.InstancedMesh(box(0.0016, a, cdep), new THREE.MeshBasicMaterial({ color: 0xe4e1da }), nfin);
  for (let i = 0; i < nfin; i++) { m4.makeTranslation(cxm - a / 2 + (i + 0.5) * (a / nfin), ybot + a / 2, czc); finI.setMatrixAt(i, m4); }
  cond.add(finI);
  const nt = Math.floor(a / 0.0254), rows = d.cond_rows || 4, tubeI = new THREE.InstancedMesh(cylX(0.0048, 0.0048, a + 0.04, 8), new THREE.MeshBasicMaterial({ color: 0xc27a45 }), nt * rows);
  let q = 0; for (let r = 0; r < rows; r++) for (let i = 0; i < nt; i++) { m4.makeTranslation(cxm, ybot + 0.0127 + i * 0.0254 + (r % 2) * 0.0127, czc - cdep / 2 + 0.01 + r * 0.022); tubeI.setMatrixAt(q++, m4); }
  tubeI.count = q; cond.add(tubeI);
  for (const s of [-1, 1]) {
    cond.add(mesh(box(0.02, a + 0.06, cdep + 0.04), 0xb9b5ac, V(cxm + s * (a / 2 + 0.03), ybot + a / 2, czc)));
    cond.add(mesh(cylY(0.024, 0.024, a, 14), 0xc27a45, V(cxm + s * (a / 2 + 0.065), ybot + a / 2, czc)));
  }
  const nf = a > 1.0 ? 2 : 1, fd = Math.min(a * 0.46, 0.62);
  for (let k = 0; k < nf; k++) {
    const F = fan(fd, 0.08); F.g.position.set(cxm, ybot + a * (nf === 2 ? (k ? 0.74 : 0.26) : 0.5), czc - cdep / 2 - 0.08); F.g.rotation.y = Math.PI;
    cond.add(F.g); rotors.push({ o: F.rotor, axis: "z", speed: 6 });
  }
  // discharge line: compressor -> condenser inlet header (top right)
  cmp.add(pipe([V(cx - 0.02, cy + 0.2, cz + 0.07), V(cx - 0.02, ybot + a + 0.12, cz + 0.05), V(cxm + a / 2 + 0.065, ybot + a + 0.12, czc), V(cxm + a / 2 + 0.065, ybot + a, czc)], 0.026, 0xc27a45));

  // --- condensate pump + tank + tap
  const pump = P("pump"), px = cxm + a / 2 + 0.24, py = base + 0.08, pz = czc + 0.05;
  pump.add(mesh(cylX(0.05, 0.05, 0.12, 20), 0x4a4a48, V(px - 0.05, py, pz)));
  pump.add(mesh(box(0.09, 0.1, 0.1), 0xe8b43a, V(px + 0.05, py, pz)));
  pump.add(pipe([V(cxm + a / 2 + 0.065, ybot + 0.02, czc), V(px - 0.12, py, pz), V(px - 0.1, py, pz)], 0.016, 0xc27a45));
  const tank = P("tank"), tx = cx + 0.12, tw = 0.46, th = 0.36, td = 0.36, tz = Math.max(zf - 0.05, cz + 0.17 + td / 2);
  tank.add(mesh(box(tw, th, td), 0xdfe9ec, V(tx, base + th / 2, tz)));
  tank.add(mesh(box(tw - 0.03, th * 0.62, td - 0.03), 0x5aaecf, V(tx, base + th * 0.31 + 0.01, tz + 0.006)));
  tank.add(mesh(box(tw + 0.02, 0.025, td + 0.02), 0xcfcbc2, V(tx, base + th + 0.012, tz)));
  tank.add(mesh(cylZ(0.016, 0.016, 0.06, 14), 0x9a968d, V(tx, base + 0.08, tz + td / 2 + 0.03)));
  tank.add(pipe([V(tx, base + 0.08, tz + td / 2 + 0.06), V(tx, base + 0.06, tz + td / 2 + 0.1), V(tx, base + 0.0, tz + td / 2 + 0.105)], 0.012, 0x9a968d));
  for (let k = 0; k < 3; k++) tank.add(mesh(cylY(0.03, 0.03, 0.14, 16), [0x4a4a48, 0x9b86d6, 0xf0ebe0][k], V(tx - 0.13 + k * 0.08, base + th + 0.1, tz - 0.08)));
  pump.add(pipe([V(px + 0.1, py, pz), V(px + 0.16, py + 0.25, pz + 0.2), V(tx + 0.1, base + th + 0.2, tz - 0.08), V(tx + 0.03, base + th + 0.17, tz - 0.08)], 0.014, 0xc27a45));

  // --- intake fan + plenum (front)
  const fanP = P("fan"), fdia = Math.min(Hr * 0.92, 0.7), fzc = zf + 0.24;
  const F = fan(fdia, 0.1, 0x4a4a48); F.g.position.set(rx0 + Wr / 2, base + Hr / 2, fzc); fanP.add(F.g); rotors.push({ o: F.rotor, axis: "z", speed: -8 });
  const plW = Wr + 0.04, plH = Hr + 0.04, plD = 0.22;
  for (const [w, h, dd, x, y, z] of [[plW, 0.02, 0.02, 0, plH / 2, plD / 2], [plW, 0.02, 0.02, 0, -plH / 2, plD / 2], [0.02, plH, 0.02, plW / 2, 0, plD / 2], [0.02, plH, 0.02, -plW / 2, 0, plD / 2],
    [plW, 0.02, 0.02, 0, plH / 2, -plD / 2], [plW, 0.02, 0.02, 0, -plH / 2, -plD / 2], [0.02, plH, 0.02, plW / 2, 0, -plD / 2], [0.02, plH, 0.02, -plW / 2, 0, -plD / 2],
    [0.02, 0.02, plD, plW / 2, plH / 2, 0], [0.02, 0.02, plD, -plW / 2, plH / 2, 0], [0.02, 0.02, plD, plW / 2, -plH / 2, 0], [0.02, 0.02, plD, -plW / 2, -plH / 2, 0]])
    fanP.add(mesh(box(w, h, dd), 0x9a968d, V(rx0 + Wr / 2 + x, base + Hr / 2 + y, zf + 0.13 + z)));

  // --- skid + frame (left bay holds the battery and controller)
  const fr = P("frame"), x0 = rx0 - 0.66, x1 = Math.max(px + 0.12, tx + tw / 2 + 0.06), z0 = czc - cdep / 2 - 0.2, z1 = Math.max(fzc + 0.12, tz + td / 2 + 0.16), top = Math.max(base + a + 0.18, yTop + 0.1);
  for (const [w, dd, x, z] of [[x1 - x0, 0.05, (x0 + x1) / 2, z0], [x1 - x0, 0.05, (x0 + x1) / 2, z1], [0.05, z1 - z0, x0, (z0 + z1) / 2], [0.05, z1 - z0, x1, (z0 + z1) / 2]])
    fr.add(mesh(box(w, 0.07, dd), 0x8f8c85, V(x, 0.035, z)));
  for (const x of [x0, x1]) for (const z of [z0, z1]) fr.add(mesh(box(0.04, top, 0.04), 0xb9b5ac, V(x, top / 2, z)));
  for (const z of [z0, z1]) fr.add(mesh(box(x1 - x0, 0.04, 0.04), 0xb9b5ac, V((x0 + x1) / 2, top, z)));
  for (const x of [x0, x1]) fr.add(mesh(box(0.04, 0.04, z1 - z0), 0xb9b5ac, V(x, top, (z0 + z1) / 2)));

  // --- solar roof: 5 m2 in three panels, tilted toward the front, on posts from the frame top
  const pv = P("pv"), th0 = 0.2, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
  const Wc = x1 - x0 + 0.3, Dc = 5 / Wc, hc = top + 0.2 + (Dc / 2) * Math.sin(th0);
  const roof = new THREE.Group(); roof.position.set(xm, hc, zm); roof.rotation.x = th0; pv.add(roof);
  const cellTex = solarTexture();
  for (let k = 0; k < 3; k++) {
    const w = Wc / 3, xk = -Wc / 2 + w * (k + 0.5);
    roof.add(mesh(box(w - 0.02, 0.035, Dc), 0xd9d5cc, V(xk, 0, 0)));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, Dc - 0.04).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: cellTex }));
    face.position.set(xk, 0.019, 0); roof.add(face);
  }
  for (const zz of [-Dc / 2 + 0.1, Dc / 2 - 0.1]) roof.add(mesh(box(Wc, 0.04, 0.05), 0x8f8c85, V(0, -0.04, zz)));
  const yUnder = (z) => hc - (z - zm) * Math.tan(th0) - 0.06;
  for (const x of [x0, x1]) for (const z of [z0, z1]) { const h = yUnder(z) - top; pv.add(mesh(box(0.04, h, 0.04), 0x8f8c85, V(x, top + h / 2, z))); }

  // --- battery + controller in the left bay
  const bat = P("battery"), bx = rx0 - 0.36, bz = zr + 0.05;
  bat.add(mesh(box(0.4, 0.3, 0.34), 0x4f9a6b, V(bx, base + 0.15, bz)));
  bat.add(mesh(box(0.3, 0.2, 0.1), 0xe8b43a, V(bx, base + 0.4, bz + 0.08)));
  bat.add(mesh(box(0.14, 0.07, 0.01), 0x2f8f9d, V(bx, base + 0.42, bz + 0.135)));
  bat.add(pipe([V(x0 + 0.03, yUnder(z0), z0 + 0.03), V(x0 + 0.05, top * 0.6, z0 + 0.05), V(x0 + 0.08, base + 0.5, bz), V(bx - 0.1, base + 0.5, bz + 0.08)], 0.011, 0x3b3a36));
  bat.add(pipe([V(bx + 0.15, base + 0.45, bz + 0.08), V(bx + 0.24, base + 0.4, zf), V(rx0 + 0.05, base + Hr / 2, fzc)], 0.01, 0x3b3a36));

  ORDER.forEach((id) => root.add(P(id)));
  const flows = flowPaths({ rx0, Wr, Hr, base, zf, zb, zr, Lm, cx, cy, cz, cxm, a, czc, px, py, pz, tx, tz, th, fzc, yTop, xr });
  return { root, parts, rotors, flows, dims: { x0, x1, z0, z1, top, hc } };
}

function flowPaths(g) {
  const out = [];
  for (let k = 0; k < 6; k++) {
    const x = g.rx0 + g.Wr * (0.15 + 0.14 * k), y = g.base + g.Hr * (0.3 + 0.08 * (k % 3));
    out.push({ kind: "air", curve: new THREE.CatmullRomCurve3([V(x, y, g.zf + 1.0), V(x, y, g.fzc), V(x, y, g.zf), V(x, y, g.zb), V(x, y + 0.1, g.zb - 0.25)]) });
  }
  out.push({ kind: "vap", curve: new THREE.CatmullRomCurve3([V(g.rx0 + 0.1, g.yTop, g.zr - g.Lm * 0.3), V(g.xr, g.yTop, g.zr - g.Lm * 0.3), V(g.xr + 0.02, g.cy, g.cz), V(g.cx - 0.12, g.cy, g.cz)]) });
  out.push({ kind: "vap", curve: new THREE.CatmullRomCurve3([V(g.cx - 0.02, g.cy + 0.2, g.cz + 0.07), V(g.cx - 0.02, g.base + g.a + 0.12, g.cz + 0.05), V(g.cxm + g.a / 2 + 0.065, g.base + g.a + 0.12, g.czc), V(g.cxm + g.a / 2 + 0.065, g.base + 0.05, g.czc)]) });
  out.push({ kind: "liq", curve: new THREE.CatmullRomCurve3([V(g.cxm + g.a / 2 + 0.065, g.base + 0.02, g.czc), V(g.px - 0.1, g.py, g.pz), V(g.px + 0.16, g.py + 0.25, g.pz + 0.2), V(g.tx + 0.03, g.base + g.th + 0.17, g.tz - 0.08)]) });
  return out;
}

function solarTexture() {
  const c = document.createElement("canvas"); c.width = 360; c.height = 600;
  const x = c.getContext("2d");
  x.fillStyle = "#e9eef3"; x.fillRect(0, 0, 360, 600);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { x.fillStyle = "#3f6fb5"; x.fillRect(6 + i * 58.5, 6 + j * 59, 54, 55); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- viewer ----------
const EXPL = { frame: [0, 0, 0], pv: [0, 1.9, 0], battery: [-1.5, 0, 0.3], fan: [0, 0.05, 1.6], membranes: [0, 1.0, 0.95],
  manifold: [0, 1.25, -0.55], compressor: [1.7, 0.75, 0.15], condenser: [0, 0.45, -1.9], pump: [1.7, 0.05, -1.5], tank: [1.75, 0.25, 1.05] };

export function createModuleViewer(container, ui) {
  const S = createSketch(container, { fov: 30, near: 0.1, far: 40, lineWidth: 1.15, preserve: true });
  const { scene, camera, controls } = S;
  controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 1; controls.maxDistance = 14; controls.autoRotateSpeed = 0.7;
  const dotGeo = new THREE.SphereGeometry(1, 10, 8);
  let U = null, info = null, explode = 0, explodeT = 0, focused = null, hover = null, labelsOn = false, flowOn = true;
  let tween = null, home = null, first = true;
  const labels = {}, mats = {}, base = {}, dots = [];

  function build(d) {
    if (U) { U.root.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); }); scene.remove(U.root); U.root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); dots.forEach((p) => scene.remove(p.m)); dots.length = 0; }
    U = buildUnit(d); info = partInfo(d);
    scene.add(U.root);
    for (const id of ORDER) {
      const g = U.parts[id]; base[id] = g.position.clone(); mats[id] = [];
      g.traverse((o) => { if (o.isMesh) { o.userData.part = id; if (!o.material.map) mats[id].push({ m: o.material, c: o.material.color.clone() }); } });
      const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(new THREE.Vector3());
      const el = document.createElement("button"); el.className = "plabel"; el.type = "button"; el.textContent = info[id].name;
      el.addEventListener("click", (e) => { e.stopPropagation(); focus(id); });
      const l = new CSS2DObject(el); l.position.copy(c).setY(bb.max.y + 0.05); g.add(l); labels[id] = { el, l };
    }
    for (const f of U.flows) {
      const n = f.kind === "air" ? 7 : 10, r = f.kind === "air" ? 0.022 : 0.018, col = { air: 0xbfe3e8, vap: 0xf4f1ea, liq: 0x3c7dbf }[f.kind];
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: col })); m.scale.setScalar(r); scene.add(m); dots.push({ m, f, t: i / n }); }
    }
    const bb = new THREE.Box3().setFromObject(U.root), ctr = bb.getCenter(new THREE.Vector3());
    const rad = bb.getBoundingSphere(new THREE.Sphere()).radius;
    const vf = (camera.fov * Math.PI) / 360, hf = Math.atan(Math.tan(vf) * camera.aspect);
    const dist = (rad / Math.sin(Math.min(vf, hf))) * 0.82;
    home = { pos: ctr.clone().add(V(0.55, 0.55, 1).normalize().multiplyScalar(dist)), target: ctr.clone().setY(ctr.y * 0.8) };
    if (!focused) {
      const k = explodeT ? 1.75 : 1, tgt = home.target.clone().add(V(0, explodeT ? 0.7 : 0, 0));
      const pos = home.target.clone().add(home.pos.clone().sub(home.target).multiplyScalar(k));
      if (first) { camera.position.copy(pos); controls.target.copy(tgt); first = false; } else tweenTo(pos, tgt);
    }
    ui.onParts(ORDER.map((id) => [id, info[id].name]));
    if (focused) ui.onFocus(focused, info[focused]);
  }

  function tweenTo(pos, target, dur = 0.9) { tween = { t: 0, dur, p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: target }; }
  function focus(id) {
    if (!id) { focused = null; ui.onFocus(null); tweenTo(home.pos.clone(), home.target.clone()); return; }
    focused = id; ui.onFocus(id, info[id]);
    if (id === "frame") { tweenTo(home.pos.clone(), home.target.clone()); return; }
    const bb = new THREE.Box3().setFromObject(U.parts[id]), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
    const dir = camera.position.clone().sub(controls.target).normalize();
    if (id === "condenser") dir.set(0.5, 0.45, -1).normalize();
    tweenTo(c.clone().add(dir.multiplyScalar(Math.max(0.9, Math.max(s.x, s.y, s.z) * 2.1))), c);
  }

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(ev) {
    const r = S.renderer.domElement.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObject(U.root, true).filter((h) => h.object.userData.part);
    const nonFrame = hits.find((h) => h.object.userData.part !== "frame");
    return (nonFrame || hits[0])?.object.userData.part || null;
  }
  let down = null;
  const cv = S.renderer.domElement;
  cv.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
  cv.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) { down = null; return; }
    down = null; const id = pick(e); if (id) focus(id); else if (focused) focus(null);
  });
  cv.addEventListener("pointermove", (e) => { if (e.buttons) return; const id = pick(e); if (id !== hover) { hover = id; cv.style.cursor = id ? "pointer" : "grab"; } });
  cv.addEventListener("pointerleave", () => (hover = null));
  controls.addEventListener("start", () => (tween = null));

  const tmp = new THREE.Vector3(), HL = new THREE.Color(0xf3c95a);
  S.onFrame = (dt) => {
    if (!U) return;
    explode += (explodeT - explode) * Math.min(1, dt * 3);
    const e = ease(Math.min(1, Math.max(0, explode)));
    for (const id of ORDER) {
      U.parts[id].position.copy(base[id]).add(tmp.set(...EXPL[id]).multiplyScalar(e));
      const ghost = focused && focused !== id && focused !== "frame";
      for (const s of mats[id]) {
        if (ghost) s.m.color.setHex(PAPER);
        else if (hover === id && !focused) s.m.color.copy(s.c).lerp(HL, 0.45);
        else s.m.color.copy(s.c);
      }
      const show = labelsOn || e > 0.6 || hover === id || focused === id;
      labels[id].el.classList.toggle("show", show && !(focused && focused !== id));
      labels[id].el.classList.toggle("active", focused === id);
    }
    for (const r of U.rotors) r.o.rotation[r.axis] += dt * r.speed;
    const showDots = flowOn && e < 0.15 && !focused;
    for (const p of dots) {
      p.m.visible = showDots;
      if (!showDots) continue;
      p.t = (p.t + dt * (p.f.kind === "air" ? 0.12 : 0.2)) % 1;
      p.f.curve.getPointAt(p.t, p.m.position);
    }
    if (tween) {
      tween.t += dt / tween.dur; const k = ease(Math.min(1, tween.t));
      camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.t0, tween.t1, k);
      if (tween.t >= 1) tween = null;
    }
  };

  return {
    S, build, focus,
    explode(on) { explodeT = on ? 1 : 0; if (!focused && home) { const k = on ? 1.75 : 1; tweenTo(home.target.clone().add(home.pos.clone().sub(home.target).multiplyScalar(k)), home.target.clone().add(V(0, on ? 0.7 : 0, 0))); } },
    flow(on) { flowOn = on; }, labels(on) { labelsOn = on; }, spin(on) { controls.autoRotate = on; },
    next(step) { const i = ORDER.indexOf(focused); focus(ORDER[(i + step + ORDER.length) % ORDER.length]); },
    anchors() {
      const out = {};
      for (const id of ORDER) {
        const c = new THREE.Box3().setFromObject(U.parts[id]).getCenter(new THREE.Vector3());
        if (id === "pv") c.y = new THREE.Box3().setFromObject(U.parts[id]).max.y - 0.15;
        const p = c.project(camera); out[id] = [(p.x + 1) / 2, (1 - p.y) / 2];
      }
      return out;
    },
    mode(m) {
      const T = THREE.MOUSE, R = THREE.TOUCH;
      controls.mouseButtons = m === "pan" ? { LEFT: T.PAN, MIDDLE: T.DOLLY, RIGHT: T.ROTATE } : { LEFT: T.ROTATE, MIDDLE: T.DOLLY, RIGHT: T.PAN };
      controls.touches = m === "pan" ? { ONE: R.PAN, TWO: R.DOLLY_ROTATE } : { ONE: R.ROTATE, TWO: R.DOLLY_PAN };
      controls.screenSpacePanning = true;
    },
    get focused() { return focused; }, get info() { return info; }
  };
}
