/* Catalogul muzicii games.ro: singura listă de piese. Îl importă playerul din jocuri (muzica.js) și radioul de pe homepage.
   Muzică originală, compusă cu Gemini pentru fiecare joc. Fișierele: /joc/muzica/<slug>.m4a, toate la −18 LUFS. */
export const PIESE = [
  { slug: "chess", joc: "Șah", titlu: "Între mutări", secunde: 158 },
  { slug: "2048", joc: "2048", titlu: "După-amiază smălțuită", secunde: 156 },
  { slug: "blocuri", joc: "Blocuri", titlu: "Piatră și lemn", secunde: 180 },
  { slug: "aripi", joc: "Aripi", titlu: "Zbor în zori", secunde: 175 },
  { slug: "snake", joc: "Snake", titlu: "Joacă în livadă", secunde: 169 },
  { slug: "stack-tower", joc: "Stack Tower", titlu: "Liniștea dulgherului", secunde: 159 },
  { slug: "sudoku", joc: "Sudoku", titlu: "Ultima cusătură", secunde: 178 },
  { slug: "minesweeper", joc: "Minesweeper", titlu: "Lumină de sare", secunde: 171 },
  { slug: "iq-test", joc: "Test IQ", titlu: "Cabinetul curiozităților", secunde: 171 },
  { slug: "geo-ro", joc: "GeoRo", titlu: "Drum lung", secunde: 157 },
];

export const PLAYLISTURI = [
  { id: "toate", titlu: "Toată muzica", piese: PIESE.map((p) => p.slug) },
  { id: "concentrare", titlu: "Concentrare", piese: ["chess", "sudoku", "iq-test", "stack-tower"] },
  { id: "aer-liber", titlu: "Aer liber", piese: ["snake", "aripi", "geo-ro"] },
  { id: "seara", titlu: "Seară liniștită", piese: ["blocuri", "2048", "minesweeper"] },
];

export const adresaPiesei = (slug) => `/joc/muzica/${slug}.m4a?v=1`;
