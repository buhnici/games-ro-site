// ==== Blocuri — măsuri, camera și încadrarea (v1, 24.12.2026) ====
// Fără DOM și fără three.js. Lumea e în metri: x la dreapta, y spre zid, z în sus; o căsuță are 12 cm, rândul de jos al puțului stă pe z = 0.
// Camera nu se mișcă: aceeași fotografie, tăiată altfel după forma ecranului. Tot ce e aici vine din blocuri.py și blocuri_decor.py.
export const S = 0.12, FUND = 0.135, GROS = 0.114, RAFT = 2.4475;        // căsuța; fața scândurilor din spate; grosimea pieselor; raftul piesei următoare
export const CAMERA = [0, -7, 1.95];
export const RES = new URL("./grafica/blocuri/", import.meta.url).href;
/** Decorul: centrul, lățimea și înălțimea imaginii, în metri, în planul din față al pieselor (y = 0). */
export const PANZE = { lat: { x: 0, z: 1.18, w: 3966 / 650, h: 3.4 }, inalt: { x: 0, z: 1.18, w: 2.4, h: 3.4 } };
export const FLACARA = { x: -0.855, z: 0.19, w: (1.1 * 320) / 448, h: 1.1 }, HALOU = { x: -0.855, z: 0.19, w: 1.9, h: 2.2 }, VATRA = [-0.855, 0.1145];

// Raportul lățime/înălțime → [mijlocul pe verticală, înălțimea cuprinsă], în metri: cadrele fotografiate. Între ele se merge în linie dreaptă cu 1/înălțime și mijloc/înălțime,
// ca mărimea pozei să se poată scrie și în CSS: poza din pagină stă exact sub desen. Regulile CSS din blocuri.html se scot cu `node games/teste/blocuri.test.mjs --css`.
export const CADRE = [[0.4448, 1.18, 3.4], [0.462, 1.2295, 3.267], [0.583, 1.225, 3.05], [0.779, 1.2, 3.08], [1.1, 1.175, 3.22], [1.6, 1.175, 3.25], [2.028, 1.265, 2.98], [2.164, 1.33, 2.8]], LAT_DE_LA = 0.779;
/** Ce bucată din fotografie se vede pe un ecran de l × h pixeli CSS. `s` = pixeli pe metru, `im` = care decor. */
export function decupaj(l, h) {
  const r = l / h; let i = 0; while (i < CADRE.length - 2 && r > CADRE[i + 1][0]) i++;
  const [a, za, ha] = CADRE[i], [b, zb, hb] = CADRE[i + 1], t = Math.max(0, Math.min(1, (r - a) / (b - a))), cu = 1 / (1 / ha + (1 / hb - 1 / ha) * t), z = (za / ha + (zb / hb - za / ha) * t) * cu;
  return { x: 0, z, cu, la: cu * r, s: h / cu, im: r < LAT_DE_LA ? "inalt" : "lat" };
}
/** Un punct din lume, în pixeli CSS pe scenă. */
export function pePagina(d, x, z, y = 0) { const k = 7 / (7 + y), X = x * k, Z = CAMERA[2] + (z - CAMERA[2]) * k; return [(X - d.x + d.la / 2) * d.s, (d.z + d.cu / 2 - Z) * d.s]; }
/** Matricea de proiecție pentru three.js, pe coloane: perspectivă cu obiectivul decalat, ca verticalele să rămână drepte. */
export function proiectie(d, e, n = 5, f = 9) { const w = 14 / d.la, h = 14 / d.cu; return e.splice(0, 16, w, 0, 0, 0, 0, h, 0, 0, (2 * d.x) / d.la, (2 * (d.z - CAMERA[2])) / d.cu, -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0); }
/** Unde stă colțul din stânga-jos al unei piese: coloana x și rândul de jos y (numărat de sus) al căsuței lui. */
export const loc = (x, y) => [(x - 5) * S, (19 - y) * S];

/** Miezul fiecărui material, cum se vede în ruptură, în ordinea din FORME: [culoarea în lumină liniară, asprimea, grosimea ciobului]. Arama e tablă subțire, smalțul e lut pe dinăuntru, sticla e verde până la capăt. */
export const MIEZ = [[0.62, 0.25, 0.115, 0.36, 0.007], [0.36, 0.145, 0.072, 0.85, 0], [0.42, 0.145, 0.062, 0.85, 0], [0.40, 0.225, 0.110, 0.75, 0], [0.78, 0.63, 0.45, 0.70, 0], [0.42, 0.365, 0.30, 0.90, 0], [0.085, 0.30, 0.165, 0.16, 0]];
/** Un hazard mărunt, același mereu pentru aceeași piesă: nuanța și cât de drept a fost pusă. */
export function fel(id) {
  let s = (id * 2654435761) >>> 0; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, n = () => (r() + r() + r() + r() - 2) * 1.7;
  const g = 0.93 + r() * 0.12; return { ton: [g * (0.985 + r() * 0.03), g, g * (0.98 + r() * 0.04)], dx: n() * 0.0004, dy: -0.0035 + r() * 0.006, dz: n() * 0.0003, rot: n() * 0.0014, faza: r() };
}
