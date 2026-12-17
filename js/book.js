// Page-by-page notebook with a crumple-and-toss transition.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function createBook({ onShow }) {
  const pages = [...document.querySelectorAll(".page")];
  const tabs = document.getElementById("tabs");
  const disp = document.getElementById("crumple-disp");
  let cur = 0, busy = false;

  pages.forEach((p, i) => {
    const sheet = p.querySelector(".sheet");
    sheet.insertAdjacentHTML("afterbegin", '<div class="rings" aria-hidden="true"></div>');
    sheet.insertAdjacentHTML("beforeend", `<div class="crease" aria-hidden="true"></div><span class="pgnum">${i + 1}</span>` +
      (i < pages.length - 1 ? '<button class="turn" aria-label="Next page"><span>turn →</span></button>' : ""));
    const b = document.createElement("button");
    b.type = "button"; b.textContent = p.dataset.tab; b.addEventListener("click", () => go(i));
    tabs.appendChild(b);
    sheet.querySelector(".turn")?.addEventListener("click", () => go(i + 1));
    p.setAttribute("aria-hidden", "true");
  });
  document.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => go(+b.dataset.goto)));

  function mark(i) {
    pages.forEach((p, k) => { p.classList.toggle("current", k === i); p.setAttribute("aria-hidden", k === i ? "false" : "true"); p.inert = k !== i; });
    [...tabs.children].forEach((b, k) => b.setAttribute("aria-current", k === i));
    const t = tabs.children[i]; t?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    if (location.hash !== "#" + (i + 1)) history.replaceState(null, "", "#" + (i + 1));
    onShow?.(i, pages[i]);
  }

  function animate(dur, fn) {
    return new Promise((res) => {
      const t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / dur); fn(k); k < 1 ? requestAnimationFrame(step) : res(); };
      requestAnimationFrame(step);
    });
  }

  async function go(i, instant = false) {
    i = Math.max(0, Math.min(pages.length - 1, i));
    if (i === cur || busy) return;
    const from = pages[cur], to = pages[i], dir = i > cur ? 1 : -1;
    if (instant || reduce) { cur = i; mark(i); return; }
    busy = true;
    const fs = from.querySelector(".sheet"), fc = fs.querySelector(".crease");
    const ts = to.querySelector(".sheet"), tc = ts.querySelector(".crease");
    from.classList.add("leaving"); to.classList.add("entering");
    // incoming page waits underneath, slightly crumpled
    ts.style.transform = "scale(.97)"; tc.style.opacity = ".4";
    fs.style.filter = "url(#crumple)";
    const rot = dir * (160 + Math.random() * 60), tx = dir * 46, ty = 58;
    await animate(760, (k) => {
      const e = ease(k);
      disp.setAttribute("scale", (e * 150).toFixed(1));
      fs.style.transform = `translate(${tx * e}vw, ${ty * e * e}vh) rotate(${rot * e}deg) scale(${1 - 0.86 * e})`;
      fs.style.borderRadius = `${e * 48}%`;
      fc.style.opacity = Math.min(1, e * 1.6).toFixed(2);
      fs.style.opacity = k > 0.82 ? (1 - (k - 0.82) / 0.18).toFixed(2) : "1";
    });
    from.classList.remove("leaving", "current");
    [fs, fc].forEach((el) => el.removeAttribute("style"));
    disp.setAttribute("scale", "0");
    cur = i; mark(i); to.classList.remove("entering");
    await animate(520, (k) => {
      const e = ease(k);
      ts.style.transform = `scale(${0.97 + 0.03 * e})`;
      tc.style.opacity = (0.4 * (1 - e)).toFixed(2);
    });
    [ts, tc].forEach((el) => el.removeAttribute("style"));
    busy = false;
  }

  // wheel / keys / swipe
  let acc = 0, lastTurn = 0;
  addEventListener("wheel", (e) => {
    const c = pages[cur].querySelector(".content");
    if (e.target.closest(".viewer, .specs, .parts, .infocard")) return;      // 3D viewers use the wheel to zoom
    const atEnd = c.scrollTop + c.clientHeight >= c.scrollHeight - 2, atTop = c.scrollTop <= 0;
    if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atTop)) { acc = 0; return; }
    acc += e.deltaY;
    if (Math.abs(acc) > 140 && performance.now() - lastTurn > 1300) { lastTurn = performance.now(); go(cur + Math.sign(acc)); acc = 0; }
  }, { passive: true });
  addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select")) return;
    if (["ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); go(cur + 1); }
    if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  });
  let sx = null, sy = null;
  addEventListener("touchstart", (e) => { if (e.target.closest(".viewer")) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  addEventListener("touchend", (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1));
    sx = null;
  });

  addEventListener("hashchange", () => { const n = parseInt(location.hash.slice(1)); if (n) go(n - 1); });
  const start = Math.max(0, Math.min(pages.length - 1, (parseInt(location.hash.slice(1)) || 1) - 1));
  cur = start; mark(start);
  return { go, get current() { return cur; }, pages };
}
