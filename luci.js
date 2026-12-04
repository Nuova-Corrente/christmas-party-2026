// Le luci dell'invito, in Canvas 2D (leggere anche su un telefono di qualche anno fa):
//  - il CIELO dietro a tutto: velluto rosso, luci lontane sfocate, neve su tre veli;
//  - le LUCI davanti: scintille, saette d'oro, fuochi, e l'ALBERO fatto di saette.
// La legge del mondo dei film vale anche qui: ogni saetta punta SEMPRE dove punta quella del logo, in alto a destra.
// Le saette non ruotano mai: si muovono in tutte le direzioni, ma restano dritte.
// Script classico (niente moduli): la pagina parte anche aperta col doppio clic.
(function () {
"use strict";
const NC = (window.NC = window.NC || {});
const caso = (a, b) => a + Math.random() * (b - a);
const RIDOTTO = matchMedia("(prefers-reduced-motion: reduce)").matches;

function tela2d(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// ── GLI EFFETTI DI ctx.filter, FATTI A MANO ───────────────────────────────────────────────────────────────────────
// Safari, cioe' l'iPhone, ctx.filter non lo disegna: lo ignora senza dire niente. Il bagliore delle luci sarebbe
// diventato una seconda saetta nitida, grande il doppio, e le scintille viola sarebbero rimaste d'oro. Qui gli stessi
// effetti si calcolano sui pixel, una volta sola, uguali su ogni telefono e sul PC.

// come ctx.filter = "blur(Npx)": una gaussiana con sigma N, sui colori premoltiplicati (come fa il browser)
function sfocaComeCSS(sorgente, w, h, x, y, sw, sh, sigma) {
  const c = tela2d(w, h);
  const g = c.getContext("2d");
  g.drawImage(sorgente, x, y, sw, sh);
  let d = null;
  try {
    d = g.getImageData(0, 0, c.width, c.height);
  } catch (e) {
    // aperta dal PC come file (file://): l'immagine non lascia leggere i pixel. Li' il browser e' Chrome o Edge, che
    // il filtro lo disegnano; il file unico e il sito i pixel li leggono sempre
    g.clearRect(0, 0, c.width, c.height);
    g.filter = `blur(${sigma}px)`;
    g.drawImage(sorgente, x, y, sw, sh);
    g.filter = "none";
    return c;
  }
  const W = c.width, H = c.height, px = d.data;
  const r = Math.ceil(sigma * 3);
  const peso = new Float32Array(r * 2 + 1);
  let somma = 0;
  for (let i = -r; i <= r; i++) somma += peso[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i < peso.length; i++) peso[i] /= somma;
  const a = new Float32Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const al = px[i * 4 + 3] / 255;
    a[i * 4] = px[i * 4] * al;
    a[i * 4 + 1] = px[i * 4 + 1] * al;
    a[i * 4 + 2] = px[i * 4 + 2] * al;
    a[i * 4 + 3] = px[i * 4 + 3];
  }
  const b = new Float32Array(W * H * 4);
  const passa = (da, a_, lungo, corto, passo, salto) => {
    for (let j = 0; j < corto; j++) {
      for (let i = 0; i < lungo; i++) {
        let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
        for (let k = -r; k <= r; k++) {
          const q = i + k;
          if (q < 0 || q >= lungo) continue;
          const o = (j * salto + q * passo) * 4;
          const p = peso[k + r];
          s0 += da[o] * p; s1 += da[o + 1] * p; s2 += da[o + 2] * p; s3 += da[o + 3] * p;
        }
        const o = (j * salto + i * passo) * 4;
        a_[o] = s0; a_[o + 1] = s1; a_[o + 2] = s2; a_[o + 3] = s3;
      }
    }
  };
  passa(a, b, W, H, 1, W); // in orizzontale
  passa(b, a, H, W, W, 1); // in verticale
  for (let i = 0; i < W * H; i++) {
    const al = a[i * 4 + 3];
    const k = al > 0 ? 255 / al : 0;
    px[i * 4] = Math.round(a[i * 4] * k);
    px[i * 4 + 1] = Math.round(a[i * 4 + 1] * k);
    px[i * 4 + 2] = Math.round(a[i * 4 + 2] * k);
    px[i * 4 + 3] = Math.round(al);
  }
  g.putImageData(d, 0, 0);
  return c;
}

// come ctx.filter = "hue-rotate(Ggradi) saturate(S)": le due matrici di colore della specifica, in sRGB (misurato
// uguale a Chrome entro 1/255 il 03/12/2026). Lo sprite di partenza e' disegnato col codice, quindi i pixel si leggono.
function coloraComeCSS(sorgente, gradi, sat) {
  const c = tela2d(sorgente.width, sorgente.height);
  const g = c.getContext("2d");
  g.drawImage(sorgente, 0, 0);
  let d;
  try {
    d = g.getImageData(0, 0, c.width, c.height);
  } catch (e) {
    return sorgente;
  }
  const t = (gradi * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), s = sat;
  const HR = [
    [0.213 + co * 0.787 - si * 0.213, 0.715 - co * 0.715 - si * 0.715, 0.072 - co * 0.072 + si * 0.928],
    [0.213 - co * 0.213 + si * 0.143, 0.715 + co * 0.285 + si * 0.14, 0.072 - co * 0.072 - si * 0.283],
    [0.213 - co * 0.213 - si * 0.787, 0.715 - co * 0.715 + si * 0.715, 0.072 + co * 0.928 + si * 0.072],
  ];
  const SAT = [
    [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
    [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
    [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
  ];
  const taglia = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const v0 = px[i] / 255, v1 = px[i + 1] / 255, v2 = px[i + 2] / 255;
    const h0 = taglia(HR[0][0] * v0 + HR[0][1] * v1 + HR[0][2] * v2);
    const h1 = taglia(HR[1][0] * v0 + HR[1][1] * v1 + HR[1][2] * v2);
    const h2 = taglia(HR[2][0] * v0 + HR[2][1] * v1 + HR[2][2] * v2);
    px[i] = Math.round(taglia(SAT[0][0] * h0 + SAT[0][1] * h1 + SAT[0][2] * h2) * 255);
    px[i + 1] = Math.round(taglia(SAT[1][0] * h0 + SAT[1][1] * h1 + SAT[1][2] * h2) * 255);
    px[i + 2] = Math.round(taglia(SAT[2][0] * h0 + SAT[2][1] * h1 + SAT[2][2] * h2) * 255);
  }
  g.putImageData(d, 0, 0);
  return c;
}

// per la prova che li confronta con ctx.filter di Chrome (strumenti/prova-effetti.mjs)
NC.effetti = { sfocaComeCSS, coloraComeCSS };

// ── IL CIELO ──────────────────────────────────────────────────────────────────────────────────────────────────────
NC.creaCielo = function creaCielo(tela) {
  const ctx = tela.getContext("2d", { alpha: false });
  let W = 0, H = 0, dpr = 1, fondo = null;
  let fiocchi = [], sfere = [];
  let piu = 0; // la luce in piu' dei colpi (sale e scende)

  function sferaSprite(r, colore) {
    const c = tela2d(r * 2, r * 2);
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, colore.replace("A", "0.55"));
    gr.addColorStop(0.55, colore.replace("A", "0.32"));
    gr.addColorStop(0.82, colore.replace("A", "0.12"));
    gr.addColorStop(1, colore.replace("A", "0"));
    g.fillStyle = gr;
    g.fillRect(0, 0, r * 2, r * 2);
    return c;
  }

  function misura() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = innerWidth;
    H = innerHeight;
    tela.width = Math.round(W * dpr);
    tela.height = Math.round(H * dpr);
    // il velluto si disegna una volta per misura (a mezza risoluzione: e' tutto morbido)
    const fw = Math.round(W * dpr * 0.5), fh = Math.round(H * dpr * 0.5);
    fondo = tela2d(fw, fh);
    const f = fondo.getContext("2d");
    const g = f.createRadialGradient(fw * 0.5, fh * 0.3, 0, fw * 0.5, fh * 0.42, Math.max(fw, fh) * 0.9);
    g.addColorStop(0, "#a3162a");
    g.addColorStop(0.32, "#700b1b");
    g.addColorStop(0.66, "#3c0611");
    g.addColorStop(1, "#14020a");
    f.fillStyle = g;
    f.fillRect(0, 0, fw, fh);
    const img = f.getImageData(0, 0, fw, fh);
    const d = img.data;
    for (let y = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++) {
        const i = (y * fw + x) * 4;
        // il pelo del velluto: grana fine e pieghe lunghe e morbide
        const n = (Math.random() - 0.5) * 9 + Math.sin(x * 0.045 + Math.sin(y * 0.01) * 2.2) * 5;
        d[i] = Math.max(0, d[i] + n);
        d[i + 1] = Math.max(0, d[i + 1] + n * 0.35);
        d[i + 2] = Math.max(0, d[i + 2] + n * 0.4);
      }
    }
    f.putImageData(img, 0, 0);
    // le luci lontane (bokeh) e la neve
    const k = Math.sqrt((W * H) / (390 * 844));
    sfere = Array.from({ length: Math.round(16 * Math.min(1.6, k)) }, () => {
      const r = caso(22, 80) * Math.min(1.4, k);
      const calda = Math.random() < 0.8;
      return { x: caso(0, W), y: caso(0, H), r, vx: caso(-4, 4), vy: caso(-7, -2), fase: caso(0, 6.28), sprite: sferaSprite(Math.ceil(r), calda ? "rgba(255,196,110,A)" : "rgba(255,120,140,A)") };
    });
    const nf = RIDOTTO ? 40 : Math.round(130 * Math.min(1.8, k));
    fiocchi = Array.from({ length: nf }, () => {
      const z = Math.random();
      return { x: caso(0, W), y: caso(0, H), z, r: 0.6 + z * 2.2, v: 14 + z * 46, fase: caso(0, 6.28), amp: caso(6, 22) };
    });
  }

  function disegna(dt, t) {
    piu = Math.max(0, piu - dt * 1.6);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fondo, 0, 0, tela.width, tela.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    for (const s of sfere) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y < -s.r * 2) { s.y = H + s.r; s.x = caso(0, W); }
      if (s.x < -s.r * 2) s.x = W + s.r;
      if (s.x > W + s.r * 2) s.x = -s.r;
      ctx.globalAlpha = (0.55 + 0.45 * Math.sin(t * 0.7 + s.fase)) * (0.7 + piu * 0.8);
      ctx.drawImage(s.sprite, s.x - s.r, s.y - s.r);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff6ea";
    for (const f of fiocchi) {
      f.y += f.v * dt;
      if (f.y > H + 4) { f.y = -4; f.x = caso(0, W); }
      const x = f.x + Math.sin(t * 0.8 + f.fase) * f.amp * (0.4 + f.z);
      ctx.globalAlpha = 0.25 + f.z * 0.6;
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  misura();
  return { misura, disegna, colpo: (v = 1) => (piu = Math.min(1.5, piu + v)) };
};

// la saetta del logo disegnata a mano: serve solo se l'immagine non arriva (la pagina non deve mai fermarsi)
function saettaDiRiserva() {
  const c = tela2d(100, 140);
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(62, 0); g.lineTo(8, 82); g.lineTo(46, 82); g.lineTo(30, 140); g.lineTo(92, 52); g.lineTo(54, 52); g.lineTo(78, 0);
  g.closePath();
  g.fill();
  c.naturalWidth = c.width;
  c.naturalHeight = c.height;
  return c;
}

// ── LE LUCI DAVANTI ───────────────────────────────────────────────────────────────────────────────────────────────
NC.creaLuci = function creaLuci(tela, saettaImg, logoImg) {
  saettaImg = saettaImg || saettaDiRiserva();
  logoImg = logoImg || saettaImg;
  const ctx = tela.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const parti = [];
  const raggi = []; // i raggi di luce di questo fotogramma (Lumii che scrive col dito)
  const MAX = RIDOTTO ? 250 : 1400;

  // gli sprite: la saetta d'oro (piena e alone) e la scintilla a stella
  const SA = 64;
  const ar = saettaImg.naturalHeight / saettaImg.naturalWidth;
  const saettaOro = tela2d(SA, SA * ar);
  {
    const g = saettaOro.getContext("2d");
    g.drawImage(saettaImg, 0, 0, SA, SA * ar);
    g.globalCompositeOperation = "source-in";
    const gr = g.createLinearGradient(0, 0, SA, SA * ar);
    gr.addColorStop(0, "#fff6d8");
    gr.addColorStop(0.45, "#ffd27a");
    gr.addColorStop(1, "#e9a63a");
    g.fillStyle = gr;
    g.fillRect(0, 0, SA, SA * ar);
  }
  // il bagliore delle luci: la saetta d'oro sfocata come blur(10px), fatto a mano (v. sfocaComeCSS)
  const saettaAlone = sfocaComeCSS(saettaOro, SA * 2, SA * 2 * ar, SA * 0.5, SA * ar * 0.5, SA, SA * ar, 10);
  const saettaSpenta = tela2d(SA, SA * ar);
  {
    const g = saettaSpenta.getContext("2d");
    g.drawImage(saettaImg, 0, 0, SA, SA * ar);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "rgba(255, 214, 150, 0.9)";
    g.fillRect(0, 0, SA, SA * ar);
  }
  const STELLA = 48;
  const scintilla = tela2d(STELLA, STELLA);
  {
    const g = scintilla.getContext("2d");
    const c = STELLA / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, "rgba(255,255,240,1)");
    gr.addColorStop(0.18, "rgba(255,226,150,0.9)");
    gr.addColorStop(0.5, "rgba(255,180,80,0.25)");
    gr.addColorStop(1, "rgba(255,160,60,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, STELLA, STELLA);
    g.globalCompositeOperation = "lighter";
    g.fillStyle = "rgba(255,240,200,0.85)";
    g.beginPath();
    g.moveTo(c, 2); g.lineTo(c + 1.4, c - 1.4); g.lineTo(STELLA - 2, c); g.lineTo(c + 1.4, c + 1.4);
    g.lineTo(c, STELLA - 2); g.lineTo(c - 1.4, c + 1.4); g.lineTo(2, c); g.lineTo(c - 1.4, c - 1.4);
    g.closePath();
    g.fill();
  }
  // la scintilla viola: i colori di hue-rotate(250deg) saturate(2), calcolati una volta qui (v. coloraComeCSS)
  const scintillaViola = coloraComeCSS(scintilla, 250, 2);

  function misura() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth;
    H = innerHeight;
    tela.width = Math.round(W * dpr);
    tela.height = Math.round(H * dpr);
    if (albero) albero.rifai();
  }

  function aggiungi(p) {
    if (parti.length >= MAX) parti.shift();
    parti.push(p);
  }

  // una manciata di scintille da (x, y)
  function scintille(x, y, n = 18, o = {}) {
    const { vel = [60, 280], dim = [5, 14], vita = [0.45, 1.1], g = 90, dir = null, apertura = Math.PI * 2, attrito = 2.2, viola = 0 } = o;
    for (let i = 0; i < n; i++) {
      const a = dir === null ? caso(0, Math.PI * 2) : dir + caso(-apertura / 2, apertura / 2);
      const v = caso(vel[0], vel[1]);
      aggiungi({ tipo: "s", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vita: caso(vita[0], vita[1]), eta: 0, dim: caso(dim[0], dim[1]), g, attrito, viola: Math.random() < viola });
    }
  }

  // saette d'oro (sempre dritte) che partono da (x, y)
  function saette(x, y, n = 8, o = {}) {
    const { vel = [120, 420], dim = [12, 26], vita = [0.8, 1.6], g = 40, dir = null, apertura = Math.PI * 2, attrito = 1.6 } = o;
    for (let i = 0; i < n; i++) {
      const a = dir === null ? caso(0, Math.PI * 2) : dir + caso(-apertura / 2, apertura / 2);
      const v = caso(vel[0], vel[1]);
      aggiungi({ tipo: "f", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vita: caso(vita[0], vita[1]), eta: 0, dim: caso(dim[0], dim[1]), g, attrito });
    }
  }

  // un fuoco d'artificio: anello di saette + pioggia di scintille
  function fuoco(x, y, k = 1) {
    const n = Math.round(22 * k);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + caso(-0.08, 0.08);
      const v = caso(220, 330) * k;
      aggiungi({ tipo: "f", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vita: caso(1.1, 1.6), eta: 0, dim: caso(10, 18), g: 70, attrito: 1.9 });
    }
    scintille(x, y, Math.round(40 * k), { vel: [40, 320 * k], vita: [0.7, 1.5], g: 110, dim: [4, 10], viola: 0.15 });
  }

  // un'onda d'urto ad anello (per i colpi)
  function onda(x, y, r = 260, colore = "255,214,140") {
    aggiungi({ tipo: "o", x, y, vx: 0, vy: 0, vita: 0.7, eta: 0, dim: r, g: 0, attrito: 0, colore });
  }

  // un raggio di luce da (x1, y1) a (x2, y2), solo per questo fotogramma: il dito di Lumii che scrive.
  // Si disegna sulla carta (colori pieni, non «luce che somma»: sulla carta chiara la luce che somma sparisce).
  function raggio(x1, y1, x2, y2, forza = 1) {
    raggi.push({ x1, y1, x2, y2, forza: Math.max(0, Math.min(2, forza)) });
  }
  function disegnaRaggi(t) {
    if (!raggi.length) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.lineCap = "round";
    for (const r of raggi) {
      const f = Math.min(1, r.forza);
      const g = ctx.createLinearGradient(r.x1, r.y1, r.x2, r.y2);
      g.addColorStop(0, `rgba(255, 246, 214, ${0.95 * f})`);
      g.addColorStop(0.55, `rgba(255, 206, 110, ${0.9 * f})`);
      g.addColorStop(1, `rgba(226, 150, 40, ${0.85 * f})`);
      // l'alone caldo, poi il filo di luce
      ctx.globalAlpha = 0.28 * f;
      ctx.strokeStyle = "rgb(233, 166, 58)";
      ctx.lineWidth = 9 + 4 * Math.max(0, r.forza - 1);
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.4 + 1.2 * Math.max(0, r.forza - 1);
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.stroke();
      // la punta che scrive: una stellina che pulsa
      const d = (16 + 8 * Math.sin(t * 9)) * (0.8 + 0.4 * f);
      ctx.globalAlpha = 0.9 * f;
      ctx.drawImage(scintilla, r.x2 - d / 2, r.y2 - d / 2, d, d);
      ctx.globalAlpha = 1;
    }
    raggi.length = 0;
  }

  // ── L'ALBERO: le saette di chi ha detto «ci saro'», la stella e' il logo ──────────────────────────────────────────
  // posti: quanti sono invitati (i posti dell'albero); accesi: quante luci degli ALTRI sono accese. La luce di chi
  // guarda (a.mio) ha il suo posto, a.mio.indice, e le luci degli altri si contano saltandolo. posti e accesi possono
  // cambiare mentre l'albero e' in vista (la lettera vera rilegge il registro): dopo posti nuovi si chiama a.rifai()
  let albero = null;
  function creaAlbero({ posti = 90, accesi = 36, box }) {
    const a = { posti, accesi, box, slot: [], stato: "spento", t: 0, stella: 0, mio: null, rifai: null };
    // il posto della k-esima luce accesa degli altri
    a.posto = (k) => {
      const mi = a.mio && a.mio.indice !== undefined ? a.mio.indice : -1;
      return a.slot[mi >= 0 && k >= mi ? k + 1 : k];
    };
    a.rifai = () => {
      const b = a.box();
      const N = Math.max(1, Math.round(a.posti) || 1);
      // l'albero e' un trapezio: dalla cima (u = 0, un decimo della scatola) alla base (u = 1, tutta la scatola). Le
      // luci stanno a nido d'ape, alla stessa distanza in ogni verso, quanti che siano gli invitati: con pochi l'albero
      // resta un triangolo (1, 2, 3... per fila), con tantissimi le luci si fanno piu' piccole invece di ammucchiarsi.
      // Un posto per invitato, ne' uno di piu' ne' uno di meno
      const y0 = b.y + b.h * 0.1, alto = b.h * 0.86;
      const largo = (u) => b.w * (0.1 + 0.9 * u);
      const passo = Math.sqrt((0.55 * b.w * alto) / (0.866 * N));
      const triangolo = Math.max(1, Math.floor((Math.sqrt(8 * N + 1) - 1) / 2)); // 1 + 2 + ... + R <= N
      const R = Math.max(1, Math.min(triangolo, Math.round(alto / (0.866 * passo))));
      const uFila = (r) => (r + 0.5) / R; // 0 = cima, 1 = base
      // quante luci per fila: almeno una, le altre in proporzione alla larghezza (le avanzate ai resti piu' grandi), e
      // nessuna fila piu' piena di quella sotto
      const pesi = Array.from({ length: R }, (_, r) => largo(uFila(r)));
      const somma = pesi.reduce((x, y) => x + y, 0);
      const quote = pesi.map((w) => 1 + ((N - R) * w) / somma);
      const n = quote.map((q) => Math.floor(q));
      const resti = quote.map((q, r) => [q - Math.floor(q), r]).sort((x, y) => y[0] - x[0]);
      for (let i = 0, manca = N - n.reduce((x, y) => x + y, 0); manca > 0; i = (i + 1) % R, manca--) n[resti[i][1]]++;
      n.sort((x, y) => x - y);
      // file dal basso verso l'alto; in ogni fila dal centro verso i lati (cosi' l'albero si riempie «da terra»)
      const s = [];
      let seme = 7;
      const rnd = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
      const jx = Math.min(10, passo * 0.45), jy = Math.min(12, passo * 0.5);
      for (let r = R - 1; r >= 0; r--) {
        const u = uFila(r), w = largo(u), y = y0 + alto * u;
        const riga = [];
        for (let i = 0; i < n[r]; i++) {
          const v = n[r] === 1 ? 0.5 : i / (n[r] - 1);
          riga.push({ x: b.x + b.w / 2 + (v - 0.5) * w + (rnd() - 0.5) * jx, y: y + (rnd() - 0.5) * jy, fase: rnd() * 6.28 });
        }
        riga.sort((p, q) => Math.abs(p.x - (b.x + b.w / 2)) - Math.abs(q.x - (b.x + b.w / 2)));
        s.push(...riga);
      }
      a.slot = s;
      if (a.mio && a.mio.indice !== undefined) a.mio.indice = Math.min(a.mio.indice, a.slot.length - 1);
      a.cima = { x: b.x + b.w / 2, y: b.y + b.h * 0.02 };
      // la misura di una luce segue la distanza fra le luci; la stella e la luce di chi guarda restano grandi
      a.dimStella = Math.max(13, Math.min(22, b.w / 15));
      a.dim = Math.max(7, Math.min(22, passo * 0.76));
      a.dimMia = Math.max(a.dim, a.dimStella * 0.85);
      // gli aloni si sommano (lighter): quando le luci non possono piu' rimpicciolire, ognuno si fa piu' leggero
      a.lume = Math.min(1, Math.pow((passo * 0.76) / a.dim, 2));
      // da dove arrivano, per la composizione
      for (const p of a.slot) if (!p.da) p.da = { x: caso(-0.2, 1.2) * W, y: caso(0.6, 1.3) * H };
    };
    a.rifai();
    albero = a;
    return a;
  }

  function disegnaAlbero(dt, t) {
    const a = albero;
    if (!a || a.stato === "spento") return;
    a.t += dt;
    const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const d = a.dim;
    const h = d * ar;
    const mi = a.mio && a.mio.indice !== undefined ? a.mio.indice : -1;
    for (let i = 0; i < a.slot.length; i++) {
      const p = a.slot[i];
      const ritardo = (i / a.slot.length) * 0.9;
      const u = ease((a.t - ritardo) / 1.1);
      if (u <= 0) continue;
      const x = p.da.x + (p.x - p.da.x) * u;
      const y = p.da.y + (p.y - p.da.y) * u;
      if (i === mi) continue; // il posto di chi conferma lo disegna la sua saetta
      // le luci degli altri si contano saltando quel posto: le prime «accesi» sono accese
      const acceso = (mi >= 0 && i > mi ? i - 1 : i) < a.accesi;
      if (acceso) {
        const tw = 0.72 + 0.28 * Math.sin(t * 2.2 + p.fase);
        ctx.globalAlpha = tw * u * a.lume;
        ctx.drawImage(saettaAlone, x - d, y - h, d * 2, h * 2);
        ctx.globalAlpha = tw * u;
        ctx.drawImage(saettaOro, x - d / 2, y - h / 2, d, h);
      } else {
        ctx.globalAlpha = 0.24 * u;
        ctx.drawImage(saettaSpenta, x - d / 2, y - h / 2, d, h);
      }
    }
    // la saetta di chi ha appena confermato: vola al SUO posto (se non e' dato, il primo libero quando parte) e li'
    // resta, piu' viva. Con l'eta' negativa aspetta il suo momento, fuori dallo schermo e senza scintille
    if (a.mio) {
      const m = a.mio;
      if (m.indice === undefined) m.indice = Math.min(a.accesi, a.slot.length - 1);
      m.eta += dt;
      const u = ease(m.eta / m.durata);
      const p = m.eta >= 0 ? a.slot[m.indice] : null;
      if (p) {
        const x = m.da.x + (p.x - m.da.x) * u + Math.sin(u * Math.PI) * -40;
        const y = m.da.y + (p.y - m.da.y) * u;
        if (u < 1) scintille(x, y, 2, { vel: [10, 60], vita: [0.3, 0.7], g: 20, dim: [4, 9] });
        const k = u < 1 ? 1.6 : 1.15 + Math.max(0, 0.75 - (m.eta - m.durata) * 1.2) + 0.12 * Math.sin(t * 4);
        const dm = a.dimMia, hm = dm * ar;
        ctx.globalAlpha = 1;
        ctx.drawImage(saettaAlone, x - dm * k, y - hm * k, dm * 2 * k, hm * 2 * k);
        ctx.drawImage(saettaOro, x - (dm * k) / 2, y - (hm * k) / 2, dm * k, hm * k);
        if (u >= 1 && !m.arrivata) {
          m.arrivata = true;
          scintille(x, y, 36, { vel: [60, 300], dim: [5, 12] });
          onda(x, y, 160);
          m.alArrivo && m.alArrivo(x, y);
        }
      }
    }
    // la stella in cima: il logo, che pulsa e si accende sui colpi
    a.stella = Math.max(0.35, a.stella - dt * 0.8);
    const st = a.cima;
    const lw = a.dimStella * 3.1;
    const lh = lw * (logoImg.naturalHeight / logoImg.naturalWidth);
    const pul = 0.75 + 0.25 * Math.sin(t * 3);
    ctx.globalAlpha = Math.min(1, a.stella * pul + 0.15);
    ctx.drawImage(scintilla, st.x - lw * 1.4, st.y - lw * 1.4, lw * 2.8, lw * 2.8);
    ctx.globalAlpha = Math.min(1, 0.55 + a.stella * 0.6);
    ctx.drawImage(logoImg, st.x - lw / 2, st.y - lh / 2, lw, lh);
    ctx.globalAlpha = 1;
  }

  function disegna(dt, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tela.width, tela.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    disegnaRaggi(t);
    ctx.globalCompositeOperation = "lighter";
    disegnaAlbero(dt, t);
    for (let i = parti.length - 1; i >= 0; i--) {
      const p = parti[i];
      p.eta += dt;
      if (p.eta >= p.vita) { parti.splice(i, 1); continue; }
      const f = Math.exp(-p.attrito * dt);
      p.vx *= f;
      p.vy = p.vy * f + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const u = p.eta / p.vita;
      const a = u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88;
      if (p.tipo === "s") {
        const dd = p.dim * (1 - u * 0.5);
        ctx.globalAlpha = a;
        ctx.drawImage(p.viola ? scintillaViola : scintilla, p.x - dd / 2, p.y - dd / 2, dd, dd);
      } else if (p.tipo === "f") {
        const dd = p.dim;
        const hh = dd * ar;
        ctx.globalAlpha = a * 0.8;
        ctx.drawImage(saettaAlone, p.x - dd, p.y - hh, dd * 2, hh * 2);
        ctx.globalAlpha = a;
        ctx.drawImage(saettaOro, p.x - dd / 2, p.y - hh / 2, dd, hh);
      } else if (p.tipo === "o") {
        const r = p.dim * (0.2 + 0.8 * (1 - Math.pow(1 - u, 3)));
        ctx.globalAlpha = (1 - u) * 0.8;
        ctx.strokeStyle = `rgba(${p.colore},1)`;
        ctx.lineWidth = 3 + 10 * (1 - u);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, 6.2832);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  misura();
  return { misura, disegna, scintille, saette, fuoco, onda, raggio, creaAlbero, get albero() { return albero; }, ar };
};
})();
