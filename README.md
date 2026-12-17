# AlchemAir design notebook (website)

A sketchbook-style site: pencil-drawn 3D unit you can rotate, explode and click; two clickable 3D globes of the world-map results; crumpled-page transitions. Static files only, so it runs on GitHub Pages with no build step.

## Put it on GitHub Pages
1. Create a repository and upload everything in this folder (keep the folders and the `.nojekyll` file).
2. Settings → Pages → Source: **Deploy from a branch**, branch **main**, folder **/ (root)** → Save.
3. The site appears at the address shown there within a minute or two.

## Edit first
`js/main.js`, top two lines: your email, and optionally a Formspree endpoint so the contact form sends without opening the visitor's email app.

## Where things live
- Page text: `index.html` (one `<section class="page">` per notebook page; tabs are made from `data-tab`)
- Pencil look of the 3D views: `js/sketch3d.js` · the unit: `js/module3d.js` · globes: `js/globe.js`
- Hand-drawn charts: `js/charts.js` (rough.js) · page-crumple transition: `js/book.js`
- Data: `data/design_points.json` (optimiser runs of `cclawh_model.py` at 50 L/day), `data/layers/*.png` (0.5° grids read back from the `world_map.py` figures; see the Sources page)

## Preview locally
Browsers block the 3D views from `file://`, so run `python3 -m http.server 8000` in this folder and open http://localhost:8000.

Libraries: three.js (MIT), d3 (ISC), topojson-client (ISC), rough.js (MIT), Caveat & Kalam fonts (OFL), Natural Earth borders (public domain).
