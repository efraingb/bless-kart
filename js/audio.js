/**
 * @fileoverview BLESS KART — Sintetizador de Audio Procedural Web Audio API (window.CK.Audio)
 * @module CK.Audio
 *
 * 100% Web Audio API procedural sin archivos de audio externos (compatible con `file://` y GitHub Pages).
 * Orden de carga en index.html: #3.
 * Requiere: CK.Storage (opcional, para estado mute).
 * Consumido por: Game, Player, Items, HUD y Story.
 *
 * Arquitectura de señal:
 *   - Bus maestro con `DynamicsCompressorNode` (anti-saturación) -> `masterGain`.
 *   - Bus espacial estéreo (delays cruzados 180ms/260ms + lowpass 1850Hz) para eco celestial.
 *   - Motor procedural de 5 capas: fundamental sawtooth, sub-grave, armónico +5c, turbina y
 *     viento aerodinámico continuo (`motorWindSrc` filtrado por velocidad, Overdrive y Rebufo).
 *   - BGM adaptativa ("Paz en Sión" en menú; "Carrera de Fe" en carrera con ritmo acelerado en última vuelta).
 *   - SFX dedicados: disparo Honda (`sfxDisparoHonda`), radar (`sfxLockOn`), confirmación por racha
 *     (`sfxImpactoAcierto`), escudo roto (`sfxEscudoRoto`), rebase Doppler (`sfxRebase`), Shofar, choques y fuegos artificiales.
 *
 * Invariante: toda llamada a Web Audio se protege con `try/catch` y desbloquea contexto en interacción de usuario.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var ctx = null;
  var masterCompressor = null;
  var masterGain = null;
  var sfxGain = null;
  var musicGain = null;
  var spatialGain = null;
  var spatialDelayL = null;
  var spatialDelayR = null;
  var spatialFilter = null;
  var spatialFeedback = null;

  var noiseBuffer = null;

  var motorOsc = null;
  var motorSubOsc = null;
  var motorHarmOsc = null;
  var motorTurbineOsc = null;
  var motorFiltro = null;
  var motorGain = null;
  var motorTurbineGain = null;
  var motorWindSrc = null;
  var motorWindFilter = null;
  var motorWindGain = null;

  var inicializado = false;
  var silenciado = false;
  var motorActivo = false;
  var motorVelPrev = 0;
  var motorCruceroNivel = 0;
  var volMusicaNorm = 1.0;
  var volSfxNorm = 1.0;

  // Secuenciador Musical Procedural (BGM) + Ambiente por Bioma + Gancho Emisora de Radio IA
  var musicaTemaActual = 'NINGUNA';
  var musicaBiomaActual = 'HEROICA';
  var musicaPistaTemaRaw = 'CIUDAD';
  var musicaIntervalId = null;
  var musicaPaso = 0;
  var musicaProximoTiempo = 0;
  var musicaPausada = false;
  var musicaRitmoFinal = false;
  var musicaDuckFactor = 1.0;
  var radioExternaActiva = false;
  var radioMediaSource = null;
  var radioTituloActual = '';

  // Capa ambiental procedural sutil por bioma (río/cascada, brisa campestre, viento estelar)
  var ambienteSrc = null;
  var ambienteFiltro = null;
  var ambienteGain = null;

  var TITULOS_MUSICA = {
    MENU: '🎹 Paz en Sión (Sintetizador)',
    HEROICA: '🎹 Carrera de Fe · Calles de Oro',
    CIELOS: '✈️ Vuelo sobre las Nubes · Cielos',
    SERENA: '🌊 Brisa de Agua Viva · Serena',
    ALBA: '💠 Ecos de Cristales del Alba',
    FINCA: '🌻 Mañana en la Finca del Amor'
  };

  // Frecuencias de notas musicales estándar (Hz)
  var NOTAS = {
    C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, Bb5: 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, F6: 1396.91, G6: 1567.98, A6: 1760.00
  };

  function crearBufferRuido() {
    if (!ctx) return;
    try {
      var bufferSize = ctx.sampleRate * 2.0;
      noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      var output = noiseBuffer.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < bufferSize; i++) {
        var white = Math.random() * 2 - 1;
        // Mezcla de ruido rosa y blanco para mayor calidez acústica
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        var pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
        output[i] = (pink * 0.7 + white * 0.3);
      }
    } catch (e) {
      noiseBuffer = null;
    }
  }

  function asegurarContexto() {
    if (!inicializado) return false;
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        ctx = new AudioCtx();

        // 1. Compresor de Dinámica Maestro (Master Limiter anti-clipping)
        masterCompressor = ctx.createDynamicsCompressor();
        masterCompressor.threshold.setValueAtTime(-14, ctx.currentTime);
        masterCompressor.knee.setValueAtTime(24, ctx.currentTime);
        masterCompressor.ratio.setValueAtTime(10, ctx.currentTime);
        masterCompressor.attack.setValueAtTime(0.003, ctx.currentTime);
        masterCompressor.release.setValueAtTime(0.25, ctx.currentTime);
        masterCompressor.connect(ctx.destination);

        // 2. Control de Volumen General
        masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(silenciado ? 0.0001 : 0.36, ctx.currentTime);
        masterGain.connect(masterCompressor);

        // 3. Sub-Buses balanceados para SFX y Música (respetando el mezclador del usuario)
        if (window.CK.Storage && window.CK.Storage.perfil) {
          if (typeof window.CK.Storage.perfil.volMusica === 'number') {
            volMusicaNorm = Math.max(0, Math.min(1, window.CK.Storage.perfil.volMusica / 100));
          }
          if (typeof window.CK.Storage.perfil.volSfx === 'number') {
            volSfxNorm = Math.max(0, Math.min(1, window.CK.Storage.perfil.volSfx / 100));
          }
        }
        sfxGain = ctx.createGain();
        sfxGain.gain.setValueAtTime(Math.max(0.0001, 0.92 * volSfxNorm), ctx.currentTime);
        sfxGain.connect(masterGain);

        musicGain = ctx.createGain();
        musicGain.gain.setValueAtTime(Math.max(0.0001, 0.24 * volMusicaNorm), ctx.currentTime);
        musicGain.connect(masterGain);

        // 4. Bus Espacial Celestial (Stereo Cross-Delay + Lowpass para calidez de Catedral)
        spatialGain = ctx.createGain();
        spatialGain.gain.setValueAtTime(Math.max(0.0001, 0.22 * volSfxNorm), ctx.currentTime);

        spatialDelayL = ctx.createDelay();
        spatialDelayL.delayTime.setValueAtTime(0.18, ctx.currentTime);
        spatialDelayR = ctx.createDelay();
        spatialDelayR.delayTime.setValueAtTime(0.26, ctx.currentTime);

        spatialFilter = ctx.createBiquadFilter();
        spatialFilter.type = 'lowpass';
        spatialFilter.frequency.setValueAtTime(1850, ctx.currentTime);

        spatialFeedback = ctx.createGain();
        spatialFeedback.gain.setValueAtTime(0.24, ctx.currentTime);

        spatialGain.connect(spatialDelayL);
        spatialGain.connect(spatialDelayR);
        spatialDelayL.connect(spatialFilter);
        spatialDelayR.connect(spatialFilter);
        spatialFilter.connect(spatialFeedback);
        spatialFeedback.connect(spatialDelayL);
        spatialFilter.connect(masterGain);

        crearBufferRuido();
      } catch (e) {
        return false;
      }
    }
    if (ctx && ctx.state !== 'running') {
      try {
        ctx.resume();
      } catch (e2) {}
    }
    return !!ctx;
  }

  function tocarNota(frecuencia, inicioOffset, duracion, tipo, volumen, slideFreq, sendSpatial) {
    if (!asegurarContexto() || silenciado) return;
    try {
      var t0 = ctx.currentTime + (inicioOffset || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();

      osc.type = tipo || 'sine';
      osc.frequency.setValueAtTime(frecuencia, t0);
      if (slideFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideFreq), t0 + duracion);
      }

      var v = Math.max(0.0001, volumen || 0.25);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(v, t0 + Math.min(0.018, duracion * 0.18));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);

      osc.connect(gain);
      gain.connect(sfxGain || masterGain);

      if (sendSpatial && spatialGain) {
        gain.connect(spatialGain);
      }

      osc.start(t0);
      osc.stop(t0 + duracion + 0.03);
    } catch (e) {}
  }

  function tocarRuido(duracion, filtroTipo, frecInicio, frecFin, volumen, sendSpatial) {
    if (!asegurarContexto() || silenciado || !noiseBuffer) return;
    try {
      var t0 = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;

      var filter = ctx.createBiquadFilter();
      filter.type = filtroTipo || 'bandpass';
      filter.frequency.setValueAtTime(frecInicio || 600, t0);
      if (frecFin) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(20, frecFin), t0 + duracion);
      }

      var gain = ctx.createGain();
      var v = Math.max(0.0001, volumen || 0.20);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(v, t0 + Math.min(0.015, duracion * 0.15));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain || masterGain);

      if (sendSpatial && spatialGain) {
        gain.connect(spatialGain);
      }

      src.start(t0);
      src.stop(t0 + duracion + 0.05);
    } catch (e) {}
  }

  // Sintetizador de Notas Musicales para la Música de Fondo
  function tocarNotaMusica(frecuencia, t0, duracion, tipo, volumen, sendSpatial) {
    if (!ctx || silenciado || !musicGain) return;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = tipo || 'triangle';
      osc.frequency.setValueAtTime(frecuencia, t0);

      var v = Math.max(0.0001, volumen || 0.15);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(v, t0 + Math.min(0.025, duracion * 0.22));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);

      osc.connect(gain);
      gain.connect(musicGain);

      if (sendSpatial && spatialGain) {
        gain.connect(spatialGain);
      }

      osc.start(t0);
      osc.stop(t0 + duracion + 0.04);
    } catch (e) {}
  }

  // Percusión suave y acentos cristalinos para dar pulso propio a cada bioma
  function tocarPercusionMusica(tipo, t0, vol) {
    if (!ctx || silenciado || !musicGain) return;
    try {
      var v = Math.max(0.0001, vol || 0.08);
      if (tipo === 'kick') {
        var ko = ctx.createOscillator();
        var kg = ctx.createGain();
        ko.type = 'sine';
        ko.frequency.setValueAtTime(118, t0);
        ko.frequency.exponentialRampToValueAtTime(44, t0 + 0.105);
        kg.gain.setValueAtTime(v, t0);
        kg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.115);
        ko.connect(kg);
        kg.connect(musicGain);
        ko.start(t0);
        ko.stop(t0 + 0.13);
      } else if ((tipo === 'hat' || tipo === 'shaker') && noiseBuffer) {
        var ns = ctx.createBufferSource();
        ns.buffer = noiseBuffer;
        var flt = ctx.createBiquadFilter();
        flt.type = (tipo === 'hat') ? 'highpass' : 'bandpass';
        flt.frequency.setValueAtTime((tipo === 'hat') ? 6500 : 3400, t0);
        if (tipo === 'shaker') flt.Q.setValueAtTime(1.4, t0);
        var ng = ctx.createGain();
        var durN = (tipo === 'hat') ? 0.032 : 0.048;
        ng.gain.setValueAtTime(0.0001, t0);
        ng.gain.linearRampToValueAtTime(v, t0 + 0.006);
        ng.gain.exponentialRampToValueAtTime(0.0001, t0 + durN);
        ns.connect(flt);
        flt.connect(ng);
        ng.connect(musicGain);
        ns.start(t0, Math.random() * 1.2, durN + 0.02);
      } else if (tipo === 'pajaro') {
        var po = ctx.createOscillator();
        var pg = ctx.createGain();
        po.type = 'sine';
        var baseP = 2150 + Math.random() * 480;
        po.frequency.setValueAtTime(baseP, t0);
        po.frequency.exponentialRampToValueAtTime(baseP * 1.24, t0 + 0.06);
        po.frequency.exponentialRampToValueAtTime(baseP * 0.94, t0 + 0.13);
        pg.gain.setValueAtTime(0.0001, t0);
        pg.gain.linearRampToValueAtTime(v, t0 + 0.015);
        pg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
        po.connect(pg);
        pg.connect(musicGain);
        if (spatialGain) pg.connect(spatialGain);
        po.start(t0);
        po.stop(t0 + 0.16);
      }
    } catch (e) {}
  }

  function iniciarAmbienteBioma(pistaTema) {
    detenerAmbienteBioma();
    if (!ctx || !noiseBuffer || !musicGain || silenciado) return;
    try {
      var cfgAmb = { tipo: 'lowpass', freq: 440, q: 0.7, vol: 0.018 };
      if (pistaTema === 'BOSQUE_RIO' || pistaTema === 'CASCADA_SUSI') {
        cfgAmb = { tipo: 'bandpass', freq: 680, q: 0.75, vol: 0.038 };
      } else if (pistaTema === 'FINCA_GRANJA' || pistaTema === 'SENDERO_ESTRELLA') {
        cfgAmb = { tipo: 'lowpass', freq: 520, q: 0.65, vol: 0.024 };
      } else if (pistaTema === 'PLANETA_SUSI' || pistaTema === 'CIELOS_COMBATE') {
        cfgAmb = { tipo: 'bandpass', freq: 920, q: 1.05, vol: 0.028 };
      } else if (pistaTema === 'CRISTALES_ALBA') {
        cfgAmb = { tipo: 'bandpass', freq: 1620, q: 2.2, vol: 0.020 };
      }

      ambienteSrc = ctx.createBufferSource();
      ambienteSrc.buffer = noiseBuffer;
      ambienteSrc.loop = true;

      ambienteFiltro = ctx.createBiquadFilter();
      ambienteFiltro.type = cfgAmb.tipo;
      ambienteFiltro.frequency.setValueAtTime(cfgAmb.freq, ctx.currentTime);
      ambienteFiltro.Q.setValueAtTime(cfgAmb.q, ctx.currentTime);

      ambienteGain = ctx.createGain();
      ambienteGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      ambienteGain.gain.linearRampToValueAtTime(cfgAmb.vol, ctx.currentTime + 0.55);

      ambienteSrc.connect(ambienteFiltro);
      ambienteFiltro.connect(ambienteGain);
      ambienteGain.connect(musicGain);
      ambienteSrc.start();
    } catch (e) {
      detenerAmbienteBioma();
    }
  }

  function detenerAmbienteBioma() {
    try {
      if (ambienteSrc) {
        ambienteSrc.stop();
        ambienteSrc.disconnect();
      }
    } catch (e) {}
    try {
      if (ambienteFiltro) ambienteFiltro.disconnect();
      if (ambienteGain) ambienteGain.disconnect();
    } catch (e2) {}
    ambienteSrc = null;
    ambienteFiltro = null;
    ambienteGain = null;
  }

  var Audio = {
    iniciarEnInteraccion: function () {
      var primeraVez = !inicializado;
      inicializado = true;
      if (window.CK.Storage && window.CK.Storage.perfil) {
        silenciado = !!window.CK.Storage.perfil.mute;
      }
      asegurarContexto();
      // Desbloqueo silencioso de 1 muestra para iOS Safari / WebKit
      if (ctx && (primeraVez || ctx.state !== 'running')) {
        try {
          var bufSil = ctx.createBuffer(1, 1, 22050);
          var srcSil = ctx.createBufferSource();
          srcSil.buffer = bufSil;
          srcSil.connect(ctx.destination);
          srcSil.start(0);
          if (ctx.state !== 'running' && ctx.resume) ctx.resume();
        } catch (eIos) {}
      }
      this.actualizarVolumenMaestro();
      if (musicaTemaActual === 'NINGUNA' || !musicaIntervalId) {
        this.iniciarMusica('MENU');
      }
    },

    asegurarActivoEnGesto: function () {
      if (!inicializado) {
        this.iniciarEnInteraccion();
        return;
      }
      if (ctx && ctx.state !== 'running') {
        try {
          if (ctx.resume) ctx.resume();
        } catch (eRes) {}
      }
    },

    setMute: function (mute) {
      silenciado = !!mute;
      if (window.CK.Storage) {
        window.CK.Storage.setMute(silenciado);
      }
      this.actualizarVolumenMaestro();
      return silenciado;
    },

    toggleMute: function () {
      return this.setMute(!silenciado);
    },

    isMuted: function () {
      return silenciado;
    },

    actualizarVolumenMaestro: function () {
      if (masterGain && ctx) {
        try {
          var target = silenciado ? 0.0001 : 0.36;
          masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.03);
        } catch (e) {}
      }
    },

    setVolumenMusica: function (pct) {
      var val = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
      volMusicaNorm = val / 100;
      if (window.CK.Storage && window.CK.Storage.setVolumenMusica) {
        window.CK.Storage.setVolumenMusica(val);
      }
      if (musicGain && ctx && !musicaPausada) {
        try {
          var targetM = (silenciado || volMusicaNorm <= 0) ? 0.0001 : (0.24 * volMusicaNorm);
          musicGain.gain.setTargetAtTime(targetM, ctx.currentTime, 0.04);
        } catch (e) {}
      }
      return val;
    },

    setVolumenSfx: function (pct) {
      var val = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
      volSfxNorm = val / 100;
      if (window.CK.Storage && window.CK.Storage.setVolumenSfx) {
        window.CK.Storage.setVolumenSfx(val);
      }
      if (ctx) {
        try {
          if (sfxGain) sfxGain.gain.setTargetAtTime(Math.max(0.0001, 0.92 * volSfxNorm), ctx.currentTime, 0.04);
          if (spatialGain) spatialGain.gain.setTargetAtTime(Math.max(0.0001, 0.22 * volSfxNorm), ctx.currentTime, 0.04);
        } catch (e) {}
      }
      return val;
    },

    // -------------------------------------------------------------
    // MOTOR CELESTIAL PROCEDURAL (Multicapa Armónica)
    // -------------------------------------------------------------
    iniciarMotor: function () {
      if (!asegurarContexto()) return;
      if (motorOsc) {
        motorActivo = true;
        return;
      }
      try {
        // Capa 1: Fundamental Kart/Carruaje (Sawtooth suavizada)
        motorOsc = ctx.createOscillator();
        motorOsc.type = 'sawtooth';
        motorOsc.frequency.setValueAtTime(46, ctx.currentTime);

        // Capa 2: Sub-grave cálido (Triangle a media frecuencia)
        motorSubOsc = ctx.createOscillator();
        motorSubOsc.type = 'triangle';
        motorSubOsc.frequency.setValueAtTime(23, ctx.currentTime);

        // Capa 3: Armónico sutil con ligero batimiento (detune +4 cents)
        motorHarmOsc = ctx.createOscillator();
        motorHarmOsc.type = 'triangle';
        motorHarmOsc.frequency.setValueAtTime(92, ctx.currentTime);
        motorHarmOsc.detune.setValueAtTime(4, ctx.currentTime);

        // Capa 4: Silbido cálido de turbina celestial (solo en boost/overdrive, sin fatiga aguda)
        motorTurbineOsc = ctx.createOscillator();
        motorTurbineOsc.type = 'sine';
        motorTurbineOsc.frequency.setValueAtTime(520, ctx.currentTime);

        // Filtro pasabajos cálido sin pico resonante fatigante
        motorFiltro = ctx.createBiquadFilter();
        motorFiltro.type = 'lowpass';
        motorFiltro.frequency.setValueAtTime(200, ctx.currentTime);
        motorFiltro.Q.setValueAtTime(0.72, ctx.currentTime);

        motorGain = ctx.createGain();
        motorGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        motorTurbineGain = ctx.createGain();
        motorTurbineGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        // Enrutamiento de audio del motor
        motorOsc.connect(motorFiltro);
        motorSubOsc.connect(motorFiltro);
        motorHarmOsc.connect(motorFiltro);
        motorFiltro.connect(motorGain);
        motorGain.connect(sfxGain || masterGain);

        motorTurbineOsc.connect(motorTurbineGain);
        motorTurbineGain.connect(sfxGain || masterGain);

        motorOsc.start();
        motorSubOsc.start();
        motorHarmOsc.start();
        motorTurbineOsc.start();

        // Capa 5: Brisa aerodinámica suave (frecuencia cálida para sesiones largas sin aturdir)
        if (!noiseBuffer) crearBufferRuido();
        if (noiseBuffer) {
          motorWindSrc = ctx.createBufferSource();
          motorWindSrc.buffer = noiseBuffer;
          motorWindSrc.loop = true;

          motorWindFilter = ctx.createBiquadFilter();
          motorWindFilter.type = 'bandpass';
          motorWindFilter.frequency.setValueAtTime(380, ctx.currentTime);
          motorWindFilter.Q.setValueAtTime(0.9, ctx.currentTime);

          motorWindGain = ctx.createGain();
          motorWindGain.gain.setValueAtTime(0.0001, ctx.currentTime);

          motorWindSrc.connect(motorWindFilter);
          motorWindFilter.connect(motorWindGain);
          motorWindGain.connect(sfxGain || masterGain);
          motorWindSrc.start();
        }

        motorVelPrev = 0;
        motorCruceroNivel = 0;
        motorActivo = true;
      } catch (e) {}
    },

    actualizarMotor: function (velocidadNorm, turboActivo, vientoExtra) {
      if (!motorActivo || !motorOsc || !ctx) return;
      try {
        var norm = Math.max(0, Math.min(1.8, velocidadNorm || 0));
        var extraV = Math.max(0, Math.min(1.0, vientoExtra || 0));

        // Atenuación dinámica anti-fatiga en velocidad crucero:
        // el motor ruge con claridad al acelerar o activar boost, y se vuelve un ronroneo cálido y discreto al mantener ritmo estable
        var deltaVel = norm - motorVelPrev;
        motorVelPrev = norm;
        var acelerandoFuerte = (deltaVel > 0.0035) || !!turboActivo;
        if (acelerandoFuerte) {
          motorCruceroNivel = Math.max(0, motorCruceroNivel - 0.06);
        } else if (norm > 0.45) {
          motorCruceroNivel = Math.min(1, motorCruceroNivel + 0.012);
        } else {
          motorCruceroNivel = Math.max(0, motorCruceroNivel - 0.03);
        }
        var factorCrucero = 1.0 - motorCruceroNivel * 0.44;

        // Tono más grave y redondo (evita zumbido agudo molesto en carreras largas)
        var baseFreq = 44 + norm * 88 + (turboActivo ? 30 : 0) + extraV * 10;
        var baseVol = 0.022 + Math.min(0.056, norm * 0.038) + (turboActivo ? 0.014 : 0);
        var targetGain = silenciado ? 0.0001 : (baseVol * factorCrucero);

        motorOsc.frequency.setTargetAtTime(baseFreq, ctx.currentTime, 0.055);
        motorSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, ctx.currentTime, 0.055);
        motorHarmOsc.frequency.setTargetAtTime(baseFreq * 2.0, ctx.currentTime, 0.055);

        // Filtro pasabajos cálido: cerrado en crucero (~460Hz) y brillante solo al empujar o en turbo
        var aperturaAccel = Math.max(0, Math.min(1, deltaVel * 55)) * 180;
        var cutoff = (165 + norm * 310 + aperturaAccel + (turboActivo ? 260 : 0) + extraV * 90) * (1.0 - motorCruceroNivel * 0.22);
        motorFiltro.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.065);
        motorGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.07);

        // Turbina celestial suave (rango cálido 460-860Hz, solo en boost u overdrive intenso — silenciosa en crucero)
        if (motorTurbineOsc && motorTurbineGain) {
          var turbineFreq = 460 + norm * 220 + (turboActivo ? 150 : 0) + extraV * 80;
          var turbineVol = silenciado
            ? 0.0001
            : (turboActivo ? 0.020 : (extraV > 0.35 ? (extraV - 0.35) * 0.014 : 0.0001));
          motorTurbineOsc.frequency.setTargetAtTime(turbineFreq, ctx.currentTime, 0.075);
          motorTurbineGain.gain.setTargetAtTime(turbineVol, ctx.currentTime, 0.075);
        }

        // Brisa aerodinámica cálida: perceptible en Overdrive, Rebufo o Turbo sin siseo constante
        if (motorWindFilter && motorWindGain) {
          var windIntensidad = Math.max(0, (norm - 0.92) * 0.55) + extraV * 0.45 + (turboActivo ? 0.42 : 0);
          var windVol = silenciado ? 0.0001 : Math.min(0.032, Math.max(0.0001, windIntensidad * 0.024));
          var windFreq = 340 + Math.min(1.4, windIntensidad) * 380;
          motorWindFilter.frequency.setTargetAtTime(windFreq, ctx.currentTime, 0.085);
          motorWindGain.gain.setTargetAtTime(windVol, ctx.currentTime, 0.085);
        }
      } catch (e) {}
    },

    detenerMotor: function () {
      motorActivo = false;
      if (motorGain && ctx) {
        try {
          motorGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
          if (motorTurbineGain) motorTurbineGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
          if (motorWindGain) motorWindGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
        } catch (e) {}
      }
    },

    // -------------------------------------------------------------
    // EFECTOS DE SONIDO (SFX ENRIQUECIDOS)
    // -------------------------------------------------------------
    sfxClickUI: function () {
      tocarNota(1318.51, 0, 0.035, 'sine', 0.16, 1760.0);
    },

    sfxCuenta: function (esYa) {
      if (esYa) {
        // Tono de salida GO triunfal y brillante
        tocarNota(523.25, 0, 0.14, 'triangle', 0.32, null, true);
        tocarNota(659.25, 0.04, 0.18, 'triangle', 0.32, null, true);
        tocarNota(1046.5, 0.08, 0.45, 'sine', 0.38, 1318.5, true);
        tocarRuido(0.28, 'bandpass', 1200, 2400, 0.16, true);
      } else {
        // Tono preparatorio 3, 2, 1 redondo y definido
        tocarNota(440.0, 0, 0.18, 'sine', 0.28);
        tocarNota(880.0, 0, 0.08, 'triangle', 0.12);
      }
    },

    sfxMoneda: function () {
      // Doble repique cristalino áureo con sobretono de campana celestial
      tocarNota(987.77, 0, 0.09, 'sine', 0.26, null, true);
      tocarNota(1318.51, 0.07, 0.24, 'sine', 0.28, null, true);
      tocarNota(1975.53, 0.08, 0.18, 'triangle', 0.14, null, true);
    },

    sfxDevocional: function () {
      // Arpegio de arpa celestial dulce y sereno para lectura espiritual
      var arpa = [293.66, 369.99, 440.0, 587.33, 739.99];
      for (var i = 0; i < arpa.length; i++) {
        tocarNota(arpa[i], i * 0.08, 0.45, 'sine', 0.22, null, true);
        tocarNota(arpa[i] * 2, i * 0.08 + 0.02, 0.35, 'triangle', 0.08, null, true);
      }
    },

    sfxBendicion: function () {
      // Fanfarria celestial de bendición y logro espiritual
      var acorde = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      for (var j = 0; j < acorde.length; j++) {
        tocarNota(acorde[j], j * 0.06, 0.40, 'triangle', 0.28, null, true);
        tocarNota(acorde[j] * 1.5, j * 0.06 + 0.03, 0.25, 'sine', 0.14, null, true);
      }
    },

    sfxEstrellaArbol: function () {
      // Destello cálido ascendente al sumar +1 Estrella al Árbol Comunitario
      var notas = [523.25, 659.25, 783.99, 1046.50, 1567.98];
      for (var i = 0; i < notas.length; i++) {
        tocarNota(notas[i], i * 0.065, 0.42, 'sine', 0.24, null, true);
        tocarNota(notas[i] * 2, i * 0.065 + 0.02, 0.28, 'triangle', 0.10, null, true);
      }
    },

    sfxGranFinalEstrella: function () {
      // Acorde solemne y cálido de campanas/arpa al encender la Gran Estrella de Belén
      var secuencia = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
      for (var i = 0; i < secuencia.length; i++) {
        tocarNota(secuencia[i], i * 0.11, 0.85, 'sine', 0.25, null, true);
        tocarNota(secuencia[i] * 1.5, i * 0.11 + 0.04, 0.55, 'triangle', 0.11, null, true);
      }
    },

    sfxCajaItem: function () {
      // Arpegio cromático resplandeciente
      var notas = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notas.length; i++) {
        tocarNota(notas[i], i * 0.048, 0.14, 'triangle', 0.24, null, true);
      }
    },

    sfxTurbo: function () {
      // Ráfaga de aire + glissando de aceleración ascendente
      tocarRuido(0.38, 'bandpass', 350, 1600, 0.22, true);
      tocarNota(180, 0, 0.45, 'sawtooth', 0.28, 740, true);
      tocarNota(360, 0.05, 0.50, 'triangle', 0.24, 1150, true);
    },

    sfxAlasAguila: function () {
      // Viento celestial de altura + arpegio de alas
      tocarRuido(0.55, 'lowpass', 650, 220, 0.18, true);
      var notas = [587.33, 739.99, 880.0, 1174.66, 1479.98];
      for (var i = 0; i < notas.length; i++) {
        tocarNota(notas[i], i * 0.052, 0.35, 'sine', 0.25, notas[i] * 1.15, true);
      }
    },

    sfxCarroFuego: function () {
      // Rugido ígneo (ruido filtrado) + fanfarria de fuego de Elías
      tocarRuido(0.65, 'bandpass', 240, 750, 0.26, true);
      tocarNota(110, 0, 0.65, 'sawtooth', 0.32, 540, true);
      tocarNota(220, 0.06, 0.60, 'square', 0.22, 920, true);
      tocarNota(440, 0.12, 0.55, 'triangle', 0.26, 1380, true);
    },

    sfxEscudo: function () {
      tocarNota(392.00, 0, 0.38, 'sine', 0.26, 587.33, true);
      tocarNota(587.33, 0.09, 0.48, 'triangle', 0.24, 880.0, true);
      tocarNota(880.00, 0.18, 0.52, 'sine', 0.20, 1174.66, true);
    },

    sfxShofar: function () {
      // Auténtico Shofar bíblico: serie armónica (Bb3 fundamental + 3.° armónico F5 + 5.° armónico D6)
      tocarNota(233.08, 0, 0.95, 'sawtooth', 0.32, 246.94, true);
      tocarNota(699.24, 0.08, 0.88, 'triangle', 0.26, 739.99, true);
      tocarNota(1165.4, 0.18, 0.78, 'sine', 0.22, 1234.7, true);
    },

    sfxColumnaNube: function () {
      tocarRuido(0.45, 'bandpass', 450, 180, 0.20, true);
      tocarNota(329.63, 0, 0.35, 'triangle', 0.24, 220.0, true);
      tocarNota(493.88, 0.08, 0.40, 'sine', 0.22, 329.63, true);
    },

    sfxPilotoAuto: function () {
      // Arpegio celestial de Ángel Guía + resonancia angélica con reverberación
      var arpegio = [440.0, 554.37, 659.25, 880.0, 1108.73, 1318.51, 1760.0];
      for (var i = 0; i < arpegio.length; i++) {
        tocarNota(arpegio[i], i * 0.048, 0.45, 'sine', 0.24, arpegio[i] * 1.04, true);
      }
      tocarNota(659.25, 0.14, 0.95, 'triangle', 0.26, 880.0, true);
      tocarNota(880.0, 0.24, 1.05, 'sine', 0.28, 1046.5, true);
    },

    sfxChoque: function () {
      // Choque físico arcade realista: impacto de sub-graves + crunch metálico de ruido
      tocarNota(125, 0, 0.22, 'sine', 0.35, 34, false);
      tocarRuido(0.20, 'bandpass', 520, 120, 0.32, false);
      tocarNota(280, 0, 0.07, 'triangle', 0.20, 110, false);
    },

    sfxDerrape: function () {
      // Fricción de agarre en curvas pronunciadas
      tocarRuido(0.22, 'bandpass', 880, 620, 0.14, false);
    },

    sfxCargaMiniTurbo: function (tier) {
      if (tier === 1) {
        // Nivel 1 (Azul Celeste): tono brillante sutil
        tocarNota(587.33, 0, 0.14, 'sine', 0.22, 783.99, false);
      } else if (tier === 2) {
        // Nivel 2 (Oro Puro): campana dorada ascendente
        tocarNota(783.99, 0, 0.16, 'triangle', 0.26, 1046.5, false);
        tocarNota(1046.5, 0.05, 0.18, 'sine', 0.22, null, true);
      } else {
        // Nivel 3 (Ultra Púrpura Celestial): arpegio deslumbrante
        tocarNota(880.0, 0, 0.16, 'triangle', 0.28, 1174.66, true);
        tocarNota(1174.66, 0.06, 0.20, 'sine', 0.26, 1760.0, true);
        tocarNota(1760.0, 0.12, 0.28, 'sine', 0.30, null, true);
      }
    },

    sfxMiniTurbo: function (tier) {
      // Impulso de aceleración al soltar el derrape
      var dur = (tier === 3) ? 0.45 : ((tier === 2) ? 0.35 : 0.25);
      tocarRuido(dur, 'bandpass', 450, 1600, 0.24, true);
      if (tier === 3) {
        tocarNota(523.25, 0, 0.35, 'sawtooth', 0.28, 1046.5, true);
        tocarNota(1046.5, 0.08, 0.45, 'triangle', 0.32, 1567.98, true);
      } else if (tier === 2) {
        tocarNota(440.0, 0, 0.28, 'sawtooth', 0.24, 880.0, true);
      } else {
        tocarNota(349.23, 0, 0.22, 'triangle', 0.20, 698.46, false);
      }
    },

    sfxSaltoRampa: function () {
      // Despegue por rampa hacia el vuelo jet
      tocarRuido(0.35, 'bandpass', 320, 1400, 0.22, true);
      tocarNota(587.33, 0, 0.25, 'triangle', 0.22, 1174.66, true);
    },

    sfxImpactoAcierto: function (racha) {
      // Confirmación física ("thwack") + doble campanilla ascendente que escala en tono con la racha
      var mult = Math.pow(1.08, Math.min(4, Math.max(0, (racha || 1) - 1)));
      tocarNota(210, 0, 0.06, 'triangle', 0.24, 78, false);
      tocarRuido(0.055, 'bandpass', 1400, 620, 0.16, false);
      tocarNota(783.99 * mult, 0.015, 0.095, 'triangle', 0.28, 1046.5 * mult, true);
      tocarNota(1174.66 * mult, 0.075, 0.18, 'sine', 0.28, 1567.98 * mult, true);
    },

    sfxDisparoHonda: function (esDoble) {
      // Látigo de aire ágil + silbido metálico-celeste al lanzar la Honda de David
      tocarRuido(0.16, 'bandpass', 950, 2600, 0.22, false);
      tocarNota(520, 0, 0.14, 'triangle', 0.26, 1320, true);
      tocarNota(880, 0.02, 0.16, 'sine', 0.20, 1760, true);
      if (esDoble) {
        tocarNota(660, 0.05, 0.15, 'triangle', 0.24, 1568, true);
        tocarNota(1046.5, 0.07, 0.18, 'sine', 0.22, 2093, true);
      }
    },

    sfxLockOn: function (esCerca) {
      // Doble micro-bip cristalino de radar al fijar un rival con la Honda de David
      var f1 = esCerca ? 1046.5 : 880.0;
      var f2 = esCerca ? 1396.9 : 1174.66;
      tocarNota(f1, 0, 0.055, 'sine', 0.11, null, false);
      tocarNota(f2, 0.05, 0.07, 'sine', 0.12, null, false);
    },

    sfxEscudoRoto: function () {
      // Destello cristalino cuando tu disparo quiebra el escudo de un rival
      tocarRuido(0.12, 'bandpass', 2200, 900, 0.18, false);
      tocarNota(1318.5, 0, 0.09, 'sine', 0.22, 987.77, true);
      tocarNota(987.77, 0.06, 0.16, 'triangle', 0.20, 587.33, true);
    },

    sfxRebase: function (esLiderato, racha, fueRasante) {
      // Ráfaga Doppler lateral ("WHOOSH") + acorde brillante que escala con la racha y corona el liderato
      var mult = Math.pow(1.06, Math.min(4, Math.max(0, (racha || 1) - 1)));
      tocarRuido(fueRasante ? 0.34 : 0.26, 'bandpass', fueRasante ? 2100 : 1750, 340, fueRasante ? 0.26 : 0.20, false);
      tocarNota(523.25 * mult, 0.01, 0.12, 'triangle', 0.24, 659.25 * mult, true);
      tocarNota(659.25 * mult, 0.075, 0.16, 'sine', 0.24, 783.99 * mult, true);
      if (esLiderato) {
        tocarNota(1046.5, 0.13, 0.28, 'triangle', 0.28, 1318.51, true);
        tocarNota(1567.98, 0.18, 0.30, 'sine', 0.22, null, true);
      } else if (racha && racha >= 2) {
        tocarNota(987.77 * mult, 0.13, 0.20, 'sine', 0.24, 1174.66 * mult, true);
      }
    },

    sfxAnilloAereo: function (combo) {
      // Acorde ascendente progresivo al encadenar anillos aéreos en vuelo
      var nivel = Math.max(1, Math.min(5, combo || 1));
      var base = 523.25 * Math.pow(1.12246, nivel - 1);
      tocarNota(base, 0, 0.14, 'triangle', 0.26, base * 1.25, true);
      tocarNota(base * 1.5, 0.055, 0.20, 'sine', 0.24, base * 2.0, true);
    },

    sfxSalidaTurbo: function () {
      // Arranque turbo en la parrilla de salida
      tocarRuido(0.32, 'bandpass', 480, 1900, 0.22, true);
      tocarNota(440.0, 0, 0.16, 'sawtooth', 0.22, 880.0, true);
      tocarNota(659.25, 0.08, 0.24, 'triangle', 0.26, 1318.5, true);
    },

    sfxFotoCamara: function () {
      // Obturador mecánico nítido + destello cristalino suave al guardar postal 3D
      tocarRuido(0.055, 'highpass', 2400, 1200, 0.24, false);
      tocarNota(1480.0, 0.01, 0.045, 'triangle', 0.18, 920.0, false);
      tocarNota(1174.66, 0.06, 0.13, 'sine', 0.16, 1567.98, true);
    },

    sfxEsquive: function () {
      // Ráfaga limpia + destello ascendente al esquivar un ataque o peligro por centímetros
      tocarRuido(0.14, 'bandpass', 1100, 2200, 0.14, false);
      tocarNota(783.99, 0, 0.09, 'sine', 0.16, 1046.5, true);
      tocarNota(1174.66, 0.055, 0.14, 'triangle', 0.15, 1567.98, true);
    },

    sfxCadenaBoost: function (nivel) {
      // Arpegio cristalino ascendente que escala con la cadena de turbos (x2..x5)
      var n = Math.max(2, Math.min(5, nivel || 2));
      var mult = Math.pow(1.09, n - 2);
      tocarNota(587.33 * mult, 0, 0.10, 'triangle', 0.18, null, true);
      tocarNota(880.0 * mult, 0.05, 0.14, 'sine', 0.18, 1174.66 * mult, true);
    },

    sfxContraVia: function () {
      // Alerta de contravía arcade: doble pulso firme de advertencia
      tocarNota(540.0, 0, 0.12, 'sawtooth', 0.25, 460.0);
      tocarNota(440.0, 0.14, 0.14, 'sawtooth', 0.24, 380.0);
    },

    sfxVuelta: function () {
      // Acorde triunfal de nueva vuelta
      var acorde = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < acorde.length; i++) {
        tocarNota(acorde[i], i * 0.065, 0.35, 'triangle', 0.28, null, true);
      }
    },

    sfxUltimaVuelta: function () {
      // Fanfarria rápida de alerta para la Última Vuelta (estilo arcade clásico)
      var notasFinal = [587.33, 739.99, 880.0, 1174.66, 1479.98];
      for (var i = 0; i < notasFinal.length; i++) {
        tocarNota(notasFinal[i], i * 0.055, 0.26, 'sawtooth', 0.24, null, true);
      }
    },

    sfxVictoria: function () {
      var melodia = [
        { f: 523.25, t: 0.0, d: 0.18 },
        { f: 659.25, t: 0.18, d: 0.18 },
        { f: 783.99, t: 0.36, d: 0.18 },
        { f: 1046.5, t: 0.55, d: 0.55 },
        { f: 783.99, t: 0.55, d: 0.55 }
      ];
      for (var i = 0; i < melodia.length; i++) {
        tocarNota(melodia[i].f, melodia[i].t, melodia[i].d, 'triangle', 0.28, null, true);
      }
    },

    sfxFanfarriaTriunfal: function () {
      // Fanfarria celestial de trompetas y shofares triunfales con eco
      var fanfarria = [
        { f: 523.25, t: 0.0, d: 0.22, tipo: 'sawtooth' },
        { f: 659.25, t: 0.18, d: 0.22, tipo: 'sawtooth' },
        { f: 783.99, t: 0.36, d: 0.30, tipo: 'triangle' },
        { f: 1046.5, t: 0.62, d: 0.75, tipo: 'sine' },
        { f: 783.99, t: 0.62, d: 0.75, tipo: 'triangle' },
        { f: 523.25, t: 0.62, d: 0.75, tipo: 'sawtooth' },
        // Segundo compás glorioso
        { f: 880.00, t: 1.45, d: 0.25, tipo: 'triangle' },
        { f: 987.77, t: 1.70, d: 0.25, tipo: 'triangle' },
        { f: 1046.5, t: 1.95, d: 0.95, tipo: 'sine' },
        { f: 1318.5, t: 1.95, d: 0.95, tipo: 'triangle' }
      ];
      for (var k = 0; k < fanfarria.length; k++) {
        tocarNota(fanfarria[k].f, fanfarria[k].t, fanfarria[k].d, fanfarria[k].tipo, 0.32, null, true);
      }
    },

    sfxFuegoArtificial: function () {
      // Estallido festivo de fuego artificial con destello cristalino
      tocarRuido(0.24, 'bandpass', 720, 2200, 0.16, true);
      var notasSpark = [987.77, 1318.5, 1567.98];
      var f = notasSpark[Math.floor(Math.random() * notasSpark.length)];
      tocarNota(f, 0.03, 0.16, 'sine', 0.14, f * 1.18, true);
    },

    sfxClaxon: function (idClaxon) {
      if (!asegurarContexto() || silenciado) return;
      var id = idClaxon || (window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.claxonEquipado) || 'claxon_clasico';
      if (id === 'claxon_arpa') {
        tocarNota(NOTAS.C5, 0.00, 0.22, 'sine', 0.22, null, true);
        tocarNota(NOTAS.E5, 0.07, 0.22, 'sine', 0.22, null, true);
        tocarNota(NOTAS.G5, 0.14, 0.24, 'sine', 0.22, null, true);
        tocarNota(NOTAS.C6, 0.21, 0.34, 'triangle', 0.20, null, true);
      } else if (id === 'claxon_shofar') {
        tocarNota(NOTAS.D4, 0.00, 0.20, 'sawtooth', 0.18, NOTAS.A4, true);
        tocarNota(NOTAS.A4, 0.16, 0.22, 'triangle', 0.22, NOTAS.D5, true);
        tocarNota(NOTAS.D5, 0.32, 0.36, 'triangle', 0.24, null, true);
      } else if (id === 'claxon_campanas') {
        tocarNota(NOTAS.E5, 0.00, 0.42, 'sine', 0.20, null, true);
        tocarNota(NOTAS.B5, 0.05, 0.45, 'sine', 0.18, null, true);
        tocarNota(NOTAS.E6, 0.11, 0.55, 'sine', 0.16, null, true);
      } else {
        tocarNota(NOTAS.G4, 0.00, 0.11, 'triangle', 0.24, null, false);
        tocarNota(NOTAS.C5, 0.13, 0.16, 'triangle', 0.24, null, false);
      }
    },

    // -------------------------------------------------------------
    // BANDA SONORA PROCEDURAL ADAPTATIVA (5 BIOMAS) + AMBIENTE + GANCHO RADIO IA
    // -------------------------------------------------------------
    conectarFuenteRadio: function (mediaElement, tituloEstacion) {
      if (!asegurarContexto() || !mediaElement) return false;
      try {
        if (!radioMediaSource) {
          radioMediaSource = ctx.createMediaElementSource(mediaElement);
          radioMediaSource.connect(musicGain || masterGain);
        }
        radioExternaActiva = true;
        radioTituloActual = tituloEstacion ? ('📻 ' + tituloEstacion) : '📻 Emisora Celestial FM';
        if (musicaIntervalId) {
          clearInterval(musicaIntervalId);
          musicaIntervalId = null;
        }
        return true;
      } catch (e) {
        radioExternaActiva = false;
        radioTituloActual = '';
        return false;
      }
    },

    desconectarFuenteRadio: function () {
      radioExternaActiva = false;
      radioTituloActual = '';
    },

    setDuckingMusica: function (factor) {
      musicaDuckFactor = Math.max(0.15, Math.min(1.0, (typeof factor === 'number' && isFinite(factor)) ? factor : 1.0));
      if (musicGain && ctx && !musicaPausada) {
        try {
          var vTarget = (silenciado || volMusicaNorm <= 0) ? 0.0001 : (0.24 * volMusicaNorm * musicaDuckFactor);
          musicGain.gain.setTargetAtTime(vTarget, ctx.currentTime, 0.08);
        } catch (e) {}
      }
    },

    obtenerInfoMusicaActual: function () {
      if (radioExternaActiva) {
        return {
          modo: 'RADIO',
          bioma: musicaBiomaActual,
          titulo: radioTituloActual || '📻 Emisora Celestial FM',
          esRadioExterna: true
        };
      }
      var clave = (musicaTemaActual === 'CARRERA') ? musicaBiomaActual : 'MENU';
      return {
        modo: musicaTemaActual,
        bioma: musicaBiomaActual,
        titulo: TITULOS_MUSICA[clave] || TITULOS_MUSICA.HEROICA,
        esRadioExterna: false
      };
    },

    resolverEstiloBioma: function (pistaTema) {
      if (pistaTema === 'FINCA_GRANJA' || pistaTema === 'SENDERO_ESTRELLA') return 'FINCA';
      if (pistaTema === 'CRISTALES_ALBA') return 'ALBA';
      if (pistaTema === 'CIELOS_COMBATE') return 'CIELOS';
      if (pistaTema === 'BOSQUE_RIO' || pistaTema === 'CASCADA_SUSI' || pistaTema === 'PLANETA_SUSI') return 'SERENA';
      return 'HEROICA';
    },

    iniciarMusica: function (tema, pistaTema) {
      if (!asegurarContexto()) return;
      var nuevoTema = tema || 'MENU';
      var nuevoBioma = (nuevoTema === 'CARRERA') ? this.resolverEstiloBioma(pistaTema) : 'MENU';
      musicaPistaTemaRaw = pistaTema || 'CIUDAD';
      if (nuevoTema === 'CARRERA') {
        iniciarAmbienteBioma(musicaPistaTemaRaw);
      } else {
        detenerAmbienteBioma();
      }
      if (radioExternaActiva) return;
      if (musicaTemaActual === nuevoTema && musicaBiomaActual === nuevoBioma && musicaIntervalId && !musicaPausada) {
        return;
      }
      this.detenerMusica();
      if (nuevoTema === 'CARRERA') {
        iniciarAmbienteBioma(musicaPistaTemaRaw);
      }
      musicaTemaActual = nuevoTema;
      musicaBiomaActual = nuevoBioma;
      musicaPaso = 0;
      musicaProximoTiempo = ctx.currentTime + 0.05;
      musicaPausada = false;
      musicaRitmoFinal = false;

      var self = this;
      musicaIntervalId = setInterval(function () {
        self.programarMusica();
      }, 90);
    },

    detenerMusica: function () {
      if (musicaIntervalId) {
        clearInterval(musicaIntervalId);
        musicaIntervalId = null;
      }
      detenerAmbienteBioma();
      musicaTemaActual = 'NINGUNA';
      musicaPaso = 0;
      musicaRitmoFinal = false;
    },

    setRitmoFinal: function (activo) {
      musicaRitmoFinal = !!activo;
    },

    pausarMusica: function () {
      musicaPausada = true;
      if (musicGain && ctx) {
        try {
          musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        } catch (e) {}
      }
    },

    reanudarMusica: function () {
      musicaPausada = false;
      if (musicGain && ctx) {
        try {
          musicGain.gain.setTargetAtTime((silenciado || volMusicaNorm <= 0) ? 0.0001 : (0.24 * volMusicaNorm * musicaDuckFactor), ctx.currentTime, 0.1);
        } catch (e) {}
      }
    },

    programarMusica: function () {
      if (!ctx || silenciado || musicaPausada || radioExternaActiva || musicaTemaActual === 'NINGUNA') return;

      var tiempoHorizonte = ctx.currentTime + 0.30;
      if (musicaProximoTiempo < ctx.currentTime) {
        musicaProximoTiempo = ctx.currentTime;
      }

      while (musicaProximoTiempo < tiempoHorizonte) {
        if (musicaTemaActual === 'MENU') {
          this.programarPasoMenu(musicaPaso, musicaProximoTiempo);
          musicaProximoTiempo += 0.36; // ~84 BPM en semicorcheas/corcheas relajadas
          musicaPaso = (musicaPaso + 1) % 32;
        } else if (musicaTemaActual === 'CARRERA') {
          var pasoSeg = musicaRitmoFinal ? 0.204 : 0.232;
          if (musicaBiomaActual === 'FINCA') {
            this.programarPasoFinca(musicaPaso, musicaProximoTiempo);
            pasoSeg = musicaRitmoFinal ? 0.212 : 0.242;
          } else if (musicaBiomaActual === 'ALBA') {
            this.programarPasoAlba(musicaPaso, musicaProximoTiempo);
            pasoSeg = musicaRitmoFinal ? 0.226 : 0.258;
          } else if (musicaBiomaActual === 'CIELOS') {
            this.programarPasoCielos(musicaPaso, musicaProximoTiempo);
            pasoSeg = musicaRitmoFinal ? 0.198 : 0.225;
          } else if (musicaBiomaActual === 'SERENA') {
            this.programarPasoSerena(musicaPaso, musicaProximoTiempo);
            pasoSeg = musicaRitmoFinal ? 0.220 : 0.250;
          } else {
            this.programarPasoCarrera(musicaPaso, musicaProximoTiempo);
          }
          musicaProximoTiempo += pasoSeg;
          musicaPaso = (musicaPaso + 1) % 64;
        } else {
          break;
        }
      }
    },

    // Melodía Serena del Menú: "Paz en Sión" (Acordes Fmaj7, Dm7, Bbmaj7, C9)
    programarPasoMenu: function (step, t0) {
      var compas = Math.floor(step / 8);
      var subPaso = step % 8;

      // Bajo suave en el primer tiempo de cada compás
      if (subPaso === 0) {
        var bajos = [NOTAS.F2, NOTAS.D2, NOTAS.Bb2, NOTAS.C3];
        tocarNotaMusica(bajos[compas % 4], t0, 0.95, 'triangle', 0.18, true);
      }

      // Arpegio de arpa celestial
      var arpegioMenu = [
        // Compás 1: Fmaj7
        [NOTAS.C4, NOTAS.E4, NOTAS.A4, NOTAS.C5, NOTAS.A4, NOTAS.E4, NOTAS.C4, NOTAS.G4],
        // Compás 2: Dm7
        [NOTAS.D4, NOTAS.F4, NOTAS.A4, NOTAS.D5, NOTAS.A4, NOTAS.F4, NOTAS.D4, NOTAS.C4],
        // Compás 3: Bbmaj7
        [NOTAS.Bb3, NOTAS.D4, NOTAS.F4, NOTAS.A4, NOTAS.F4, NOTAS.D4, NOTAS.Bb3, NOTAS.D4],
        // Compás 4: C9
        [NOTAS.C4, NOTAS.E4, NOTAS.G4, NOTAS.D5, NOTAS.G4, NOTAS.E4, NOTAS.D4, NOTAS.C4]
      ];

      var notaArpa = arpegioMenu[compas % 4][subPaso];
      if (notaArpa) {
        tocarNotaMusica(notaArpa, t0, 0.42, 'sine', 0.12, true);
      }
    },

    // Banda Sonora de Carrera: "Carrera de Fe" (Arcade Uplifting 128 BPM · Frase A/B)
    programarPasoCarrera: function (step, t0) {
      var esFraseB = (step >= 32);
      var s32 = step % 32;
      var compas = Math.floor(s32 / 8);
      var subPaso = s32 % 8;

      if (subPaso === 0 || subPaso === 4) {
        tocarPercusionMusica('kick', t0, 0.14);
      }
      if (subPaso === 2 || subPaso === 6) {
        tocarPercusionMusica('hat', t0, 0.045);
      }

      var acordesBajos = [NOTAS.D2, NOTAS.Bb2, NOTAS.C2, NOTAS.F2];
      var bajoRoot = acordesBajos[compas % 4];
      if (subPaso === 0 || subPaso === 2 || subPaso === 4 || subPaso === 6) {
        var notaBajo = (subPaso === 4 || subPaso === 6) ? bajoRoot * 2 : bajoRoot;
        tocarNotaMusica(notaBajo, t0, 0.16, 'sawtooth', 0.13, false);
      }

      if (subPaso === 2 || subPaso === 6) {
        var acordesPads = [
          [NOTAS.F3, NOTAS.A3, NOTAS.D4],
          [NOTAS.F3, NOTAS.Bb3, NOTAS.D4],
          [NOTAS.G3, NOTAS.C4, NOTAS.E4],
          [NOTAS.A3, NOTAS.C4, NOTAS.F4]
        ];
        var pad = acordesPads[compas % 4];
        for (var p = 0; p < pad.length; p++) {
          tocarNotaMusica(pad[p], t0, 0.18, 'triangle', 0.075, true);
        }
      }

      var melodia = [
        NOTAS.D4, null, NOTAS.F4, null, NOTAS.A4, NOTAS.A4, NOTAS.D5, null,
        NOTAS.Bb4, null, NOTAS.A4, null, NOTAS.F4, null, NOTAS.G4, null,
        NOTAS.E4, null, NOTAS.G4, null, NOTAS.C5, null, NOTAS.E5, null,
        NOTAS.D5, NOTAS.C5, NOTAS.A4, null, NOTAS.F4, null, NOTAS.D4, null
      ];

      var notaLead = melodia[s32];
      if (notaLead) {
        tocarNotaMusica(notaLead, t0, 0.22, 'triangle', 0.13, true);
        if (esFraseB && (subPaso === 0 || subPaso === 4 || subPaso === 6)) {
          tocarNotaMusica(notaLead * 2, t0, 0.16, 'sine', 0.06, true);
        }
      }
    },

    // Tema 5 — Autopista de los Cielos: "Vuelo sobre las Nubes" (132 BPM · Pulso aéreo triunfal)
    programarPasoCielos: function (step, t0) {
      var esFraseB = (step >= 32);
      var s32 = step % 32;
      var compas = Math.floor(s32 / 8);
      var subPaso = s32 % 8;

      if (subPaso === 0 || subPaso === 4) tocarPercusionMusica('kick', t0, 0.15);
      if (subPaso % 2 === 1) tocarPercusionMusica('hat', t0, 0.042);

      var bajosC = [NOTAS.E2, NOTAS.C3, NOTAS.G2, NOTAS.D3];
      var bC = bajosC[compas % 4];
      if (subPaso === 0 || subPaso === 3 || subPaso === 4 || subPaso === 6) {
        tocarNotaMusica((subPaso === 6) ? bC * 2 : bC, t0, 0.15, 'sawtooth', 0.125, false);
      }
      var leadC = [
        NOTAS.E4, null, NOTAS.B4, NOTAS.E5, null, NOTAS.D5, NOTAS.B4, null,
        NOTAS.C5, null, NOTAS.G4, NOTAS.C5, NOTAS.E5, null, NOTAS.D5, null,
        NOTAS.G4, null, NOTAS.B4, NOTAS.D5, NOTAS.G5, null, NOTAS.E5, null,
        NOTAS.D5, null, NOTAS.A4, NOTAS.D5, NOTAS.E5, null, NOTAS.B4, null
      ][s32];
      if (leadC) {
        tocarNotaMusica(leadC, t0, 0.21, 'triangle', 0.13, true);
        if (esFraseB && subPaso === 4) {
          tocarNotaMusica(leadC * 1.5, t0, 0.24, 'sine', 0.065, true);
        }
      }
    },

    // Tema Serena: Río de Vida / Lienzo de Susi / Planeta Azul (brisa luminosa en Sol Mayor)
    programarPasoSerena: function (step, t0) {
      var esFraseB = (step >= 32);
      var s32 = step % 32;
      var compas = Math.floor(s32 / 8);
      var subPaso = s32 % 8;
      if (subPaso === 2 || subPaso === 6) tocarPercusionMusica('shaker', t0, 0.036);
      if (esFraseB && s32 === 12) tocarPercusionMusica('pajaro', t0, 0.024);

      var bajosS = [NOTAS.G2, NOTAS.E2, NOTAS.C3, NOTAS.D3];
      if (subPaso === 0 || subPaso === 4) {
        tocarNotaMusica(bajosS[compas % 4], t0, 0.42, 'triangle', 0.145, true);
      }
      var arpegiosS = [
        [NOTAS.G4, NOTAS.B4, NOTAS.D5, NOTAS.G5, NOTAS.D5, NOTAS.B4, NOTAS.A4, NOTAS.G4],
        [NOTAS.E4, NOTAS.G4, NOTAS.B4, NOTAS.E5, NOTAS.B4, NOTAS.G4, NOTAS.A4, NOTAS.B4],
        [NOTAS.C4, NOTAS.E4, NOTAS.G4, NOTAS.C5, NOTAS.G4, NOTAS.E4, NOTAS.G4, NOTAS.A4],
        [NOTAS.D4, NOTAS.A4, NOTAS.D5, NOTAS.E5, NOTAS.D5, NOTAS.A4, NOTAS.G4, NOTAS.A4]
      ];
      var nS = arpegiosS[compas % 4][subPaso];
      if (nS) {
        tocarNotaMusica(nS, t0, 0.28, 'sine', 0.125, true);
        if (esFraseB && subPaso === 0) {
          tocarNotaMusica(nS * 1.5, t0, 0.45, 'sine', 0.055, true);
        }
      }
    },

    // Tema Místico-Estelar: Cristales del Alba · Trillion Moments (arpegio cristalino con eco)
    programarPasoAlba: function (step, t0) {
      var esFraseB = (step >= 32);
      var s32 = step % 32;
      var compas = Math.floor(s32 / 8);
      var subPaso = s32 % 8;
      var bajosA = [NOTAS.A2, NOTAS.F2, NOTAS.C3, NOTAS.G2];
      if (subPaso === 0) {
        tocarNotaMusica(bajosA[compas % 4], t0, 0.95, 'sine', 0.17, true);
      }
      var cristalesA = [
        [NOTAS.A4, NOTAS.C5, NOTAS.E5, NOTAS.A5, NOTAS.E5, NOTAS.C5, NOTAS.B4, NOTAS.E5],
        [NOTAS.F4, NOTAS.A4, NOTAS.C5, NOTAS.F5, NOTAS.C5, NOTAS.A4, NOTAS.G4, NOTAS.C5],
        [NOTAS.C5, NOTAS.E5, NOTAS.G5, NOTAS.E5, NOTAS.D5, NOTAS.C5, NOTAS.G4, NOTAS.E5],
        [NOTAS.G4, NOTAS.B4, NOTAS.D5, NOTAS.G5, NOTAS.D5, NOTAS.B4, NOTAS.A4, NOTAS.D5]
      ];
      var nA = cristalesA[compas % 4][subPaso];
      if (nA) {
        tocarNotaMusica(nA, t0, 0.36, 'sine', 0.115, true);
        if (esFraseB && subPaso === 3) {
          tocarNotaMusica(nA * 2, t0, 0.42, 'sine', 0.048, true);
        }
      }
      if (subPaso === 4) {
        tocarNotaMusica(bajosA[compas % 4] * 2, t0, 0.45, 'triangle', 0.078, true);
      }
    },

    // Tema Campestre Alegre: Finca del Amor · Mi Especial Tesoro (pulso acústico de campo)
    programarPasoFinca: function (step, t0) {
      var esFraseB = (step >= 32);
      var s32 = step % 32;
      var compas = Math.floor(s32 / 8);
      var subPaso = s32 % 8;
      if (subPaso === 2 || subPaso === 6) tocarPercusionMusica('shaker', t0, 0.042);
      if (esFraseB && (s32 === 4 || s32 === 22)) tocarPercusionMusica('pajaro', t0, 0.028);

      var raizF = [NOTAS.C3, NOTAS.G2, NOTAS.A2, NOTAS.F2][compas % 4];
      var quintaF = [NOTAS.G2, NOTAS.D3, NOTAS.E3, NOTAS.C3][compas % 4];
      if (subPaso === 0) {
        tocarPercusionMusica('kick', t0, 0.11);
        tocarNotaMusica(raizF, t0, 0.24, 'triangle', 0.16, false);
      }
      if (subPaso === 4) tocarNotaMusica(quintaF, t0, 0.24, 'triangle', 0.145, false);
      if (subPaso === 2 || subPaso === 6) {
        var rasgueo = [
          [NOTAS.E4, NOTAS.G4],
          [NOTAS.D4, NOTAS.G4],
          [NOTAS.E4, NOTAS.A4],
          [NOTAS.F4, NOTAS.A4]
        ][compas % 4];
        tocarNotaMusica(rasgueo[0], t0, 0.12, 'triangle', 0.088, false);
        tocarNotaMusica(rasgueo[1], t0, 0.12, 'triangle', 0.088, false);
      }
      var melodiaF = [
        NOTAS.E4, null, NOTAS.G4, NOTAS.A4, NOTAS.C5, null, NOTAS.A4, NOTAS.G4,
        NOTAS.D4, null, NOTAS.G4, NOTAS.A4, NOTAS.B4, null, NOTAS.A4, NOTAS.G4,
        NOTAS.E4, null, NOTAS.A4, NOTAS.B4, NOTAS.C5, null, NOTAS.B4, NOTAS.A4,
        NOTAS.A4, null, NOTAS.G4, NOTAS.F4, NOTAS.E4, null, NOTAS.D4, null
      ];
      var nF = melodiaF[s32];
      if (nF) {
        tocarNotaMusica(esFraseB && subPaso === 4 ? nF * 1.5 : nF, t0, 0.20, 'sine', 0.135, true);
      }
    }
  };

  window.CK.Audio = Audio;
})();
