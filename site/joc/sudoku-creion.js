// ==== Sudoku — însemnările cu creionul (v1, 24.12.2026) ====
// Nouă cifre mici, trase cu mâna, în trei variante, desenate la pornire: 9 × 3 plăcuțe. Traseele sunt chiar cele ale cifrelor brodate (fabrica/grafica/blender/sudoku_fir.py).
const CIFRE = [
  [[-3, 3.1, -1.3, 4.3, 0.45, 6], [0.55, 6.3, 0.55, 0, 0.55, -5.9], [-2.4, -6.1, 0.5, -6.1, 3.4, -6.1]],
  [[-3.7, 3, -3, 5.2, -0.6, 6.25, 2.1, 5.7, 3.4, 3.6, 2.9, 1.2, 0.7, -1.6, -1.9, -4.2, -3.4, -5.7], [-3.9, -6, 0, -6, 4.1, -6]],
  [[-3.4, 4.3, -2.2, 5.8, 0, 6.3, 2.5, 5.6, 3.3, 3.6, 2.4, 1.5, -0.5, 0.55], [-0.7, 0.55, 2.2, 0.1, 3.8, -1.7, 3.6, -4.2, 1.6, -5.9, -1, -6.2, -3.2, -5.2, -4, -3.9]],
  [[-2.1, 6.3, -3.3, 2.2, -4.5, -1.8], [-4.8, -2.1, 0, -2.1, 4.7, -2.1], [2, 2.6, 2, -1.5, 2, -6.4]],
  [[-2.5, 6, -2.8, 3.4, -3.1, 0.7], [-2.6, 6, 0.4, 6, 3.6, 6], [-3.1, 0.5, -0.8, 1.7, 1.9, 1.3, 3.8, -0.6, 3.8, -3.4, 2, -5.6, -0.8, -6.2, -3.2, -5.2, -4, -4]],
  [[3, 5.5, 1.2, 6.2, -1, 5.5, -2.9, 3, -3.7, -0.4, -3.5, -3.3, -2, -5.6, 0.3, -6.2, 2.7, -5.3, 3.8, -2.9, 3.1, -0.4, 1, 1, -1.4, 0.6, -3.2, -1.1]],
  [[-3.9, 6, 0, 6, 3.7, 6], [3.6, 5.8, 1.5, 1.8, -0.2, -2, -1.3, -6.2]],
  [[0, 0.75, -2.3, 1.7, -3, 3.6, -2, 5.6, 0, 6.3, 2, 5.6, 3, 3.6, 2.3, 1.7, 0.1, 0.75], [0, 0.55, -2.7, -0.5, -3.8, -2.8, -2.6, -5.3, 0, -6.2, 2.6, -5.3, 3.8, -2.8, 2.7, -0.5, 0.1, 0.55]],
  [[-3, -5.5, -1.2, -6.2, 1, -5.5, 2.9, -3, 3.7, 0.4, 3.5, 3.3, 2, 5.6, -0.3, 6.2, -2.7, 5.3, -3.8, 2.9, -3.1, 0.4, -1, -1, 1.4, -0.6, 3.2, 1.1]],
];
export function foaieNote(M = 64) {
  const c = document.createElement("canvas"); c.width = M * 9; c.height = M * 3; const g = c.getContext("2d"); let s = 7; const h = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
  g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#fff";
  for (let k = 0; k < 3; k++) for (let v = 0; v < 9; v++) {
    g.save(); g.beginPath(); g.rect(v * M, k * M, M, M); g.clip(); g.translate((v + 0.5) * M, (k + 0.5) * M); g.rotate(h() * 0.09); g.scale(M / 16.2, -M / 16.2);
    for (let r = 0; r < 2; r++) for (const t of CIFRE[v]) {                                                    // creionul trece de două ori, nu chiar pe același loc
      const p = [], q = []; for (let i = 0; i < t.length; i += 2) p.push([t[i] + h() * 0.42, t[i + 1] + h() * 0.42]); let a = p[0];
      for (let i = 1; i < p.length - 1; i++) { const c = p[i], n = p[i + 1], b = i === p.length - 2 ? n : [(c[0] + n[0]) / 2, (c[1] + n[1]) / 2]; for (let k = 0; k < 8; k++) { const e = k / 8, f = 1 - e; q.push([f * f * a[0] + 2 * f * e * c[0] + e * e * b[0], f * f * a[1] + 2 * f * e * c[1] + e * e * b[1]]); } a = b; } q.push(a);
      // mâna apasă tare la început, se ridică spre capăt și mai tremură pe drum: linia se îngroașă și se subțiază
      const f1 = h() * 6, gros = r ? 1.15 : 2.15; for (let i = 1; i < q.length; i++) { const e = i / q.length; g.globalAlpha = r ? 0.6 : 1; g.lineWidth = gros * (1.1 - 0.42 * e * e + 0.16 * Math.sin(e * 9 + f1)); g.beginPath(); g.moveTo(...q[i - 1]); g.lineTo(...q[i]); g.stroke(); }
    }
    g.restore();
  }
  // grafitul lipsește pe alocuri: pete moi, unde mâna a apăsat mai puțin, și firișoare mici
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 150; i++) { const x = (h() + 0.5) * c.width, y = (h() + 0.5) * c.height, r = M * (0.07 + Math.abs(h()) * 0.16), d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(0,0,0,${0.3 + Math.abs(h()) * 0.5})`); d.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = 1; g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.fillStyle = "#000"; for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.25 + Math.abs(h()) * 0.7; g.fillRect((h() + 0.5) * c.width, (h() + 0.5) * c.height, 1.2, 1.2); }
  return c;
}
