// ==== GeoRo — ce scrie pe hârtie (v1, 25.12.2026) ====
// Biletul rundei și lista de la sfârșit, așezate în dreptunghiurile date de geo-ro-cadru.js, cu mărimile de literă din etapa de imagine. Fără stare: primește ce are de scris.
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), px = (x) => `${Math.round(x * 100) / 100}px`;
export const pune = (e, [x, y, w, h]) => Object.assign(e.style, { left: px(x), top: px(y), width: px(w), height: px(h) });
/** Semnele au aceleași forme ca pe hartă: bilă, cub, fanion. Se deosebesc și fără culoare. Pe hârtia finalului se tipăresc prin înmulțire, deci cifra e mai deschisă decât pare. */
const SEMN = {
  verde: '<circle cx="12" cy="12" r="10.3" fill="#23683f"/><circle cx="12" cy="12" r="9.7" fill="none" stroke="#c7a673" stroke-width="1.1" stroke-dasharray="9 1.6 5 2.4 12 3"/>',
  galben: '<rect x="2.2" y="2.2" width="19.6" height="19.6" rx="3" fill="#d6982b" transform="rotate(-4 12 12)"/><rect x="2.8" y="2.8" width="18.4" height="18.4" rx="2.6" fill="none" stroke="#e7cd98" stroke-width="1.1" stroke-dasharray="8 2 14 3" transform="rotate(-4 12 12)"/>',
  rosu: '<path d="M1.2 1.4 27.5 11 27.5 13 1.2 22.6Z" fill="#a8261e"/><path d="M1.8 2.4 26.6 11.4 26.6 12.6 1.8 21.6Z" fill="none" stroke="#dba38f" stroke-width=".9" stroke-dasharray="7 1.4 11 2.2"/>',
};
export const semn = (fel, nr, mare) => `<svg class="semn" style="width:${px(mare * 1.18)};height:${px(mare)}" viewBox="0 0 28.3 24" aria-hidden="true" focusable="false">${SEMN[fel]}<text x="${fel === "rosu" ? 8.8 : 12}" y="${fel === "rosu" ? 17 : 17.6}" text-anchor="middle" font-family="Avenir Next Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="${fel === "rosu" ? 14.5 : 16.5}" fill="currentColor" style="color:${fel === "galben" ? "#140a03" : "#fffcf3"}">${nr}</text></svg>`;
const nod = (tag, clasa, text, stil) => { const e = document.createElement(tag); if (clasa) e.className = clasa; if (text !== undefined) e.textContent = text; if (stil) Object.assign(e.style, stil); return e; };
export const rotire = (q) => ({ tel: 1.6, tab: 1.6, lat: 0.8, culcat: 0.7 })[q.foaie] || 0;
/** Micșorează literele până când tot scrisul încape: numele și indiciile au lungimi foarte diferite. `--l` înmulțește mărimile din stil. */
export function incape(e, jos = 0.62) { for (let l = 1; ; l -= 0.04) { e.style.setProperty("--l", l.toFixed(2)); const c = e.firstElementChild; if (l <= jos || !e.clientHeight || !c || (c.scrollHeight <= e.clientHeight + 1 && c.offsetHeight <= e.clientHeight + 1 && c.scrollWidth <= c.clientWidth + 1)) return l; } }
/** Dreptunghiul și mărimile biletului: `mare` = titlul, `mic` = textul. Biletele strânse au un singur rând de text. */
export function masuri(q) {
  const [x, y, w, h] = q.bilet, ingust = !q.foaie; if (ingust) return { ingust, loc: q.bilet, pad: 12, rot: 0, mare: h < 46 || w < 200 ? 13 : 15.5, mic: h < 46 || w < 200 ? 13 : 15.5 };
  const sus = q.foaie === "tel" || q.foaie === "tab" ? 0.03 * q.s : 0, k = Math.min(w / 270, h / (h / w < 0.4 ? 82 : 100)); return { ingust, loc: [x, y + sus * 0.35, w, h - sus * 0.35], pad: 0.045 * w + 3, rot: rotire(q), mare: Math.min(Math.max(17 * k, 16.5), w / 12.6, 34), mic: Math.min(Math.max(14 * k, 13.8), 22) };
}
const NOTA = ["Cinci locuri pe zi. Scrie orașul sau județul în care e boldul.", "Cinci locuri pe zi. Scrie unde e boldul."];
/** Așază o bucată de text ca pe bilet. Pe biletul strâns, ce scrie la pornire e mai scurt. */
export function aseazaBilet(e, q) {
  e.classList.toggle("ascuns", !q.bilet); if (!q.bilet) return; const m = masuri(q), n = e.querySelector("#start-nota"); if (n && NOTA.includes(n.textContent)) n.textContent = NOTA[+m.ingust]; pune(e, m.loc); e.classList.toggle("ingust", m.ingust); e.style.padding = `0 ${px(m.pad)}`; e.style.transform = m.rot ? `rotate(${m.rot}deg)` : ""; e.style.setProperty("--mare", px(m.mare)); e.style.setProperty("--mic", px(m.mic)); incape(e, m.ingust ? 0.8 : 0.62);
}
/** Întrebarea: județul și indiciul. */
export function scrieIntrebarea(e, unde, indiciu) { const d = nod("div"); d.append(nod("b", "mare", unde), " ", nod("span", "indiciu", indiciu)); e.replaceChildren(d); }
/** Răspunsul: unde era boldul și cât de departe a scris omul. */
export function scrieRaspunsul(e, r) {
  const d = nod("div", "rasp"); d.append(nod("b", "mare", r.locationName)); if (r.distance === 0) d.append(nod("b", "cifre exact", "Exact!")); else d.append(" ", nod("span", "cifre", `la ${r.distance} km ${r.direction}`), " ", nod("span", "indiciu", `de ${r.guessName}`)); e.replaceChildren(d);
}

/**
 * Hârtia de la sfârșit: titlul, totalul și cele cinci locuri. `r` = rezultatele, `feluri` = semnele lor, `loc` = [x, y, w, h].
 * `e` are înăuntru .cap (titlul și totalul), .randuri și .maine. Întoarce înălțimea unui rând: pagina o folosește ca să vadă dacă mai încape și altceva.
 */
export function aseazaFinal(e, q, loc, r, feluri) {
  const [x, y, w, h] = loc, sus = q.foaie === "tel" || q.foaie === "tab" ? 0.03 * q.s : 0, pad = 0.045 * w + 3, H = h - sus * 0.35, cp = lim(h * 0.115, 24, 46), aer = H > 210 ? 6 : 0, sub = lim(h * 0.062, 17, 26) + aer, pv = lim(h * 0.035, 4, 22), pj = aer ? Math.max(pv, 9) : pv, rh = Math.max(Math.min((H - cp - sub - pv - pj) / 5, 58), 22), doua = rh >= 29, f = Math.min(rh * (doua ? 0.4 : 0.56), w / 21, 19), mic = w < 215 || (!doua && w < 300), strimt = w < 400, subScor = strimt && doua && !mic;   // pe foile înguste kilometrii stau sub puncte, ca numele scris să încapă întreg
  pune(e, [x, y + sus * 0.35, w, H]); e.style.padding = `${px(pv)} ${px(pad)} 0`; e.style.transform = rotire(q) ? `${sus ? "rotate" : "skewY"}(${rotire(q)}deg)` : ""; e.classList.toggle("doua", doua && !mic); e.classList.toggle("scurta", mic);
  const cap = e.querySelector(".cap"), t = cap.firstElementChild, s = cap.lastElementChild; cap.style.height = px(cp); t.style.fontSize = px(Math.min(cp * 0.58, w / 17)); s.style.fontSize = px(Math.min(cp * 0.74, w / 13));
  e.querySelector(".randuri").replaceChildren(...r.map((z, i) => {
    const li = nod("li", "rand", undefined, { height: px(rh), fontSize: px(f), gap: subScor ? "5px" : "" }), d = nod("div"), km = z.distance === 0 ? "exact" : `${z.distance} km`, cu = !mic && z.guessName; li.insertAdjacentHTML("afterbegin", semn(feluri[i], i + 1, Math.min(rh * (doua ? 0.66 : 0.8), 32)));
    d.append(nod("b", "", z.locationName, { fontSize: px(z.locationName.length < 18 || w > 330 ? f : f * 0.9) })); const em = nod("em", "", undefined, { fontSize: px(Math.max(f * 0.86, 11)) }); if (z.distance === 0) em.textContent = "exact"; else { if (cu) em.append(nod("span", "scrisa", `ai scris ${z.guessName}`)); if (strimt && !subScor) em.append(nod("span", "km", cu ? `,\u00a0${km}` : km)); } d.append(" ", em); li.append(d); if (!strimt) li.append(nod("i", "", z.distance === 0 ? "" : km, { fontSize: px(f * 0.92) }));
    const s = nod("strong", "", String(z.score), { minWidth: px(f * 2.7), fontSize: px(f * 1.06) }); s.append(nod("span", "sr", " puncte")); if (subScor && z.distance) s.append(nod("small", "", km, { fontSize: px(Math.max(f * 0.84, 11)) })); li.append(s); return li;
  }));
  const rot = e.style.transform; e.style.transform = "none";   // lățimile se măsoară pe foaia dreaptă
  for (const s of e.querySelectorAll(".scrisa")) { const lung = () => { const n = document.createRange(); n.selectNodeContents(s); return n.getBoundingClientRect().width > s.getBoundingClientRect().width + 0.05; }; for (let g = f * 0.86; g > 11 && lung();) s.parentNode.style.fontSize = px((g = Math.max(11, g - 0.4))); if (lung()) { s.textContent = s.textContent.replace(/^ai scris (.+)/, "„$1”"); s.style.letterSpacing = "-.2px"; } }
  e.style.transform = rot;
  const m = e.querySelector(".maine"); m.style.height = px(sub); m.style.paddingTop = px(aer); m.style.fontSize = px(Math.min((sub - aer) * 0.74, w / 21, 17)); e.classList.toggle("deruleaza", cp + pv + pj + 5 * rh + sub > H + 3); return rh;   // pe o fâșie prea scundă lista se derulează, nu se taie
}
