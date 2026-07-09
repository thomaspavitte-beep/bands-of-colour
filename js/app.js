import { generate, DEFAULT_PARAMS, CANVAS } from "./engine.js";
import { renderSVG } from "./render.js";
import { certificate, shortTitle } from "./certificate.js";
import { PALETTES, PALETTE_KEYS } from "./palettes.js";

const FAV_KEY = "solLewitt.favourites";
const $ = (id) => document.getElementById(id);

// ---- single state object (mutated in place, never reassigned) ----
const state = {
  seed: 1000 + Math.floor(Math.random() * 9000),
  params: structuredClone(DEFAULT_PARAMS),
};
let showCert = true;
let reveal = true;       // draw-on animation (view pref, not part of the artwork)
let revealSpeed = 1;     // 0.5 (slow) .. 2.5 (fast)

// ---- palette dropdown ----
const paletteSel = $("palette");
PALETTE_KEYS.forEach((k) => {
  const o = document.createElement("option");
  o.value = k; o.textContent = PALETTES[k].name;
  paletteSel.appendChild(o);
});

// ---- render ----
function currentComposition() {
  return generate(state.seed, state.params);
}
// Paint each band in sequence — like an assistant drawing the wall band by band.
// Radial fields fill outer→inner (DOM order); straight fields sweep across.
function animateReveal() {
  if (!reveal) return;
  const s = revealSpeed;
  const dur = 0.5 / s;              // per-band fade
  const cascade = 0.14 / s;         // head-start between panels
  const groups = [...document.querySelectorAll("#frame g[clip-path]")];
  groups.forEach((g, gi) => {
    const bands = [...g.querySelectorAll(".band")];
    const n = Math.max(1, bands.length);
    const stagger = Math.min(0.045, (1.0 / s) / n); // whole panel ≈ 1s
    bands.forEach((b, i) => {
      b.classList.add("reveal");
      b.style.animationDuration = dur + "s";
      b.style.animationDelay = (gi * cascade + i * stagger).toFixed(3) + "s";
    });
  });
}

function draw() {
  const comp = currentComposition();
  $("frame").innerHTML = renderSVG(comp);
  animateReveal();
  $("title").textContent = shortTitle(comp);
  const certEl = $("cert");
  certEl.textContent = certificate(comp);
  certEl.classList.toggle("hidden", !showCert);
  syncControls();
  writeHash();
}

// ---- controls <-> state ----
function syncControls() {
  $("seed").value = state.seed;
  const p = state.params;
  const set = (id, v) => { $(id).value = v; const lbl = $(id + "-v"); if (lbl) lbl.textContent = v; };
  set("complexity", p.complexity);
  set("bandWidth", p.bandWidth);
  set("gutter", p.gutter);
  set("border", p.border);
  { const v = Math.round(p.diagonalChance * 100); $("diagonal").value = v; $("diagonal-v").textContent = v + "%"; }
  paletteSel.value = p.palette;
  set("w-straight", p.weights.straight);
  set("w-arc", p.weights.arc);
  set("w-concentric", p.weights.concentric);
}

function bindRange(id, apply) {
  $(id).addEventListener("input", (e) => {
    apply(parseInt(e.target.value, 10));
    draw();
  });
}
bindRange("complexity", (v) => (state.params.complexity = v));
bindRange("bandWidth", (v) => (state.params.bandWidth = v));
bindRange("gutter", (v) => (state.params.gutter = v));
bindRange("border", (v) => (state.params.border = v));
bindRange("diagonal", (v) => (state.params.diagonalChance = v / 100));
bindRange("w-straight", (v) => (state.params.weights.straight = v));
bindRange("w-arc", (v) => (state.params.weights.arc = v));
bindRange("w-concentric", (v) => (state.params.weights.concentric = v));
paletteSel.addEventListener("change", (e) => { state.params.palette = e.target.value; draw(); });

// ---- seed nav ----
$("seed").addEventListener("change", (e) => {
  const v = parseInt(e.target.value, 10);
  if (Number.isFinite(v)) { state.seed = v >>> 0; draw(); }
});
$("prev").addEventListener("click", () => { state.seed = (state.seed - 1) >>> 0; draw(); });
$("next").addEventListener("click", () => { state.seed = (state.seed + 1) >>> 0; draw(); });
$("reroll").addEventListener("click", () => { state.seed = Math.floor(Math.random() * 4294967296) >>> 0; draw(); });

// ---- surprise me: fresh seed + curated params ----
$("surprise").addEventListener("click", () => {
  const R = (a, b) => a + Math.random() * (b - a);
  const RI = (a, b) => Math.floor(R(a, b + 1));
  state.seed = Math.floor(Math.random() * 4294967296) >>> 0;
  state.params = {
    complexity: RI(2, 4),
    bandWidth: RI(16, 40),
    gutter: RI(14, 30),
    border: RI(20, 40),
    diagonalChance: R(0.15, 0.6),
    palette: PALETTE_KEYS[RI(0, PALETTE_KEYS.length - 1)],
    weights: { straight: RI(1, 3), arc: RI(0, 3), concentric: RI(0, 3) },
  };
  if (state.params.weights.arc + state.params.weights.concentric === 0) state.params.weights.arc = 2;
  draw();
});

// ---- motion / reveal ----
$("reveal").addEventListener("change", (e) => { reveal = e.target.checked; draw(); });
$("revealSpeed").addEventListener("input", (e) => {
  revealSpeed = parseInt(e.target.value, 10) / 100;
  $("revealSpeed-v").textContent = e.target.value + "%";
});
$("revealSpeed").addEventListener("change", () => draw());
$("replay").addEventListener("click", () => draw());

// ---- certificate toggle ----
$("certToggle").addEventListener("click", () => {
  showCert = !showCert;
  $("certToggle").textContent = showCert ? "Hide instruction" : "Show instruction";
  draw();
});

// ---- flash helper ----
let flashT;
function flash(msg) {
  const el = $("flash"); el.textContent = msg;
  clearTimeout(flashT); flashT = setTimeout(() => (el.textContent = ""), 1800);
}

// ---- SVG / PNG export ----
function currentSVGString() { return renderSVG(currentComposition()); }

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

$("svgBtn").addEventListener("click", () => {
  const blob = new Blob([currentSVGString()], { type: "image/svg+xml" });
  downloadBlob(blob, `lewitt-bands-${state.seed}.svg`);
  flash("SVG downloaded");
});

$("pngBtn").addEventListener("click", async () => {
  const scale = parseInt($("exportScale").value, 10);
  const size = CANVAS * scale;
  const svg = currentSVGString();
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, size, size);
    URL.revokeObjectURL(url);
    c.toBlob((blob) => { downloadBlob(blob, `lewitt-bands-${state.seed}@${scale}x.png`); flash("PNG downloaded"); }, "image/png");
  };
  img.onerror = () => flash("PNG export failed");
  img.src = url;
});

// ---- permalink ----
function encodeState() {
  return btoa(encodeURIComponent(JSON.stringify({ seed: state.seed, params: state.params })));
}
function writeHash() {
  history.replaceState(null, "", "#s=" + encodeState());
}
function restoreFromHash() {
  const m = location.hash.match(/s=([^&]+)/);
  if (!m) return false;
  try {
    const o = JSON.parse(decodeURIComponent(atob(m[1])));
    if (Number.isFinite(o.seed)) state.seed = o.seed >>> 0;
    if (o.params) state.params = { ...structuredClone(DEFAULT_PARAMS), ...o.params, weights: { ...DEFAULT_PARAMS.weights, ...(o.params.weights || {}) } };
    return true;
  } catch { return false; }
}
$("linkBtn").addEventListener("click", async () => {
  writeHash();
  try { await navigator.clipboard.writeText(location.href); flash("Link copied"); }
  catch { flash("Copy failed — URL is in the bar"); }
});

// ---- favourites ----
function loadFavs() {
  try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch { return []; }
}
function saveFavs(list) {
  try { localStorage.setItem(FAV_KEY, JSON.stringify(list.slice(0, 60))); } catch {}
}
function renderShelf() {
  const shelf = $("shelf");
  const favs = loadFavs();
  if (!favs.length) { shelf.innerHTML = '<div class="empty">No saved pieces yet.</div>'; return; }
  shelf.innerHTML = "";
  favs.forEach((f) => {
    const comp = generate(f.seed, f.params);
    const div = document.createElement("div");
    div.className = "thumb";
    div.title = shortTitle(comp);
    div.innerHTML = renderSVG(comp) + '<button class="del" title="Remove">×</button>';
    div.addEventListener("click", (e) => {
      if (e.target.classList.contains("del")) {
        saveFavs(loadFavs().filter((x) => x.id !== f.id));
        renderShelf();
        return;
      }
      state.seed = f.seed; state.params = structuredClone(f.params); draw();
    });
    shelf.appendChild(div);
  });
}
$("saveFav").addEventListener("click", () => {
  const favs = loadFavs();
  favs.unshift({ id: Date.now() + "" + Math.floor(Math.random() * 1000), seed: state.seed, params: structuredClone(state.params) });
  saveFavs(favs);
  renderShelf();
  flash("Saved to collection");
});

// ---- boot ----
$("revealSpeed-v").textContent = $("revealSpeed").value + "%";
restoreFromHash();
draw();
renderShelf();
