// ==== GeoRo — aerul din atelier (v1, 25.12.2026) ====
// Puțin și ieftin: o adiere rară mișcă biletul și ridică praf în raza de lumină, iar acul busolei tremură când se înfige un bold. Numai transformări și transparență, făcute de browser: scena 3D nu se redesenează.
const intre = (a, b) => a + Math.random() * (b - a), CADRAN = { inalt: [135.7, 131.1, 57, 352, 296], lat: [162.6, 153.1, 67.5, 422, 348] };   // centrul și raza rozei din fotografia busolei, apoi mărimea fotografiei
/** `D` = decorul, `lume` = elementul care îl ține, `viu()` = e voie să se miște ceva acum?, `sunet()` = foșnetul adierii. */
export function creeazaAtmosfera({ D, lume, redus, viu, sunet }) {
  if (redus) return { aseaza() {}, busola() {}, pleaca() {}, porneste() {}, opreste() {} };
  let ac = null, ceas = 0; const praf = document.createElement("div"); praf.className = "praf"; lume.append(praf);
  const A = {
    /** Roza busolei e aceeași fotografie, decupată rotund peste ea însăși. */
    aseaza() {
      const b = D.strat("busola"); if (!b || b.hidden || b.classList.contains("sub")) { if (ac) ac.hidden = true; return; } if (!ac) { ac = new Image(); ac.alt = ""; ac.className = "strat"; } if (ac.getAttribute("src") !== b.src) ac.src = b.src; if (ac.previousElementSibling !== b) b.after(ac); ac.hidden = false;
      const [x, y, r, w] = CADRAN[D.q.placa], k = parseFloat(b.style.width) / w; Object.assign(ac.style, { left: b.style.left, top: b.style.top, width: b.style.width, height: b.style.height, transformOrigin: `${x * k}px ${y * k}px`, clipPath: `circle(${r * k}px at ${x * k}px ${y * k}px)` });
    },
    /** Obiectele pleacă de pe masă: roza decupată se ascunde, rămâne fotografia întreagă. */
    pleaca() { if (ac) ac.hidden = true; },
    busola(cat = 1) { if (!ac || ac.hidden || !ac.animate) return; ac.getAnimations().forEach((a) => a.cancel()); ac.animate([0, 3.4, -2.5, 1.7, -1.1, 0.7, -0.4, 0.15, 0].map((g) => ({ transform: `rotate(${g * cat}deg)`, easing: "ease-in-out" })), { duration: 2100 }); },
    adiere() {
      const foi = D.foi, q = D.q; if (!q || !foi.animate) return; sunet?.(); A.busola(0.35); foi.style.transformOrigin = q.foaie === "lat" || q.foaie === "culcat" ? "0 0" : `50% ${q.bilet[1]}px`;
      if (q.foaie) foi.animate([{ transform: "none" }, { transform: "skewX(.5deg) scaleY(1.006)" }, { transform: "skewX(-.35deg) scaleY(.997)" }, { transform: "skewX(.18deg)" }, { transform: "none" }], { duration: 1100, easing: "ease-in-out" });
      for (let i = 0; i < 7; i++) {   // raza vine din stânga sus, ca umbrele din fotografie
        const f = document.createElement("i"), m = intre(1.4, 3), x = q.vis * intre(0.12, 0.7), y = Math.min(q.H, q.tava.jos + 40) * intre(0.05, 0.75); Object.assign(f.style, { left: `${x}px`, top: `${y}px`, width: `${m}px`, height: `${m}px` }); praf.append(f);
        f.animate([{ transform: "none", opacity: 0 }, { opacity: intre(0.35, 0.65), offset: 0.3 }, { opacity: 0.3, offset: 0.7 }, { transform: `translate(${intre(40, 110)}px,${intre(-14, 46)}px)`, opacity: 0 }], { duration: intre(2600, 3900), delay: intre(0, 500), easing: "ease-out", fill: "backwards" }).finished.catch(() => {}).then(() => f.remove());
      }
    },
    porneste() { clearTimeout(ceas); ceas = setTimeout(() => { if (viu()) A.adiere(); A.porneste(); }, intre(14, 22) * 1000); },
    opreste() { clearTimeout(ceas); },
  };
  return A;
}
