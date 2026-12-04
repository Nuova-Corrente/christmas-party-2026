// La musica che segue chi apre l'invito. E' la colonna di «Accendiamo il Natale» (Sonilo, misurata: 151,73 battiti al
// minuto, il battito 0 all'inizio del file). Sulla sua griglia: 0-8 i campanelli, 8 il primo colpo, 24 il secondo,
// 32 il ritornello pieno, 64 il colpo finale e la coda fino a ~75,6.
// L'invito non ha una durata fissa (dipende da quanto ci mette chi scrive il nome), quindi la musica gira in tondo su un
// tratto e SALTA al colpo giusto sul battito successivo al gesto: i colpi cadono sempre a tempo.
// MAI in tondo per sempre: dopo `giri` giri il tratto si spegne piano. L'orologio dei battiti continua lo stesso, in
// silenzio, e al gesto successivo la musica riparte dal colpo.
// Script classico (niente moduli, niente fetch): la pagina deve partire anche aperta col doppio clic dal PC.
(function () {
  "use strict";
  const NC = (window.NC = window.NC || {});
  const BPM = 151.73;
  const BATTITO = 60 / BPM;
  NC.BATTITO = BATTITO;

  function caricaScript(src) {
    return new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = ok;
      s.onerror = () => ko(new Error("non trovo " + src));
      document.head.appendChild(s);
    });
  }

  function daBase64(b64) {
    const bin = atob(b64);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }

  // decodeAudioData anche nella vecchia forma a callback (Safari di qualche anno fa)
  function decodifica(ctx, ab) {
    return new Promise((ok, ko) => {
      try {
        const p = ctx.decodeAudioData(ab, ok, ko);
        if (p && typeof p.then === "function") p.then(ok, ko);
      } catch (e) {
        ko(e);
      }
    });
  }

  // dove attaccano i campanelli nel suono decodificato: la stessa regola di strumenti/prepara_musica.py
  function attacco(buf, soglia) {
    const x = buf.getChannelData(0);
    const n = Math.min(x.length, Math.round(buf.sampleRate * 3));
    let m = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.abs(x[i]);
      if (a > m) m = a;
    }
    const s = soglia * m;
    for (let i = 0; i < n; i++) if (Math.abs(x[i]) > s) return i / buf.sampleRate;
    return 0;
  }

  NC.creaMusica = function creaMusica(src, opzioni) {
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    // il sigillo toccato prima che la pagina fosse pronta: l'audio l'ha gia' sbloccato lo script in testa (index.html)
    try {
      ctx = window.__audioPresto || (AC ? new AC() : null);
    } catch (e) {
      ctx = null;
    }
    let buf = null;
    let master = null;
    let S = 0; // di quanto il decodificatore MP3 ha spostato l'inizio del brano (secondi)
    let voce = null; // la voce che suona: { audio, src, gain, paz, T, o, ciclo, volume, finita }
    let riserva = null; // l'orologio senza audio, sul tempo della pagina: { audio:false, T, o, ciclo }
    let muto = !!(opzioni && opzioni.muto);

    const pronta = (async () => {
      if (!ctx) return;
      master = ctx.createGain();
      master.gain.value = muto ? 0 : 1;
      master.connect(ctx.destination);
      try {
        if (!(NC.MUSICA && NC.MUSICA.dati)) await caricaScript(src);
        const M = NC.MUSICA;
        buf = await decodifica(ctx, daBase64(M.dati));
        S = Math.max(0, Math.min(0.25, attacco(buf, M.soglia || 0.1) - (M.inizio || 0)));
      } catch (e) {
        buf = null;
        console.warn("Invito: la musica non e' disponibile, l'invito va avanti in silenzio.", e);
      }
    })();

    // va chiamata DENTRO il primo tocco (le regole dei browser sull'audio)
    function sblocca() {
      try {
        if (navigator.audioSession) navigator.audioSession.type = "playback"; // iPhone col silenzioso: suona lo stesso
      } catch (e) {}
      if (ctx && ctx.state !== "running" && ctx.state !== "closed") {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
    }

    const conAudio = () => !!(ctx && buf && master && ctx.state === "running");
    const oraPagina = () => performance.now() / 1000;
    const adesso = (v) => (v.audio ? ctx.currentTime : oraPagina());

    // la posizione nel BRANO (secondi) della voce v al tempo t del suo orologio
    function posizione(v, t) {
      if (!v) return 0;
      let p = v.o + (t - v.T);
      if (v.ciclo) {
        const a = v.ciclo[0], b = v.ciclo[1];
        if (p >= b) p = a + ((p - a) % (b - a));
      }
      return Math.max(0, p);
    }

    function battito() {
      const v = voce || riserva;
      if (!v) return -1;
      return posizione(v, adesso(v)) / BATTITO;
    }

    // la voce vecchia si spegne in `sfuma` secondi
    function lascia(v, t, sfuma) {
      if (!v || !v.audio) return;
      try {
        v.gain.gain.cancelScheduledValues(t);
        v.gain.gain.setValueAtTime(v.volume, t);
        v.gain.gain.linearRampToValueAtTime(0, t + sfuma);
        v.src.stop(t + sfuma + 0.05);
      } catch (e) {}
    }

    // suona dal battito `da` fra `tra` secondi; `ciclo` = [battito a, battito b) da ripetere, al massimo `giri` volte
    function suona(da, opz) {
      opz = opz || {};
      const ciclo = opz.ciclo || null;
      const volume = opz.volume == null ? 1 : opz.volume;
      const sfuma = opz.sfuma == null ? 0.03 : opz.sfuma;
      const giri = opz.giri || 0;
      const sfumaFine = opz.sfumaFine == null ? 4 : opz.sfumaFine;
      const tra = opz.tra == null ? 0.02 : opz.tra;
      const o = da * BATTITO;
      const c = ciclo ? [ciclo[0] * BATTITO, ciclo[1] * BATTITO] : null;
      if (!conAudio()) {
        if (voce && ctx) lascia(voce, ctx.currentTime, sfuma);
        voce = null;
        riserva = { audio: false, T: oraPagina() + tra, o, ciclo: c };
        return tra;
      }
      const t = ctx.currentTime + tra;
      if (voce) lascia(voce, t, sfuma);
      riserva = null;
      const sorgente = ctx.createBufferSource();
      sorgente.buffer = buf;
      if (c) {
        sorgente.loop = true;
        sorgente.loopStart = c[0] + S;
        sorgente.loopEnd = c[1] + S;
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume, t + sfuma);
      const paz = ctx.createGain(); // la pazienza: si spegne piano dopo `giri` giri
      paz.gain.value = 1;
      sorgente.connect(gain);
      gain.connect(paz);
      paz.connect(master);
      sorgente.start(t, o + S);
      const v = { audio: true, src: sorgente, gain, paz, T: t, o, ciclo: c, volume, finita: false };
      if (c && giri > 0) {
        const tFine = t + Math.max(0, c[1] - o) + (giri - 1) * (c[1] - c[0]);
        paz.gain.setValueAtTime(1, tFine);
        paz.gain.setTargetAtTime(0, tFine, sfumaFine / 4);
        try {
          sorgente.stop(tFine + sfumaFine + 0.3);
        } catch (e) {}
      }
      sorgente.onended = () => {
        v.finita = true;
      };
      voce = v;
      return tra;
    }

    // salta al battito `a` sul prossimo battito intero (o multiplo di `passo`): ritorna fra quanti secondi
    function salta(a, opz) {
      opz = opz || {};
      const passo = opz.passo || 1;
      const b = battito();
      const prossimo = Math.ceil((b + 0.12) / passo) * passo; // almeno un ottavo di battito di margine
      const attesa = b < 0 ? 0.04 : Math.max(0.04, (prossimo - b) * BATTITO);
      suona(a, Object.assign({}, opz, { tra: attesa }));
      return attesa;
    }

    function volume(v, durata) {
      if (!voce || !voce.audio) return;
      const t = ctx.currentTime;
      const g = voce.gain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(v, t + (durata == null ? 0.6 : durata));
      voce.volume = v;
    }

    // se l'orologio dell'audio si e' fermato (un browser che non fa partire l'audio), si va avanti col tempo della pagina
    function ripiega() {
      if (!voce || !voce.audio) return;
      const p = posizione(voce, ctx.currentTime);
      const c = voce.ciclo;
      lascia(voce, ctx.currentTime, 0.05);
      voce = null;
      riserva = { audio: false, T: oraPagina(), o: p, ciclo: c };
      console.warn("Invito: l'audio non avanza, la regia va avanti col tempo della pagina.");
    }

    const finita = () => !!(voce && voce.finita);

    function alterna() {
      muto = !muto;
      if (master) master.gain.setTargetAtTime(muto ? 0 : 1, ctx.currentTime, 0.05);
      return muto;
    }

    // un campanellino per ogni lettera scritta (pentatonica sopra la tonalita' del brano, molto bassa nel mix)
    const NOTE = [0, 2, 4, 7, 9, 12, 14, 16];
    let nota = 0;
    function campanello() {
      if (!conAudio() || muto) return;
      const t = ctx.currentTime;
      const f = 880 * Math.pow(2, NOTE[nota++ % NOTE.length] / 12);
      for (const [k, a] of [[1, 0.06], [2.01, 0.025], [3.98, 0.012]]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = f * k;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(a, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        o.connect(g);
        g.connect(master);
        o.start(t);
        o.stop(t + 1);
      }
    }

    // con la pagina nascosta la musica (e la regia, che segue la musica) si ferma; torna quando la pagina torna
    document.addEventListener("visibilitychange", () => {
      if (!ctx || !voce) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
    });

    return {
      pronta, sblocca, suona, salta, battito, volume, ripiega, finita, alterna, campanello,
      get audio() { return conAudio(); },
      get muto() { return muto; },
      get sfasamento() { return S; },
      get stato() { return ctx ? ctx.state : "assente"; },
    };
  };
})();
