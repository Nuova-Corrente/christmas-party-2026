// LA REGIA DELL'INVITO «Babbo Natale ti ha scritto» (Christmas Party 2026, Nuova Corrente).
// La busta col sigillo a saetta -> Lumii la apre -> chi la riceve scrive il suo nome e Lumii lo scrive in luce, con un
// raggio dal dito -> la lettera di Babbo Natale si scrive da sola sul passo della musica -> «Ci sarò» (tenuto premuto:
// Lumii carica la slitta) -> il timbro -> la lettera si piega nella saetta d'oro del logo e vola in alto a destra ->
// l'albero della festa fatto delle saette di chi ha detto sì, con la sua luce in più.
// Script classico: niente moduli e niente fetch(), cosi' la pagina parte anche aperta col doppio clic dal PC.
// Prove in silenzio: index.html?muto   ·   Link personale, col nome gia' scritto da Lumii: index.html#n=Giulia
(function () {
  "use strict";
  const NC = window.NC;

  // ── LA FESTA: da compilare quando l'azienda decide. null = resta il segnaposto «da inserire» ───────────────────────
  const FESTA = {
    giorno: null, // es. "Venerdì 19 dicembre · ore 20:30"
    luogo: null, // es. "Nome del locale · Città"
    mappa: null, // il link del locale su Google Maps
    inizio: null, // per il calendario, es. "2026-12-19T20:30:00+01:00"
    fine: null,
    posti: 90, // PROVA: quante persone sono invitate (la versione vera lo legge dal registro delle risposte)
    confermati: 36, // PROVA: quante hanno gia' detto «ci saro'»
  };

  const PARAMETRI = new URLSearchParams(location.search);
  const DAL_LINK = new URLSearchParams(location.hash.replace(/^#/, ""));
  const TOCCO = matchMedia("(pointer: coarse)").matches; // telefono o tablet: la tastiera arriva solo toccando la riga

  const $ = (s) => document.querySelector(s);
  const aspetta = (s) => new Promise((r) => setTimeout(r, s * 1000));
  const rett = (el) => el.getBoundingClientRect();
  const centro = (el) => {
    const r = rett(el);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const entro = (v, min, max) => Math.max(min, Math.min(max, v));

  const palco = $("#palco");
  const carta = $("#carta");
  const nomeInput = $("#nome");
  const nomeLuce = $("#nomeLuce");
  const campoNome = $("#campoNome");
  const cursoreEl = $(".cursore");
  const salutoEl = $(".saluto");
  const aiutoEl = $("#aiuto");
  const firmaBtn = $("#firma");
  const cisaro = $("#cisaro");
  const babbo = $("#babbo");
  const lumiiTela = $("#lumii");
  const notaEl = $("#nota");

  const stato = { scena: "copertina", nome: "", fase: "busta" };

  // la musica nasce subito; il suo audio si sblocca al primo tocco
  const musica = NC.creaMusica("assets/audio/natale.js", { muto: PARAMETRI.has("muto") });
  if (musica.muto) $("#suono").classList.add("muto");

  // ── il sigillo di ceralacca: un bordo che non e' un cerchio perfetto ──────────────────────────────────────────────
  {
    const p = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const r = 88 + 4.5 * Math.sin(a * 5 + 0.7) + 2.6 * Math.sin(a * 11 + 2.1) + 1.8 * Math.sin(a * 17);
      p.push(`${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r).toFixed(1)}`);
    }
    $("#forma-cera").setAttribute("d", "M" + p.join(" L") + " Z");
  }

  // ── i testi della festa ────────────────────────────────────────────────────────────────────────────────────────────
  for (const [id, v] of [["#giorno", FESTA.giorno], ["#giorno2", FESTA.giorno], ["#luogo", FESTA.luogo], ["#luogo2", FESTA.luogo]]) {
    if (v) {
      $(id).textContent = v;
      $(id).classList.remove("da-inserire");
    }
  }
  // «Come arrivare» e' un link vero (si apre fuori dalla pagina anche dove window.open e' bloccato)
  if (FESTA.mappa) $("#mappa").href = FESTA.mappa;
  $("#aiuto p").textContent = TOCCO ? "Tocca la riga e scrivi il tuo nome: Lumii lo scrive in luce." : "Scrivi il tuo nome: Lumii lo scrive in luce.";

  // il palco non scorre mai (un campo che prende il fuoco non deve spostare la lettera)
  palco.addEventListener("scroll", () => {
    palco.scrollTop = 0;
    palco.scrollLeft = 0;
  });

  // ── le altezze di Lumii, in pixel (i conti dei posti le usano subito) ─────────────────────────────────────────────
  const ALTEZZA = {
    copertina: () => entro(innerHeight * 0.2, 118, 200),
    scrive: () => entro(innerHeight * 0.145, 92, 150),
    angolo: () => entro(innerHeight * 0.13, 84, 140),
    albero: () => entro(innerHeight * 0.17, 110, 180),
  };
  const altezzaLumii = (h) => (lumiiTela.style.height = `${Math.round(h)}px`);
  const LARGO = 585 / 560; // larghezza / altezza dei fotogrammi di Lumii

  // ── i motori: partono subito, e la busta risponde al tocco anche se non hanno finito ─────────────────────────────
  // un file dell'invito: dalla cartella, o da dentro la pagina quando l'invito e' un file unico (NC.FILE)
  const indirizzo = (p) => (NC.FILE && NC.FILE[p]) || p;
  const carica = (src) =>
    new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = indirizzo(src);
    });
  let cielo = null, luci = null, lumii = null;
  const motori = (async () => {
    const [saettaImg, emblemaImg] = await Promise.all([carica("assets/marca/saetta.png"), carica("assets/marca/emblema-bianco.png")]);
    cielo = NC.creaCielo($("#cielo"));
    luci = NC.creaLuci($("#luci"), saettaImg, emblemaImg);
    lumii = NC.creaLumii(lumiiTela);
    requestAnimationFrame(giro);
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, aspetta(1.5)]);
  })();

  // ── il giro di ogni fotogramma ────────────────────────────────────────────────────────────────────────────────────
  const ognuno = new Set();
  const attese = [];
  const alBattito = (b) => new Promise((r) => attese.push({ b, r }));
  let prima = performance.now() / 1000;
  let ultimoBattito = -1, fermoDa = 0;
  function giro() {
    const t = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0, t - prima));
    prima = t;
    try {
      cielo.disegna(dt, t);
      for (const f of [...ognuno]) f(dt, t);
      lumii.aggiorna(dt, t);
      const b = musica.battito();
      for (let i = attese.length - 1; i >= 0; i--) {
        if (b >= attese[i].b) {
          const a = attese[i];
          attese.splice(i, 1);
          a.r();
        }
      }
      // il paracadute: se la musica dovrebbe avanzare e non avanza, la regia va avanti col tempo della pagina
      if (attese.length && b >= 0 && !document.hidden) {
        if (b !== ultimoBattito) {
          ultimoBattito = b;
          fermoDa = t;
        } else if (t - fermoDa > 1.2) {
          musica.ripiega();
          fermoDa = t;
        }
      }
      luci.disegna(dt, t);
    } catch (e) {
      console.error(e);
    }
    requestAnimationFrame(giro);
  }

  let ridimensiona = null;
  addEventListener("resize", () => {
    clearTimeout(ridimensiona);
    ridimensiona = setTimeout(() => {
      if (!cielo) return;
      cielo.misura();
      luci.misura();
      if (stato.scena === "copertina") posaCopertina();
      if (stato.scena === "lettera") {
        adattaSaluto();
        if (stato.fase === "nome") posaAiuto();
      }
    }, 120);
  });

  function scossa() {
    palco.classList.remove("scossa");
    void palco.offsetWidth;
    palco.classList.add("scossa");
  }
  function nota(testo) {
    notaEl.textContent = testo;
    notaEl.classList.add("su");
    clearTimeout(nota.t);
    nota.t = setTimeout(() => notaEl.classList.remove("su"), 2600);
  }
  function mostra(scena) {
    for (const s of document.querySelectorAll(".scena")) s.classList.toggle("attiva", s.id === scena);
    stato.scena = scena;
  }
  function salva(dati) {
    try {
      localStorage.setItem("invito-cp2026", JSON.stringify(Object.assign({}, dati, { quando: new Date().toISOString() })));
    } catch (e) {}
  }

  // ── 1. LA COPERTINA ───────────────────────────────────────────────────────────────────────────────────────────────
  function posaCopertina() {
    const b = rett($("#busta"));
    const h = ALTEZZA.copertina();
    altezzaLumii(h);
    // Lumii accanto alla busta, in basso a sinistra del sigillo, che saluta
    lumii.vai(b.left + b.width * 0.1, b.bottom - h * 0.1, false);
    // Babbo Natale in basso a destra che saluta, mezzo dentro lo schermo
    babbo.style.left = "auto";
    babbo.style.right = innerWidth < 700 ? "-14vw" : `max(-40px, calc(50% - ${b.width / 2 + 330}px))`;
    babbo.style.bottom = innerWidth < 700 ? "-10vh" : "-6vh";
    if (innerWidth < 700) {
      // sul telefono basso (iPhone SE) il cappello toccherebbe «Tocca il sigillo»: Babbo scende e si affaccia dal bordo,
      // senza mai nascondere piu' di meta' di se'
      const alto = babbo.offsetHeight || innerHeight * 0.4;
      const libero = innerHeight - rett($(".invito-tocco")).bottom - 10;
      const giu = entro(alto - libero, innerHeight * 0.1, alto * 0.55);
      babbo.style.bottom = `${-Math.round(giu)}px`;
    }
  }
  motori.then(() => {
    posaCopertina();
    lumii.vai(-200, innerHeight * 0.4, true);
    lumii.primi.then(() => {
      lumiiTela.classList.add("visibile");
      if (stato.scena === "copertina" && stato.fase === "busta") posaCopertina();
    });
    setTimeout(() => {
      if (stato.fase === "busta") babbo.classList.add("dentro", "saluta");
    }, 400);
  });

  // la lettera non riesce a partire su questo telefono: il cartello dice come aprirla, con l'errore scritto piccolo
  function fermaTutto(e) {
    console.error(e);
    const h = document.documentElement;
    h.classList.remove("js");
    h.classList.add("ferma");
    const p = $("#fuori-errore");
    if (p) p.textContent = `(${(e && e.message) || e})`;
  }

  async function apriBusta() {
    if (stato.fase !== "busta") return;
    stato.fase = "apre";
    musica.sblocca(); // dentro il tocco: le regole dei browser sull'audio
    const tocco = $(".invito-tocco");
    $("#sigillo").classList.add("premuto");
    // dal telefono, col link, Lumii e la musica arrivano dalla rete: se non sono ancora qui la pagina lo dice, invece
    // di lasciare il sigillo fermo (sembrerebbe rotto). Di solito sono gia' arrivati e la scritta non si vede.
    let pronto = false;
    const avviso = setTimeout(() => {
      if (pronto) return;
      tocco.textContent = "Un attimo: arriva Lumii";
      tocco.classList.remove("via");
    }, 300);
    tocco.classList.add("via");
    try {
      await motori;
    } catch (e) {
      clearTimeout(avviso);
      fermaTutto(e);
      return;
    }
    await Promise.race([musica.pronta, aspetta(10)]);
    pronto = true;
    clearTimeout(avviso);
    tocco.classList.add("via");
    musica.suona(0, { ciclo: [8, 24], giri: 2 });
    $("#suono").classList.add("visibile");

    // Lumii porta il dito sul sigillo e lo tocca
    const s = centro($("#sigillo"));
    const anello = $("#sigillo .anello");
    if (anello) anello.remove();
    lumii.vaiConIlDito(s.x, s.y);
    await aspetta(0.32);
    lumii.metti("tocca");
    await aspetta(0.3); // il fotogramma della scintilla arriva qui
    rompiSigillo(s);
    await aspetta(0.15);
    $("#busta").classList.add("aperta");
    lumii.metti("saluta");
    lumii.vai(innerWidth * 0.18, innerHeight * 0.2);
    await aspetta(0.65);
    const bl = $(".busta-lettera");
    bl.style.transform = "translateY(-46%)";
    luci.scintille(centro(bl).x, rett(bl).top, 20, { vel: [40, 200], g: -20, dim: [5, 12] });
    await aspetta(0.8);
    babbo.classList.remove("dentro");
    apriLettera();
  }

  function rompiSigillo(s) {
    const sig = $("#sigillo");
    const r = rett(sig);
    // tre cocci di cera che volano via, poi la cera non c'e' piu'
    const tagli = [
      "polygon(50% 50%, 50% -10%, 110% -10%, 110% 62%)",
      "polygon(50% 50%, 110% 62%, 110% 110%, 20% 110%)",
      "polygon(50% 50%, 20% 110%, -10% 110%, -10% -10%, 50% -10%)",
    ];
    const vie = [[90, -120, 40], [70, 150, -55], [-140, 20, -70]];
    tagli.forEach((cp, i) => {
      const c = sig.cloneNode(true);
      c.removeAttribute("id");
      c.classList.add("coccio");
      const a = c.querySelector(".anello");
      if (a) a.remove();
      Object.assign(c.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, transform: "none", clipPath: cp, webkitClipPath: cp, position: "fixed" });
      document.body.appendChild(c);
      const [dx, dy, rot] = vie[i];
      const anim = c.animate(
        [
          { transform: "translate(0,0) rotate(0)", opacity: 1 },
          { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 20}px) rotate(${rot * 0.4}deg)`, opacity: 1, offset: 0.3 },
          { transform: `translate(${dx}px, ${dy + 260}px) rotate(${rot}deg)`, opacity: 0 },
        ],
        { duration: 1100, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" },
      );
      anim.onfinish = () => c.remove();
    });
    sig.classList.add("rotto");
    luci.scintille(s.x, s.y, 46, { vel: [80, 420], dim: [5, 14] });
    luci.saette(s.x, s.y, 10, { dir: -Math.PI / 4, apertura: Math.PI * 1.1, vel: [200, 520] });
    luci.onda(s.x, s.y, 220);
    cielo.colpo(0.8);
    scossa();
  }

  $("#busta").addEventListener("click", apriBusta);
  $("#busta").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      apriBusta();
    }
  });

  // ── 2. LA LETTERA ─────────────────────────────────────────────────────────────────────────────────────────────────
  async function apriLettera() {
    // la lettera esce dalla busta e viene avanti (dal posto della lettera nella busta al suo posto pieno)
    const da = rett($(".busta-lettera"));
    mostra("lettera");
    const a = rett(carta);
    const sx = da.width / a.width, sy = da.height / a.height;
    carta.animate(
      [
        { transform: `translate(${da.left + da.width / 2 - (a.left + a.width / 2)}px, ${da.top + da.height / 2 - (a.top + a.height / 2)}px) scale(${sx}, ${sy}) perspective(900px) rotateX(38deg)`, opacity: 0.4 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 900, easing: "cubic-bezier(.2,.9,.25,1)" },
    );
    altezzaLumii(ALTEZZA.scrive() * 1.2);
    lumii.vai(Math.min(a.right - 20, innerWidth - 70), a.top + 50);
    await alBattito(8); // il primo colpo della musica: si apre il saluto
    carta.classList.add("aperta", "pronta");
    adattaSaluto();
    const c = centro($(".ciao"));
    luci.scintille(c.x, c.y, 26, { vel: [60, 260], dim: [5, 12] });
    luci.onda(c.x, c.y, 140);
    cielo.colpo(0.6);
    stato.fase = "nome";
    altezzaLumii(ALTEZZA.scrive());
    posaAiuto();
    ognuno.add(seguiCursore);
    // un nome gia' nel link personale (#n=Giulia): Lumii lo scrive da sola, poi la firma resta a chi la riceve
    const daLink = pulisci(DAL_LINK.get("n") || PARAMETRI.get("n") || "");
    if (daLink) {
      await aspetta(0.6);
      for (const ch of daLink) {
        if (stato.fase !== "nome") break;
        nomeInput.value += ch;
        suNome(true);
        await aspetta(0.13);
      }
    } else if (!TOCCO) {
      nomeInput.focus({ preventScroll: true });
    }
  }

  // l'aiuto e il bottone stanno appena sotto Lumii, sopra la meta' della lettera: col telefono restano sopra la tastiera
  function posaAiuto() {
    const rc = rett(carta), rs = rett(salutoEl);
    const top = rs.bottom - rc.top + ALTEZZA.scrive() + 22;
    const max = rc.height - aiutoEl.offsetHeight - 22;
    aiutoEl.style.top = `${Math.round(Math.min(top, max))}px`;
    aiutoEl.style.bottom = "auto";
  }

  // il saluto sta sempre su una riga: con un nome lungo la penna si fa piu' piccola
  function adattaSaluto() {
    const k0 = parseFloat(salutoEl.style.getPropertyValue("--k")) || 1;
    const cs = getComputedStyle(carta);
    const disponibile = carta.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4;
    const occupato = rett($(".virgola")).right - rett($(".ciao")).left;
    if (!(occupato > 0)) return adattaLettera();
    const k = entro((disponibile / (occupato / k0)) * 0.98, 0.5, 1);
    if (Math.abs(k - k0) > 0.005) salutoEl.style.setProperty("--k", k.toFixed(3));
    adattaLettera(); // il saluto piu' piccolo lascia posto: la lettera si riallarga
  }

  // sullo schermo basso (iPhone SE, la finestra di WhatsApp) la lettera si stringe un poco (--s in stile.css), finche'
  // la firma di Babbo sta 12 px sopra «Ci sarò», l'abbraccio e «Torna all'albero». Si misura, perche' la penna cambia
  // da un telefono all'altro. Mai sotto i tre quarti.
  function adattaLettera() {
    const corpo = $(".corpo"), firma = $(".firma-babbo");
    const sotto = [...carta.querySelectorAll(".risposta, .abbraccio, .torna")].filter((el) => !el.hidden && el.offsetParent);
    carta.style.setProperty("--s", "1");
    if (!sotto.length) return;
    const tetto = Math.min(...sotto.map((el) => el.offsetTop)) - 12;
    const fondo = () => corpo.offsetTop + firma.offsetTop + firma.offsetHeight;
    let s = 1;
    while (fondo() > tetto && s > 0.75) {
      s = Math.round((s - 0.02) * 100) / 100;
      carta.style.setProperty("--s", String(s));
    }
  }

  // il nome: lettere, spazi, apostrofi e trattini; la prima di ogni parola maiuscola
  function pulisci(v) {
    let s = (v || "").normalize("NFC").replace(/[^\p{L}\s'’\-.]/gu, "").replace(/\s+/g, " ").replace(/^\s+/, "");
    s = s.replace(/'/g, "’").slice(0, 22);
    return s.replace(/(^|[\s’\-])(\p{L})/gu, (m, p, l) => p + l.toLocaleUpperCase("it"));
  }

  let mostrato = "";
  let forzaRaggio = 0.7;
  function suNome(anima) {
    const v = pulisci(nomeInput.value);
    if (nomeInput.value !== v && !/\s$/.test(nomeInput.value)) nomeInput.value = v;
    const arr = [...v];
    const vecchio = [...mostrato];
    const aggiunte = anima && v.startsWith(mostrato) && arr.length > vecchio.length;
    if (!aggiunte) {
      nomeLuce.textContent = "";
      arr.forEach((ch, i) => nomeLuce.appendChild(lettera(ch, i, false)));
    } else {
      for (let i = vecchio.length; i < arr.length; i++) {
        const el = lettera(arr[i], i, true);
        nomeLuce.appendChild(el);
        if (arr[i].trim()) {
          forzaRaggio = 1.9;
          requestAnimationFrame(() => {
            const c = centro(el);
            luci.scintille(c.x, c.y, 12, { vel: [30, 170], dim: [4, 11], vita: [0.4, 0.9], g: 40 });
          });
          musica.campanello();
        }
      }
    }
    mostrato = v;
    campoNome.classList.toggle("vuoto", v.length === 0);
    firmaBtn.disabled = v.replace(/[^\p{L}]/gu, "").length < 2;
    stato.nome = v.trim();
    adattaSaluto();
  }
  function lettera(ch, i, anima) {
    const s = document.createElement("span");
    s.className = "l";
    s.style.setProperty("--i", i);
    s.textContent = ch === " " ? " " : ch;
    if (!anima) s.style.animation = "none";
    return s;
  }
  nomeInput.addEventListener("input", () => suNome(true));
  nomeInput.addEventListener("focus", () => campoNome.classList.add("scrive"));
  nomeInput.addEventListener("blur", () => campoNome.classList.remove("scrive"));
  // sull'iPhone la tastiera, chiudendosi, puo' lasciare la pagina spostata di qualche punto: si rimette a posto
  const aPosto = () => {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  };
  nomeInput.addEventListener("blur", () => setTimeout(aPosto, 80));
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", () => {
      if (document.activeElement !== nomeInput) setTimeout(aPosto, 80);
    });
  }
  nomeInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (!firmaBtn.disabled) firmaLettera();
    }
  });
  campoNome.addEventListener("click", () => nomeInput.focus({ preventScroll: true }));
  // un tocco sulla lettera, o un tasto premuto dovunque, porta al nome
  carta.addEventListener("click", (e) => {
    if (stato.fase === "nome" && !e.target.closest("button") && document.activeElement !== nomeInput) nomeInput.focus({ preventScroll: true });
  });
  addEventListener("keydown", (e) => {
    if (stato.fase !== "nome" || document.activeElement === nomeInput || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key && (e.key.length === 1 || e.key === "Backspace")) nomeInput.focus({ preventScroll: true });
  });
  firmaBtn.addEventListener("click", firmaLettera);

  // Lumii scrive da SOTTO la riga del saluto (il suo fotogramma comincia sotto la riga, quindi non copre ne' «Ciao» ne'
  // il nome) e dal dito parte un raggio di luce che sale a 45 gradi verso destra fino all'ultima lettera: la
  // direzione del logo.
  function seguiCursore(dt) {
    if (stato.fase !== "nome") return;
    const cur = rett(cursoreEl);
    const sal = rett(salutoEl);
    const h = lumii.altezza;
    const ty = cur.bottom - cur.height * 0.15; // dove arriva il raggio
    const fy = sal.bottom + h * 0.2035 + 7; // la punta del dito: il fotogramma parte 7 pixel sotto la riga
    lumii.metti("scrive");
    lumii.vaiConIlDito(cur.left - (fy - ty), fy);
    forzaRaggio = Math.max(0.65, forzaRaggio - dt * 2.4);
    if (document.activeElement === nomeInput || nomeInput.value.length > 0) {
      const p = lumii.punta();
      luci.raggio(p.x, p.y, cur.left + 1, ty, forzaRaggio);
    }
  }

  // dove Lumii guarda la lettera senza coprire niente: fuori dalla carta se c'e' spazio (il computer); se no il primo
  // posto libero dentro la carta, cercato dall'alto a destra. Contano l'intestazione, il saluto, ogni riga per quanto
  // e' lungo il suo testo, e i posti dove arrivano risposta, timbro e abbraccio (anche se non sono ancora comparsi).
  function ingombri() {
    const fuori = [];
    const metti = (r) => {
      if (r && r.right > r.left && r.bottom > r.top) fuori.push(r);
    };
    const testo = (el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      return r.getBoundingClientRect();
    };
    // il saluto conta per quanto e' lungo davvero (la sua riga e' larga quanto la carta)
    const sal = rett(salutoEl), ci = rett($(".ciao"));
    metti({ left: ci.left, right: Math.max(rett($(".virgola")).right, rett(campoNome).right), top: sal.top, bottom: sal.bottom });
    // risposta, abbraccio, timbro e «Torna» per il posto che occupano a fermo: prima di comparire sono spostati o
    // ingranditi (il timbro e' 2,4 volte piu' grande), e il loro riquadro di adesso direbbe il falso
    const rc = rett(carta);
    const aFermo = (el) => ({ left: rc.left + el.offsetLeft, top: rc.top + el.offsetTop, right: rc.left + el.offsetLeft + el.offsetWidth, bottom: rc.top + el.offsetTop + el.offsetHeight });
    for (const el of carta.querySelectorAll(".carta-testa > *, .corpo > *, .risposta, .abbraccio, .timbro, .torna")) {
      if (el.hidden || getComputedStyle(el).display === "none") continue;
      if (el.parentElement.classList.contains("corpo")) metti(testo(el));
      else if (el.parentElement === carta) metti(aFermo(el));
      else metti(rett(el));
    }
    for (const el of document.querySelectorAll("#suono, #ricomincia")) if (!el.hidden) metti(rett(el));
    return fuori;
  }
  function postoAngolo() {
    const rc = rett(carta);
    const h0 = ALTEZZA.angolo();
    if (innerWidth - rc.right > h0 * LARGO * 0.95) return { x: rc.right + h0 * LARGO * 0.5 + 10, y: rc.top + h0 * 0.8, h: h0 };
    // sul telefono: il primo posto libero, anche un po' piu' piccola; se la lettera e' piena, quello che copre meno
    const muri = ingombri();
    const aria = 6;
    let meglio = null;
    for (const k of [1, 0.86, 0.74, 0.64, 0.56]) {
      const h = h0 * k, w = h * LARGO;
      for (let su = rc.top + 14; su + h <= rc.bottom - 14; su += 6) {
        for (let sx = rc.right - 14 - w; sx >= rc.left + 14; sx -= 6) {
          let area = 0;
          for (const r of muri) {
            const x = Math.min(sx + w, r.right + aria) - Math.max(sx, r.left - aria);
            const y = Math.min(su + h, r.bottom + aria) - Math.max(su, r.top - aria);
            if (x > 0 && y > 0) area += x * y;
          }
          if (area === 0) return { x: sx + w / 2, y: su + h / 2, h };
          if (!meglio || area < meglio.area) meglio = { area, x: sx + w / 2, y: su + h / 2, h };
        }
      }
    }
    return meglio || { x: rc.right - h0 * LARGO * 0.5, y: rc.top + h0 * 0.5, h: h0 };
  }
  function vaiAllAngolo(posa) {
    const p = postoAngolo();
    altezzaLumii(p.h);
    lumii.metti(posa || "saluta");
    lumii.vai(p.x, p.y);
  }

  async function firmaLettera() {
    if (stato.fase !== "nome" || firmaBtn.disabled) return;
    stato.fase = "firma";
    ognuno.delete(seguiCursore);
    nomeInput.blur();
    nomeInput.setAttribute("readonly", "");
    carta.classList.add("firmata");
    // il salto al secondo colpo della musica, sul prossimo battito; il dito di Lumii tocca il nome proprio li'
    const attesa = musica.salta(24, { ciclo: [48, 64], giri: 2 });
    const ultima = nomeLuce.lastElementChild || nomeLuce;
    const ru = rett(ultima);
    lumii.vaiConIlDito(ru.right + 2, ru.bottom - ru.height * 0.3);
    await aspetta(Math.max(0, attesa - 0.29));
    lumii.metti("tocca");
    await alBattito(24);
    nomeLuce.classList.add("lampo");
    const rn = rett(nomeLuce);
    for (let k = 0; k < 6; k++) luci.scintille(rn.left + (rn.width * k) / 5, rn.top + rn.height * 0.5, 12, { vel: [60, 260], dim: [5, 12] });
    luci.onda(rn.left + rn.width / 2, rn.top + rn.height / 2, 200);
    cielo.colpo(1);
    scossa();
    salva({ nome: stato.nome, risposta: null });
    // Lumii si sposta e guarda la lettera che si scrive
    await aspetta(0.35);
    vaiAllAngolo("indica");
    scriviLettera();
  }

  // ogni riga si scrive da sinistra a destra quando la musica arriva al suo battito, con la punta di luce che scrive
  function rivela(el, durata) {
    return new Promise((ok) => {
      let u = 0;
      const f = (dt) => {
        u = Math.min(1, u + dt / durata);
        el.style.setProperty("--rivela", u.toFixed(3));
        const r = rett(el);
        if (u < 1) luci.scintille(r.left + r.width * u, r.top + r.height * 0.58, 2, { vel: [10, 80], vita: [0.25, 0.7], dim: [5, 12], g: 25 });
        if (u >= 1) {
          ognuno.delete(f);
          ok();
        }
      };
      ognuno.add(f);
    });
  }

  async function scriviLettera() {
    stato.fase = "scrive";
    const righe = [...document.querySelectorAll("#corpo [data-b]")];
    const lavori = [];
    for (const el of righe) {
      const b = Number(el.dataset.b);
      await alBattito(b);
      if (el.hasAttribute("data-colpo")) {
        // il ritornello: il nome della festa SBATTE dentro la lettera
        el.style.setProperty("--rivela", "1");
        el.classList.add("colpo");
        const c = centro(el);
        setTimeout(() => {
          luci.fuoco(c.x, c.y, 1.1);
          luci.saette(c.x, c.y, 14, { dir: -Math.PI / 4, apertura: 1.6, vel: [260, 640] });
          luci.onda(c.x, c.y, 320);
        }, 60);
        cielo.colpo(1.5);
        scossa();
      } else if (el.classList.contains("firma-babbo")) {
        lavori.push(rivela(el, 0.9));
        // Lumii firma accanto a Babbo Natale (sotto la firma, per non coprirla), poi fa l'occhiolino
        const r = rett(el.querySelector("span"));
        lumii.vaiConIlDito(r.right + 4, r.bottom + lumii.altezza * 0.1);
        lumii.metti("scrive");
        setTimeout(() => lumii.metti("occhiolino"), 1100);
      } else {
        lavori.push(rivela(el, el.classList.contains("dove") ? 0.45 : 0.6));
      }
    }
    await Promise.all(lavori);
    await alBattito(48);
    stato.fase = "chiede";
    carta.classList.add("chiede");
    setTimeout(() => {
      if (stato.fase === "chiede") vaiAllAngolo("saluta");
    }, 900);
  }

  // ── «CI SARO'»: si tiene premuto e Lumii carica la slitta ──────────────────────────────────────────────────────────
  let caricaV = 0;
  let premuto = false;
  let autoCarica = false;
  const DURATA_CARICA = 1.15;
  function caricaGiro(dt) {
    if (stato.fase !== "chiede") return;
    if (premuto || autoCarica) caricaV = Math.min(1, caricaV + dt / DURATA_CARICA);
    else caricaV = Math.max(0, caricaV - dt * 2.5);
    cisaro.style.setProperty("--carica", caricaV.toFixed(3));
    cisaro.classList.toggle("carica", caricaV > 0.5);
    const testo = cisaro.querySelector(".testo");
    testo.textContent = caricaV > 0 && caricaV < 1 ? `Carico la slitta ${Math.round(caricaV * 100)}%` : "Ci sarò";
    const r = rett(cisaro);
    if (caricaV > 0 && caricaV < 1) {
      const x = r.left + r.width * caricaV;
      luci.scintille(x, r.top + r.height / 2, 3, { vel: [30, 140], vita: [0.3, 0.6], dim: [5, 11], g: -20 });
      if (premuto || autoCarica) lumii.vaiConIlDito(Math.max(r.left + 20, x), r.top + r.height * 0.55);
    }
    if (caricaV >= 1) {
      premuto = autoCarica = false;
      confermo();
    }
  }
  ognuno.add(caricaGiro);
  cisaro.addEventListener("pointerdown", (e) => {
    if (stato.fase !== "chiede") return;
    e.preventDefault();
    if (cisaro.setPointerCapture) {
      try {
        cisaro.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
    premuto = true;
    altezzaLumii(ALTEZZA.scrive());
    lumii.metti("scrive");
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
    cisaro.addEventListener(ev, () => {
      if (!premuto) return;
      premuto = false;
      if (caricaV < 1 && stato.fase === "chiede") {
        // corto: sul telefono deve stare su una riga, come l'altro, o il blocco cresce e copre la firma di Babbo
        $("#sottoCarica").textContent = "Quasi! Tieni premuto fino al 100%";
        vaiAllAngolo("saluta");
      }
    });
  }
  cisaro.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && stato.fase === "chiede") {
      e.preventDefault();
      autoCarica = true;
    }
  });
  cisaro.addEventListener("contextmenu", (e) => e.preventDefault());

  $("#lontano").addEventListener("click", () => {
    if (stato.fase !== "chiede") return;
    carta.classList.add("lontano");
    musica.volume(0.55);
    lumii.metti("occhiolino");
    salva({ nome: stato.nome, risposta: "lontano" });
  });
  $("#ripensa").addEventListener("click", () => {
    carta.classList.remove("lontano");
    musica.volume(1);
    $("#sottoCarica").textContent = "Tieni premuto: Lumii carica la slitta";
  });

  async function confermo() {
    stato.fase = "confermato";
    cisaro.querySelector(".testo").textContent = "Ci sarò ✦";
    salva({ nome: stato.nome, risposta: "si" });
    const attesa = musica.salta(64);
    await aspetta(Math.max(0, attesa - 0.05));
    // IL TIMBRO, sul colpo finale
    await alBattito(64);
    carta.classList.add("timbrata");
    carta.classList.remove("chiede");
    const t = centro($(".timbro"));
    setTimeout(() => {
      luci.scintille(t.x, t.y, 40, { vel: [80, 360], dim: [5, 13] });
      luci.onda(t.x, t.y, 240, "255,120,130");
      scossa();
      cielo.colpo(1.2);
    }, 260);
    vaiAllAngolo("occhiolino");
    await aspetta(1.0);
    await piegaEVola();
    await alberoDellaFesta();
  }

  // la lettera si piega in due, si fa piccola e diventa la saetta d'oro del logo, che vola in alto a destra
  async function piegaEVola() {
    const rc = rett(carta);
    const pg = document.createElement("div");
    pg.className = "piegatura";
    Object.assign(pg.style, { left: `${rc.left}px`, top: `${rc.top}px`, width: `${rc.width}px`, height: `${rc.height}px` });
    const copia = (sopra) => {
      const c = carta.cloneNode(true);
      c.removeAttribute("id");
      c.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      c.classList.add("copia");
      c.style.top = sopra ? "0px" : `${-rc.height / 2}px`;
      c.style.height = `${rc.height}px`;
      c.style.width = `${rc.width}px`;
      return c;
    };
    const su = document.createElement("div");
    su.className = "meta meta-su";
    const fronte = document.createElement("div");
    fronte.className = "fronte";
    fronte.appendChild(copia(true));
    const retro = document.createElement("div");
    retro.className = "retro";
    su.append(fronte, retro);
    const giu = document.createElement("div");
    giu.className = "meta meta-giu";
    giu.appendChild(copia(false));
    pg.append(giu, su);
    palco.appendChild(pg);
    carta.style.visibility = "hidden";
    await finita(su.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-180deg)" }], { duration: 620, easing: "cubic-bezier(.6,0,.3,1)", fill: "forwards" }));
    const cx = innerWidth / 2, cy = innerHeight * 0.52;
    const ox = rc.left + rc.width / 2, oy = rc.top + rc.height * 0.75;
    await finita(
      pg.animate(
        [{ transform: "none" }, { transform: `translate(${cx - ox}px, ${cy - oy}px) translate(0, ${rc.height * 0.25}px) scale(.13) rotate(-8deg)` }],
        { duration: 520, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" },
      ),
    );
    // il lampo: al posto della lettera piegata c'e' la saetta d'oro
    const aereo = document.createElement("img");
    aereo.src = indirizzo("assets/marca/saetta-oro.png");
    aereo.className = "aereo";
    aereo.alt = "";
    palco.appendChild(aereo);
    const w = 68;
    Object.assign(aereo.style, { left: `${cx - w / 2}px`, top: `${cy - w / 2}px` });
    pg.remove();
    luci.scintille(cx, cy, 50, { vel: [60, 380], dim: [5, 14] });
    luci.onda(cx, cy, 200);
    cielo.colpo(1);
    await aspetta(0.35);
    const scia = () => {
      const r = rett(aereo);
      luci.scintille(r.left + r.width * 0.3, r.top + r.height * 0.7, 4, { vel: [10, 80], vita: [0.3, 0.8], dim: [5, 12], g: 30 });
    };
    ognuno.add(scia);
    lumii.metti("saluta");
    lumii.vai(innerWidth * 0.8, innerHeight * 0.62); // a destra: a sinistra arriva Babbo Natale
    await finita(
      aereo.animate(
        [
          { transform: "translate(0,0) scale(1)" },
          { transform: `translate(${innerWidth * 0.12}px, ${-innerHeight * 0.06}px) scale(1.35)`, offset: 0.35 },
          { transform: `translate(${innerWidth * 0.62}px, ${-innerHeight * 0.66}px) scale(.7)` },
        ],
        { duration: 1050, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" },
      ),
    );
    ognuno.delete(scia);
    aereo.remove();
  }
  // la fine di un'animazione (anche nei browser senza .finished)
  const finita = (anim) =>
    new Promise((ok) => {
      if (anim.finished && anim.finished.then) anim.finished.then(ok, ok);
      else anim.onfinish = ok;
    });

  // ── 3. L'ALBERO DELLA FESTA ───────────────────────────────────────────────────────────────────────────────────────
  // l'albero sta fra i testi in alto e la scheda, senza toccare ne' gli uni ne' l'altra: sullo schermo largo la scheda
  // sta a destra (la stessa condizione di stile.css) e l'albero si prende tutta l'altezza
  const SCHEDA_DI_LATO = matchMedia("(min-width: 1100px) and (min-height: 560px)");
  // i testi per dove stanno a fermo (prima di comparire sono scesi di 12 px: il loro riquadro direbbe il falso); «aria»
  // e' lo spazio per la stella sopra la punta
  const spazioAlbero = (aria) => {
    const t = $(".albero-testi");
    const alto = Math.max(t.offsetTop + t.offsetHeight + aria, innerHeight * 0.2);
    const basso = SCHEDA_DI_LATO.matches ? innerHeight - 34 : innerHeight - 16 - $("#scheda").offsetHeight - 22;
    return { alto, libero: basso - alto };
  };
  // sullo schermo basso (iPhone SE, la finestra di WhatsApp) la scheda si stringe e, se non basta, va via la riga
  // piccola sotto il numero (stile.css, #albero.stretta): l'albero resta intero e non tocca ne' i testi ne' la scheda
  const boxAlbero = () => {
    const scena = $("#albero");
    scena.classList.remove("stretta", "strettissima");
    let s = spazioAlbero(58);
    if (!SCHEDA_DI_LATO.matches && s.libero < 190) {
      scena.classList.add("stretta");
      s = spazioAlbero(46);
      if (s.libero < 160) {
        scena.classList.add("strettissima");
        s = spazioAlbero(40);
      }
    }
    const h = Math.max(150, Math.min(s.libero, 460));
    const w = h * 0.78;
    return { x: innerWidth / 2 - w / 2, y: s.alto, w, h };
  };

  // Babbo Natale a sinistra dell'albero e della scheda, senza toccarli; sul telefono non c'e' posto: resta la copertina
  function babboAllAlbero() {
    if (innerWidth < 700) {
      babbo.classList.remove("dentro", "saluta");
      return;
    }
    const b = boxAlbero();
    const schedaSx = SCHEDA_DI_LATO.matches ? Infinity : (innerWidth - $("#scheda").offsetWidth) / 2;
    babbo.style.right = "auto";
    babbo.style.left = `${Math.min(b.x, schedaSx) - (babbo.offsetWidth || 340) - 28}px`;
    babbo.style.bottom = "4vh";
    babbo.classList.add("dentro", "saluta");
  }

  async function alberoDellaFesta() {
    mostra("albero");
    const a = luci.creaAlbero({ posti: FESTA.posti, accesi: FESTA.confermati, box: boxAlbero });
    a.stato = "compone";
    a.t = 0;
    $("#numLuce").textContent = String(FESTA.confermati + 1);
    const b = boxAlbero();
    babboAllAlbero();
    await aspetta(1.6);
    // la saetta di chi ha appena detto si' arriva dal basso a sinistra (continua il volo in alto a destra)
    await new Promise((ok) => {
      a.mio = {
        da: { x: -30, y: innerHeight + 30 },
        eta: 0,
        durata: 1.25,
        alArrivo: (x, y) => {
          luci.fuoco(b.x + b.w * 0.1, b.y + b.h * 0.35, 0.8);
          setTimeout(() => luci.fuoco(b.x + b.w * 0.9, b.y + b.h * 0.25, 0.9), 220);
          setTimeout(() => luci.fuoco(b.x + b.w * 0.5, b.y - 20, 1.1), 430);
          cielo.colpo(1.3);
          scossa();
          a.stella = 1.8;
          etichetta(x, y);
          ok();
        },
      };
    });
    $("#albero").classList.add("testi");
    // Lumii tocca la stella in cima (come in «Accendiamo il Natale»)
    await aspetta(0.5);
    altezzaLumii(ALTEZZA.albero());
    lumii.vaiConIlDito(a.cima.x, a.cima.y);
    await aspetta(0.45);
    lumii.metti("tocca", () => lumii.metti("saluta"));
    await aspetta(0.29);
    a.stella = 2.4;
    luci.scintille(a.cima.x, a.cima.y, 50, { vel: [80, 380], dim: [6, 14] });
    luci.onda(a.cima.x, a.cima.y, 260);
    await aspetta(0.9);
    lumiiAccantoAllAlbero(b);
    $("#albero").classList.add("scheda-su");
    // la musica finisce col suo finale e resta il silenzio: niente giri in tondo
  }

  // Lumii accanto all'albero, alla destra del suo lato all'altezza dei piedi (l'albero e' un triangolo): non lo copre
  function lumiiAccantoAllAlbero(b) {
    const h = ALTEZZA.albero(), w = h * LARGO;
    altezzaLumii(h);
    const y = b.y + b.h * (innerWidth < 700 ? 0.16 : 0.3);
    const lato = b.x + b.w / 2 + (b.w / 2) * entro((y + h / 2 - b.y) / b.h, 0, 1);
    lumii.metti("saluta");
    lumii.vai(Math.min(lato + w / 2 + 10, innerWidth - w / 2 - 4), y);
  }

  // il nome di chi ha confermato accanto alla sua luce (dentro lo schermo anche se e' lungo)
  function etichetta(x, y) {
    const e = document.createElement("span");
    e.className = "etichetta";
    const n = document.createElement("span");
    n.className = "etichetta-nome";
    n.textContent = stato.nome || "Tu";
    e.appendChild(n);
    Object.assign(e.style, { left: `${x + 18}px`, top: `${y}px` });
    document.body.appendChild(e); // fuori dal palco: deve stare sopra le luci accese, che lo coprirebbero
    const r = rett(e);
    if (r.right > innerWidth - 8) e.style.left = `${Math.max(8, x - 18 - r.width)}px`;
  }

  // (le etichette si nascondono con visibility: l'animazione di comparsa terrebbe ferma l'opacita')
  $("#rivedi").addEventListener("click", () => {
    $("#nota").classList.remove("su"); // un avviso rimasto non copre «Torna all'albero»
    for (const e of document.querySelectorAll(".etichetta")) e.style.visibility = "hidden";
    carta.style.visibility = "visible";
    carta.classList.add("rivista");
    $("#torna").hidden = false;
    adattaLettera();
    luci.albero.stato = "spento";
    babbo.classList.remove("dentro");
    mostra("lettera");
    vaiAllAngolo("saluta");
  });
  $("#torna").addEventListener("click", () => {
    $("#nota").classList.remove("su");
    for (const e of document.querySelectorAll(".etichetta")) e.style.visibility = "visible";
    mostra("albero");
    luci.albero.stato = "compone";
    babboAllAlbero();
    const b = boxAlbero();
    lumiiAccantoAllAlbero(b);
  });
  $("#calendario").addEventListener("click", () => {
    if (!FESTA.inizio) return nota("Il calendario si attiva con la data della festa ✦");
    const due = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nuova Corrente//Christmas Party//IT", "BEGIN:VEVENT", `UID:cp2026-${Date.now()}@nuovacorrente`, `DTSTAMP:${due(new Date())}`, `DTSTART:${due(new Date(FESTA.inizio))}`, `DTEND:${due(new Date(FESTA.fine || FESTA.inizio))}`, "SUMMARY:Christmas Party 2026 · Nuova Corrente", `LOCATION:${FESTA.luogo || ""}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "christmas-party-2026.ics";
    a.click();
  });
  $("#mappa").addEventListener("click", (e) => {
    if (FESTA.mappa) return; // il link si apre da se'
    e.preventDefault();
    nota("La mappa si attiva con il luogo della festa ✦");
  });
  $("#suono").addEventListener("click", (e) => e.currentTarget.classList.toggle("muto", musica.alterna()));
  $("#ricomincia").hidden = !PARAMETRI.has("prova"); // solo per le prove: sul telefono coprirebbe il logo della lettera
  $("#ricomincia").addEventListener("click", () => location.reload());

  window.__invito = { stato, musica, FESTA, get lumii() { return lumii; }, get luci() { return luci; } };
})();
