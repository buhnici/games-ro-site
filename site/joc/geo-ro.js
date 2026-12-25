// ==== GeoRo — regulile (v1, 25.12.2026) ====
// Fără DOM: se testează în Node (games/teste/geo-ro.test.mjs, comparat cu codul paginii vechi).
// Datele vin din pagina veche (fabrica/grafica/date/geo-ro.json): aceleași 70 de locuri, în aceeași ordine, fiindcă ordinea hotărăște locurile zilei.
// Ce era greșit de fapt e îndreptat aici; lista îndreptărilor, cu motivul, e în test, la INDREPTATE.

/** nume, județ, latitudine, longitudine, indiciu. Slobozia apare de două ori, cu două indicii, ca în pagina veche. */
export const LOCURI = [
  ["București", "", 44.4268, 26.1025, "Capitala României, pe Dâmbovița"],
  ["Cluj-Napoca", "Cluj", 46.7712, 23.6236, "Inima Transilvaniei"],
  ["Timișoara", "Timiș", 45.7489, 21.2087, "Primul oraș liber din 1989"],
  ["Iași", "Iași", 47.1585, 27.6014, "Capitala Moldovei istorice"],
  ["Brașov", "Brașov", 45.6427, 25.5887, "La poalele Tâmpei"],
  ["Constanța", "Constanța", 44.1598, 28.6348, "Cel mai mare port românesc"],
  ["Craiova", "Dolj", 44.3302, 23.7949, "Capitala Olteniei"],
  ["Galați", "Galați", 45.4353, 28.008, "Port fluvial pe Dunăre"],
  ["Oradea", "Bihor", 47.0458, 21.9189, "Perla Art Nouveau a României"],
  ["Sibiu", "Sibiu", 45.7983, 24.1256, "Capitală Culturală Europeană 2007"],
  ["Bacău", "Bacău", 46.5771, 26.9138, "Pe râul Bistrița"],
  ["Arad", "Arad", 46.1766, 21.3123, "Poarta de vest a României"],
  ["Ploiești", "Prahova", 44.944, 26.0122, "Capitala petrolului românesc"],
  ["Baia Mare", "Maramureș", 47.6567, 23.5699, "În nord-vestul Carpaților"],
  ["Pitești", "Argeș", 44.8561, 24.8699, "Capitala auto a României"],
  ["Sinaia", "Prahova", 45.356, 25.5453, "Perla Carpaților, Castelul Peleș"],
  ["Bran", "Brașov", 45.5122, 25.3673, "Castelul lui Dracula"],
  ["Sighișoara", "Mureș", 46.2197, 24.792, "Cetatea medievală din UNESCO"],
  ["Mamaia", "Constanța", 44.2648, 28.6375, "Riviera României"],
  ["Sulina", "Tulcea", 45.1492, 29.6644, "La vărsarea Dunării în mare"],
  ["Râmnicu Vâlcea", "Vâlcea", 45.0997, 24.3692, "Pe Oltul de mijloc"],
  ["Suceava", "Suceava", 47.6508, 26.2531, "Fosta capitală a Moldovei"],
  ["Tulcea", "Tulcea", 45.1787, 28.8037, "Poarta Deltei Dunării"],
  ["Focșani", "Vrancea", 45.6962, 27.1877, "Oraș la limita Moldovei cu Muntenia"],
  ["Deva", "Hunedoara", 45.8778, 22.9113, "Cu cetatea pe un deal vulcanic"],
  ["Alba Iulia", "Alba", 46.0614, 23.5703, "Cetatea Marii Uniri din 1918"],
  ["Drobeta-Turnu Severin", "Mehedinți", 44.6286, 22.656, "Podul lui Traian peste Dunăre"],
  ["Buzău", "Buzău", 45.1518, 26.8236, "La poalele Subcarpaților Buzăului"],
  ["Slobozia", "Ialomița", 44.5641, 27.364, "În Câmpia Bărăganului"],
  ["Alexandria", "Teleorman", 43.9769, 25.3333, "Municipiu în câmpia Munteniei de sud"],
  ["Giurgiu", "Giurgiu", 43.9037, 25.9699, "Față în față cu Ruse, Bulgaria"],
  ["Bistrița", "Bistrița-Năsăud", 47.1351, 24.4997, "În ținutul contelui Dracula al lui Stoker"],
  ["Piatra Neamț", "Neamț", 46.9233, 26.3713, "Bijuteria Moldovei, pe Bistrița"],
  ["Sfântu Gheorghe", "Covasna", 45.8629, 25.7887, "Reședință de județ în Ținutul Secuiesc"],
  ["Miercurea Ciuc", "Harghita", 46.3563, 25.802, "Cel mai rece oraș din România"],
  ["Zalău", "Sălaj", 47.1912, 23.0565, "Capitala județului Sălaj"],
  ["Slobozia", "Ialomița", 44.5641, 27.364, "Reședința județului Ialomița"],
  ["Reșița", "Caraș-Severin", 45.3006, 21.8886, "Fostul centru siderurgic al Banatului"],
  ["Dej", "Cluj", 47.1366, 23.8742, "La confluența Someșului Mic cu Someșul Mare"],
  ["Lugoj", "Timiș", 45.6891, 21.9012, "Pe Timiș, patria lui Bela Lugosi"],
  ["Viscri", "Brașov", 46.0567, 25.0969, "Sat săsesc, favoritul regelui Charles"],
  ["Bârsana", "Maramureș", 47.8167, 24.0589, "Cunoscută pentru mănăstirea de lemn"],
  ["Băile Herculane", "Caraș-Severin", 44.88, 22.4144, "Stațiunea romană de pe Valea Cernei"],
  ["Turda", "Cluj", 46.5693, 23.7857, "Salina și Cheile Turzii"],
  ["Rânca", "Gorj", 45.2913, 23.6889, "Stațiune montană în Parâng"],
  ["Sovata", "Mureș", 46.5978, 25.0818, "Lacul Ursu, cu apă heliotermă"],
  ["Cozia", "Vâlcea", 45.2778, 24.3333, "Mănăstire pe Olt, fondată de Mircea cel Bătrân"],
  ["Bucegi", "Dâmbovița", 45.4059, 25.4517, "Masiv cu Sfinxul și Babele"],
  ["Moeciu", "Brașov", 45.5031, 25.3369, "Sat în Depresiunea Branului"],
  ["Borșa", "Maramureș", 47.6575, 24.6624, "Stațiune la poalele Rodnei"],
  ["Câmpulung Moldovenesc", "Suceava", 47.5256, 25.5576, "Pe Moldova, în Obcinele Bucovinei"],
  ["Predeal", "Brașov", 45.5081, 25.5775, "Cel mai înalt oraș din România"],
  ["Ocna Sibiului", "Sibiu", 45.8648, 24.0461, "Băi sărate în centrul Transilvaniei"],
  ["Cugir", "Alba", 45.8381, 23.3697, "Vechi centru industrial în Munții Șureanu"],
  ["Baraolt", "Covasna", 46.0706, 25.6006, "Mică localitate în depresiunea omonimă"],
  ["Nehoiu", "Buzău", 45.4176, 26.2963, "Pe Buzău, în zona subcarpatică"],
  ["Orșova", "Mehedinți", 44.7253, 22.3983, "Oraș înghițit de lacul Porțile de Fier"],
  ["Cernavodă", "Constanța", 44.338, 28.0536, "Centrala nucleară de pe Dunăre"],
  ["Horezu", "Vâlcea", 45.1433, 23.9917, "Faimos pentru ceramica albă pictată"],
  ["Topoloveni", "Argeș", 44.8186, 25.0826, "Renumit pentru magiunul de prune"],
  ["Geoagiu", "Hunedoara", 45.9142, 23.2175, "Băi termale romane în Munții Apuseni"],
  ["Sânpetru", "Brașov", 45.705, 25.6744, "Sat săsesc lângă Brașov"],
  ["Câmpeni", "Alba", 46.3702, 23.0482, "Inima Munților Apuseni, Țara Moților"],
  ["Băișoara", "Cluj", 46.5775, 23.4614, "Stațiune de schi în Munții Apuseni"],
  ["Slănic Moldova", "Bacău", 46.2167, 26.45, "Stațiune balneară în Moldova"],
  ["Techirghiol", "Constanța", 44.0583, 28.5908, "Lacul sărat terapeutic lângă Eforie"],
  ["Covasna", "Covasna", 45.85, 26.1833, "Inima verde a Secuimii"],
  ["Sighetul Marmației", "Maramureș", 47.93, 23.89, "Memorialul din fosta închisoare comunistă"],
  ["Arbore", "Suceava", 47.7333, 25.9333, "Biserică pictată din patrimoniul UNESCO"],
  ["Negrești-Oaș", "Satu Mare", 47.8728, 23.4303, "Capitala Țării Oașului"],
].map(([nume, judet, lat, lng, indiciu]) => ({ nume, judet, lat, lng, indiciu }));

/** Județul → reședința: numele ei, dacă e printre locuri, altfel numele și coordonatele. Un județ scris ca răspuns se măsoară de aici. Arad, Bacău, Sibiu și celelalte care sunt și orașe înseamnă orașul. */
export const RESEDINTE = {
  "Alba": "Alba Iulia", "Arad": "Arad", "Argeș": "Pitești", "Bacău": "Bacău", "Bihor": "Oradea", "Bistrița-Năsăud": "Bistrița", "Botoșani": ["Botoșani", 47.7486, 26.6694], "Brașov": "Brașov", "Brăila": ["Brăila", 45.2692, 27.9575],
  "Buzău": "Buzău", "Caraș-Severin": "Reșița", "Călărași": ["Călărași", 44.2025, 27.3303], "Cluj": "Cluj-Napoca", "Constanța": "Constanța", "Covasna": "Sfântu Gheorghe", "Dâmbovița": ["Târgoviște", 44.9254, 25.4567], "Dolj": "Craiova",
  "Galați": "Galați", "Giurgiu": "Giurgiu", "Gorj": ["Târgu Jiu", 45.0378, 23.2742], "Harghita": "Miercurea Ciuc", "Hunedoara": "Deva", "Ialomița": "Slobozia", "Iași": "Iași", "Ilfov": "București", "Maramureș": "Baia Mare",
  "Mehedinți": "Drobeta-Turnu Severin", "Mureș": ["Târgu Mureș", 46.5425, 24.5575], "Neamț": "Piatra Neamț", "Olt": ["Slatina", 44.43, 24.365], "Prahova": "Ploiești", "Satu Mare": ["Satu Mare", 47.79, 22.885], "Sălaj": "Zalău", "Sibiu": "Sibiu",
  "Suceava": "Suceava", "Teleorman": "Alexandria", "Timiș": "Timișoara", "Tulcea": "Tulcea", "Vaslui": ["Vaslui", 46.6381, 27.7292], "Vâlcea": "Râmnicu Vâlcea", "Vrancea": "Focșani", "București": "București",
};
/** Județele, în ordinea sugestiilor din pagina veche. */
export const JUDETE = Object.keys(RESEDINTE);
/** Alte nume sub care sunt căutate locurile. Numele afișat rămâne cel din listă. */
const ALTFEL = { "Moieciu": "Moeciu", "Sighetu Marmației": "Sighetul Marmației", "Sighet": "Sighetul Marmației", "Drobeta": "Drobeta-Turnu Severin", "Turnu Severin": "Drobeta-Turnu Severin", "Sf. Gheorghe": "Sfântu Gheorghe", "Rm. Vâlcea": "Râmnicu Vâlcea", "Herculane": "Băile Herculane", "Tg. Mureș": "Târgu Mureș", "Tg. Jiu": "Târgu Jiu" };

export const RUNDE = 5, MAXIM = 1000, CHEIE = "georo-state";

/* ─── Locurile zilei ─── */
/** Sortarea din V8 (TimSort: third_party/v8/builtins/array-sort.tq), scrisă pas cu pas. Pagina veche amesteca locurile cu sort() și un comparator la întâmplare,
 *  deci lista depindea de browser; cu aceeași sortare peste tot, toți primesc locurile pe care le dă Chrome. Ordinea comparațiilor contează: fiecare consumă un număr din șir. (Pentru liste de 3-5 elemente V8 are acum altă cale; aici sunt mereu 70.) */
export function sortV8(lista, compara) {
  const a = lista.slice(), n = a.length; if (n < 2) return a;
  const runde = []; let minGalop = 7;
  const muta = (s, i, d, j, k) => { if (s === d && i < j) for (let q = k - 1; q >= 0; q--) d[j + q] = s[i + q]; else for (let q = 0; q < k; q++) d[j + q] = s[i + q]; };
  const pas = (o, m) => { const x = (o << 1) + 1; return x <= 0 ? m : x; };
  /** Câte elemente sunt mai mici decât `cheie`, căutat în salturi pornind de la `indiciu`. */
  function galopStanga(s, cheie, baza, lung, indiciu) {
    let ult = 0, o = 1;
    if (compara(s[baza + indiciu], cheie) < 0) { const m = lung - indiciu; while (o < m) { if (compara(s[baza + indiciu + o], cheie) >= 0) break; ult = o; o = pas(o, m); } if (o > m) o = m; ult += indiciu; o += indiciu; }
    else { const m = indiciu + 1; while (o < m) { if (compara(s[baza + indiciu - o], cheie) < 0) break; ult = o; o = pas(o, m); } if (o > m) o = m; const t = ult; ult = indiciu - o; o = indiciu - t; }
    ult++; while (ult < o) { const m = ult + ((o - ult) >> 1); if (compara(s[baza + m], cheie) < 0) ult = m + 1; else o = m; } return o;
  }
  function galopDreapta(s, cheie, baza, lung, indiciu) {
    let ult = 0, o = 1;
    if (compara(cheie, s[baza + indiciu]) < 0) { const m = indiciu + 1; while (o < m) { if (compara(cheie, s[baza + indiciu - o]) >= 0) break; ult = o; o = pas(o, m); } if (o > m) o = m; const t = ult; ult = indiciu - o; o = indiciu - t; }
    else { const m = lung - indiciu; while (o < m) { if (compara(cheie, s[baza + indiciu + o]) < 0) break; ult = o; o = pas(o, m); } if (o > m) o = m; ult += indiciu; o += indiciu; }
    ult++; while (ult < o) { const m = ult + ((o - ult) >> 1); if (compara(cheie, s[baza + m]) < 0) o = m; else ult = m + 1; } return o;
  }
  function unesteJos(baA, lA, baB, lB) {
    const t = a.slice(baA, baA + lA); let d = baA, i = 0, j = baB; a[d++] = a[j++];
    const gata = () => { if (lA > 0) muta(t, i, a, d, lA); }, restB = () => { muta(a, j, a, d, lB); a[d + lB] = t[i]; };
    if (--lB === 0) return gata(); if (lA === 1) return restB();
    for (;;) {
      let nA = 0, nB = 0;
      for (;;) {
        if (compara(a[j], t[i]) < 0) { a[d++] = a[j++]; nB++; lB--; nA = 0; if (lB === 0) return gata(); if (nB >= minGalop) break; }
        else { a[d++] = t[i++]; nA++; lA--; nB = 0; if (lA === 1) return restB(); if (nA >= minGalop) break; }
      }
      minGalop++; let prima = true;
      while (nA >= 7 || nB >= 7 || prima) {
        prima = false; minGalop = Math.max(1, minGalop - 1);
        nA = galopDreapta(t, a[j], i, lA, 0); if (nA > 0) { muta(t, i, a, d, nA); d += nA; i += nA; lA -= nA; if (lA === 1) return restB(); if (lA === 0) return gata(); }
        a[d++] = a[j++]; if (--lB === 0) return gata();
        nB = galopStanga(a, t[i], j, lB, 0); if (nB > 0) { muta(a, j, a, d, nB); d += nB; j += nB; lB -= nB; if (lB === 0) return gata(); }
        a[d++] = t[i++]; if (--lA === 1) return restB();
      }
      minGalop++;
    }
  }
  function unesteSus(baA, lA, baB, lB) {
    const t = a.slice(baB, baB + lB); let d = baB + lB - 1, i = lB - 1, j = baA + lA - 1; a[d--] = a[j--];
    const gata = () => { if (lB > 0) muta(t, 0, a, d - (lB - 1), lB); }, restA = () => { d -= lA; j -= lA; muta(a, j + 1, a, d + 1, lA); a[d] = t[i]; };
    if (--lA === 0) return gata(); if (lB === 1) return restA();
    for (;;) {
      let nA = 0, nB = 0;
      for (;;) {
        if (compara(t[i], a[j]) < 0) { a[d--] = a[j--]; nA++; lA--; nB = 0; if (lA === 0) return gata(); if (nA >= minGalop) break; }
        else { a[d--] = t[i--]; nB++; lB--; nA = 0; if (lB === 1) return restA(); if (nB >= minGalop) break; }
      }
      minGalop++; let prima = true;
      while (nA >= 7 || nB >= 7 || prima) {
        prima = false; minGalop = Math.max(1, minGalop - 1);
        nA = lA - galopDreapta(a, t[i], baA, lA, lA - 1); if (nA > 0) { d -= nA; j -= nA; muta(a, j + 1, a, d + 1, nA); lA -= nA; if (lA === 0) return gata(); }
        a[d--] = t[i--]; if (--lB === 1) return restA();
        nB = lB - galopStanga(t, a[j], 0, lB, lB - 1); if (nB > 0) { d -= nB; i -= nB; muta(t, i + 1, a, d + 1, nB); lB -= nB; if (lB === 1) return restA(); if (lB === 0) return gata(); }
        a[d--] = a[j--]; if (--lA === 0) return gata();
      }
      minGalop++;
    }
  }
  function uneste(i) {
    let [baA, lA] = runde[i]; const [baB, lB0] = runde[i + 1]; let lB = lB0; runde[i] = [baA, lA + lB]; runde.splice(i + 1, 1);
    const k = galopDreapta(a, a[baB], baA, lA, 0); baA += k; lA -= k; if (!lA) return; lB = galopStanga(a, a[baA + lA - 1], baB, lB, lB - 1); if (!lB) return;
    if (lA <= lB) unesteJos(baA, lA, baB, lB); else unesteSus(baA, lA, baB, lB);
  }
  const L = (i) => runde[i][1], bine = (i) => i < 2 || L(i - 2) > L(i - 1) + L(i);
  let mic = n, r = 0; while (mic >= 64) { r |= mic & 1; mic >>= 1; } mic += r;
  for (let jos = 0, rest = n; rest;) {
    const sus = jos + rest; let lung = 1;
    if (jos + 1 < sus) { lung = 2; const scade = compara(a[jos + 1], a[jos]) < 0; for (let i = jos + 2; i < sus; i++) { const o = compara(a[i], a[i - 1]); if (scade ? o >= 0 : o < 0) break; lung++; } if (scade) for (let i = jos, j = jos + lung - 1; i < j; i++, j--) [a[i], a[j]] = [a[j], a[i]]; }
    if (lung < mic) { const cat = Math.min(mic, rest); for (let s = jos + lung; s < jos + cat; s++) { const p = a[s]; let st = jos, dr = s; while (st < dr) { const m = st + ((dr - st) >> 1); if (compara(p, a[m]) < 0) dr = m; else st = m + 1; } for (let q = s; q > st; q--) a[q] = a[q - 1]; a[st] = p; } lung = cat; }
    runde.push([jos, lung]);
    while (runde.length > 1) { let k = runde.length - 2; if (!bine(k + 1) || !bine(k)) { if (L(k - 1) < L(k + 1)) k--; uneste(k); } else if (L(k) <= L(k + 1)) uneste(k); else break; }
    jos += lung; rest -= lung;
  }
  while (runde.length > 1) { let k = runde.length - 2; if (k > 0 && L(k - 1) < L(k + 1)) k--; uneste(k); }
  return a;
}
/** Sămânța: anul, luna și ziua locală, lipite fără zerouri și fără separatori, trecute prin același hash. */
export function samanta(d) { const t = `${d.getFullYear()}${d.getMonth() + 1}${d.getDate()}`; let i = 0; for (let k = 0; k < t.length; k++) { i = (i << 5) - i + t.charCodeAt(k); i |= 0; } return Math.abs(i); }
/** Șirul de numere al zilei. */
export function sirul(s) { let t = s; return () => ((t = (1664525 * t + 0x3c6ef35f) | 0) >>> 0) / 0xffffffff; }
/** Cele cinci locuri ale zilei `d`, aceleași pentru toți. */
export function loculZilei(d) { const f = sirul(samanta(d)); return sortV8(LOCURI, () => f() - 0.5).slice(0, RUNDE); }

/* ─── Distanța, direcția, punctele ─── */
const rad = Math.PI / 180;
/** Haversine, rotunjit la kilometru, cu raza de 6371. */
export function distanta(a, b) { const x = ((b.lat - a.lat) * rad) / 2, y = ((b.lng - a.lng) * rad) / 2, v = Math.sin(x) * Math.sin(x) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(y) * Math.sin(y); return Math.round(2 * Math.atan2(Math.sqrt(v), Math.sqrt(1 - v)) * 6371); }
export const DIRECTII = ["N", "NE", "E", "SE", "S", "SV", "V", "NV"];
/** Încotro e `b`, văzut din `a`. */
export function directia(a, b) { const g = ((180 * Math.atan2(b.lng - a.lng, b.lat - a.lat)) / Math.PI + 360) % 360; return DIRECTII[Math.floor(g / 45 + 0.5) % 8]; }
export const puncte = (km) => (km <= 10 ? 1000 : km <= 50 ? 1000 - (km - 10) * 10 : km <= 200 ? 600 - (km - 50) * 2 : km <= 500 ? 300 - (km - 200) : 0);
export const felul = (p) => (p >= 900 ? "verde" : p >= 500 ? "galben" : "rosu");
export const SEMNE = { verde: "🟩", galben: "🟨", rosu: "🟥" };

/* ─── Numele scrise de jucător ─── */
/** Fără diacritice (și cu ş, ţ vechi), fără majuscule, cu cratima și punctul ca spațiu. „Rîmnicu Vîlcea” se citește ca „Râmnicu Vâlcea”. */
export const curat = (t) => String(t ?? "").toLowerCase().replace(/(\p{L})î(?=\p{L})/gu, "$1â").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
const dupaNume = new Map(), adauga = (k, v) => { if (!dupaNume.has(k)) dupaNume.set(k, v); };
for (const l of LOCURI) adauga(curat(l.nume), { nume: l.nume, lat: l.lat, lng: l.lng, judet: false });
/** Reședințele cu alt nume decât județul care nu sunt printre locuri (Târgoviște, Târgu Jiu, Târgu Mureș, Slatina): se scriu ca orice oraș. `de` = județul, de unde se ia înălțimea de pe hartă. */
const ORASE = JUDETE.filter((j) => Array.isArray(RESEDINTE[j]) && RESEDINTE[j][0] !== j).map((de) => { const [nume, lat, lng] = RESEDINTE[de]; return { nume, lat, lng, judet: false, de }; });
for (const r of ORASE) adauga(curat(r.nume), r);
for (const j of JUDETE) { const r = RESEDINTE[j], l = Array.isArray(r) ? { lat: r[1], lng: r[2] } : LOCURI.find((x) => x.nume === r); adauga(curat(j), { nume: j, lat: l.lat, lng: l.lng, judet: true }); }
for (const [k, v] of Object.entries(ALTFEL)) adauga(curat(k), dupaNume.get(curat(v)));
/** Locul scris: { nume, lat, lng, judet } sau null dacă nu e nici localitate din listă, nici județ. „județul Cluj” merge și el. */
export function cauta(text) { const k = curat(text); return dupaNume.get(k) || dupaNume.get(k.replace(/^(judetul|jud|municipiul|orasul|satul|comuna) /, "")) || null; }
const SUGESTII = [...new Set([...LOCURI, ...ORASE].map((l) => l.nume))].map((nume) => ({ nume, judet: false })).concat(JUDETE.filter((j) => !LOCURI.some((l) => l.nume === j)).map((nume) => ({ nume, judet: true }))).map((x) => ({ ...x, k: curat(x.nume), alt: Object.keys(ALTFEL).filter((a) => ALTFEL[a] === x.nume).map(curat) }));
/** De la a doua literă, cel mult opt: întâi localitățile, apoi județele; în fiecare, întâi cele care încep așa, apoi cele cu un cuvânt care începe așa („severin”). */
export function sugestii(text, cate = 8) {
  const t = curat(text); if (t.length < 2) return []; const rang = (x) => (x.judet ? 2 : 0) + (x.k.startsWith(t) ? 0 : 1);
  return SUGESTII.filter((x) => x.k.startsWith(t) || x.k.includes(` ${t}`) || x.alt.some((a) => a.startsWith(t))).map((x, i) => [rang(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, cate).map(([, , x]) => ({ nume: x.nume, judet: x.judet }));
}

/* ─── Runda și ziua ─── */
/** Rezultatul unei runde, în forma păstrată de pagina veche. */
export function masoara(loc, rasp) { const km = distanta(rasp, loc), p = puncte(km); return { locationName: loc.nume, guessName: rasp.nume, distance: km, direction: directia(rasp, loc), score: p, emoji: SEMNE[felul(p)] }; }
export const total = (r) => r.reduce((s, x) => s + x.score, 0);
/** Ce scrie pe bilet, sus. Bucureștiul nu ține de niciun județ; „Ilfov”, din datele vechi, e județul din jurul lui. */
export const unde = (l) => (l.judet ? `Județul ${l.judet}` : "Nu ține de niciun județ");
export const dataStarii = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
/** Ziua ca număr AAAALLZZ, pentru shell.js. */
export const ziuaNumar = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
/** Citește ce a rămas din ziua `d`: { rezultate, gata }. Orice altceva (altă zi, text stricat) înseamnă o zi neîncepută; ce lipsește dintr-o rundă jucată (numele scris, direcția, semnul) nu strică ziua. */
export function citeste(text, d) {
  try {
    const s = JSON.parse(text); if (!s || s.date !== dataStarii(d) || !Array.isArray(s.roundResults)) return { rezultate: [], gata: false };
    const r = s.roundResults.slice(0, RUNDE); if (!r.every((x) => x && typeof x.locationName === "string" && Number.isFinite(x.score) && Number.isFinite(x.distance))) return { rezultate: [], gata: false };
    const scris = (v) => (typeof v === "string" ? v : ""); return { rezultate: r.map((x) => ({ ...x, guessName: scris(x.guessName), direction: scris(x.direction), emoji: scris(x.emoji) || SEMNE[felul(x.score)] })), gata: r.length >= RUNDE };
  } catch { return { rezultate: [], gata: false }; }
}
export const scrie = (d, rezultate) => JSON.stringify({ date: dataStarii(d), roundResults: rezultate, completed: rezultate.length >= RUNDE });
/** Locurile rundelor: cele jucate deja, apoi restul zilei. În Chrome ies exact cele cinci ale zilei; cine a început în alt browser, cu altă listă, nu primește un loc de două ori. */
export function runde(d, rezultate = []) {
  const zi = loculZilei(d), rest = zi.slice(), jucate = rezultate.map((r, i) => { const k = rest.findIndex((l) => l.nume === r.locationName); return k >= 0 ? rest.splice(k, 1)[0] : LOCURI.find((l) => l.nume === r.locationName) || zi[i]; });
  return [...jucate, ...rest].slice(0, RUNDE);
}
const LUNI = ["ian", "feb", "mar", "apr", "mai", "iun", "iul", "aug", "sep", "oct", "noi", "dec"];
export const textTrimis = (d, rezultate) => `GeoRo 🗺️ ${d.getDate()} ${LUNI[d.getMonth()]} ${d.getFullYear()}\n${rezultate.map((r) => r.emoji).join("")}\nScor: ${total(rezultate)}/5000\ngames.ro/joc/geo-ro`;
/** Milisecunde până la miezul nopții care urmează după `acum`, ora locală. */
export const panaMaine = (acum) => new Date(acum.getFullYear(), acum.getMonth(), acum.getDate() + 1) - acum;
export function timpRamas(ms) { const m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ` ${r} min` : ""}` : `${r} min`; }
