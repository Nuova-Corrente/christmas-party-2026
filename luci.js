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
  const saettaAlone = tela2d(SA * 2, SA * 2 * ar);
  {
    const g = saettaAlone.getContext("2d");
    g.filter = "blur(10px)";
    g.drawImage(saettaOro, SA * 0.5, SA * ar * 0.5, SA, SA * ar);
    g.filter = "none";
  }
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
  let albero = null;
  function creaAlbero({ posti = 90, accesi = 36, box }) {
    const a = { posti, accesi, box, slot: [], stato: "spento", t: 0, stella: 0, mio: null, rifai: null };
    a.rifai = () => {
      const b = a.box();
      // file dal basso verso l'alto; in ogni fila dal centro verso i lati (cosi' l'albero si riempie «da terra»)
      const file = [];
      const R = 13;
      let tot = 0;
      for (let r = 0; r < R; r++) {
        const u = (r + 0.5) / R; // 0 = cima, 1 = base
        const largo = b.w * (0.1 + 0.9 * u);
        const n = Math.max(1, Math.round(1 + u * 12));
        file.push({ y: b.y + b.h * (0.1 + 0.86 * u), largo, n });
        tot += n;
      }
      // si riscala il numero di posti sulle file
      const k = posti / tot;
      const s = [];
      let seme = 7;
      const rnd = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
      for (let r = file.length - 1; r >= 0; r--) {
        const f = file[r];
        const n = Math.max(1, Math.round(f.n * k));
        const riga = [];
        for (let i = 0; i < n; i++) {
          const u = n === 1 ? 0.5 : i / (n - 1);
          riga.push({ x: b.x + b.w / 2 + (u - 0.5) * f.largo + (rnd() - 0.5) * 10, y: f.y + (rnd() - 0.5) * 12, fase: rnd() * 6.28 });
        }
        riga.sort((p, q) => Math.abs(p.x - (b.x + b.w / 2)) - Math.abs(q.x - (b.x + b.w / 2)));
        s.push(...riga);
      }
      a.slot = s.slice(0, posti);
      a.cima = { x: b.x + b.w / 2, y: b.y + b.h * 0.02 };
      a.dim = Math.max(13, Math.min(22, b.w / 15));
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
    for (let i = 0; i < a.slot.length; i++) {
      const p = a.slot[i];
      const ritardo = (i / a.slot.length) * 0.9;
      const u = ease((a.t - ritardo) / 1.1);
      if (u <= 0) continue;
      const x = p.da.x + (p.x - p.da.x) * u;
      const y = p.da.y + (p.y - p.da.y) * u;
      if (a.mio && a.mio.indice === i) continue; // il posto di chi conferma lo disegna la sua saetta
      const acceso = i < a.accesi;
      if (acceso) {
        const tw = 0.72 + 0.28 * Math.sin(t * 2.2 + p.fase);
        ctx.globalAlpha = tw * u;
        ctx.drawImage(saettaAlone, x - d, y - h, d * 2, h * 2);
        ctx.drawImage(saettaOro, x - d / 2, y - h / 2, d, h);
      } else {
        ctx.globalAlpha = 0.24 * u;
        ctx.drawImage(saettaSpenta, x - d / 2, y - h / 2, d, h);
      }
    }
    // la saetta di chi ha appena confermato: vola al SUO posto (il primo libero quando parte) e li' resta, piu' viva
    if (a.mio) {
      const m = a.mio;
      if (m.indice === undefined) m.indice = Math.min(a.accesi, a.slot.length - 1);
      m.eta += dt;
      const u = ease(m.eta / m.durata);
      const p = a.slot[m.indice];
      if (p) {
        const x = m.da.x + (p.x - m.da.x) * u + Math.sin(u * Math.PI) * -40;
        const y = m.da.y + (p.y - m.da.y) * u;
        if (u < 1) scintille(x, y, 2, { vel: [10, 60], vita: [0.3, 0.7], g: 20, dim: [4, 9] });
        const k = u < 1 ? 1.6 : 1.15 + Math.max(0, 0.75 - (m.eta - m.durata) * 1.2) + 0.12 * Math.sin(t * 4);
        ctx.globalAlpha = 1;
        ctx.drawImage(saettaAlone, x - d * k, y - h * k, d * 2 * k, h * 2 * k);
        ctx.drawImage(saettaOro, x - (d * k) / 2, y - (h * k) / 2, d * k, h * k);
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
    const lw = d * 3.1;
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
        if (p.viola) ctx.filter = "hue-rotate(250deg) saturate(2)";
        ctx.drawImage(scintilla, p.x - dd / 2, p.y - dd / 2, dd, dd);
        if (p.viola) ctx.filter = "none";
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
