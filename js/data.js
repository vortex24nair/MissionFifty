// Gridded results recovered from the world_map.py figures: 0.5-degree cells, lon -180..180, lat 85..-60.
export const NX = 720, NY = 290;
export const SC_EXTRA = ["worst", "mean", "best", "driest", "humid", "hottest", "coldest"];
export const SC_WIN = ["coldest", "hottest", "humid", "driest", "best"];
export const SC_LABEL = { worst: "worst month", mean: "annual mean", best: "best month", driest: "driest month", humid: "most humid month", hottest: "hottest month", coldest: "coldest month", zero: "share of year at zero" };
export const TECH = ["", "Dew", "CCLAWH", "Desiccant", "Reversible AWH", "SWRO", "None can deliver"];
export const TECH_LABEL = { Dew: "dew harvester", CCLAWH: "CCLAWH (current design)", Desiccant: "desiccant (solar thermal)", "Reversible AWH": "ideal harvester, no PV", SWRO: "desalination + pipe", "None can deliver": "none can deliver" };
export const TECH_RGB = { Dew: [60, 125, 191], CCLAWH: [224, 122, 46], Desiccant: [232, 180, 58], "Reversible AWH": [213, 138, 184], SWRO: [79, 154, 107], "None can deliver": [150, 148, 142] };

function loadGray(url) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, im.width, im.height).data, out = new Uint8Array(im.width * im.height);
      for (let i = 0; i < out.length; i++) out[i] = d[i * 4];
      res(out);
    };
    im.onerror = rej; im.src = url;
  });
}

let cache = null;
export function loadData() {
  if (cache) return cache;
  const keys = [...SC_EXTRA.map((s) => "extra_" + s), ...SC_WIN.flatMap((s) => ["winall_" + s, "winreal_" + s]), "zerofrac", "country"];
  cache = Promise.all([...keys.map((k) => loadGray(`data/layers/${k}.png`)), fetch("data/countries.json").then((r) => r.json())]).then((arr) => {
    const L = {}; keys.forEach((k, i) => (L[k] = arr[i]));
    const names = arr[keys.length];
    const byCountry = names.map(() => []);
    for (let i = 0; i < NX * NY; i++) if (L.country[i]) byCountry[L.country[i] - 1].push(i);
    const cosw = new Float32Array(NY); for (let j = 0; j < NY; j++) cosw[j] = Math.cos(((84.75 - 0.5 * j) * Math.PI) / 180);
    return { L, names, byCountry: byCountry.map((a) => Int32Array.from(a)), cosw };
  });
  return cache;
}

export const extraVal = (c) => (c === 0 ? null : c === 1 ? "none" : c === 2 ? 0 : (c - 3) * 0.2);
export const zeroVal = (c) => (c === 0 ? null : (c - 1) / 2);
export const cellOf = (lon, lat) => {
  if (lat > 85 || lat < -60) return -1;
  const i = Math.min(NX - 1, Math.max(0, Math.floor((lon + 180) / 0.5))), j = Math.min(NY - 1, Math.max(0, Math.floor((85 - lat) / 0.5)));
  return j * NX + i;
};
