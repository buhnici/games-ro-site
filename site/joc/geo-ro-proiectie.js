// geo-ro: așezarea pe ecran și locul pe hartă. Fișier tradus de geo-ro_plan.py din geo-ro_reguli.py; nu se modifică de mână.
export const LNG0 = 25.0;
export const K = 0.03093174791979823;
export const NORD0 = 51.92591795293149;
export const DIST = 1.9;
export const SI = 0.3420201433256687;
export const CO = 0.9396926207859084;
export const Z0 = 0.0125;
export const M = 0.17552833093786427;
export const LUNG = 14.5;
export const LATI = 315.50382878194205;
export const INAL = 229.75942164215752;
export const PLACI = {"inalt": [-0.85, 0.85, -2.06, 0.74, 1100], "lat": [-0.85, 1.42, -0.8, 0.8, 1400]};
export const SUS = 0.3443585555181471;
export const JOS = 0.36779514390546575;
export const FOI = {"bilet_inalt": ["inalt", -0.485, -0.36779514390546575, 0.74, 0.225], "panou_tel": ["inalt", -0.485, -0.36779514390546575, 0.97, 0.69], "panou_tab": ["inalt", -0.485, -0.36779514390546575, 0.74, 0.52], "bilet_lat": ["lat", 0.545, 0.3, 0.455, 0.255], "panou_lat": ["lat", 0.545, 0.345, 0.455, 0.56], "bilet_culcat": ["lat", 0.54, 0.344, 0.61, 0.2], "panou_culcat": ["lat", 0.54, 0.344, 0.61, 0.56]};

// Locul din scenă, în metri: x spre est, y spre nord.
export function pe_harta(lat, lng) {
  return [((lng - LNG0) * K), ((((Math.asinh(Math.tan(((lat * Math.PI) / 180))) * 180) / Math.PI) - NORD0) * K)];
}

// Punctul din scenă -> (u, v): camera e înclinată cu 20 de grade spre sud și privește mijlocul hărții.
export function proiecteaza(x, y, z) {
  let ad, b, c;
  b = (y + (DIST * SI));
  c = ((z - Z0) - (DIST * CO));
  ad = ((b * SI) - (c * CO));
  return [((x / ad) / M), ((((b * CO) + (c * SI)) / ad) / M)];
}

// Latitudinea, longitudinea și înălțimea reliefului acolo (tabelul `z` din harta.json) -> pixelul din imaginea de fundal.
export function pixel(lat, lng, z, placa) {
  let f, p, q;
  p = pe_harta(lat, lng);
  q = proiecteaza(p[0], p[1], z);
  f = PLACI[placa];
  return [((q[0] - f[0]) * f[4]), ((f[3] - q[1]) * f[4])];
}

// Același lucru, dar în pixeli CSS pe ecranul descris de aranjare().
export function pe_ecran(lat, lng, z, q) {
  let e, p;
  p = pe_harta(lat, lng);
  e = proiecteaza(p[0], p[1], z);
  return [((e[0] - q["u0"]) * q["s"]), ((q["v0"] - e[1]) * q["s"])];
}

// Ecranul de W x H pixeli CSS în starea 'joc', 'tasta' (tastatura e deschisă; H = cât a rămas din ecran) sau 'final'.
// s = pixeli pe M; (u0, v0) = colțul din stânga-sus; vis = lățimea acoperită de imaginea de fundal; dreptunghiurile sunt x, y, lățime, înălțime.
export function aranjare(W, H, stare) {
  let T, cap, fel, h, hc, hp, hs, ing, jos, liber, ob, pli, q, s, s1, s2, sus, tel, u0, v0, w, x, y, y1, y2, yo, yr, ys;
  T = (SUS + JOS);
  tel = (W < 600);
  sus = (tel ? 66 : 76);
  hc = (tel ? 48 : 54);
  fel = "strans";
  pli = Math.max((W / 1.7), (H / 2.8));
  s = 0;
  if ((stare !== "tasta")) {
    if ((((W / H) >= 1.15) && (W >= 600) && (H < 480))) {
      fel = "culcat";
    } else {
      if ((((W / H) >= 1.15) && (W >= 700) && (H >= 480))) {
        fel = "lat";
      } else {
        if ((stare === "final")) {
          hp = (tel ? 0.69 : 0.52);
          s = Math.max(Math.min((W / 1.07), (((H - sus) - 72) / (T + hp))), pli);
          if (((((H - 62) - sus) - (T * s)) >= 120)) {
            fel = "inalt";
          }
        } else {
          s = Math.max(Math.min((W / 1.07), (((((((H - sus) - hc) - 12) - 6) - 114) - 4) / (T + 0.225))), pli);
          if ((((((((H - 4) - sus) - ((T + 0.225) * s)) - 12) - hc) - 6) >= 112)) {
            fel = "inalt";
          }
        }
      }
    }
  }
  q = {"fel": fel, "placa": "inalt", "vis": W, "obiecte": [], "foaie": "", "tel": tel};
  ob = q["obiecte"];
  if ((fel === "inalt")) {
    u0 = (((-W) / 2) / s);
    v0 = Math.min((SUS + (sus / s)), 0.74);
    sus = ((v0 - SUS) * s);
    yr = (sus + (T * s));
    x = (((-0.485) - u0) * s);
    y = ((yr + (0.225 * s)) + 12);
    w = Math.min((0.97 * s), 620);
    q["foaie"] = (tel ? "tel" : "tab");
    q["bilet"] = [x, yr, (0.74 * s), (0.225 * s)];
    q["camp"] = [x, y, w, hc];
    q["lista"] = [x, ((y + hc) + 6), w, Math.min(((((H - 4) - y) - hc) - 6), 198)];
    if ((stare === "final")) {
      hp = (tel ? 0.69 : 0.52);
      h = Math.min((hp * s), ((H - 62) - yr));
      q["panou"] = [x, yr, ((tel ? 0.97 : 0.74) * s), h];
      q["buton"] = [x, ((yr + h) + 8), Math.min(((tel ? 0.97 : 0.74) * s), 440), 48];
    } else {
      ob.push(["busola", 0.385, ((-JOS) - 0.112), 0]);
      y1 = ((((y + hc) + 6) + 198) + 12);
      y2 = ((y + hc) + 40);
      if (((H - y1) >= (0.2 * s))) {
        yo = (y1 + (((H - y1) - (0.2 * s)) * 0.4));
        ob.push(["creion", (-0.14), ((v0 - (yo / s)) - 0.1), 0]);
        ob.push(["cutiuta", 0.33, ((v0 - (yo / s)) - 0.1), 0]);
      } else {
        if (((H - y2) >= (0.2 * s))) {
          yo = (y2 + (((H - y2) - (0.2 * s)) * 0.4));
          ob.push(["creion", (-0.14), ((v0 - (yo / s)) - 0.1), 1]);
          ob.push(["cutiuta", 0.33, ((v0 - (yo / s)) - 0.1), 1]);
        }
      }
    }
  } else {
    if ((fel === "lat")) {
      q["placa"] = "lat";
      q["foaie"] = "lat";
      s = Math.max(Math.min((W / 1.56), ((H - 78) / T)), (W / 2.27), (H / 1.6));
      u0 = ((-0.515) - (((W - (1.545 * s)) / 2) / s));
      v0 = Math.max(Math.min((((H / 2) / s) + 0.035), (((H - 10) / s) - JOS)), (SUS + (66 / s)));
      x = ((0.545 - u0) * s);
      w = (0.455 * s);
      hc = ((H < 600) ? 48 : 54);
      y = ((((v0 - 0.3) + 0.255) * s) + 14);
      q["bilet"] = [x, ((v0 - 0.3) * s), w, (0.255 * s)];
      q["camp"] = [x, y, w, hc];
      q["lista"] = [x, ((y + hc) + 6), w, Math.min(((((H - 4) - y) - hc) - 6), 178)];
      q["panou"] = [x, ((v0 - 0.345) * s), w, Math.min((0.56 * s), ((H - 62) - ((v0 - 0.345) * s)))];
      q["buton"] = [x, ((q["panou"][1] + q["panou"][3]) + 10), w, 48];
      if ((stare === "final")) {
        y1 = (q["buton"][1] + 60);
        y2 = H;
      } else {
        y1 = ((((y + hc) + 6) + 178) + 8);
        y2 = ((y + hc) + 24);
        if (((((v0 - 0.385) * s) - (0.04 * s)) > 58)) {
          ob.push(["creion", 0.77, 0.385, 0]);
        }
      }
      if (((H - y1) >= (0.165 * s))) {
        yo = (y1 + Math.min((((H - y1) - (0.165 * s)) * 0.4), (0.08 * s)));
        ob.push(["busola", 0.645, ((v0 - (yo / s)) - 0.085), 0]);
        ob.push(["cutiuta", 0.895, ((v0 - (yo / s)) - 0.085), 0]);
      } else {
        if (((H - y2) >= (0.165 * s))) {
          yo = (y2 + Math.min((((H - y2) - (0.165 * s)) * 0.4), (0.08 * s)));
          ob.push(["busola", 0.645, ((v0 - (yo / s)) - 0.085), 1]);
          ob.push(["cutiuta", 0.895, ((v0 - (yo / s)) - 0.085), 1]);
        }
      }
    } else {
      if ((fel === "culcat")) {
        q["placa"] = "lat";
        q["foaie"] = "culcat";
        s1 = Math.min((W / 1.71), ((H - 66) / T));
        s2 = Math.min(((W - 106) / 1.69), ((H - 20) / T));
        s = Math.max(s1, s2, (W / 2.27), (H / 1.6));
        if ((s1 >= s2)) {
          u0 = ((-0.53) - (((W - (1.71 * s)) / 2) / s));
          v0 = (SUS + ((62 + (Math.max(((H - 66) - (T * s)), 0) / 2)) / s));
        } else {
          u0 = ((-0.5) - ((101 + (((W - 106) - (1.69 * s)) / 2)) / s));
          v0 = (SUS + (((H - (T * s)) / 2) / s));
        }
        x = ((0.54 - u0) * s);
        w = (0.61 * s);
        y = ((62 + (0.2 * s)) + 8);
        q["bilet"] = [x, 62, w, (0.2 * s)];
        q["camp"] = [x, y, w, 46];
        q["lista"] = [x, (y + 52), w, Math.min((((H - 4) - y) - 52), 198)];
        h = Math.min((0.56 * s), ((H - 62) - 56));
        q["panou"] = [x, 62, w, h];
        q["buton"] = [x, ((62 + h) + 6), w, 44];
        if (((stare !== "final") && ((((H - y) - 46) - 14) >= (0.165 * s)))) {
          yo = (((y + 46) + 14) + (((((H - y) - 46) - 14) - (0.165 * s)) * 0.4));
          ob.push(["busola", 0.68, ((v0 - (yo / s)) - 0.085), 1]);
          ob.push(["cutiuta", 1.0, ((v0 - (yo / s)) - 0.085), 1]);
        }
      } else {
        if ((((W / H) >= 1.6) || (stare === "final") || ((stare !== "tasta") && (H < 430)) || (pli > Math.max(Math.min((W / 1.07), ((H - 190) / T)), Math.min(((W - 66) / 1.03), ((H - 144) / T)))))) {
          q["fel"] = "coloane";
          ing = (W < 480);
          cap = (((stare === "tasta") && (!ing)) ? 0 : 52);
          s = Math.max(Math.min((((H - 14) - cap) / T), ((ing ? 0.42 : 0.47) * W)), (H / 2.8));
          u0 = ((-0.5) - (8 / s));
          v0 = Math.min((SUS + ((cap + (((H - cap) - (T * s)) / 2)) / s)), 0.74);
          x = (s + 20);
          q["vis"] = x;
          w = ((W - x) - 10);
          hs = (ing ? 64 : 34);
          y = (Math.max(((((((H - cap) - hs) - 44) - 34) - 16) / 2), 4) + cap);
          q["bilet"] = [(x + 4), y, ((w - 4) - ((cap > 0) ? 0 : 52)), hs];
          q["camp"] = [(x + 4), ((y + hs) + 8), (w - 4), 44];
          q["lista"] = [(x + 4), ((y + hs) + 60), (w - 4), 34];
          q["panou"] = [(x + 4), 56, (w - 4), ((H - 56) - 58)];
          q["buton"] = [(x + 4), (H - 52), (w - 4), 44];
        } else {
          jos = ((((((6 + 34) + 6) + 44) + 6) + 34) + 6);
          s1 = Math.min((W / 1.07), (((H - 54) - jos) / T));
          s2 = ((stare === "tasta") ? Math.min(((W - 66) / 1.03), (((H - 8) - jos) / T)) : 0);
          s = Math.max(s1, s2, pli);
          ys = ((s2 > s1) ? 8 : 54);
          u0 = (((-W) / 2) / s);
          if ((s2 > s1)) {
            u0 = Math.min(Math.max(((-0.5) - (Math.max((((W - s) - 60) / 2), 6) / s)), (-0.85)), (0.85 - (W / s)));
          }
          liber = Math.max((((H - ys) - (T * s)) - jos), 0);
          ys = (ys + Math.min((liber * 0.3), 24));
          v0 = Math.min((SUS + (ys / s)), 0.74);
          ys = ((v0 - SUS) * s);
          hs = (34 + Math.min((liber * 0.4), 22));
          y = (((ys + (T * s)) + 6) + Math.min((liber * 0.1), 10));
          q["bilet"] = [8, y, (W - 16), hs];
          q["camp"] = [8, ((y + hs) + 6), (W - 16), 44];
          q["lista"] = [8, ((y + hs) + 56), (W - 16), 34];
        }
      }
    }
  }
  q["s"] = s;
  q["u0"] = u0;
  q["v0"] = v0;
  return q;
}

// Mijlocul capului, așa cum îl vede camera, în mm: x spre dreapta, y în sus. t = vârful, în mm pe hartă; dev = cât e mutat capul spre dreapta față de ac (fanionul).
export function cap(t, dev, az, incl, lung) {
  let a, i;
  a = ((az * Math.PI) / 180);
  i = ((incl * Math.PI) / 180);
  return [((t[0] + ((lung * Math.sin(i)) * Math.sin(a))) + dev), (((t[1] + ((lung * Math.sin(i)) * Math.cos(a))) * CO) + ((lung * Math.cos(i)) * SI))];
}

// Încotro se apleacă fiecare bold, ca niciun cap să nu-l acopere pe altul și niciun vârf străin. v = vârfurile, raze și dev = mărimea și deplasarea capetelor, în mm; întoarce [azimut, înclinare] în grade.
// Se pornește de la aplecarea dorită az0 și se schimbă, pe rând, doar boldurile care se încurcă.
export function evantai(v, raze, dev, az0) {
  let ales, az, bun, c, d, i, incl, j, k, n, o, p, r, tur;
  n = v.length;
  r = [];
  for (i = 0; i < n; i++) {
    r.push([az0[i], 24]);
  }
  for (tur = 0; tur < 6; tur++) {
    for (i = 0; i < n; i++) {
      bun = 1000000000.0;
      ales = r[i];
      for (k = 0; k < 73; k++) {
        az = ((k === 0) ? az0[i] : (((k - 1) % 24) * 15));
        incl = ((k === 0) ? 24 : (24 + (13 * Math.floor(((k - 1) / 24)))));
        c = cap(v[i], dev[i], az, incl, LUNG);
        d = Math.abs(((((az - az0[i]) + 540) % 360) - 180));
        p = ((d * 0.01) + ((incl - 24) * 0.05));
        p += (Math.max(0, ((raze[i] + 1.5) - Math.hypot((c[0] - v[i][0]), (c[1] - (v[i][1] * CO))))) ** 2);
        for (j = 0; j < n; j++) {
          if ((j !== i)) {
            o = cap(v[j], dev[j], r[j][0], r[j][1], LUNG);
            p += (6 * (Math.max(0, (((raze[i] + raze[j]) + 1.4) - Math.hypot((c[0] - o[0]), (c[1] - o[1])))) ** 2));
            p += (3 * (Math.max(0, ((raze[i] + 2.2) - Math.hypot((c[0] - v[j][0]), (c[1] - (v[j][1] * CO))))) ** 2));
            p += (3 * (Math.max(0, ((raze[j] + 2.2) - Math.hypot((o[0] - v[i][0]), (o[1] - (v[i][1] * CO))))) ** 2));
          }
        }
        if ((p < (bun - 1e-06))) {
          bun = p;
          ales = [az, incl];
        }
      }
      r[i] = ales;
    }
  }
  return r;
}

// Cele două bolduri ale unei runde: a = locul adevărat, b = răspunsul, ra, rb = razele capetelor, da = deplasarea capului din a, în mm. Întoarce felul desenului și aplecările.
// 'exact' = un singur bold; 'aproape' = sub 28 mm (vreo 70 km): fir scurt, fără etichetă; 'departe' = fir întins.
export function raspuns(a, b, ra, rb, da) {
  let az, d, dx, dy;
  dx = (a[0] - b[0]);
  dy = (a[1] - b[1]);
  d = Math.hypot(dx, dy);
  if ((d < 0.05)) {
    return {"fel": "exact", "d": d, "ap": [[34, 24]]};
  }
  az = ((((Math.atan2(dx, dy) * 180) / Math.PI) + 360) % 360);
  return {"fel": ((d < 28) ? "aproape" : "departe"), "d": d, "ap": evantai([a, b], [ra, rb], [da, 0], [az, ((az + 180) % 360)])};
}

// Unde stă eticheta de L x I mm: lângă mijlocul firului, pe partea liberă, în ramă, fără să atingă vârfurile sau capetele (ca, cb: [x, y, raza]). Întoarce [x, y, partea ochiului] sau [].
export function eticheta(a, b, ca, cb, L, I) {
  let bun, d, dx, dy, e, k, nx, ny, p, sg, t, x, y;
  dx = (b[0] - a[0]);
  dy = (b[1] - a[1]);
  d = Math.hypot(dx, dy);
  if ((d < (L + 14))) {
    return [];
  }
  nx = (Math.abs(dy) / d);
  ny = (((dx * dy) > 0) ? ((-Math.abs(dx)) / d) : (Math.abs(dx) / d));
  e = ((((L / 2) * Math.abs(nx)) + ((I / 2) * Math.abs(ny))) + 4.5);
  for (k = 0; k < 14; k++) {
    sg = (((k % 2) === 0) ? 1 : (-1));
    t = (0.5 + [0, 0.08, (-0.08), 0.16, (-0.16), 0.24, (-0.24)][Math.floor((k / 2))]);
    x = ((a[0] + (dx * t)) + ((nx * e) * sg));
    y = ((a[1] + (dy * t)) + ((ny * e) * sg));
    bun = (((Math.abs(x) + (L / 2)) < ((LATI / 2) - 4)) && ((Math.abs(y) + (I / 2)) < ((INAL / 2) - 4)));
    for (p of [[a[0], (a[1] * CO), 4], [b[0], (b[1] * CO), 4], ca, cb]) {
      if (((Math.abs((p[0] - x)) < (((L / 2) + p[2]) + 1)) && (Math.abs((p[1] - (y * CO))) < (((I / 2) + p[2]) + 1)))) {
        bun = false;
      }
    }
    if (bun) {
      return [x, y, (-sg)];
    }
  }
  return [];
}

// Firul întins între a și b, în metri: drept, iar unde relieful e mai înalt, sprijinit pe creste. sol = cea mai mare înălțime a reliefului în jurul fiecăruia din cele 65 de puncte egale (jumătate de pas în fiecare parte); gol = cât rămâne sub fir.
export function coarda(a, b, sol, gol) {
  let h, i, j, n, p, r, t;
  n = 64;
  h = [a[2]];
  for (i = 1; i < n; i++) {
    h.push((sol[i] + gol));
  }
  h.push(b[2]);
  p = [0];
  for (i = 1; i < (n + 1); i++) {
    while (((p.length > 1) && (((h[p[p.length - 1]] - h[p[p.length - 2]]) * (i - p[p.length - 1])) <= ((h[i] - h[p[p.length - 1]]) * (p[p.length - 1] - p[p.length - 2]))))) {
      p.pop();
    }
    p.push(i);
  }
  r = [];
  j = 0;
  for (i = 0; i < (n + 1); i++) {
    while (((j < (p.length - 2)) && (i > p[(j + 1)]))) {
      j += 1;
    }
    t = ((i - p[j]) / (p[(j + 1)] - p[j]));
    r.push([(a[0] + (((b[0] - a[0]) * i) / n)), (a[1] + (((b[1] - a[1]) * i) / n)), ((h[p[j]] * (1 - t)) + (h[p[(j + 1)]] * t))]);
  }
  return r;
}

// Distanța, direcția și punctele, ca în jocul vechi. loc și rasp: [lat, lng].
export function masoara(loc, rasp) {
  let a, b, g, km, p, q;
  a = ((rasp[0] * Math.PI) / 180);
  b = ((loc[0] * Math.PI) / 180);
  q = ((Math.sin(((b - a) / 2)) ** 2) + ((Math.cos(a) * Math.cos(b)) * (Math.sin((((loc[1] - rasp[1]) * Math.PI) / 360)) ** 2)));
  km = Math.floor((((6371 * 2) * Math.atan2(Math.sqrt(q), Math.sqrt((1 - q)))) + 0.5));
  p = 0;
  if ((km <= 10)) {
    p = 1000;
  } else {
    if ((km <= 50)) {
      p = (1000 - ((km - 10) * 10));
    } else {
      if ((km <= 200)) {
        p = (600 - ((km - 50) * 2));
      } else {
        if ((km <= 500)) {
          p = Math.max((300 - (km - 200)), 0);
        }
      }
    }
  }
  g = ((((Math.atan2((loc[1] - rasp[1]), (loc[0] - rasp[0])) * 180) / Math.PI) + 360) % 360);
  return {"km": km, "puncte": p, "spre": ["N", "NE", "E", "SE", "S", "SV", "V", "NV"][(Math.floor(((g / 45) + 0.5)) % 8)], "fel": ((p >= 900) ? "verde" : ((p >= 500) ? "galben" : "rosu"))};
}
