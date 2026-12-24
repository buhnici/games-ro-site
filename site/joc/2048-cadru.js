// ==== 2048 — fotografia și locurile din ea (v1, 24.12.2026) ====
// Decorul e o imagine calculată în Blender, dintr-o cameră fixă. Aici se alege ce bucată din ea se vede pe fiecare ecran și unde cade, în pixeli,
// un punct din lumea tăvii. Fără three.js, iar pagina e atinsă numai de `lipeste`: îl folosesc scena 3D, varianta plană și testul.
import { clamp, mulberry32 } from "./grafica-comun.js?v=1";

export const RES = new URL("./grafica/2048/", import.meta.url).href;
/** Lumea e cea din Blender, în metri: x dreapta, y spre spate, z în sus; mijlocul tăvii e în (0, 0). */
export const PAS = 0.092, FUND = 0.012, INTERIOR = 0.186, RAMA = 0.209, BUZA = 0.0235;
export const CAMERA = [0, -0.6589133739471436, 1.4799436330795288];
export const IMAGINI = {
  inalt: { fisier: "fundal_inalt.webp", w: 1170, h: 2532, fov: 35.80790872419343, muta: 0.015 },
  lat: { fisier: "fundal_lat.webp", w: 2100, h: 1000, fov: 17.341106585893968, muta: 0.014666306246233735 },
};
/**
 * Pe ecranele foarte înalte (telefoane 21:9, pliabile închise) sau foarte late (telefon culcat, cu barele browserului) tava încape numai dacă se vede mai multă masă decât în fotografie.
 * Masa aceea e randată din aceeași cameră, în `margini`: cele două fâșii care lipsesc, una după alta. `lipeste` le pune la capetele fotografiei, pixel lângă pixel.
 */
const intinsa = (im, w, h, margini) => ({ ...im, w, h, din: im, margini, fov: (360 / Math.PI) * Math.atan((Math.tan((im.fov * Math.PI) / 360) * h) / im.h), muta: (im.muta * im.h) / h });
IMAGINI.lung = intinsa(IMAGINI.inalt, 1170, 3240, "fundal_inalt_margini.webp"); IMAGINI.larg = intinsa(IMAGINI.lat, 2940, 1000, "fundal_lat_margini.webp");
export function lipeste(im, poza, margini) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), dx = (im.w - im.din.w) / 2, dy = (im.h - im.din.h) / 2, l = dx || im.w, h = dy || im.h; c.width = im.w; c.height = im.h;
  if (margini) { g.drawImage(margini, 0, 0, l, h, 0, 0, l, h); g.drawImage(margini, dx, dy, l, h, im.w - l, im.h - h, l, h); } g.drawImage(poza, dx, dy); return c;   // fără margini se joacă la fel, cu capetele închise
}
/** Mijlocul locului `i` (0–15, pe rânduri, din stânga-sus). */
export const loc = (i) => [((i & 3) - 1.5) * PAS, (1.5 - (i >> 2)) * PAS];

/** Duratele, în secunde. Alunecarea și focul împreună țin sub 250 ms, chiar și de la un capăt la altul al tăvii; sunetele se iau tot după ele. */
export const TIMP = { drum: [0, 0.078, 0.098, 0.114], foc: 0.145, focMare: 0.160, asezat: 0.17 };
export const pasi = (de, la) => Math.max(Math.abs((de & 3) - (la & 3)), Math.abs((de >> 2) - (la >> 2)));
export const durata = (de, la) => TIMP.drum[pasi(de, la)];

const D = Math.hypot(...CAMERA), S = -CAMERA[1] / D, C = CAMERA[2] / D;                       // înclinarea camerei față de verticală
/** Un punct din lume, în fracții din imaginea `im`: [x, y, adâncime], cu (0,0) în stânga-sus. */
export function inImagine(im, x, y, z = FUND) {
  const g = Math.tan((im.fov * Math.PI) / 360), a = D - z * C + y * S, u = y * C + z * S;     // adâncimea și înălțimea față de axa camerei
  return [0.5 + x / (a * g * (im.w / im.h)) / 2, 0.5 - (u / (a * g)) / 2 + im.muta, a];
}
/** Cutia tăvii, cu ramă cu tot, în pixelii imaginii: [x0, y0, x1, y1]. */
const cutie = (im) => { const p = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => inImagine(im, a * RAMA, b * RAMA, BUZA)), x = p.map((q) => q[0] * im.w), y = p.map((q) => q[1] * im.h); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const CUTII = Object.fromEntries(Object.entries(IMAGINI).map(([k, im]) => [k, cutie(im)]));

/** De aici în sus scorul și butoanele stau pe marginile din stânga și din dreapta; sub, stau deasupra tăvii. La fel în CSS (`@container`). Sub 1,3 marginile sunt prea înguste și pentru scor, și pentru tava la mărimea fotografiei. */
export const LATERAL = 1.3;
/** Fotografia potrivită unui format. Pragurile sunt locurile de unde tava nu mai încape întreagă fără să se vadă dincolo de fotografie; aceleași sunt în CSS (`.decor`). */
export const potrivita = (a) => (a < 0.4471 ? "lung" : a < 0.95 ? "inalt" : a <= 2.6 ? "lat" : "larg");
/**
 * Bucata de imagine pentru o scenă de L × H pixeli: { im, nume, s, x, y, lateral } — un punct (px, py) din imagine cade în ((px − x)·s, (py − y)·s).
 * Imaginea acoperă scena, tava încape mereu întreagă, cu loc pentru scor. Bucata iese din imagine numai sub 0,35, peste 3,6 și pe ferestre aproape pătrate mai joase de 380 px: acolo masa se pierde în întuneric.
 * `nume` cere anume o fotografie: la întoarcerea telefonului cealaltă abia se descarcă, iar până vine se taie altfel cea care e deja pe ecran.
 */
export function decupaj(L, H, nume = potrivita(L / H)) {
  const a = L / H, im = IMAGINI[nume], poza = im.din || im, [x0, y0, x1, y1] = CUTII[nume], bw = x1 - x0, bh = y1 - y0, lateral = a >= LATERAL;
  const sus = lateral ? 0 : 74, jos = lateral ? 0 : 8, acopera = Math.max(L / poza.w, H / poza.h);   // marginile prelungite umplu ce lipsește, nu micșorează tava
  const incape = Math.min((lateral ? L - 2 * 76 : L * 0.956) / bw, ((lateral ? H * 0.97 : H) - sus - jos) / bh), scund = lateral && H < 480 ? (H * 0.892) / bh : 0;   // pe telefonul culcat tava ia aproape toată înălțimea
  const s = Math.max(0.02, Math.min(incape, Math.max(acopera, scund)));
  const cy = Math.max(H / 2, sus + (bh * s) / 2), x = (x0 + x1) / 2 - L / 2 / s, yv = (y0 + y1) / 2 - cy / s;
  const tine = (v, vizibil, tot) => (vizibil <= tot ? clamp(v, 0, tot - vizibil) : (tot - vizibil) / 2);
  return { im, nume, s, lateral, x: tine(x, L / s, im.w), y: tine(yv, H / s, im.h) };
}
/** Bucata aleasă trece de marginile fotografiei? */
export const iese = (d, L, H) => d.x < -0.01 || d.y < -0.01 || d.x + L / d.s > d.im.w + 0.01 || d.y + H / d.s > d.im.h + 0.01;
/** Un punct din lume, în pixelii scenei: [x, y, scara], cu scara în pixeli pe metru la adâncimea lui. */
export function pePagina(d, x, y, z = FUND) { const [u, v, a] = inImagine(d.im, x, y, z), g = Math.tan((d.im.fov * Math.PI) / 360); return [(u * d.im.w - d.x) * d.s, (v * d.im.h - d.y) * d.s, (d.im.h * d.s) / (2 * a * g)]; }
/** Locul de pe fundul tăvii care se vede exact sub un punct ridicat: [x, y]. Acolo îi cade umbra plăcii ridicate spre cameră. */
export const subPunct = (x, y, z) => { const k = (CAMERA[2] - FUND) / (CAMERA[2] - z); return [CAMERA[0] + (x - CAMERA[0]) * k, CAMERA[1] + (y - CAMERA[1]) * k]; };
/** Matricea camerei three.js pentru decupaj: dreptunghiul din imagine devine tot ecranul. `m` = elementele unei Matrix4 (pe coloane). */
export function proiectie(d, L, H, m, aproape = 0.1, departe = 10) {
  const g = Math.tan((d.im.fov * Math.PI) / 360), lat = L / d.s / d.im.w, inalt = H / d.s / d.im.h, cx = 2 * (d.x / d.im.w + lat / 2) - 1, cy = 1 - 2 * (d.y / d.im.h + inalt / 2);
  m.fill(0); m[0] = 1 / (g * (d.im.w / d.im.h)) / lat; m[5] = 1 / g / inalt; m[8] = cx / lat; m[9] = (2 * d.im.muta + cy) / inalt; m[10] = -(departe + aproape) / (departe - aproape); m[11] = -1; m[14] = (-2 * departe * aproape) / (departe - aproape); return m;
}

/* ─── Plăcile ─── */
export const RAD = Math.PI / 180;
/** Cum stă o placă anume: fiecare exemplar are înclinarea, rotirea, nuanța și marginea lui, aceleași cât trăiește. */
export function felPlaca(id) {
  const r = mulberry32(id * 7919 + 17), u = (a, b) => a + r() * (b - a), a = u(-0.75, 0.75) * RAD, b = u(-0.75, 0.75) * RAD, rz = u(-1.3, 1.3) * RAD, l = u(0.955, 1.045);
  return { rot: [a, b, rz], dx: u(-0.0009, 0.0009), dy: u(-0.0009, 0.0009), nuanta: [l * u(0.985, 1.015), l, l * u(0.985, 1.015)], plasa: id % 3, varianta: (id >> 1) & 1, sta: sta(a, b) };
}
/** Cât se ridică mijlocul unei plăci înclinate, ca să atingă fundul numai cu colțul. */
export const sta = (a, b) => 0.032 * (Math.abs(Math.sin(a)) + Math.abs(Math.sin(b)));
/** Partida din fotografia de prezentare: valoarea, locul, așezarea și nuanța fiecărei plăci, ca în Blender. */
export const VITRINA = [
  [1024, -0.1388, 0.13801, 0.01244, -0.00461, -0.00914, 0.00685, 0.9626, 0.9615, 0.9576], [512, -0.04668, 0.1375, 0.01244, -0.01211, -0.00174, -0.01952, 0.961, 0.9632, 0.9726], [64, 0.04665, 0.13762, 0.01248, 0.00334, 0.01172, 0.0035, 1.0049, 0.9907, 0.9772], [8, 0.13825, 0.13777, 0.01262, -0.00931, -0.01001, -0.00869, 1.0186, 1.0285, 1.031],
  [256, -0.13833, 0.04615, 0.01241, 0.00125, -0.01145, -0.01998, 0.9788, 0.9735, 0.9714], [128, -0.04595, 0.04668, 0.01221, -0.00123, -0.00524, 0.01336, 1.0101, 1.0179, 1.0202], [32, 0.04537, 0.04598, 0.01237, 0.00601, -0.00555, 0.02179, 0.9633, 0.9656, 0.9731], [4, 0.13835, 0.04617, 0.01253, -0.01206, 0.0044, 0.01201, 1.0179, 1.0066, 1.0009],
  [16, -0.13879, -0.04564, 0.0121, 0.00209, -0.00115, 0.01543, 1.0392, 1.04, 1.0451], [8, -0.04686, -0.04607, 0.01254, 0.00385, 0.01291, 0.01461, 0.9773, 0.9806, 0.9856], [4, 0.0458, -0.04533, 0.0126, -0.00869, -0.01002, -0.02001, 1.0128, 1.0241, 1.0164],
  [2, -0.1384, -0.13815, 0.01239, -0.01098, -0.00133, 0.00224, 1.0444, 1.0345, 1.0458], [2, 0.13752, -0.13803, 0.01244, -0.0037, 0.01006, 0.02077, 0.9592, 0.9686, 0.9608],
].map(([v, x, y, z, a, b, c, r, g, l], i) => ({ id: -1 - i, v, x, y, z, fel: { rot: [a, b, c], dx: 0, dy: 0, nuanta: [r, g, l], plasa: i % 3, varianta: 0, sta: z - FUND } }));
/** Valorile care au două rânduri de texturi. */
export const DOUA = new Set([2, 4, 8]);
const fete = new Map();
/**
 * Fața unei plăci din cele cu două rânduri de texturi: cea mai rară pe tavă în clipa în care apare, iar vecinii egali cântăresc cel mai mult.
 * Rămâne a ei cât trăiește, și după ce scena se reface de la zero; de aceea se ține minte aici, nu în scenă.
 */
export function fata(id, v, J) {
  if (!DOUA.has(v)) return 0; if (fete.has(id)) return fete.get(id);
  const t = J.tabla, eu = t.findIndex((p) => p?.id === id), pe = new Set(t.map((p) => p?.id)), n = [0, 0]; for (const k of fete.keys()) if (!pe.has(k)) fete.delete(k);
  t.forEach((p, i) => { if (p && p.v === v && p.id !== id && fete.has(p.id)) n[fete.get(p.id)] += eu >= 0 && Math.abs((eu & 3) - (i & 3)) + Math.abs((eu >> 2) - (i >> 2)) === 1 ? 5 : 1; });
  const k = n[0] === n[1] ? (id >> 1) & 1 : n[0] < n[1] ? 0 : 1; fete.set(id, k); return k;
}
/** Cea mai mare placă desenată; peste ea (nu se poate ajunge: maximul teoretic e 131072) rămâne aceeași. */
export const MAXIM = 131072;
