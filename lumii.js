// Lumii di Natale: la clip di «Accendiamo il Natale» (121 fotogrammi a 24 al secondo, gia' scontornati in WebP).
// Pose (dai fotogrammi): 1-35 alza il dito e punta in alto a destra, 36-45 TOCCA (la scintilla e' al 41),
// 46-57 si gira, 58-84 fa l'occhiolino, 84-99 saluta (oltre il 100 ci sono macchie nella sagoma: non si usano).
// Si muove come una cosa viva: va verso il punto che le si chiede con una molla, e intanto galleggia.
// Script classico, e i dati della clip sono qui dentro (niente fetch): parte anche aperta col doppio clic.
(function () {
  "use strict";
  const NC = (window.NC = window.NC || {});
  // da assets/lumii/lumii.json (strumenti/prepara_asset.py): la punta del dito e' a [0.8858, 0.2035] del fotogramma
  const INFO = { fotogrammi: 121, fps: 24, w: 585, h: 560, tocco: 41, punta: [0.8858, 0.2035] };
  const POSE = {
    saluta: { da: 84, a: 99, modo: "pendolo" },
    indica: { da: 24, a: 35, modo: "pendolo" },
    scrive: { da: 30, a: 40, modo: "pendolo" },
    tocca: { da: 34, a: 46, modo: "una", poi: "indica" },
    occhiolino: { da: 58, a: 84, modo: "una", poi: "saluta" },
  };

  NC.creaLumii = function creaLumii(tela, base) {
    base = base || "assets/lumii/";
    const info = INFO;
    tela.width = info.w;
    tela.height = info.h;
    const g = tela.getContext("2d");
    const fot = new Array(info.fotogrammi);
    const carica = (i) =>
      new Promise((ok) => {
        if (fot[i]) return ok();
        const img = new Image();
        img.onload = () => {
          fot[i] = img;
          ok();
        };
        img.onerror = () => ok();
        const nome = `${base}l${String(i + 1).padStart(3, "0")}.webp`;
        img.src = (window.NC && window.NC.FILE && window.NC.FILE[nome]) || nome; // nel file unico i fotogrammi stanno dentro la pagina
      });
    // prima i fotogrammi che servono subito (il saluto), poi gli altri senza fretta: la pagina non li aspetta
    const ordine = [];
    for (let i = 83; i < 99; i++) ordine.push(i);
    for (let i = 23; i < 46; i++) ordine.push(i);
    for (let i = 57; i < 84; i++) ordine.push(i);
    const primi = Promise.all(ordine.slice(0, 16).map(carica));
    primi.then(async () => {
      for (const i of ordine.slice(16)) await carica(i);
    });

    let posa = Object.assign({}, POSE.saluta, { nome: "saluta", t0: performance.now() / 1000 });
    let alFine = null;
    const pos = { x: -400, y: -400, vx: 0, vy: 0 };
    const meta = { x: -400, y: -400 };
    let altezza = 200;
    let ultimo = -1;

    function metti(nome, fine) {
      if (posa.nome === nome && !fine) return; // la stessa posa non ricomincia da capo
      posa = Object.assign({}, POSE[nome], { nome, t0: performance.now() / 1000 });
      alFine = fine || null;
    }

    function fotogramma(t) {
      const n = posa.a - posa.da + 1;
      const k = Math.floor((t - posa.t0) * info.fps);
      if (posa.modo === "una") {
        if (k >= n) {
          const f = alFine;
          alFine = null;
          metti(posa.poi);
          if (f) f();
          return fotogramma(t);
        }
        return posa.da - 1 + k;
      }
      const ciclo = 2 * (n - 1);
      const m = ((k % ciclo) + ciclo) % ciclo;
      return posa.da - 1 + (m < n ? m : ciclo - m);
    }

    const larghezza = () => altezza * (info.w / info.h);

    // la punta del dito in coordinate dello schermo (per toccare le cose)
    function punta() {
      return { x: pos.x + info.punta[0] * larghezza(), y: pos.y + info.punta[1] * altezza };
    }

    // dove deve arrivare: il dito o il centro in (x, y). La meta si ricalcola a ogni fotogramma con l'altezza vera,
    // cosi' resta giusta anche mentre Lumii cambia misura (l'altezza passa per una transizione di .45 s)
    let bersaglio = null;
    function calcolaMeta() {
      if (!bersaglio) return;
      if (bersaglio.dito) {
        meta.x = bersaglio.x - info.punta[0] * larghezza();
        meta.y = bersaglio.y - info.punta[1] * altezza;
      } else {
        meta.x = bersaglio.x - larghezza() / 2;
        meta.y = bersaglio.y - altezza / 2;
      }
    }
    function punta_(dito, x, y, subito) {
      bersaglio = { dito, x, y };
      calcolaMeta();
      if (subito) {
        pos.x = meta.x;
        pos.y = meta.y;
        pos.vx = pos.vy = 0;
      }
    }
    // chiedere a Lumii di portare la PUNTA DEL DITO in (x, y)
    const vaiConIlDito = (x, y, subito) => punta_(true, x, y, subito);
    // oppure di mettere il suo CENTRO in (x, y)
    const vai = (x, y, subito) => punta_(false, x, y, subito);

    function aggiorna(dt, t) {
      altezza = tela.offsetHeight || altezza; // l'altezza vera, non quella del riquadro inclinato
      calcolaMeta();
      // molla morbida verso la meta (vola, non scivola)
      const k = 38, c = 11;
      pos.vx += ((meta.x - pos.x) * k - pos.vx * c) * dt;
      pos.vy += ((meta.y - pos.y) * k - pos.vy * c) * dt;
      pos.x += pos.vx * dt;
      pos.y += pos.vy * dt;
      const galla = Math.sin(t * 2.4) * 5;
      const incl = Math.max(-8, Math.min(8, pos.vx * 0.012));
      tela.style.transform = `translate(${pos.x}px, ${pos.y + galla}px) rotate(${incl}deg)`;
      const i = fotogramma(t);
      if (i !== ultimo && fot[i]) {
        g.clearRect(0, 0, tela.width, tela.height);
        g.drawImage(fot[i], 0, 0);
        ultimo = i;
      }
    }

    return {
      info, primi, metti, vai, vaiConIlDito, punta, aggiorna,
      get velocita() { return Math.hypot(pos.vx, pos.vy); },
      get posizione() { return Object.assign({}, pos); },
      get altezza() { return altezza; },
      get larghezza() { return larghezza(); },
    };
  };
})();
