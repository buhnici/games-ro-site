// ==== ȘAH — varianta plană, pentru browserele fără WebGL (v1, 24.12.2026) ====
// Aceeași fotografie și aceleași piese, dar gata calculate: fiecare e o imagine scoasă din scena 3D, o dată în picioare și o dată culcată
// (plan_piese.webp), cu umbra ei (plan_umbre.webp). Unde cade umbra se vede masa fără soare, nu un gri pus deasupra. Mișcarea e aceeași
// (./chess-miscare.js), desenul e canvas 2D. Are aceeași interfață ca ./chess-scena.js și nu cere nici three.js, nici plasele pieselor.
import { clamp } from "./grafica-comun.js?v=1";
import { CASETA, LAT, MASA, PIESE, RES, decupaj, pePagina, loc } from "./chess-cadru.js?v=1";
import { creeazaMiscare, CULCAT } from "./chess-miscare.js?v=1";

const K = 1920.53, C = 192, URCA = 0.05, FORME = "KQBNRP", RIND = { alb: ["K", "Q", "B", "N", "R", "P", "R1"], negru: ["K", "Q", "B", "N", "R", "P", "B1"] };      // K = pixeli pe metru în imaginile pieselor
const TALPA = [[96, 138.3], [23.05, 105.6]], UMBRA = { w: 122, h: 96, talpa: [[23.05, 69.1], [13.4, 69.1]] }, SOARE = [0.625, 0.468];            // unde e mijlocul tălpii în fiecare imagine; cât fuge umbra cu înălțimea
const imagine = async (n) => { const i = new Image(); i.src = RES + n; await i.decode(); return i; }, panza = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

export async function creeazaPlan(canvas, { redus = false, laSunet, laDecor } = {}) {
  const c = canvas.getContext("2d"); if (!c) throw new Error("fără canvas 2D");
  let W = Math.max(2, canvas.clientWidth || 390), H = Math.max(2, canvas.clientHeight || 844), dpr = 1, dec = decupaj(W, H), murdar = true, odihna = false, nou = true, fondGata = null, umbraGata = null, strat = null; const fond = {};
  const cereFond = (n) => (fond[n] ||= Promise.all([imagine(`masa_${n}.webp`), imagine(`masa_${n}_umbra.webp`)]).then((i) => { fond[n].i = i; nou = murdar = true; return i; }).catch((e) => { delete fond[n]; throw e; }));
  const [piese, umbre, pete] = await Promise.all([imagine("plan_piese.webp"), imagine("plan_umbre.webp"), imagine("contact.webp"), cereFond(dec.nume)]);
  /* petele de contact, din gri în negru cu transparență */
  const pata = panza(768, 256); { const g = pata.getContext("2d", { willReadFrequently: true }); g.drawImage(pete, 0, 0); const d = g.getImageData(0, 0, 768, 256), q = d.data; for (let i = 0; i < q.length; i += 4) { q[i + 3] = (255 - q[i]) * 0.85; q[i] = 8; q[i + 1] = 5; q[i + 2] = 3; } g.putImageData(d, 0, 0); }
  const M = creeazaMiscare({ redus, laSunet });

  /** Masa la mărimea ecranului, cu soare și fără. Unde fotografia nu ajunge până la margine, masa se pierde în umbră, ca în 3D. */
  function fundal() {
    const i = fond[dec.nume].i, w = Math.round(W * dpr), h = Math.round(H * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } strat = panza(w, h);
    [fondGata, umbraGata] = i.map((q) => { const e = panza(w, h), g = e.getContext("2d"), s = dec.s * dpr, L = dec.im.w * s, A = dec.im.h * s, x = -dec.x * s, y = -dec.y * s; g.imageSmoothingQuality = "high"; const [gx, gy] = dec.gol; if (gx || gy) { g.fillStyle = "#33231a"; g.fillRect(0, 0, w, h); } g.drawImage(q, x, y, L, A); for (const [x0, y0, x1, y1] of [...(gx ? [[x, 0, x + L * 0.06, 0], [x + L, 0, x + L * 0.94, 0]] : []), ...(gy ? [[0, y, 0, y + A * 0.06], [0, y + A, 0, y + A * 0.94]] : [])]) { const z = g.createLinearGradient(x0, y0, x1, y1); z.addColorStop(0, "#33231a"); z.addColorStop(1, "#33231a00"); g.fillStyle = z; g.fillRect(Math.min(x0, x1) || x, Math.min(y0, y1) || y, x0 === x1 ? L : Math.abs(x1 - x0), y0 === y1 ? A : Math.abs(y1 - y0)); } return e; }); nou = false;
  }
  const la = (x, y, z = 0) => { const [a, b, k] = pePagina(dec, x, y, z); return [a * dpr, b * dpr, k * dpr]; };
  const colturi = (x, y, r, z = 0) => { c.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [a, b] = la(x + i * r, y + j * r, z); c.lineTo(a, b); } c.closePath(); };
  /** Pune o imagine cu axa ei pe axa piesei: din talpă, spre unde ajunge pe ecran un punct aflat la 5 cm pe trupul ei. */
  function peAxa(g, p, fel, img, sx, sy) {
    const R = PIESE[fel].r, th = p.jos * (Math.PI / 2 + CULCAT[fel]) + (p.leagan || 0), a = (p.dir * Math.PI) / 180, z = p.z + R * Math.abs(Math.sin(th)) * 0.985, culcat = p.jos >= 0.5, l = culcat ? 1 : 0;
    const [x0, y0, k] = la(p.x, p.y, z), [x1, y1] = la(p.x + URCA * Math.sin(th) * Math.cos(a), p.y + URCA * Math.sin(th) * Math.sin(a), z + URCA * Math.cos(th)), ux = (x1 - x0) / (URCA * K), uy = (y1 - y0) / (URCA * K), m = k / K;
    if (culcat) { const n = Math.hypot(ux, uy) || 1; g.setTransform(ux, uy, (-uy / n) * m, (ux / n) * m, x0, y0); } else g.setTransform(m, 0, (-ux * 0.82) / 0.4384, -uy / 0.4384, x0, y0);
    g.drawImage(img, sx, sy + l * 2 * C, C, C, -TALPA[l][0], -TALPA[l][1], C, C);
  }
  function deseneaza() {
    if (nou || !fondGata) fundal(); if (!fondGata) return; const S = M.stare, vii = []; for (const p of M.P.values()) { const q = S.toate.get(p.id); if (q && p.vazuta) vii.push([p, q]); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(fondGata, 0, 0); c.imageSmoothingQuality = "high";
    const neted = (k) => k * k * (3 - 2 * k), semne = [...M.semne.values()];
    for (const [cs, s] of M.lemn) { const [x, y] = loc(cs); colturi(x, y, CASETA / 2); c.globalCompositeOperation = "color-dodge"; c.globalAlpha = neted(s.k); c.fillStyle = ((cs & 7) + (cs >> 3)) & 1 ? "#4a3528" : "#34251a"; c.fill(); } c.globalCompositeOperation = "source-over";
    for (const s of semne) if (s.fel === "postav") { c.globalAlpha = neted(s.k); colturi(s.x, s.y, CASETA / 2 - 0.0012); c.fillStyle = "#d2604e"; c.fill(); }

    /* umbrele: întâi forma lor, apoi, numai acolo, masa fără soare și întunericul de sub talpă */
    const u = strat.getContext("2d"); u.setTransform(1, 0, 0, 1, 0, 0); u.globalCompositeOperation = "source-over"; u.globalAlpha = 1; u.clearRect(0, 0, strat.width, strat.height);
    const jos = ([p]) => (p.z < -0.012 || Math.max(Math.abs(p.x), Math.abs(p.y)) > LAT ? MASA : 0);
    for (const e of vii) { const [p, q] = e, z = jos(e), h = p.z - z, l = p.jos >= 0.5 ? 1 : 0, i = FORME.indexOf(q.fel.toUpperCase()), [x, y, k] = la(p.x + h * SOARE[0], p.y + h * SOARE[1], z), m = (2 * k) / K; u.setTransform(m, 0, 0, m, x, y); if (l) u.rotate((-p.dir * Math.PI) / 180); u.drawImage(umbre, i * UMBRA.w, l * UMBRA.h, UMBRA.w, UMBRA.h, -UMBRA.talpa[l][0], -UMBRA.talpa[l][1], UMBRA.w, UMBRA.h); }
    u.setTransform(1, 0, 0, 1, 0, 0); u.globalCompositeOperation = "source-in"; u.drawImage(umbraGata, 0, 0); u.globalCompositeOperation = "source-atop";
    const contact = (g, forta) => { for (const e of vii) { const [p, q] = e, z = jos(e), h = p.z - z, t = clamp(1 - h / 0.045, 0, 1); if (!t) continue; const [x, y, k] = la(p.x, p.y, z), m = (k * 0.2) / 128, l = p.jos >= 0.5 ? 1 : 0; g.globalAlpha = forta * t; g.setTransform(m, 0, 0, m * 0.9, x, y); if (l) g.rotate((-p.dir * Math.PI) / 180); g.drawImage(pata, FORME.indexOf(q.fel.toUpperCase()) * 128, l * 128, 128, 128, -64, -64, 128, 128); } };
    contact(u, 0.6); contact(c, 0.14); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(strat, 0, 0);

    /* din spate în față: semnele casetei, apoi piesa de pe ea */
    const rand = [...vii.map(([p, q]) => [p.y, () => { const alb = q.alb ? "alb" : "negru"; peAxa(c, p, q.fel, piese, Math.max(0, RIND[alb].indexOf(q.forma)) * C, q.alb ? 0 : C); }])];
    for (const s of semne) { const e = neted(s.k), [x, y, k] = la(s.x, s.y); if (s.fel === "cui" || s.fel === "inel") rand.push([s.y + 0.004, () => { const [sx, w] = s.fel === "inel" ? [0, 96] : [96, 32], m = (k / K) * (0.7 + 0.3 * e); c.globalAlpha = e; c.setTransform(m, 0, 0, m, x, y); c.drawImage(piese, sx, 4 * C, w, w, -w / 2, -w / 2, w, w); c.globalAlpha = 1; }]); else if (s.fel === "cursor") rand.push([s.y + 0.03, () => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = e; colturi(s.x, s.y, CASETA / 2 - 0.0018); c.lineWidth = Math.max(3.4, k * 0.0026); c.strokeStyle = "#3a260f"; c.stroke(); c.lineWidth *= 0.55; c.strokeStyle = "#f3d08c"; c.stroke(); c.globalAlpha = 1; }]); }
    rand.sort((a, b) => b[0] - a[0]); for (const [, f] of rand) f(); c.setTransform(1, 0, 0, 1, 0, 0);
  }
  /* ca în scena 3D: fotografia și decupajul se schimbă împreună, iar una care nu vine se cere din nou */
  let mort = false, ceasFond = 0, rabdare = 1.5; const gata = (n) => !!fond[n]?.i;
  function adu(n) { clearTimeout(ceasFond); if (mort || gata(n)) return; cereFond(n).then(() => { if (!mort && dec.nume !== n && decupaj(W, H).nume === n) { incadreaza(); laDecor?.(); } }, () => { if (!mort && decupaj(W, H).nume === n) ceasFond = setTimeout(() => adu(n), (rabdare = Math.min(30, rabdare * 2)) * 1000); }); }
  const incadreaza = () => { dpr = Math.min(2, window.devicePixelRatio || 1); const vrea = decupaj(W, H).nume, are = gata(vrea) ? vrea : ["inalt", "lat"].find(gata); if (are !== vrea) adu(vrea); dec = decupaj(W, H, are); M.incadreaza(dec); nou = murdar = true; };
  const dinNou = () => { rabdare = 1.5; if (!mort && dec.provizoriu) adu(decupaj(W, H).nume); }; addEventListener("online", dinNou);
  M.aseaza(M.stare, dec); incadreaza();
  return {
    M, get dec() { return dec; }, plan: true, marime(l, h) { W = Math.max(2, l); H = Math.max(2, h); incadreaza(); },   // canvasul se schimbă abia la desen: orice atribuire a lățimii îl golește
    gata() {}, pierdut() { mort = true; clearTimeout(ceasFond); removeEventListener("online", dinNou); }, cealalta() { if (!mort) cereFond(dec.nume === "lat" ? "inalt" : "lat").catch(() => {}); }, fixeaza() {}, info: () => ({ treapta: "plan", placa: "canvas 2D", dpr, piese: M.P.size, vie: !odihna }), cost: () => 0,
    colturi: () => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => pePagina(dec, a * LAT, b * LAT).slice(0, 2)), loc: (x) => pePagina(dec, ...loc(x)), improspateaza() { murdar = true; }, proba() {},
    cadru(J, a, dt, { stat }) { const viu = M.pas(stat ? 0 : dt); if (!viu && !murdar && odihna) return true; odihna = !viu; murdar = false; deseneaza(); return true; },
  };
}
