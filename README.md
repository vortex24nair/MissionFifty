<p align="center">
  <img src="assets/readme/hero.jpg" alt="Mission Fifty: a solar-roofed atmospheric water harvester, drawn in pencil" width="100%">
</p>

<h1 align="center">Mission Fifty</h1>
<p align="center"><b>50 litres of clean water per person, every day, pulled out of the air with sunlight.</b><br>
The first mission of <b>AlchemAir</b>.</p>

<p align="center">
  <a href="https://YOUR-USERNAME.github.io/MissionFifty/"><b>→ Open the interactive notebook</b></a>
  &nbsp;·&nbsp; spin the 3D unit &nbsp;·&nbsp; take it apart &nbsp;·&nbsp; click anywhere on the globe
</p>

---

## There is a lake above your head

The atmosphere holds about six times more fresh water than all the world's rivers combined, and it is everywhere: over deserts, over inland towns, over cities at the end of failing pipes. Meanwhile **4 billion people** face severe water scarcity at least one month a year, and **1 in 4 people** still lack safely managed drinking water.

Desalination works at the coast. But every kilometre of pipe and every metre of lift inland adds cost and energy, and the people with the least water are usually the farthest from the sea.

**Mission Fifty is a machine that makes water where people live, from the air around them, powered by the roof over it.**

<p align="center">
  <img src="assets/readme/process.jpg" alt="How it works: humid air, hollow fibres, vapour compressor, finned condenser, condensate pump, tank" width="100%">
</p>

## The idea: move water with work, not heat

Most air-to-water machines either chill air below its dew point, which fails in dry or cold air, or soak water into a desiccant and **boil it back out**, paying the full latent heat of about **2,442 kJ for every kilogram**.

Mission Fifty does neither:

1. **Hollow fibres.** Humid air flows through hair-thin membrane fibres. A vacuum on the outside pulls only the water vapour through the walls; the air stays behind.
2. **A water-vapour compressor.** It lifts that pure vapour just enough to condense against outside air. It pays for the pressure lift, not the phase change: ideally about **95 kJ/kg at a 2:1 ratio, roughly 25× less** than boiling.
3. **A finned condenser and a pump.** Vapour turns to liquid just above air temperature, with no refrigerant and no frosted coil; a small pump returns it to normal pressure, then it is filtered, UV-treated and remineralised.

Every load is electric, so a solar roof can power the whole machine.

## Prototype 1, the current design

<p align="center">
  <img src="assets/readme/exploded.jpg" alt="Exploded pencil sketch of prototype 1 with each part labelled" width="85%">
</p>

Prototype 1 is not a guess. Every part is sized by my exergy model of the process. The model runs a differential-evolution optimiser over how much vapour to remove and how big the membrane cartridges must be, for **50 L/day** in any climate. Prototype 1 has:

- **8 hollow-fibre cartridges** in parallel (Bui et al. 2022 membrane; 0.17–0.36 m shells depending on climate)
- **1 single-stage vapour compressor** (70% efficient, pressure ratio about 2–9)
- **1 finned air-cooled condenser** (4 rows, about 1.4–1.7 m² face)
- **A 5 m² solar roof** with a battery for night-time running

In the notebook you can rotate it, explode it, switch it between seven climates and watch it resize, and click any part for its real numbers.

<p align="center">
  <img src="assets/readme/climates.jpg" alt="Energy per kilogram of water for prototype 1, a dew harvester and the thermodynamic limit in seven climates" width="100%">
</p>

The results so far:

- **In the humid tropics** prototype 1 needs about **54 Wh per litre**, roughly the same as a dew harvester.
- **In Denver** a dew harvester needs about **7× more**; in freezing Urumqi and Yakutsk it can't run at all, while prototype 1 still can.
- **In hot, dry Riyadh** it uses the most energy per litre of any climate here, yet still about 3× less than a dew harvester (722 vs 2,285 kJ/kg).

## Where it works on Earth

<p align="center">
  <img src="assets/readme/globes.jpg" alt="Two pencil-shaded globes: extra power needed after 5 m² of solar, and which water option needs the least extra power" width="100%">
</p>

I ran the model across every 0.5° patch of land using monthly climate data. It compares prototype 1 against a dew harvester, a solar-thermal desiccant harvester, and **seawater desalination piped inland** (energy for salinity, distance and elevation).

- **Left globe:** how much power is still needed after a 5 m² solar roof. Blue means the sun covers it completely.
- **Right globe:** which option needs the least extra power. Orange is prototype 1; green is desalination plus pipeline.

On the site, both globes spin and are clickable: pick any country to see its numbers for the worst, best, driest, hottest and coldest months.

<p align="center">
  <img src="assets/readme/site-cover.jpg" alt="The Mission Fifty notebook website" width="85%">
</p>

## Why I'm building this

I started with a question: **what is the least energy it can possibly take to pull a litre of water out of the air, and how close can a real machine get?**

That question led to an exergy analysis of membrane-based harvesting, and to the realisation that the expensive step everyone pays for, the phase change, doesn't have to be paid as heat at all.

The parts already exist in other industries. Water-selective membranes and vapour compressors were built for dehumidifying buildings, where water is a waste product. **Nobody has packaged them to make drinking water.** I want to.

**My goals:**

1. **Prove it on the bench.** Measure membrane flux and compressor work, and check them against the model.
2. **Build prototype 1** and run it on sunlight through every season at a real, water-stressed inland site.
3. **Shrink it to a product** a family can own, so that no one's daily 50 litres depends on a pipe, a truck or a coastline.

The biggest open problem: no one sells a cheap water-vapour compressor at this size yet. Whoever builds it owns the category.

## Product targets

| | Prototype 1 (current design) | Product target | How the target was set |
|---|---|---|---|
| **Water** | 50 L/day | **50 L/day per module** | The UN basic-needs minimum for one person (50–100 L/day); one module per person, stack for more |
| **Size** | about 2.4–3.3 × 1.4–1.8 × 2 m | **0.5 × 0.5 × 0.8 m + a 1 m² panel** | Small enough for a balcony or a small yard, so renters can own one too |
| **Energy** | 54–200 Wh/L | **≤ 18 Wh/L** | What 1 m² of 20% panel delivers on a 5 kWh/m² day, spread over 50 L |
| **Price** | not yet costed | **≤ $1,200** | Pays for itself in under 12 months against bottled and trucked water (about $1,400 a year for 50 L/day) |

The gap between those two columns *is* the mission. Closing it is mostly a compressor and membrane cost-and-efficiency problem, which is exactly what the bench rig is for.

---

<p align="center">
  <a href="https://YOUR-USERNAME.github.io/MissionFifty/"><b>Explore the notebook →</b></a><br>
  <sub>Ishan Nair · founder, AlchemAir · reach me through the contact page</sub>
</p>

<details>
<summary><b>Running and editing the site</b></summary>

- Preview locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000 (3D views don't load from `file://`).
- Contact email and optional Formspree endpoint: top of `js/main.js`.
- Page text: `index.html` · 3D unit: `js/module3d.js` · pencil renderer: `js/sketch3d.js` · globes: `js/globe.js` · hand-drawn charts: `js/charts.js` · page transitions: `js/book.js`.
- Data: `data/design_points.json` (optimiser runs at 50 L/day) and `data/layers/*.png` (0.5° world grids read back from the published maps).

**Sources:** Mekonnen & Hoekstra, *Sci. Adv.* (2016); WHO/UNICEF JMP (2025); Jasechko et al., *Nature* (2024); Claridge et al., *Int. J. Refrig.* (2019); Bui et al., *Applied Energy* (2022); Oh et al., *Appl. Therm. Eng.* (2025); WorldClim 2.1; NOAA World Ocean Atlas 2023; Elimelech & Phillip, *Science* (2011).
Libraries: three.js, d3, topojson-client, rough.js. Fonts: Caveat and Kalam (SIL OFL).
</details>
