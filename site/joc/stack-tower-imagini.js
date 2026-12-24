// ==== Stack Tower — imaginile (v1, 24.12.2026) ====
// Un singur loc care le cere: decorul de la început, scena 3D și varianta plană primesc aceeași imagine, descărcată o dată.
const LOC = "./grafica/stack-tower/", V = "?v=1", cerute = new Map();
export const adresa = (nume) => `${LOC}${nume}.webp${V}`;
/** S-a pierdut vreun fișier? Atunci mesajul din pagină vorbește despre internet, nu despre browser. */
export const retea = { cazuta: false };
/** Imaginea, decodată pe alt fir. La o rețea care cade, mai încearcă de două ori; după aceea o cere din nou cine are nevoie de ea. */
export function imagine(nume, incercari = 3) {
  if (cerute.has(nume)) return cerute.get(nume);
  const p = new Promise((da, nu) => { let k = 0; const ia = () => { const i = new Image(); i.decoding = "async"; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => da(i)); i.onerror = () => (++k < incercari ? setTimeout(ia, 500 * k) : ((retea.cazuta = true), nu(new Error(`Nu s-a încărcat ${nume}.webp`)))); i.src = new URL(adresa(nume), import.meta.url).href; }; ia(); });
  cerute.set(nume, p); p.catch(() => cerute.delete(nume)); return p;
}
/** Așteaptă cel mult `ms`: o cerere rămasă în aer nu ține pe loc restul. */
export const cuTermen = (p, ms) => { let t; return Promise.race([p, new Promise((_, nu) => { t = setTimeout(() => nu(new Error("Prea încet")), ms); })]).finally(() => clearTimeout(t)); };
/** Aduce pe rând ce e în `nume` cu `ia(nume)`. Ce nu vine e sărit și cerut din nou după ce au venit celelalte, cu pauze tot mai lungi, cât timp `viu()`. */
export async function staruie(nume, ia, viu) {
  let lipsa = [...nume], pauza = 2500;
  while (lipsa.length && viu()) { const cazute = []; for (const n of lipsa) { if (!viu()) return; try { await cuTermen(ia(n), 25000); } catch { cazute.push(n); } } lipsa = cazute; if (lipsa.length) { await new Promise((r) => setTimeout(r, pauza)); pauza = Math.min(60000, pauza * 1.7); } }
}
/** Curba de culoare făcută din cod, pentru când lut.webp nu vine: aceeași scară pe fiecare canal, fără amestecul fin dintre ele. */
export function lutDeRezerva() {
  const n = [0, 1, 2, 3, 5, 8, 13, 18, 25, 33, 42, 52, 65, 80, 98, 118, 138, 156, 173, 187, 200, 211, 221, 229, 236, 243, 248, 253, 255, 255, 255, 255], c = Object.assign(document.createElement("canvas"), { width: 1024, height: 32 }), g = c.getContext("2d"), o = g.createImageData(1024, 32);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 1024; x++) o.data.set([n[x % 32], n[31 - y], n[x >> 5], 255], (y * 1024 + x) * 4); g.putImageData(o, 0, 0); return c;
}
export const STRATURI_START = ["cer-nori", "cer", "dealuri", "livada", "curte", "umbra"], STRATURI_SUS = ["plafon", "nori", "fuior"];
export const LEMN = ["culoare", "normale", "date", "capete", "capete-normale"];
/** Straturile late pentru sfârșitul de pe telefon: strat → fișier. */
export const STRATURI_LARGI = { "cer-nori": "cer-nori-calculator", cer: "cer-calculator", dealuri: "dealuri-calculator", livada: "livada-larg", curte: "curte-larg", umbra: "umbra-calculator" };
/**
 * Cât de închis e capătul din dreapta față de cum iese din lumină, ca să rămână mereu sub fața grinzii: la esențele închise ieșea mai deschis decât ea, iar turnul părea plat.
 * Întâi pentru shaderul 3D, apoi pentru varianta plană, care are altă lumină pe capete; amândouă ajung la aceleași tonuri.
 */
export const CAPAT = { stejar: [0.45, 0.92], nuc: [0.5, 0.6], cires: [0.78, 1.75], crestat: [0.72, 1.55], salcam: [0.64, 1.5], batran: [0.9, 1.6], paltin: [0.92, 1.95], brad: [0.92, 2.1] };
