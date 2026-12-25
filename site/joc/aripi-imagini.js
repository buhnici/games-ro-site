// Aripi: imaginile. Se descarcă în pachete (vezi fabrica/grafica/blender/aripi_variante.py), se desfac în browser și ajung în placa grafică una câte una.
const RAD = new URL("./grafica/aripi/", import.meta.url), V = "?v=1", pauza = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Un AVIF de 1 × 1, cu alfa: dacă browserul îl desface, primește AVIF; altfel WebP (iPhone sub iOS 16). */
const PROBA = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAGGbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAACxpbG9jAAAAAEQAAAIAAQAAAAEAAAG/AAAAIQACAAAAAQAAAa4AAAARAAAAQmlpbmYAAAAAAAIAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAABppbmZlAgAAAAACAABhdjAxQWxwaGEAAAAAGmlyZWYAAAAAAAAADmF1eGwAAgABAAEAAADDaXBycAAAAJ1pcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAAA5waXhpAAAAAAEIAAAADGF2MUOBABwAAAAAOGF1eEMAAAAAdXJuOm1wZWc6bXBlZ0I6Y2ljcDpzeXN0ZW1zOmF1eGlsaWFyeTphbHBoYQAAAAAeaXBtYQAAAAAAAAACAAEEAQKDBAACBAEFhgcAAAA6bWRhdBIACgQYAAYVMgcYACihABCgEgAKCBgABogIaDQgMhMZR4eGIYeeeeaAAACQQMkcYIpq";
let felul = null;
/** „avif” sau „webp”, aflat o singură dată. */
export const formatul = () => (felul ??= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i.width === 1 ? "avif" : "webp"); i.onerror = () => ok("webp"); i.src = PROBA; if (/[?&]webp\b/.test(location.search)) ok("webp"); }));

/** Aduce un fișier, cu câteva încercări; o rețea care clipește nu strică partida. */
async function adu(nume) {
  for (let i = 0; ; i++) { try { const r = await fetch(new URL(nume + V, RAD)); if (!r.ok) throw new Error(`${nume}: ${r.status}`); return await r.arrayBuffer(); } catch (e) { if (i >= 3) throw e; await pauza(500 * 3 ** i); } }
}
const cerute = new Map();
/** Fișierul întreg, ținut comprimat în memorie: după o placă grafică pierdută, imaginile se refac fără rețea. */
export const fisier = (nume) => { let f = cerute.get(nume); if (!f) { f = adu(nume); cerute.set(nume, f); f.catch(() => cerute.delete(nume)); } return f; };
/** Un pachet: Map nume → Blob. */
export const pachet = async (grupa, mic) => { const fel = await formatul(), set = fel === "webp" ? "webp" : mic ? "mic" : "mare"; return desfa(await fisier(`${grupa}-${set}.bin`), fel); };
function desfa(b, fel) { const n = new DataView(b).getUint32(0, true), lista = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), m = new Map(); for (const [k, [la, cat]] of Object.entries(lista)) m.set(k, new Blob([new Uint8Array(b, 4 + n + la, cat)], { type: `image/${fel}` })); return m; }
/** Cere din timp tot ce trebuie scenei, cât se descarcă pachetul 3D. */
export async function cere(mic) { const fel = await formatul(), set = fel === "webp" ? "webp" : mic ? "mic" : "mare"; for (const f of ["sat", "camp", "copaci"].map((g) => `${g}-${set}.bin`).concat("barza.glb")) fisier(f).catch(() => {}); }
/** Cerul unei ore. Cel din zori vine odată cu satul: e prima imagine. */
export const cerul = async (ora, mic) => { if (ora === "zori") return (await pachet("sat", mic)).get("cer-zori"); const fel = await formatul(); return new Blob([await fisier(`cer-${ora}.${fel}`)], { type: `image/${fel}` }); };

// Safari sub 17 și Firefox sub 98 nu țin seama de opțiunile lui createImageBitmap (aceeași regulă ca în GLTFLoader din three.js). Acolo imaginea trece printr-un <img>, iar întoarcerea o face placa.
const ua = navigator.userAgent, safari = /^((?!chrome|android).)*safari/i.test(ua) ? Number(ua.match(/Version\/(\d+)/)?.[1] ?? 99) : 99, firefox = Number(ua.match(/Firefox\/(\d+)/)?.[1] ?? 99);
const ios = Number(ua.match(/ OS (\d+)_\d+[^)]* like Mac OS X/)?.[1] ?? 99);   // Chrome și Firefox de pe iPhone sunt tot Safari, dar nu-și spun versiunea
const directa = typeof createImageBitmap === "function" && safari >= 17 && ios >= 17 && firefox >= 98 && !/[?&]imgvechi\b/.test(location.search);
/** Desface o imagine fără s-o înmulțească cu alfa: altfel marginile pe jumătate transparente ies cu o dungă luminoasă. Întoarce { imagine, intoarsa }. */
export async function desface(blob) {
  if (directa) return { imagine: await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none", imageOrientation: "flipY" }), intoarsa: true };
  const u = URL.createObjectURL(blob); try { const i = new Image(); i.src = u; await i.decode(); return { imagine: i, intoarsa: false }; } finally { URL.revokeObjectURL(u); }
}
