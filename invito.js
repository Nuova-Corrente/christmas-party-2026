// LA REGIA DELL'INVITO «Babbo Natale ti ha scritto» (Christmas Party 2026, Nuova Corrente).
// La busta col sigillo a saetta -> Lumii la apre -> chi la riceve scrive il suo nome e Lumii lo scrive in luce, con un
// raggio dal dito -> la lettera di Babbo Natale si scrive da sola sul passo della musica -> «Ci sarò» (tenuto premuto:
// Lumii carica la slitta) -> il timbro -> la lettera si piega nella saetta d'oro del logo e vola in alto a destra ->
// l'albero della festa fatto delle saette di chi ha detto sì, con la sua luce in più.
// Script classico, niente moduli: la pagina parte anche aperta col doppio clic dal PC. La rete la usa solo la lettera
// vera, quella che ha l'indirizzo del registro delle risposte (v. «IL REGISTRO DELLE RISPOSTE»).
// Prove in silenzio: index.html?muto   ·   Prova col nome gia' scritto da Lumii: index.html#n=Giulia
// Lettera vera: il link personale della Console, index.html#n=Giulia&i=<codice>   ·   v. LEGGIMI.md
(function () {
  "use strict";
  const NC = window.NC;

  // ── LA FESTA. Nella lettera di prova restano i segnaposto «da inserire» e i numeri d'esempio; nella lettera vera
  // tutto arriva dal registro (la Console, «Inviti alla festa»), che lo riscrive qui ───────────────────────────────
  const FESTA = {
    titolo: null, // per il calendario: «Christmas Party 2026»
    giorno: null, // es. "Venerdì 18 dicembre · ore 20:30"
    luogo: null, // es. "Nome del locale · Città"
    mappa: null, // il link del locale su Google Maps (solo https)
    inizio: null, // per il calendario, es. "2026-12-18T20:30:00+01:00"
    fine: null,
    posti: 90, // PROVA: quante persone sono invitate (la lettera vera lo legge dal registro)
    confermati: 36, // PROVA: quante hanno gia' detto «ci saro'»
  };

  const PARAMETRI = new URLSearchParams(location.search);
  const DAL_LINK = new URLSearchParams(location.hash.replace(/^#/, ""));
  const TOCCO = matchMedia("(pointer: coarse)").matches; // telefono o tablet: la tastiera arriva solo toccando la riga

  const $ = (s) => document.querySelector(s);
  // un colpetto del telefono nei momenti che contano: il sigillo, la slitta che parte e quella carica. Lo fanno i
  // telefoni Android; l'iPhone non lo concede alle pagine, e li' non succede niente
  const vibra = (ms) => {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  };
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

  // ── i testi della festa (di nuovo quando arrivano dal registro). Solo textContent: niente di cio' che arriva da
  // fuori diventa HTML ─────────────────────────────────────────────────────────────────────────────────────────────
  function mettiFesta() {
    for (const [id, v] of [["#giorno", FESTA.giorno], ["#giorno2", FESTA.giorno], ["#luogo", FESTA.luogo], ["#luogo2", FESTA.luogo]]) {
      if (!v) continue;
      $(id).textContent = v;
      $(id).classList.remove("da-inserire");
    }
    // «Come arrivare» e' un link vero (si apre fuori dalla pagina anche dove window.open e' bloccato)
    if (FESTA.mappa) $("#mappa").href = FESTA.mappa;
  }
  mettiFesta();
  // l'aiuto sotto il saluto: col link personale dice che il nome l'ha scritto Lumii; appena chi legge lo cambia, torna
  // a dire come si scrive (posaAiuto lo rimette al suo posto, perche' puo' cambiare di una riga)
  const AIUTO = TOCCO ? "Tocca la riga e scrivi il tuo nome: Lumii lo scrive in luce." : "Scrivi il tuo nome: Lumii lo scrive in luce.";
  let scriveChi = ""; // "lumii" quando il nome l'ha scritto lei dal link, "tu" appena chi legge ci mette mano
  let daScrivere = ""; // il nome del link mentre Lumii lo sta ancora scrivendo
  function testoAiuto(t) {
    const p = $("#aiuto p");
    if (p.textContent === t) return;
    p.textContent = t;
    if (stato.fase === "nome") posaAiuto();
  }
  testoAiuto(AIUTO);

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
      vestiSuono();
      // il telefono girato e rigirato (o la finestra cambiata): ognuno torna al suo posto per le misure nuove
      if (stato.scena === "lettera") {
        adattaSaluto();
        if (carta.classList.contains("timbrata")) posaTimbro();
        if (stato.fase === "nome") posaAiuto();
        else if (stato.fase === "chiede" || stato.fase === "invia" || carta.classList.contains("rivista") || (stato.fase === "scrive" && !carta.classList.contains("timbrata"))) vaiAllAngolo(false);
      }
      if (stato.scena === "albero" && luci.albero && luci.albero.cima) {
        babboAllAlbero();
        lumiiAccantoAllAlbero(boxAlbero());
        posaEtichetta();
      }
    }, 120);
  });

  function scossa() {
    palco.classList.remove("scossa");
    void palco.offsetWidth;
    palco.classList.add("scossa");
  }
  // un avviso in basso; quelli lunghi restano di piu', per essere letti con calma
  function nota(testo, secondi) {
    notaEl.textContent = testo;
    // sull'albero del telefono la scheda sta in basso: l'avviso compare appena sopra, non sopra i suoi bottoni
    const sopra = stato.scena === "albero" && !SCHEDA_DI_LATO.matches;
    notaEl.classList.toggle("sopra", sopra);
    notaEl.style.bottom = sopra ? `${Math.round(innerHeight - rett($("#scheda")).top + 12)}px` : "";
    notaEl.classList.add("su");
    clearTimeout(nota.t);
    nota.t = setTimeout(() => notaEl.classList.remove("su"), (secondi || 2.6) * 1000);
  }
  function mostra(scena) {
    for (const s of document.querySelectorAll(".scena")) s.classList.toggle("attiva", s.id === scena);
    stato.scena = scena;
    vestiSuono();
  }
  // sul telefono il tasto della musica cade sull'angolo della lettera: li' si veste di carta, col bordo d'oro (scuro,
  // sulla carta chiara, sembrava una macchia); sul velluto, e sulla lettera del computer che non tocca, resta com'e'
  function vestiSuono() {
    const b = $("#suono");
    const s = rett(b), c = rett(carta);
    b.classList.toggle("su-carta", stato.scena === "lettera" && s.left < c.right && s.right > c.left && s.top < c.bottom && s.bottom > c.top);
  }
  function salva(dati) {
    try {
      localStorage.setItem("invito-cp2026", JSON.stringify(Object.assign({}, dati, { quando: new Date().toISOString() })));
    } catch (e) {}
  }

  // ── IL REGISTRO DELLE RISPOSTE: il middleware di Nuova Corrente (Console, sezione «Inviti alla festa») ────────────
  // Tre modi. PROVA: la pagina non ha l'indirizzo del registro (il file unico da mandare in visione, il sito prima
  // della festa): numeri d'esempio, nessuna chiamata. VERA: l'indirizzo c'e' e chi apre ha il suo link personale
  // (#n=Nome&i=<codice>): la lettera legge il suo invito (il nome, la festa, i numeri dell'albero), manda la sua
  // risposta e l'albero si aggiorna da solo. SENZA INVITO: l'indirizzo c'e' ma il link personale no (il link per
  // tutti, passato di mano in mano): la busta resta chiusa e dice di aprire il proprio link. Niente albero finto, e
  // niente risposta che sembra arrivata e non e' arrivata.
  // L'indirizzo lo scrive nella pagina prepara-sito.mjs (INVITO_API); dal link non arriva mai: un link non deve poter
  // far parlare la lettera con un altro server. Il codice viaggia solo nel corpo delle richieste, mai nell'indirizzo.
  const API_SCRITTA = (($('meta[name="invito-api"]') || {}).content || "").trim().replace(/\/+$/, "");
  const API =
    /^https:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:\/[A-Za-z0-9._~-]+)*\/inviti\/[a-z0-9-]{3,60}$/.test(API_SCRITTA) ||
    /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/inviti\/[a-z0-9-]{3,60}$/.test(API_SCRITTA) // il banco di prova sul PC
      ? API_SCRITTA
      : "";
  if (API_SCRITTA && !API) console.error("invito-api non valido: la busta resta chiusa");
  const RE_CODICE = /^[a-km-np-z2-9]{10}\.[A-Za-z0-9_-]{22}$/;
  const CHIAVE_LINK = "invito-cp2026-link";
  const registro = {
    modo: API_SCRITTA ? "senza" : "prova", // prova | vera | senza
    // attesa (la prima lettura non e' ancora tornata) | pronto | assente (nessun link) | respinto (un link che il
    // registro non riconosce) | chiusa (la porta del registro spenta)
    stato: API_SCRITTA ? "assente" : "",
    codice: "",
    fine: null, // la fine della festa, ricordata: dopo la festa la busta ringrazia invece di chiedere il link
    dati: null, // l'ultima lettura: nome, risposta, luce, festa, albero
    chiuse: false, // le risposte chiuse (dalla Console, o finita la festa)
    pronto: Promise.resolve(),
  };
  let giaAcceso = false; // chi riapre la lettera dopo aver detto si': il bottone e' gia' carico
  function ricordato() {
    try {
      const r = JSON.parse(localStorage.getItem(CHIAVE_LINK) || "null");
      return r && r.api === API ? r : null;
    } catch (e) {
      return null;
    }
  }
  // il codice resta nel telefono (la lettera si riapre anche dall'indirizzo nudo) e sparisce dalla barra degli
  // indirizzi: chi copia l'indirizzo e lo gira non gira il proprio invito. Se il telefono non lo tiene (navigazione
  // privata) il link resta com'e': ricaricando, la lettera deve aprirsi ancora
  function ricorda() {
    try {
      localStorage.setItem(CHIAVE_LINK, JSON.stringify({ api: API, i: registro.codice, fine: registro.fine }));
      const r = ricordato();
      if (registro.codice && r && r.i === registro.codice && location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    } catch (e) {}
  }

  // una chiamata al registro: POST col corpo in text/plain (il browser non fa la domanda preliminare), senza cookie,
  // senza referrer, mai dalla cache, al massimo nove secondi
  async function chiama(dove, corpo) {
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const tempo = ctl ? setTimeout(() => ctl.abort(), 9000) : 0;
    try {
      const r = await fetch(`${API}/${dove}`, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify(corpo),
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: ctl ? ctl.signal : undefined,
      });
      let dati = null;
      try {
        dati = await r.json();
      } catch (e) {}
      const d = dati && dati.detail;
      return { http: r.status, dati, codice: d && typeof d === "object" ? String(d.code || "") : "" };
    } catch (e) {
      return { http: 0, dati: null, codice: "" }; // la rete, o nove secondi senza risposta
    } finally {
      clearTimeout(tempo);
    }
  }

  // la risposta del registro, guardata pezzo per pezzo: si usa solo cio' che ha la forma giusta
  const soloTesto = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const soloIntero = (v) => (typeof v === "number" && isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const soloIstante = (v) => (typeof v === "string" && !isNaN(Date.parse(v)) ? v : null);
  function leggibile(d) {
    if (!d || typeof d !== "object" || !d.festa || typeof d.festa !== "object" || !d.albero || typeof d.albero !== "object") return null;
    const f = d.festa;
    const mappa = soloTesto(f.mappa_url, 500);
    return {
      nome: soloTesto(d.nome, 120),
      risposta: d.risposta === "si" || d.risposta === "lontano" ? d.risposta : null,
      luce: soloIntero(d.luce) || null,
      festa: {
        titolo: soloTesto(f.titolo, 80),
        giorno: soloTesto(f.giorno, 80),
        luogo: soloTesto(f.luogo, 120),
        mappa: /^https:\/\/\S+$/.test(mappa) ? mappa : "",
        inizio: soloIstante(f.inizio),
        fine: soloIstante(f.fine),
        aperte: f.risposte_aperte === true,
      },
      albero: { posti: soloIntero(d.albero.posti), confermati: soloIntero(d.albero.confermati) },
    };
  }

  // il giorno con l'ora d'inizio, come si legge in Italia: «Venerdì 18 dicembre · ore 20:30» (l'ora di Roma). Se in
  // Console il giorno non c'e' lo si ricava dall'inizio; se dice gia' l'ora, l'ora non si ripete
  function giornoEOra(f) {
    const roma = (opz) => {
      try {
        return new Date(f.inizio).toLocaleString("it-IT", Object.assign({ timeZone: "Europe/Rome" }, opz));
      } catch (e) {
        return "";
      }
    };
    let giorno = f.giorno;
    if (!giorno && f.inizio) {
      const g = roma({ weekday: "long", day: "numeric", month: "long" });
      giorno = g ? g.charAt(0).toLocaleUpperCase("it") + g.slice(1) : "";
    }
    if (!giorno) return "";
    const ora = f.inizio && !/\d{1,2}[:.]\d{2}|\bore\b/i.test(giorno) ? roma({ hour: "2-digit", minute: "2-digit" }) : "";
    return ora ? `${giorno} · ore ${ora}` : giorno;
  }

  // l'invito letto (o la risposta presa): la festa nei suoi posti, la fine ricordata, la domanda come la sa il registro
  function accogli(grezzo) {
    const d = leggibile(grezzo);
    if (!d) return false;
    registro.dati = d;
    registro.stato = "pronto";
    registro.chiuse = !d.festa.aperte;
    FESTA.titolo = d.festa.titolo || null;
    FESTA.giorno = giornoEOra(d.festa) || null;
    FESTA.luogo = d.festa.luogo || null;
    FESTA.mappa = d.festa.mappa || null;
    FESTA.inizio = d.festa.inizio;
    FESTA.fine = d.festa.fine;
    mettiFesta();
    if (stato.scena === "lettera") adattaSaluto(); // un luogo lungo va a capo: la lettera si riadatta
    if (d.festa.fine !== registro.fine) {
      registro.fine = d.festa.fine;
      ricorda();
    }
    // chi sta tenendo premuto «Ci sarò» non perde la carica: la domanda si rifa' quando stacca il dito
    if (stato.fase === "chiede") {
      if (premuto || autoCarica) daRifare = true;
      else preparaRisposta();
    }
    return true;
  }

  // la prima lettura dell'invito: col registro affollato o senza rete si riprova con calma (2, 4, 8… fino a 30
  // secondi); un link che il registro non riconosce non si riprova, e nemmeno una richiesta che non legge (400: la
  // lettera si apre col nome del link, e la risposta ci riprova)
  async function leggiInvito() {
    for (let giro = 0; giro < 24; giro++) {
      const r = await chiama("invito", { invito: registro.codice });
      if (r.http === 200 && accogli(r.dati)) return;
      if (r.http === 404) return respingi(r.codice);
      if (r.http === 400 || r.http === 413) return;
      await aspetta(Math.min(30, 2 ** (giro + 1)) * (0.8 + Math.random() * 0.4));
    }
  }

  // il registro non apre questo invito (404, sempre uguale: un link rifatto, un link storto, la festa passata da una
  // settimana): il codice si dimentica. A porta spenta (l'interruttore del registro) il codice resta, per quando si
  // riaccende
  function respingi(codice) {
    if (codice === "inviti_festa_disabled") registro.stato = "chiusa";
    else {
      registro.stato = "respinto";
      registro.codice = "";
      ricorda();
    }
    senzaInvito();
  }

  // che cosa dice la busta quando resta chiusa: in breve sotto il sigillo, per intero nell'avviso in basso
  function perche() {
    if (registro.stato === "chiusa") return ["Le risposte sono chiuse", "Grazie di cuore: le risposte per la festa sono chiuse ✦"];
    if (registro.stato === "respinto" && registro.fine && Date.now() > Date.parse(registro.fine)) return ["Grazie della tua luce", "Grazie di cuore: è stata una festa piena di luce ✦"];
    if (registro.stato === "respinto") return ["Serve il tuo link nuovo", "Per aprire la lettera serve il tuo link nuovo: chiedilo a chi ti ha invitato ✦"];
    return ["Si apre dal tuo link personale", "La lettera si apre dal link personale che hai ricevuto: Lumii ti aspetta lì ✦"];
  }
  // la scritta sotto la busta. Quando cambia (le frasi della lettera vera senza invito sono piu' lunghe di «Tocca il
  // sigillo») Lumii si risistema per non coprirla
  function scrittaCopertina(testo) {
    const t = $(".invito-tocco");
    t.textContent = testo;
    t.classList.remove("via");
    if (lumii && stato.scena === "copertina") posaCopertina();
  }
  function senzaInvito() {
    const [breve, lungo] = perche();
    $("#busta").setAttribute("aria-label", lungo);
    if (stato.scena === "copertina") {
      $("#sigillo").classList.remove("premuto");
      scrittaCopertina(breve);
    }
    if (stato.fase === "chiede") preparaRisposta();
  }
  function bustaChiusa() {
    senzaInvito();
    nota(perche()[1], 6);
    if (lumii) lumii.metti("saluta");
  }

  if (API) {
    const r = ricordato();
    const dalLink = (DAL_LINK.get("i") || "").trim();
    registro.fine = (r && r.fine) || null;
    registro.codice = RE_CODICE.test(dalLink) ? dalLink : r && RE_CODICE.test(r.i || "") ? r.i : "";
    if (registro.codice) {
      registro.modo = "vera";
      registro.stato = "attesa";
      ricorda();
      registro.pronto = leggiInvito();
    }
  }
  if (registro.modo === "senza") senzaInvito();

  // ── 1. LA COPERTINA ───────────────────────────────────────────────────────────────────────────────────────────────
  function posaCopertina() {
    const b = rett($("#busta"));
    const h = ALTEZZA.copertina();
    altezzaLumii(h);
    // Lumii accanto alla busta, in basso a sinistra del sigillo, che saluta. Se la scritta sotto la busta arriva fin
    // sotto la sua mano (una frase piu' lunga di «Tocca il sigillo», un telefono piccolo) Lumii sale quanto basta perche'
    // i piedi restino sopra la scritta anche mentre galleggia
    const x = b.left + b.width * 0.1;
    let y = b.bottom - h * 0.1;
    const t = rett($(".invito-tocco"));
    if (t.left < x + h * LARGO * 0.34) y = Math.min(y, t.top - 8 - h / 2);
    lumii.vai(x, y, false);
    // Babbo Natale in basso a destra che saluta, mezzo dentro lo schermo
    babbo.style.left = "auto";
    babbo.style.right = innerWidth < 700 ? "-14vw" : `max(-40px, calc(50% - ${b.width / 2 + 330}px))`;
    babbo.style.bottom = innerWidth < 700 ? "-10vh" : "-6vh";
    babbo.style.height = "";
    if (innerWidth < 700) {
      // sul telefono basso (iPhone SE) il cappello toccherebbe «Tocca il sigillo»: Babbo scende e si affaccia dal bordo,
      // senza mai nascondere piu' di meta' di se'. Sul piu' basso (320x480) non basta: Babbo si fa piu' piccolo quanto
      // serve perche' il cappello resti 10 px sotto la scritta (mai sotto i 150 px)
      let alto = babbo.offsetHeight || innerHeight * 0.4;
      const libero = innerHeight - rett($(".invito-tocco")).bottom - 10;
      if (alto - libero > alto * 0.55) {
        alto = Math.max(150, Math.floor(libero / 0.45));
        babbo.style.height = `${alto}px`;
      }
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
    // senza il suo link personale la busta resta chiusa, e dice perche'
    if (registro.modo === "senza" || registro.stato === "respinto" || registro.stato === "chiusa") return bustaChiusa();
    stato.fase = "apre";
    musica.sblocca(); // dentro il tocco: le regole dei browser sull'audio
    vibra(12);
    const tocco = $(".invito-tocco");
    $("#sigillo").classList.add("premuto");
    // dal telefono, col link, Lumii e la musica arrivano dalla rete: se non sono ancora qui la pagina lo dice, invece
    // di lasciare il sigillo fermo (sembrerebbe rotto). Di solito sono gia' arrivati e la scritta non si vede.
    let pronto = false;
    const avviso = setTimeout(() => {
      if (!pronto) scrittaCopertina(lumii ? "Un attimo: arriva la lettera" : "Un attimo: arriva Lumii");
    }, 300);
    tocco.classList.add("via");
    try {
      await motori;
    } catch (e) {
      clearTimeout(avviso);
      fermaTutto(e);
      return;
    }
    // la lettera vera aspetta anche il suo invito (di solito e' gia' arrivato): al massimo sei secondi, poi si apre col
    // nome del link e il resto arriva quando il registro risponde
    await Promise.all([Promise.race([musica.pronta, aspetta(10)]), Promise.race([registro.pronto, aspetta(6)])]);
    pronto = true;
    clearTimeout(avviso);
    if (registro.stato === "respinto" || registro.stato === "chiusa") {
      stato.fase = "busta";
      return bustaChiusa();
    }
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
    // un nome gia' nel link personale (#n=Giulia): Lumii lo scrive da sola, poi la firma resta a chi la riceve. Nella
    // lettera vera e' il nome scritto in Console (il registro); se il registro tarda, quello del link
    const daLink = pulisci((registro.dati && registro.dati.nome) || DAL_LINK.get("n") || (registro.modo === "prova" ? PARAMETRI.get("n") : "") || "");
    if (daLink) {
      daScrivere = daLink;
      testoAiuto("Lumii scrive il tuo nome in luce…");
      await aspetta(0.6);
      for (const ch of daLink) {
        if (stato.fase !== "nome" || scriveChi === "tu") break;
        nomeInput.value += ch;
        suNome(true);
        await aspetta(0.13);
      }
      daScrivere = "";
      if (scriveChi !== "tu") {
        scriveChi = "lumii";
        testoAiuto("Ecco il tuo nome, scritto in luce da Lumii\u00a0✦");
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
  // la penna cambia misura in un quarto di secondo (stile.css): misurata a meta' strada sbaglierebbe di poco, quindi a
  // misura ferma si ricontrolla (al secondo giro non cambia piu' niente)
  salutoEl.addEventListener("transitionend", (e) => {
    if (e.target === salutoEl && e.propertyName === "font-size" && stato.scena === "lettera") adattaSaluto();
  });

  // sullo schermo basso (iPhone SE, la finestra di WhatsApp) la lettera si stringe un poco (--s in stile.css), finche'
  // la firma di Babbo sta 12 px sopra «Ci sarò», l'abbraccio e «Torna all'albero». Si misura, perche' la penna cambia
  // da un telefono all'altro. Fino ai tre quarti; se non basta (320x480, o la lettera vera con giorno, luogo e la riga
  // di chi tiene la risposta su uno schermo piccolo) i bottoni si fanno compatti (.compatta in stile.css) e la lettera
  // riparte da intera, fino a due terzi
  function adattaLettera() {
    const corpo = $(".corpo"), firma = $(".firma-babbo");
    const sotto = [...carta.querySelectorAll(".risposta, .abbraccio, .torna")].filter((el) => !el.hidden && el.offsetParent);
    carta.style.setProperty("--s", "1");
    carta.classList.remove("compatta");
    if (!sotto.length) return;
    const tetto = () => Math.min(...sotto.map((el) => el.offsetTop)) - 12;
    const fondo = () => corpo.offsetTop + firma.offsetTop + firma.offsetHeight;
    const stringi = (minimo) => {
      let s = 1;
      carta.style.setProperty("--s", "1");
      while (fondo() > tetto() && s > minimo) {
        s = Math.round((s - 0.02) * 100) / 100;
        carta.style.setProperty("--s", String(s));
      }
    };
    stringi(0.75);
    if (fondo() <= tetto()) return;
    carta.classList.add("compatta");
    stringi(0.67);
  }

  // il nome: lettere, spazi, apostrofi e trattini; la prima di ogni parola maiuscola. Al massimo 22 caratteri (quanti
  // ne prende la riga): un nome piu' lungo, dal link, perde le parole in fondo, mai un pezzo di parola
  // («Maria Francesca D'Annunzio» -> «Maria Francesca»)
  const MAX_NOME = 22;
  function pulisci(v) {
    let s = (v || "").normalize("NFC").replace(/[^\p{L}\s'’\-.]/gu, "").replace(/\s+/g, " ").replace(/^\s+/, "");
    s = s.replace(/'/g, "’");
    if (s.length > MAX_NOME) {
      let corto = "";
      for (const p of s.trim().split(" ")) {
        if ((corto ? corto.length + 1 : 0) + p.length > MAX_NOME) break;
        corto = corto ? `${corto} ${p}` : p;
      }
      s = corto || s.slice(0, MAX_NOME);
    }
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
  nomeInput.addEventListener("input", () => {
    if (scriveChi !== "tu") {
      scriveChi = "tu";
      testoAiuto(AIUTO);
    }
    suNome(true);
  });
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
  // il timbro «Ci sarò» sta sul lato destro della lettera, dove non copre parole: al posto di sempre (in basso, verso la
  // firma) se li' e' libero, altrimenti nel posto libero piu' vicino (sull'iPhone piccolo copriva «& Lumii» e la fine
  // di «…ci pensa Lumii.»). Si misura riga per riga, perche' penna e misura della lettera cambiano col telefono
  function posaTimbro() {
    const tb = $(".timbro");
    tb.style.top = "";
    tb.style.bottom = "";
    const lato = tb.offsetWidth;
    if (!lato) return;
    const rc = rett(carta);
    const x0 = rc.left + tb.offsetLeft;
    const solito = tb.offsetTop;
    const righe = [];
    for (const el of carta.querySelectorAll(".carta-testa > *, .saluto, .corpo > *")) {
      const r = document.createRange();
      r.selectNodeContents(el);
      for (const q of r.getClientRects()) if (q.width > 1 && q.height > 1) righe.push(q);
    }
    // fra la testata e il fondo della lettera, sopra «Torna all'albero» quando c'e'
    const testa = $(".carta-testa");
    const da = testa.offsetTop + testa.offsetHeight + 4;
    let a = carta.clientHeight - lato - 8;
    const torna = $("#torna");
    if (!torna.hidden && torna.offsetParent) a = Math.min(a, torna.offsetTop - lato - 4);
    // il disegno e' un cerchio: conta il quadrato poco dentro il riquadro
    const copre = (top) => {
      const l = x0 + lato * 0.12, r = x0 + lato * 0.88, t = rc.top + top + lato * 0.12, b = rc.top + top + lato * 0.88;
      let area = 0;
      for (const q of righe) {
        const x = Math.min(r, q.right) - Math.max(l, q.left), y = Math.min(b, q.bottom) - Math.max(t, q.top);
        if (x > 0 && y > 0) area += x * y;
      }
      return area;
    };
    const posti = [];
    for (let top = Math.round(da); top <= a; top += 2) posti.push({ top, area: copre(top) });
    if (!posti.length) return;
    const minima = Math.min(...posti.map((p) => p.area));
    const meglio = posti.filter((p) => p.area <= minima + 4).sort((p, q) => Math.abs(p.top - solito) - Math.abs(q.top - solito))[0];
    if (Math.abs(meglio.top - solito) > 1) {
      tb.style.top = `${meglio.top}px`;
      tb.style.bottom = "auto";
    }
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
  // posa false: Lumii cambia solo posto (dopo il telefono girato), e continua quello che stava facendo
  function vaiAllAngolo(posa) {
    const p = postoAngolo();
    altezzaLumii(p.h);
    if (posa !== false) lumii.metti(posa || "saluta");
    lumii.vai(p.x, p.y);
  }

  async function firmaLettera() {
    if (stato.fase !== "nome" || firmaBtn.disabled) return;
    // «Firma» toccato mentre Lumii scrive ancora il nome del link: il nome si completa subito (il lampo che segue lo fa
    // brillare tutto), mai una lettera firmata con mezzo nome
    if (daScrivere && scriveChi !== "tu" && nomeInput.value !== daScrivere) {
      nomeInput.value = daScrivere;
      suNome(false);
    }
    daScrivere = "";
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
    preparaRisposta();
    carta.classList.add("chiede");
    setTimeout(() => {
      if (stato.fase === "chiede") vaiAllAngolo("saluta");
    }, 900);
  }

  // ── «CI SARO'»: si tiene premuto e Lumii carica la slitta ──────────────────────────────────────────────────────────
  let caricaV = 0;
  let premuto = false;
  let autoCarica = false;
  let daRifare = false; // l'invito arrivato dal registro mentre si teneva premuto: la domanda si rifa' dopo
  const DURATA_CARICA = 1.15;
  const SOTTO = "Tieni premuto: Lumii carica la slitta";
  function caricaGiro(dt) {
    if (stato.fase !== "chiede") return;
    const testo = cisaro.querySelector(".testo");
    if (giaAcceso) {
      // chi aveva gia' detto si': il bottone e' gia' carico, basta un tocco per tornare alla sua luce
      cisaro.style.setProperty("--carica", "1");
      cisaro.classList.add("carica");
      testo.textContent = "Ci sarò ✦";
      return;
    }
    if (premuto || autoCarica) caricaV = Math.min(1, caricaV + dt / DURATA_CARICA);
    else caricaV = Math.max(0, caricaV - dt * 2.5);
    cisaro.style.setProperty("--carica", caricaV.toFixed(3));
    cisaro.classList.toggle("carica", caricaV > 0.5);
    testo.textContent = caricaV > 0 && caricaV < 1 ? `Carico la slitta ${Math.round(caricaV * 100)}%` : "Ci sarò";
    const r = rett(cisaro);
    if (caricaV > 0 && caricaV < 1) {
      const x = r.left + r.width * caricaV;
      luci.scintille(x, r.top + r.height / 2, 3, { vel: [30, 140], vita: [0.3, 0.6], dim: [5, 11], g: -20 });
      if (premuto || autoCarica) lumii.vaiConIlDito(Math.max(r.left + 20, x), r.top + r.height * 0.55);
    }
    if (caricaV >= 1 && (premuto || autoCarica)) {
      premuto = autoCarica = false;
      vibra([18, 60, 28]);
      rispondoSi();
    }
  }
  ognuno.add(caricaGiro);
  cisaro.addEventListener("pointerdown", (e) => {
    if (stato.fase !== "chiede" || giaAcceso) return; // la luce gia' accesa si riapre col tocco («click»)
    e.preventDefault();
    if (cisaro.setPointerCapture) {
      try {
        cisaro.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
    premuto = true;
    vibra(8);
    altezzaLumii(ALTEZZA.scrive());
    lumii.metti("scrive");
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
    cisaro.addEventListener(ev, () => {
      if (!premuto) return;
      premuto = false;
      if (daRifare && stato.fase === "chiede") return preparaRisposta(); // l'invito e' arrivato mentre teneva premuto
      if (caricaV < 1 && stato.fase === "chiede") {
        // corto: sul telefono deve stare su una riga, come l'altro, o il blocco cresce e copre la firma di Babbo
        $("#sottoCarica").textContent = "Quasi! Tieni premuto fino al 100%";
        vaiAllAngolo("saluta");
      }
    });
  }
  cisaro.addEventListener("click", () => {
    if (stato.fase === "chiede" && giaAcceso) confermo();
  });
  cisaro.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && stato.fase === "chiede") {
      e.preventDefault();
      if (giaAcceso) confermo();
      else autoCarica = true;
    }
  });
  cisaro.addEventListener("contextmenu", (e) => e.preventDefault());

  // «Ci sarò» caricato. Nella lettera vera la risposta va al registro PRIMA del timbro: il timbro arriva solo se il
  // registro l'ha presa; se no si torna alla domanda e la pagina dice perche'
  async function rispondoSi() {
    daRifare = false;
    if (registro.modo === "prova") return confermo();
    stato.fase = "invia";
    cisaro.querySelector(".testo").textContent = "Invio la risposta…";
    const esito = await rispondi("si");
    if (esito === "ok") return confermo();
    stato.fase = "chiede";
    if (esito === "riprova") {
      // la risposta non e' partita: si resta alla domanda com'era (anche chi aveva detto «lontano» e ci ha ripensato
      // non torna all'abbraccio), col bottone da ricaricare
      caricaV = 0;
      premuto = autoCarica = false;
      $("#sottoCarica").textContent = "Riprova: tieni premuto di nuovo";
    } else preparaRisposta();
    vaiAllAngolo("saluta");
  }

  // una risposta al registro. «ok»; «chiuse» (le risposte si sono chiuse nel frattempo); «fuori» (il link non apre
  // piu' l'invito); «riprova» (la rete, o il registro affollato: la risposta non e' stata presa)
  async function rispondi(risposta) {
    if (!registro.codice) {
      senzaInvito();
      return "fuori";
    }
    const r = await chiama("risposta", { invito: registro.codice, risposta, trappola: "" });
    if (r.http === 200 && accogli(r.dati)) return "ok";
    if (r.http === 409) {
      registro.chiuse = true;
      nota("Grazie di cuore: le risposte per la festa si sono chiuse ✦", 6);
      return "chiuse";
    }
    if (r.http === 404) {
      respingi(r.codice);
      return "fuori";
    }
    nota(r.http === 429 || r.http === 503 ? "Tante risposte tutte insieme: riprova tra un attimo ✦" : "La connessione è lenta: riprova tra un attimo ✦", 5);
    return "riprova";
  }

  // la domanda come la sa il registro, quando la lettera ci arriva (o quando il registro risponde dopo): chi aveva
  // gia' detto si' trova la sua luce accesa (un tocco e torna all'albero), chi festeggia da lontano il suo abbraccio;
  // a risposte chiuse resta la risposta data, senza bottoni per cambiarla; senza un invito valido, niente bottoni
  function preparaRisposta() {
    daRifare = false;
    if (registro.modo === "prova") return;
    const fuori = registro.stato === "respinto" || registro.stato === "chiusa" || registro.stato === "assente";
    const d = registro.stato === "pronto" ? registro.dati : null;
    const aperte = !fuori && !registro.chiuse;
    giaAcceso = !fuori && !!d && d.risposta === "si";
    const lontano = !fuori && !!d && d.risposta === "lontano";
    caricaV = 0;
    premuto = autoCarica = false;
    cisaro.hidden = !aperte && !giaAcceso;
    $("#lontano").hidden = !aperte;
    $("#ripensa").hidden = !aperte;
    $("#chiRaccoglie").hidden = !aperte; // chi tiene la risposta e fino a quando: la dice la lettera che la manda
    cisaro.setAttribute("aria-label", giaAcceso ? "Ci sarò: la tua luce è già accesa, tocca per rivederla" : "Ci sarò: tieni premuto per confermare");
    $("#sottoCarica").textContent = fuori ? perche()[0] : giaAcceso ? "Tocca: la tua luce è già accesa" : aperte ? SOTTO : "Le risposte sono chiuse";
    if (lontano !== carta.classList.contains("lontano")) {
      carta.classList.toggle("lontano", lontano);
      musica.volume(lontano ? 0.55 : 1);
    }
    if (fuori) nota(perche()[1], 6);
    adattaLettera();
  }

  $("#lontano").addEventListener("click", async () => {
    if (stato.fase !== "chiede") return;
    if (registro.modo !== "prova") {
      // la lettera vera: prima il registro, poi l'abbraccio
      const b = $("#lontano");
      stato.fase = "invia";
      b.textContent = "Invio la risposta…";
      const esito = await rispondi("lontano");
      b.textContent = "Festeggio da lontano";
      stato.fase = "chiede";
      if (esito !== "ok") return preparaRisposta();
    }
    giaAcceso = false;
    caricaV = 0;
    carta.classList.add("lontano");
    musica.volume(0.55);
    lumii.metti("occhiolino");
    salva({ nome: stato.nome, risposta: "lontano" });
  });
  $("#ripensa").addEventListener("click", () => {
    carta.classList.remove("lontano");
    musica.volume(1);
    $("#sottoCarica").textContent = SOTTO;
  });

  async function confermo() {
    stato.fase = "confermato";
    cisaro.querySelector(".testo").textContent = "Ci sarò\u00a0✦";
    salva({ nome: stato.nome, risposta: "si" });
    const attesa = musica.salta(64);
    await aspetta(Math.max(0, attesa - 0.05));
    // IL TIMBRO, sul colpo finale
    await alBattito(64);
    posaTimbro();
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
    $("#suono").classList.remove("su-carta"); // la carta se ne va: il tasto della musica torna del velluto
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
    babbo.style.height = ""; // la misura di stile.css, anche se la copertina l'aveva rimpicciolito
    babbo.style.right = "auto";
    babbo.style.left = `${Math.min(b.x, schedaSx) - (babbo.offsetWidth || 340) - 28}px`;
    babbo.style.bottom = "4vh";
    babbo.classList.add("dentro", "saluta");
  }

  async function alberoDellaFesta() {
    mostra("albero");
    // la lettera vera: i numeri del registro (gli altri che hanno detto si', e il numero della propria luce, che resta
    // suo anche dopo un ripensamento); la prova: i numeri d'esempio
    const d = registro.modo === "vera" && registro.dati ? registro.dati : null;
    const posti = d ? Math.max(1, d.albero.posti) : FESTA.posti;
    const altri = d ? entro(d.albero.confermati - 1, 0, posti - 1) : FESTA.confermati;
    const a = luci.creaAlbero({ posti, accesi: altri, box: boxAlbero });
    a.stato = "compone";
    a.t = 0;
    $("#numLuce").textContent = String(d && d.luce ? d.luce : altri + 1);
    const b = boxAlbero();
    babboAllAlbero();
    // la saetta di chi ha appena detto si' arriva dal basso a sinistra (continua il volo in alto a destra), dopo un
    // attimo (l'eta' negativa: intanto l'albero si compone). Il suo posto e' subito dopo le luci degli altri, o prima
    // se il suo numero e' piu' basso: chi ha risposto prima sta piu' in basso
    await new Promise((ok) => {
      a.mio = {
        da: { x: -30, y: innerHeight + 30 },
        eta: -1.6,
        durata: 1.25,
        indice: d && d.luce ? Math.min(d.luce - 1, altri, a.slot.length - 1) : undefined,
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
    seguiAlbero();
  }

  // ── l'albero che si aggiorna da solo (la lettera vera): finche' lo si guarda, per un quarto d'ora, ogni 45 secondi
  // circa, piu' piano se il registro e' affollato. Le luci nuove si accendono con le loro scintille, e gli invitati
  // nuovi allungano i rami (l'albero si ridisegna e il nome torna accanto alla sua luce)
  const QUARTO_D_ORA = 15 * 60 * 1000;
  let seguiFino = 0, seguiTimer = 0, seguiPausa = 45, ultimaLettura = 0;
  function seguiAlbero() {
    if (registro.modo !== "vera" || seguiFino) return;
    seguiFino = Date.now() + QUARTO_D_ORA;
    ultimaLettura = Date.now();
    prossimaLettura(false);
  }
  function prossimaLettura(subito) {
    clearTimeout(seguiTimer);
    if (!seguiFino || Date.now() > seguiFino || registro.stato !== "pronto") return;
    seguiTimer = setTimeout(rileggi, subito ? 0 : seguiPausa * 1000 * (0.8 + Math.random() * 0.4));
  }
  async function rileggi() {
    // si rilegge solo l'albero che si vede: a pagina nascosta, o con la lettera rivista, si aspetta il giro dopo
    if (document.hidden || stato.scena !== "albero") return prossimaLettura(false);
    ultimaLettura = Date.now();
    const r = await chiama("invito", { invito: registro.codice });
    if (r.http === 200 && accogli(r.dati)) {
      seguiPausa = 45;
      aggiornaAlbero();
    } else if (r.http === 404) {
      return respingi(r.codice); // l'albero resta com'e': il link non apre piu' l'invito, o la porta e' spenta
    } else {
      seguiPausa = Math.min(300, seguiPausa * 2);
    }
    prossimaLettura(false);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && stato.scena === "albero" && Date.now() - ultimaLettura > 30000) prossimaLettura(true);
  });
  function aggiornaAlbero() {
    const a = luci && luci.albero, d = registro.dati;
    if (!a || !d) return;
    const posti = Math.max(1, d.albero.posti);
    const altri = entro(d.albero.confermati - (d.risposta === "si" ? 1 : 0), 0, posti - 1);
    if (posti !== a.posti) {
      a.posti = posti;
      a.rifai();
      posaEtichetta();
    }
    const prima = a.accesi;
    a.accesi = altri;
    if (a.stato === "spento") return; // la lettera rivista: le luci nuove si vedono al ritorno
    for (let k = prima; k < Math.min(altri, prima + 12); k++) {
      const p = a.posto(k);
      if (!p) continue;
      setTimeout(() => {
        luci.scintille(p.x, p.y, 16, { vel: [40, 220], dim: [5, 12] });
        luci.onda(p.x, p.y, 70);
      }, (k - prima) * 160);
    }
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
  let etichettaEl = null;
  function etichetta(x, y) {
    const e = document.createElement("span");
    e.className = "etichetta";
    const n = document.createElement("span");
    n.className = "etichetta-nome";
    n.textContent = stato.nome || "Tu";
    e.appendChild(n);
    document.body.appendChild(e); // fuori dal palco: deve stare sopra le luci accese, che lo coprirebbero
    etichettaEl = e;
    mettiEtichetta(x, y);
  }
  function mettiEtichetta(x, y) {
    const e = etichettaEl;
    Object.assign(e.style, { left: `${x + 18}px`, top: `${y}px` });
    const r = rett(e);
    if (r.right > innerWidth - 8) e.style.left = `${Math.max(8, x - 18 - r.width)}px`;
  }
  // dopo il telefono girato l'albero si rifa' con le misure nuove (luci.misura): il nome torna accanto alla sua luce
  function posaEtichetta() {
    const a = luci.albero;
    const p = etichettaEl && a && a.mio && a.slot[a.mio.indice];
    if (p) mettiEtichetta(p.x, p.y);
  }

  // (le etichette si nascondono con visibility: l'animazione di comparsa terrebbe ferma l'opacita')
  $("#rivedi").addEventListener("click", () => {
    $("#nota").classList.remove("su"); // un avviso rimasto non copre «Torna all'albero»
    for (const e of document.querySelectorAll(".etichetta")) e.style.visibility = "hidden";
    carta.style.visibility = "visible";
    carta.classList.add("rivista");
    $("#torna").hidden = false;
    adattaLettera();
    posaTimbro();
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
    if (Date.now() - ultimaLettura > 30000) prossimaLettura(true); // l'albero si rilegge al ritorno
  });

  // il calendario: un evento coi dati della festa (RFC 5545: virgole, punti e virgola e «\» si scrivono col «\»
  // davanti, le righe oltre i 75 byte vanno a capo con uno spazio). Lo stesso UID per tutti: aggiunto due volte, lo
  // stesso evento si aggiorna invece di raddoppiare
  const icsTesto = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  function piegaIcs(riga) {
    const pezzi = [];
    let pezzo = "", byte = 0;
    for (const ch of riga) {
      const c = ch.codePointAt(0);
      const b = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
      if (byte + b > (pezzi.length ? 74 : 75)) {
        pezzi.push(pezzo);
        pezzo = "";
        byte = 0;
      }
      pezzo += ch;
      byte += b;
    }
    pezzi.push(pezzo);
    return pezzi.join("\r\n ");
  }
  $("#calendario").addEventListener("click", () => {
    if (!FESTA.inizio) return nota("Il calendario si attiva con la data della festa\u00a0✦");
    const utc = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const inizio = new Date(FESTA.inizio);
    const fine = FESTA.fine && new Date(FESTA.fine) > inizio ? new Date(FESTA.fine) : inizio;
    const titolo = `${FESTA.titolo || "Christmas Party 2026"} · Nuova Corrente`;
    // su Android il file .ics finisce nei download e Google Calendar non lo apre: si apre Google Calendar con l'evento
    // gia' scritto (titolo, giorno e luogo della festa: niente di chi guarda), e si salva con un tocco
    if (/Android/i.test(navigator.userAgent)) {
      const q = new URLSearchParams({ action: "TEMPLATE", text: titolo, dates: `${utc(inizio)}/${utc(fine)}`, ctz: "Europe/Rome" });
      if (FESTA.luogo) q.set("location", FESTA.luogo);
      window.open(`https://calendar.google.com/calendar/render?${q}`, "_blank", "noopener,noreferrer");
      return;
    }
    const righe = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Nuova Corrente//Christmas Party//IT",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:christmas-party-2026@nuovacorrente",
      `DTSTAMP:${utc(new Date())}`,
      `DTSTART:${utc(inizio)}`,
      `DTEND:${utc(fine)}`,
      `SUMMARY:${icsTesto(titolo)}`,
    ];
    if (FESTA.luogo) righe.push(`LOCATION:${icsTesto(FESTA.luogo)}`);
    righe.push("END:VEVENT", "END:VCALENDAR");
    const url = URL.createObjectURL(new Blob([righe.map(piegaIcs).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "christmas-party-2026.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  $("#mappa").addEventListener("click", (e) => {
    if (FESTA.mappa) return; // il link si apre da se'
    e.preventDefault();
    nota("La mappa si attiva con il luogo della festa\u00a0✦");
  });
  $("#suono").addEventListener("click", (e) => e.currentTarget.classList.toggle("muto", musica.alterna()));
  $("#ricomincia").hidden = !PARAMETRI.has("prova"); // solo per le prove: sul telefono coprirebbe il logo della lettera
  $("#ricomincia").addEventListener("click", () => location.reload());

  // per le prove (strumenti/prova-*.mjs): lo stato della regia e quello del registro, mai il codice del link
  window.__invito = {
    stato,
    musica,
    FESTA,
    get lumii() { return lumii; },
    get luci() { return luci; },
    get registro() { return { modo: registro.modo, stato: registro.stato, chiuse: registro.chiuse, dati: registro.dati, giaAcceso }; },
    rileggiAdesso: () => prossimaLettura(true), // l'albero si rilegge subito invece che fra 45 secondi
  };
  // il sigillo era gia' stato toccato mentre la pagina arrivava (lo script in testa a index.html ha tenuto il tocco e
  // sbloccato l'audio): la busta si apre adesso, senza chiedere un secondo tocco
  if (window.__toccoPresto) apriBusta();
})();
