/* Felles for alle spillene: fullskjerm, trygt tilbakesveip og «app»-støtte.
   Må lastes FØR spillkoden, fordi pausen virker ved å holde igjen requestAnimationFrame.
   Valg på script-taggen:
     data-retning="landscape"  lås skjermen på siden når det går
     data-tilbake="egen"       spillet håndterer fullskjerm og tilbakesveip selv */
(() => {
  const valg = document.currentScript.dataset;
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("../sw.js").catch(() => {});
  if (valg.tilbake === "egen") return;

  const doc = document, mm = q => matchMedia(q).matches;
  const somApp = mm("(display-mode: fullscreen)") || mm("(display-mode: standalone)") || navigator.standalone === true;
  const beroring = mm("(pointer: coarse)");
  const iFull = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);

  // ---------- Pause: hold igjen tegningen, lyden og talen ----------
  const raf = window.requestAnimationFrame.bind(window);
  let pause = false, venter = [];
  window.requestAnimationFrame = f => raf(t => { if (pause) venter.push(f); else f(t); });
  const lyder = [];
  for (const navn of ["AudioContext", "webkitAudioContext"]) {
    const Ekte = window[navn];
    if (Ekte) window[navn] = class extends Ekte { constructor(...a) { super(...a); lyder.push(this); } };
  }

  // ---------- Fullskjerm ----------
  function las() { if (valg.retning) try { screen.orientation.lock(valg.retning).catch(() => {}); } catch (e) {} }
  function full() {
    if (somApp || !beroring || iFull()) { las(); return; }
    const e = doc.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen;
    try { const p = f && f.call(e, { navigationUI: "hide" }); if (p && p.then) p.then(las, () => {}); } catch (e) {}
  }
  let varFull = false;
  for (const h of ["fullscreenchange", "webkitfullscreenchange"]) doc.addEventListener(h, () => {
    const n = iFull(); if (varFull && !n && !doc.hidden) vis(); varFull = n;   // ut av fullskjerm er nesten alltid et sveip fra kanten
  });

  // ---------- Tilbakesveip: et ekstra steg i historikken fanger det opp ----------
  let vakt = false, boks = null;
  function settVakt() { if (vakt || pause) return; try { history.pushState({ spill: 1 }, ""); vakt = true; } catch (e) {} }
  addEventListener("popstate", () => { if (vakt) { vakt = false; vis(); } });
  addEventListener("pointerup", () => { if (!pause) { full(); settVakt(); } }, true);
  addEventListener("keydown", () => settVakt(), true);

  function hjem() {
    // Er vakten fortsatt satt, ligger det ett ekstra steg mellom oss og startsiden.
    const fra = doc.referrer.split(/[?#]/)[0], start = new URL("../", location.href).href;
    if (fra === start || fra === start + "index.html") history.go(vakt ? -2 : -1); else location.replace(start);
  }
  function videre() {
    if (!pause) return;
    boks.hidden = true; pause = false;
    const k = venter; venter = []; k.forEach(f => window.requestAnimationFrame(f));
    lyder.forEach(l => l.resume().catch(() => {}));
    full(); settVakt();
  }
  function vis() {
    if (pause) return;
    pause = true;
    window.dispatchEvent(new Event("blur"));   // slipp taster og spaker som holdes nede
    lyder.forEach(l => { if (l.state === "running") l.suspend().catch(() => {}); });
    try { speechSynthesis.cancel(); } catch (e) {}
    if (!boks) lag();
    boks.hidden = false; boks.querySelector("button").focus({ preventScroll: true });
    raf(pute);
  }
  function lag() {
    const stil = doc.createElement("style");
    stil.textContent = `#fellesPause{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(20,14,40,.78);touch-action:manipulation}
#fellesPause[hidden]{display:none}
#fellesPause button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:14px;width:min(320px,80vw);padding:16px 24px;border-radius:22px;border:4px solid #3a2417;font:800 28px/1.1 "Baloo 2","Trebuchet MS",sans-serif;color:#3a2417;background:#ffd34d}
#fellesPause button+button{background:#fff7e6;font-size:21px;padding:11px 24px}
#fellesPause button:focus-visible{outline:4px solid #fff;outline-offset:3px}
#fellesPause svg{width:1.2em;height:1.2em;flex:none}`;
    doc.head.append(stil);
    boks = doc.createElement("div"); boks.id = "fellesPause"; boks.setAttribute("role", "dialog"); boks.setAttribute("aria-label", "Pause");
    boks.innerHTML = `<button><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3l15 9-15 9z"/></svg>Spill videre</button><button><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 2 12h3v9h5v-6h4v6h5v-9h3z"/></svg>Alle spillene</button>`;
    const [a, b] = boks.querySelectorAll("button"); a.onclick = videre; b.onclick = hjem;
    for (const h of ["pointerdown", "pointermove", "pointerup", "touchstart", "touchmove", "touchend", "mousedown", "mouseup", "click", "keydown", "keyup"]) boks.addEventListener(h, e => e.stopPropagation());
    doc.body.append(boks);
  }
  // Xbox-kontroll: A = spill videre, B = alle spillene. Knappen må slippes først.
  let klar = false;
  function pute() {
    if (!pause) { klar = false; return; }
    let a = false, b = false;
    for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g) { a = a || g.buttons[0]?.pressed; b = b || g.buttons[1]?.pressed; }
    if (!a && !b) klar = true; else if (klar) { klar = false; if (a) videre(); else hjem(); }
    raf(pute);
  }
  window.knutApp = { pause: vis, videre, hjem };
})();
