/**
 * @fileoverview BLESS KART — Interfaz de Usuario, Menú, Tienda, Vitrina y HUD en Vivo (window.CK.HUD)
 * @module CK.HUD
 *
 * Orden de carga en index.html: #9.
 * Requiere: CK.CONFIG, CK.Storage, CK.Audio, CK.Track, CK.Items, CK.Story, CK.Game.
 * Consumido por: Game, Items, Player y Story.
 *
 * Responsabilidades:
 *   - Menú principal: selector visual de 6 pistas (cuadrícula 3x2), stepper de 5 capítulos,
 *     modo Vista 3D, rotación de versículos, devocional diario, dedicatoria y modal de licencia.
 *   - Galería de Corredores y Taller Cosmético (filtros Todos/Equipo/Bloqueados/Cosméticos).
 *   - Vitrina de Trofeos (6 copas de circuitos + 11 insignias de honor + estadísticas históricas).
 *   - HUD en carrera con caché estricto (`this.cache`) para evitar escrituras DOM por frame:
 *     velocímetro SVG, mini-ruleta de ítems (sin bloquear disparo), badge x2, Lock-On, hitmarker,
 *     alertas laterales Rueda a Rueda, Rebufo %, Overdrive, Copiloto Ángel y minimapa offscreen (throttle 45ms).
 *
 * Invariante de seguridad: toda cadena dinámica en `innerHTML` debe pasar por `escaparHTML()`.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var NOMBRES_ITEM = {
    TURBO: '⚡ Ráfaga Veloz',
    HONDA_DAVID: '🎯 ⬆️ Honda de David',
    ZARZA_ARDIENTE: '🌿 ⬇️ Zarzal de Espinos',
    ALAS_AGUILA: '🦅 Alas de Águila',
    CARRO_FUEGO: '🔥 Carro de Fuego',
    PILOTO_AUTO: '🧭 Guía Automática',
    ESCUDO: '🛡️ Escudo de Fe',
    TRUMPET_ONDA: '📯 Shofar',
    COLUMNA_NUBE: '☁️ ⬇️ Nube de Tormenta'
  };

  var ICONOS_ITEM = {
    TURBO: '⚡',
    HONDA_DAVID: '🎯',
    ZARZA_ARDIENTE: '🌿',
    ALAS_AGUILA: '🦅',
    CARRO_FUEGO: '🔥',
    PILOTO_AUTO: '🧭',
    ESCUDO: '🛡️',
    TRUMPET_ONDA: '📯',
    COLUMNA_NUBE: '☁️'
  };

  var ACCIONES_ITEM = {
    TURBO: '⚡ RÁFAGA',
    HONDA_DAVID: '🎯 LANZAR',
    ZARZA_ARDIENTE: '🌿 SOLTAR',
    ALAS_AGUILA: '🦅 VOLAR',
    CARRO_FUEGO: '🔥 FUEGO',
    PILOTO_AUTO: '🧭 GUÍA',
    ESCUDO: '🛡️ ESCUDO',
    TRUMPET_ONDA: '📯 SHOFAR',
    COLUMNA_NUBE: '☁️ TORMENTA'
  };

  var TEMAS_CLASE_ITEM = [
    'item-tema-TURBO',
    'item-tema-HONDA_DAVID',
    'item-tema-ZARZA_ARDIENTE',
    'item-tema-ALAS_AGUILA',
    'item-tema-CARRO_FUEGO',
    'item-tema-PILOTO_AUTO',
    'item-tema-ESCUDO',
    'item-tema-TRUMPET_ONDA',
    'item-tema-COLUMNA_NUBE'
  ];

  function aplicarTemaControlItem(el, tipo) {
    if (!el) return;
    for (var i = 0; i < TEMAS_CLASE_ITEM.length; i++) {
      el.classList.remove(TEMAS_CLASE_ITEM[i]);
    }
    if (tipo) {
      el.classList.add('item-tema-' + tipo);
    }
  }

  function escaparHTML(valor) {
    return String(valor == null ? '' : valor)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatearTiempo(seg) {
    if (!isFinite(seg) || seg < 0) seg = 0;
    var min = Math.floor(seg / 60);
    var resto = seg - min * 60;
    var segInt = Math.floor(resto);
    var dec = Math.floor((resto - segInt) * 10);
    var minStr = min < 10 ? '0' + min : '' + min;
    var segStr = segInt < 10 ? '0' + segInt : '' + segInt;
    return minStr + ':' + segStr + '.' + dec;
  }

  var ICONOS_RASGO = {
    BARBA_BLANCA: '🧔‍♂️',
    YELMO_CRESTA: '⚔️',
    CORONA_REAL: '👑',
    CORONA_DIADEMA: '👑',
    VISOR_FUTURISTA: '⚡',
    ALAS_ANGEL: '👼',
    TRICORNIO: '🧭'
  };

  var NOMBRES_VEHICULO = {
    CARRUAJE_REAL: 'Carruaje Real',
    CARRUAJE_FUEGO: 'Carruaje de Fuego',
    CARRUAJE_GUERRERO: 'Carruaje Guerrero',
    SERAFIN_ALADO: 'Serafín Alado',
    DEPORTIVO_LUZ: 'Deportivo de Luz',
    GALEON_ESTELAR: '⛵ Galeón Estelar'
  };

  var HUD = {
    escaparHTML: escaparHTML,
    els: {},
    cache: {
      posicion: '',
      vuelta: '',
      monedas: -1,
      tiempo: '',
      item: 'NONE',
      velocidad: -1,
      cuenta: '',
      terreno: '',
      top3Key: '',
      avatarId: '',
      contravia: false,
      tacoBoostTxt: '',
      poderEstadoTxt: '',
      poderEstadoPct: -1,
      escudoTxt: '',
      lineasVelKey: '',
      touchItemTxt: '',
      touchItemTema: '',
      objetivoTxt: '',
      objetivoOk: false,
      objetivoVis: false,
      angelClase: 'hud-angel-copiloto oculto',
      angelArrow: '',
      angelMsg: '',
      angelNivelKey: 'angel-intensidad-barras oculto',
      angelPrioridad: 0,
      angelHoldHasta: 0,
      ultimaVuelta: false,
      ultimoRankNum: 99,
      dueloGapKey: '',
      progresoPct: -1,
      tacoTierClase: '',
      lockKey: '',
      itemDoble: false,
      flancoKey: '',
      driftBarKey: '',
      vueloKey: ''
    },
    ultimoIndiceVersiculo: -1,
    bannerTimer: null,
    eventoRivalTimer: null,
    rebaseFeTimer: null,
    feedbackRapidoTimer: null,
    hitmarkerTimer: null,
    ruletaItemTimer: null,
    ruletaActiva: false,
    filtroTienda: 'TODOS',
    ultimoDesbloqueadoId: '',
    ultimoDibujoMinimapa: 0,
    minimapaCtx: null,
    offscreenCanvas: null,
    offscreenCtx: null,
    boundsPista: { minX: -300, maxX: 300, minZ: -300, maxZ: 300, scale: 1, offsetX: 0, offsetY: 0 },

    inicializar: function () {
      this.els = {
        menuInicio: document.getElementById('menu-inicio'),
        btnVistaPreviaMenu: document.getElementById('btn-vista-previa-menu'),
        btnSalirVista3d: document.getElementById('btn-salir-vista-3d'),
        btnRotarVersiculo: document.getElementById('btn-rotar-versiculo'),
        historiaStepperCaps: document.getElementById('historia-stepper-caps'),
        menuPistasGrid: document.getElementById('menu-pistas-grid'),
        badgeTrofeosMenu: document.getElementById('badge-trofeos-menu'),
        tienda: document.getElementById('tienda'),
        hud: document.getElementById('hud'),
        pantallaResultados: document.getElementById('pantalla-resultados'),
        modalPausa: document.getElementById('modal-pausa'),
        btnJugar: document.getElementById('btn-jugar'),
        tabModoHistoria: document.getElementById('tab-modo-historia'),
        tabModoLibre: document.getElementById('tab-modo-libre'),
        panelModoHistoria: document.getElementById('panel-modo-historia'),
        bloqueSelectorPista: document.getElementById('bloque-selector-pista'),
        textoProgresoHistoria: document.getElementById('texto-progreso-historia'),
        barraHistoriaRelleno: document.getElementById('barra-historia-relleno'),
        subtituloCapituloActual: document.getElementById('subtitulo-capitulo-actual'),
        posValor: document.getElementById('hud-posicion'),
        avatarPiloto: document.getElementById('hud-avatar-piloto'),
        barraBoost: document.getElementById('hud-barra-boost'),
        hudDueloGap: document.getElementById('hud-duelo-gap'),
        hudCarreraProgresoFill: document.getElementById('hud-carrera-progreso-fill'),
        bannerCentral: document.getElementById('hud-banner-central'),
        vueltaValor: document.getElementById('hud-vuelta'),
        hudFeedbackRapido: document.getElementById('hud-feedback-rapido'),
        cuentaTip: document.getElementById('cuenta-tip'),
        hudSemaforo: document.getElementById('hud-semaforo'),
        semLuz1: document.getElementById('sem-luz-1'),
        semLuz2: document.getElementById('sem-luz-2'),
        semLuz3: document.getElementById('sem-luz-3'),
        hudVueloBadge: document.getElementById('hud-vuelo-badge'),
        monedasValor: document.getElementById('hud-monedas'),
        tiempoValor: document.getElementById('hud-tiempo'),
        velocidadValor: document.getElementById('hud-velocidad'),
        terrenoAviso: document.getElementById('hud-terreno'),
        avisoContraVia: document.getElementById('hud-aviso-contravia'),
        itemIcono: document.getElementById('hud-item-icono'),
        itemNombre: document.getElementById('hud-item-nombre'),
        itemSlot: document.getElementById('hud-item-slot'),
        itemDoble: document.getElementById('hud-item-doble'),
        hudLockBadge: document.getElementById('hud-lock-badge'),
        hudHitmarker: document.getElementById('hud-hitmarker'),
        hudLadoIzq: document.getElementById('hud-lado-izq'),
        hudLadoDer: document.getElementById('hud-lado-der'),
        hudDriftBarra: document.getElementById('hud-drift-barra'),
        hudDriftFill: document.getElementById('hud-drift-fill'),
        avisoOrientacion: document.getElementById('aviso-orientacion-movil'),
        btnCerrarOrientacion: document.getElementById('btn-cerrar-orientacion'),
        btnTouchItem: document.getElementById('btn-touch-item'),
        btnTouchDerrape: document.getElementById('btn-touch-derrape'),
        btnTouchAcelerar: document.getElementById('btn-touch-acelerar'),
        hudEscudoBadge: document.getElementById('hud-escudo-badge'),
        hudPoderEstado: document.getElementById('hud-poder-estado'),
        hudPoderEstadoTexto: document.getElementById('hud-poder-estado-texto'),
        hudPoderBarraFill: document.getElementById('hud-poder-barra-fill'),
        hudAngelCopiloto: document.getElementById('hud-angel-copiloto'),
        angelFlechaBox: document.getElementById('angel-flecha-box'),
        angelFlechaSimbolo: document.getElementById('angel-flecha-simbolo'),
        angelIntensidadBarras: document.getElementById('angel-intensidad-barras'),
        angelCopilotoMsg: document.getElementById('angel-copiloto-msg'),
        hudObjetivoVivo: document.getElementById('hud-objetivo-vivo'),
        menuAngelTexto: document.getElementById('menu-angel-texto'),
        btnModoLibreTipo: document.getElementById('btn-modo-libre-tipo'),
        btnVueltasConfig: document.getElementById('btn-vueltas-config'),
        rebaseFeBanner: document.getElementById('hud-rebase-fe'),
        tablaPosiciones: document.getElementById('hud-tabla-posiciones'),
        eventoRival: document.getElementById('hud-evento-rival'),
        versiculoCarrera: document.getElementById('hud-versiculo-banner'),
        cuentaOverlay: document.getElementById('cuenta-regresiva'),
        btnSalidaTurbo: document.getElementById('btn-salida-turbo'),
        btnSalidaTurboTxt: document.getElementById('btn-salida-turbo-txt'),
        btnPoderLateral: document.getElementById('btn-poder-lateral'),
        btnPoderLateralIcono: document.getElementById('btn-poder-lateral-icono'),
        btnPoderLateralDoble: document.getElementById('btn-poder-lateral-doble'),
        btnPoderLateralMira: document.getElementById('btn-poder-lateral-mira'),
        minimapa: document.getElementById('minimapa'),
        tiendaSaldo: document.getElementById('tienda-saldo'),
        tiendaLista: document.getElementById('tienda-lista'),
        tiendaEquipoConteo: document.getElementById('tienda-equipo-conteo'),
        tiendaProximoTexto: document.getElementById('tienda-proximo-texto'),
        tiendaProgresoFill: document.getElementById('tienda-progreso-fill'),
        tiendaBannerDesbloqueo: document.getElementById('tienda-banner-desbloqueo'),
        tiendaBannerTexto: document.getElementById('tienda-banner-texto'),
        btnProbarCorredorTienda: document.getElementById('btn-probar-corredor-tienda'),
        filtroTiendaTodos: document.getElementById('filtro-tienda-todos'),
        filtroTiendaEquipo: document.getElementById('filtro-tienda-equipo'),
        filtroTiendaBloqueados: document.getElementById('filtro-tienda-bloqueados'),
        filtroTiendaCosmeticos: document.getElementById('filtro-tienda-cosmeticos'),
        btnResultadosTienda: document.getElementById('btn-resultados-tienda'),
        resInvitacionHistoria: document.getElementById('res-invitacion-historia'),
        menuMonedas: document.getElementById('menu-monedas'),
        menuRecord: document.getElementById('menu-record'),
        inputNombreJugador: document.getElementById('input-nombre-jugador'),
        btnGuardarNombre: document.getElementById('btn-guardar-nombre'),
        linkContactoMenu: document.getElementById('link-contacto-menu'),
        linkContactoLicencia: document.getElementById('link-contacto-licencia'),
        menuPilotoActual: document.getElementById('menu-piloto-actual'),
        menuPilotoIcono: document.getElementById('menu-piloto-icono'),
        menuDonTexto: document.getElementById('menu-don-texto'),
        menuDonStats: document.getElementById('menu-don-stats'),
        menuReto21: document.getElementById('menu-reto-21'),
        badgeTiendaNuevo: document.getElementById('badge-tienda-nuevo'),
        menuVersiculoTexto: document.getElementById('menu-versiculo-texto'),
        menuVersiculoCita: document.getElementById('menu-versiculo-cita'),
        btnMute: document.getElementById('btn-mute'),
        btnHudMute: document.getElementById('btn-hud-mute'),
        btnPausaMute: document.getElementById('btn-pausa-mute'),
        rangeVolMusicaMenu: document.getElementById('range-vol-musica-menu'),
        rangeVolSfxMenu: document.getElementById('range-vol-sfx-menu'),
        lblVolMusicaMenu: document.getElementById('lbl-vol-musica-menu'),
        lblVolSfxMenu: document.getElementById('lbl-vol-sfx-menu'),
        rangeVolMusicaPausa: document.getElementById('range-vol-musica-pausa'),
        rangeVolSfxPausa: document.getElementById('range-vol-sfx-pausa'),
        lblVolMusicaPausa: document.getElementById('lbl-vol-musica-pausa'),
        lblVolSfxPausa: document.getElementById('lbl-vol-sfx-pausa'),
        btnDificultad: document.getElementById('btn-dificultad'),
        btnAutoGas: document.getElementById('btn-auto-gas'),
        btnSensibilidad: document.getElementById('btn-sensibilidad'),
        btnAsistenciaGiro: document.getElementById('btn-asistencia-giro'),
        btnFantasma: document.getElementById('btn-fantasma'),
        selectCalidad: document.getElementById('select-calidad'),
        selectPista: document.getElementById('select-pista'),
        pistaSubtitulo: document.getElementById('pista-subtitulo'),
        modalLore: document.getElementById('modal-lore-personaje'),
        loreNombre: document.getElementById('lore-nombre'),
        loreTitulo: document.getElementById('lore-titulo'),
        loreDonNombre: document.getElementById('lore-don-nombre'),
        loreDonDesc: document.getElementById('lore-don-desc'),
        loreHistoria: document.getElementById('lore-historia-texto'),
        loreCita: document.getElementById('lore-cita'),
        btnCerrarLore: document.getElementById('btn-cerrar-lore'),
        modalMatchmaking: document.getElementById('modal-matchmaking'),
        matchmakingLista: document.getElementById('matchmaking-lista'),
        matchmakingBarra: document.getElementById('matchmaking-barra'),
        btnSaltarMatchmaking: document.getElementById('btn-saltar-matchmaking'),
        hudMultiChat: document.getElementById('hud-multi-chat'),
        hudCelebracion: document.getElementById('hud-celebracion'),
        overlayModoFoto: document.getElementById('overlay-modo-foto'),
        celebIcono: document.getElementById('celeb-icono'),
        celebTitulo: document.getElementById('celeb-titulo'),
        celebSubtitulo: document.getElementById('celeb-subtitulo'),
        celebPodioChips: document.getElementById('celeb-podio-chips'),
        btnSaltarCelebracion: document.getElementById('btn-saltar-celebracion'),
        tacoArco: document.getElementById('taco-arco-relleno'),
        tacoAguja: document.getElementById('taco-aguja'),
        tacoBoostBadge: document.getElementById('taco-boost-badge'),
        resMedallaBadge: document.getElementById('res-medalla-badge'),
        tituloResultados: document.getElementById('titulo-resultados'),
        resPistaInfo: document.getElementById('res-pista-info'),
        resHazanasChips: document.getElementById('res-hazanas-chips'),
        resGranPremio: document.getElementById('res-gran-premio'),
        resTriviaBiblica: document.getElementById('res-trivia-biblica'),
        btnCompartirRecord: document.getElementById('btn-compartir-record'),
        btnShowroomPrev: document.getElementById('btn-showroom-prev'),
        btnShowroomNext: document.getElementById('btn-showroom-next'),
        btnShowroomVolver: document.getElementById('btn-showroom-volver'),
        btnVolverJugar: document.getElementById('btn-volver-jugar'),
        btnSiguienteCircuito: document.getElementById('btn-siguiente-circuito'),
        resPosicion: document.getElementById('res-posicion'),
        resTiempo: document.getElementById('res-tiempo'),
        resMonedas: document.getElementById('res-monedas'),
        resRecord: document.getElementById('res-record'),
        resDesbloqueos: document.getElementById('res-desbloqueos'),
        resVersiculoTexto: document.getElementById('res-versiculo-texto'),
        resVersiculoCita: document.getElementById('res-versiculo-cita'),
        pantallaBienvenidaRegalo: document.getElementById('pantalla-bienvenida-regalo'),
        btnAbrirRegaloEntrar: document.getElementById('btn-abrir-regalo-entrar'),
        btnRegaloLeerCarta: document.getElementById('btn-regalo-leer-carta'),
        modalDedicatoria: document.getElementById('modal-dedicatoria'),
        btnAbrirDedicatoria: document.getElementById('btn-abrir-dedicatoria'),
        btnCerrarDedicatoria: document.getElementById('btn-cerrar-dedicatoria'),
        btnDedicatoriaPistaSusi: document.getElementById('btn-dedicatoria-pista-susi'),
        modalLicencia: document.getElementById('modal-licencia'),
        btnAbrirLicencia: document.getElementById('btn-abrir-licencia'),
        btnCerrarLicencia: document.getElementById('btn-cerrar-licencia'),
        // Sistema de Discipulado y Retención Diaria
        modalDiscipulado: document.getElementById('modal-discipulado'),
        btnAbrirDiscipulado: document.getElementById('btn-abrir-discipulado'),
        btnCerrarDiscipulado: document.getElementById('btn-cerrar-discipulado'),
        btnReclamarDevocional: document.getElementById('btn-reclamar-devocional'),
        badgeRachaMenu: document.getElementById('badge-racha-menu'),
        discipuladoRachaTexto: document.getElementById('discipulado-racha-texto'),
        rachaSemanaPills: document.getElementById('racha-indicadores-semana'),
        devTemaTexto: document.getElementById('dev-tema-texto'),
        devTituloTexto: document.getElementById('dev-titulo-texto'),
        devVersiculoTexto: document.getElementById('dev-versiculo-texto'),
        devCitaTexto: document.getElementById('dev-cita-texto'),
        devReflexionTexto: document.getElementById('dev-reflexion-texto'),
        devOracionTexto: document.getElementById('dev-oracion-texto'),
        desafioTitulo: document.getElementById('desafio-titulo'),
        desafioDesc: document.getElementById('desafio-desc'),
        desafioRecompensaBadge: document.getElementById('desafio-recompensa-badge'),
        desafioEstadoTexto: document.getElementById('desafio-estado-texto'),
        contadorGemas: document.getElementById('contador-gemas-coleccion'),
        listaVersiculosColeccionados: document.getElementById('lista-versiculos-coleccionados'),
        resDesafioBanner: document.getElementById('res-desafio-banner'),
        resMensajeDiscipulado: document.getElementById('res-mensaje-discipulado'),
        // Vitrina de Trofeos e Insignias Celestes
        btnAbrirTrofeos: document.getElementById('btn-abrir-trofeos'),
        modalTrofeos: document.getElementById('modal-trofeos'),
        tituloTrofeos: document.getElementById('titulo-trofeos'),
        btnCerrarTrofeos: document.getElementById('btn-cerrar-trofeos'),
        gridCopasCircuitos: document.getElementById('grid-copas-circuitos'),
        gridInsigniasVitrina: document.getElementById('grid-insignias-vitrina'),
        contadorInsigniasVitrina: document.getElementById('contador-insignias-vitrina'),
        statCarrerasTotal: document.getElementById('stat-carreras-total'),
        statVictoriasTotal: document.getElementById('stat-victorias-total'),
        statMiniTurbosTotal: document.getElementById('stat-miniturbos-total'),
        statMonedasTotal: document.getElementById('stat-monedas-total'),
        hudLineasVelocidad: document.getElementById('hud-lineas-velocidad'),
        hudMiniTurboBanner: document.getElementById('hud-miniturbo-banner'),
        miniTurboTexto: document.getElementById('miniturbo-texto'),
        miniTurboTierIcono: document.getElementById('miniturbo-tier-icono'),
        hudDialogoHistoria: document.getElementById('hud-dialogo-historia'),
        dialogoHistoriaAvatar: document.getElementById('dialogo-historia-avatar'),
        dialogoHistoriaSpeaker: document.getElementById('dialogo-historia-speaker'),
        dialogoHistoriaTexto: document.getElementById('dialogo-historia-texto'),
        modalCronicas: document.getElementById('modal-cronicas-historia'),
        modalPrologo: document.getElementById('modal-prologo-historia'),
        modalEpilogo: document.getElementById('modal-epilogo-historia'),
        btnAbrirCronicas: document.getElementById('btn-abrir-cronicas'),
        btnPausaLadoPoder: document.getElementById('btn-pausa-lado-poder')
      };

      if (this.els.btnPausaLadoPoder) {
        this.els.btnPausaLadoPoder.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (window.CK.Storage && window.CK.Storage.perfil) {
            window.CK.Storage.perfil.ladoPoderIzq = !window.CK.Storage.perfil.ladoPoderIzq;
            if (window.CK.Storage.guardar) window.CK.Storage.guardar();
          }
          self.actualizarMenuInfo();
        });
      }

      var self = this;
      var guardarNombreJugadorUI = function (conFeedback) {
        if (!self.els.inputNombreJugador || !window.CK.Storage || !window.CK.Storage.setNombreJugador) return;
        var limpio = window.CK.Storage.setNombreJugador(self.els.inputNombreJugador.value || '');
        self.els.inputNombreJugador.value = limpio;
        self.actualizarMenuInfo();
        if (conFeedback && self.els.btnGuardarNombre) {
          if (window.CK.Audio && window.CK.Audio.sfxMoneda) window.CK.Audio.sfxMoneda();
          self.els.btnGuardarNombre.textContent = limpio ? '✓ Guardado' : '✓ Borrado';
          self.els.btnGuardarNombre.classList.add('guardado');
          clearTimeout(self._timerNombreOk);
          self._timerNombreOk = setTimeout(function () {
            if (self.els.btnGuardarNombre) {
              self.els.btnGuardarNombre.textContent = '✓ Guardar';
              self.els.btnGuardarNombre.classList.remove('guardado');
            }
          }, 1600);
        }
      };
      if (this.els.btnGuardarNombre) {
        this.els.btnGuardarNombre.addEventListener('click', function () {
          guardarNombreJugadorUI(true);
        });
      }
      if (this.els.inputNombreJugador) {
        this.els.inputNombreJugador.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            guardarNombreJugadorUI(true);
            self.els.inputNombreJugador.blur();
          }
        });
        this.els.inputNombreJugador.addEventListener('blur', function () {
          guardarNombreJugadorUI(false);
        });
      }
      if (this.els.btnAbrirCronicas) {
        this.els.btnAbrirCronicas.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (window.CK.Story) window.CK.Story.abrirCronicas();
        });
      }
      if (this.els.btnAbrirTrofeos) {
        this.els.btnAbrirTrofeos.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.abrirTrofeos();
        });
      }
      if (this.els.btnCompartirRecord) {
        this.els.btnCompartirRecord.addEventListener('click', function () {
          if (window.CK.Game && window.CK.Game.compartirPostalResultado) {
            window.CK.Game.compartirPostalResultado();
          }
        });
      }
      if (this.els.btnShowroomPrev) {
        this.els.btnShowroomPrev.addEventListener('click', function () {
          if (window.CK.Game && window.CK.Game.navegarShowroom) window.CK.Game.navegarShowroom(-1);
        });
      }
      if (this.els.btnShowroomNext) {
        this.els.btnShowroomNext.addEventListener('click', function () {
          if (window.CK.Game && window.CK.Game.navegarShowroom) window.CK.Game.navegarShowroom(1);
        });
      }
      if (this.els.btnShowroomVolver) {
        this.els.btnShowroomVolver.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (window.CK.Game && window.CK.Game.salirShowroomCorredor) window.CK.Game.salirShowroomCorredor(true);
        });
      }
      var btnShowroomAccion = document.getElementById('btn-showroom-accion');
      if (btnShowroomAccion) {
        btnShowroomAccion.addEventListener('click', function () {
          if (window.CK.Game && window.CK.Game.accionShowroomActual) {
            window.CK.Game.accionShowroomActual();
          }
        });
      }
      if (this.els.btnCerrarTrofeos) {
        this.els.btnCerrarTrofeos.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.cerrarTrofeos();
        });
      }
      if (this.els.tabModoHistoria) {
        this.els.tabModoHistoria.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (window.CK.Story) window.CK.Story.capituloEnCarrera = null;
          window.CK.Storage.setHistoriaModoActivo(true);
          if (window.CK.Game && window.CK.Game.estado === 'MENU' && window.CK.Story && window.CK.Track) {
            var capTab = window.CK.Story.obtenerCapituloActual();
            if (capTab && capTab.pistaId && window.CK.Track.idPistaActual !== capTab.pistaId) {
              window.CK.Track.inicializar(window.CK.Game.scene, window.CK.Game.modoCalidad, capTab.pistaId);
              window.CK.Game.sincronizarAmbientePista();
            }
          }
          self.actualizarMenuInfo();
        });
      }
      if (this.els.tabModoLibre) {
        this.els.tabModoLibre.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (window.CK.Story) window.CK.Story.capituloEnCarrera = null;
          window.CK.Storage.setHistoriaModoActivo(false);
          if (window.CK.Game && window.CK.Game.estado === 'MENU' && window.CK.Track) {
            var pLibre = window.CK.Storage.perfil.pistaSeleccionada || 'calles_oro';
            if (window.CK.Track.idPistaActual !== pLibre) {
              window.CK.Track.inicializar(window.CK.Game.scene, window.CK.Game.modoCalidad, pLibre);
              window.CK.Game.sincronizarAmbientePista();
            }
          }
          self.actualizarMenuInfo();
        });
      }
      if (this.els.btnAbrirDiscipulado) {
        this.els.btnAbrirDiscipulado.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.abrirDiscipulado();
        });
      }
      if (this.els.btnCerrarDiscipulado) {
        this.els.btnCerrarDiscipulado.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.cerrarDiscipulado();
        });
      }
      if (this.els.btnReclamarDevocional) {
        this.els.btnReclamarDevocional.addEventListener('click', function () {
          var res = window.CK.Storage.reclamarDevocionalDiario();
          if (res.exito) {
            if (window.CK.Audio && window.CK.Audio.sfxBendicion) {
              window.CK.Audio.sfxBendicion();
            } else if (window.CK.Audio && window.CK.Audio.sfxMoneda) {
              window.CK.Audio.sfxMoneda();
            }
            self.renderizarDiscipulado();
            self.actualizarMenuInfo();
          }
        });
      }
      if (this.els.btnAbrirRegaloEntrar) {
        this.els.btnAbrirRegaloEntrar.addEventListener('click', function () {
          if (window.CK.Audio) {
            window.CK.Audio.iniciarEnInteraccion();
            if (window.CK.Audio.sfxPilotoAuto) window.CK.Audio.sfxPilotoAuto();
          }
          self.cerrarBienvenidaRegalo(false);
        });
      }
      if (this.els.btnCerrarOrientacion) {
        this.els.btnCerrarOrientacion.addEventListener('click', function () {
          if (self.els.avisoOrientacion) {
            self.els.avisoOrientacion.classList.add('descartado');
          }
        });
      }
      var vincularVolMusica = function (elInput) {
        if (!elInput) return;
        elInput.addEventListener('input', function () {
          var v = parseInt(elInput.value, 10);
          if (window.CK.Audio) {
            window.CK.Audio.iniciarEnInteraccion();
            if (window.CK.Audio.setVolumenMusica) window.CK.Audio.setVolumenMusica(v);
          }
          self.sincronizarMezcladorAudio();
        });
      };
      var vincularVolSfx = function (elInput) {
        if (!elInput) return;
        elInput.addEventListener('input', function () {
          var v = parseInt(elInput.value, 10);
          if (window.CK.Audio) {
            window.CK.Audio.iniciarEnInteraccion();
            if (window.CK.Audio.setVolumenSfx) window.CK.Audio.setVolumenSfx(v);
          }
          self.sincronizarMezcladorAudio();
        });
        elInput.addEventListener('change', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        });
      };
      vincularVolMusica(this.els.rangeVolMusicaMenu);
      vincularVolMusica(this.els.rangeVolMusicaPausa);
      vincularVolSfx(this.els.rangeVolSfxMenu);
      vincularVolSfx(this.els.rangeVolSfxPausa);
      if (this.els.btnRegaloLeerCarta) {
        this.els.btnRegaloLeerCarta.addEventListener('click', function () {
          if (window.CK.Audio) {
            window.CK.Audio.iniciarEnInteraccion();
          }
          self.cerrarBienvenidaRegalo(true);
        });
      }
      if (this.els.btnAbrirDedicatoria) {
        this.els.btnAbrirDedicatoria.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.abrirDedicatoria();
        });
      }
      if (this.els.btnCerrarDedicatoria) {
        this.els.btnCerrarDedicatoria.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.cerrarDedicatoria();
        });
      }
      if (this.els.btnDedicatoriaPistaSusi) {
        this.els.btnDedicatoriaPistaSusi.addEventListener('click', function () {
          if (window.CK.Audio) {
            window.CK.Audio.iniciarEnInteraccion();
            if (window.CK.Audio.sfxBendicion) window.CK.Audio.sfxBendicion();
          }
          self.cerrarDedicatoria();
          if (window.CK.Storage) {
            if (window.CK.Storage.setHistoriaModoActivo) window.CK.Storage.setHistoriaModoActivo(false);
            var pistaSusi = window.CK.Storage.setPista('islas_planeta_azul');
            if (window.CK.Game && window.CK.Game.estado === 'MENU' && window.CK.Track) {
              window.CK.Track.inicializar(window.CK.Game.scene, window.CK.Game.modoCalidad, pistaSusi);
              window.CK.Game.sincronizarAmbientePista();
            }
          }
          self.actualizarMenuInfo();
        });
      }
      if (this.els.btnAbrirLicencia) {
        this.els.btnAbrirLicencia.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (self.els.modalLicencia) self.els.modalLicencia.classList.remove('oculto');
        });
      }
      if (this.els.btnCerrarLicencia) {
        this.els.btnCerrarLicencia.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (self.els.modalLicencia) self.els.modalLicencia.classList.add('oculto');
        });
      }
      if (this.els.btnDificultad) {
        this.els.btnDificultad.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          window.CK.Storage.toggleDificultad();
          self.actualizarMenuInfo();
        });
      }
      if (this.els.btnSensibilidad) {
        this.els.btnSensibilidad.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          window.CK.Storage.toggleSensibilidad();
          self.actualizarMenuInfo();
        });
      }
      if (this.els.btnAsistenciaGiro) {
        this.els.btnAsistenciaGiro.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          window.CK.Storage.toggleAsistenciaGiro();
          self.actualizarMenuInfo();
        });
      }
      if (this.els.btnCerrarLore) {
        this.els.btnCerrarLore.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.cerrarLorePersonaje();
        });
      }
      if (this.els.btnModoLibreTipo) {
        this.els.btnModoLibreTipo.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          window.CK.Storage.toggleModoCarreraLibre();
          self.actualizarMenuInfo();
        });
      }
      if (this.els.btnVueltasConfig) {
        this.els.btnVueltasConfig.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          window.CK.Storage.toggleVueltasConfig();
          self.actualizarMenuInfo();
        });
      }
      if (this.els.btnRotarVersiculo) {
        this.els.btnRotarVersiculo.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.rotarVersiculoMenu();
        });
      }
      if (this.els.btnVistaPreviaMenu) {
        this.els.btnVistaPreviaMenu.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.toggleVistaPreviaMenu(true);
        });
      }
      if (this.els.btnSalirVista3d) {
        this.els.btnSalirVista3d.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.toggleVistaPreviaMenu(false);
        });
      }
      var filtrosBtns = [this.els.filtroTiendaTodos, this.els.filtroTiendaEquipo, this.els.filtroTiendaBloqueados, this.els.filtroTiendaCosmeticos];
      for (var fb = 0; fb < filtrosBtns.length; fb++) {
        (function (btnF) {
          if (!btnF) return;
          btnF.addEventListener('click', function () {
            if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
            self.filtroTienda = btnF.getAttribute('data-filtro') || 'TODOS';
            self.renderizarTienda();
          });
        })(filtrosBtns[fb]);
      }
      if (this.els.btnProbarCorredorTienda) {
        this.els.btnProbarCorredorTienda.addEventListener('click', function () {
          if (window.CK.Audio) {
            window.CK.Audio.iniciarEnInteraccion();
            if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          }
          if (window.CK.Story) window.CK.Story.capituloEnCarrera = null;
          if (window.CK.Game && window.CK.Game.iniciarSegunModoHistoria) {
            window.CK.Game.iniciarSegunModoHistoria();
          }
        });
      }

      var tabModalBtns = document.querySelectorAll('.modal-tab-btn[data-tab-grupo]');
      for (var mtb = 0; mtb < tabModalBtns.length; mtb++) {
        (function (btnTab) {
          btnTab.addEventListener('click', function () {
            if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
            var grp = btnTab.getAttribute('data-tab-grupo');
            var targetPanel = btnTab.getAttribute('data-tab-panel');
            self.seleccionarTabModal(grp, targetPanel);
          });
        })(tabModalBtns[mtb]);
      }

      // Cerrar cualquier modal haciendo clic fuera de su tarjeta (fondo oscuro)
      var vincularCierreFondo = function (elModal, fnCerrar) {
        if (!elModal) return;
        elModal.addEventListener('click', function (e) {
          if (e.target === elModal) {
            fnCerrar();
          }
        });
      };
      vincularCierreFondo(this.els.modalLore, function () { self.cerrarLorePersonaje(); });
      vincularCierreFondo(this.els.modalDedicatoria, function () { self.cerrarDedicatoria(); });
      vincularCierreFondo(this.els.modalLicencia, function () {
        if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        if (self.els.modalLicencia) self.els.modalLicencia.classList.add('oculto');
      });
      vincularCierreFondo(this.els.modalDiscipulado, function () { self.cerrarDiscipulado(); });
      vincularCierreFondo(this.els.modalTrofeos, function () { self.cerrarTrofeos(); });
      vincularCierreFondo(this.els.modalCronicas, function () {
        if (window.CK.Story && window.CK.Story.cerrarCronicas) window.CK.Story.cerrarCronicas();
      });
      vincularCierreFondo(this.els.modalPrologo, function () {
        if (window.CK.Story && window.CK.Story.cerrarPrologo) window.CK.Story.cerrarPrologo();
      });
      vincularCierreFondo(this.els.tienda, function () {
        if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        self.actualizarMenuInfo();
        self.mostrarPantalla('MENU');
      });
      vincularCierreFondo(this.els.modalPausa, function () {
        if (window.CK.Game && window.CK.Game.estado === 'PAUSA') {
          window.CK.Game.reanudarPartida();
        }
      });

      if (this.els.minimapa) {
        this.minimapaCtx = this.els.minimapa.getContext('2d');
      }

      if (!this.offscreenCanvas) {
        this.offscreenCanvas = document.createElement('canvas');
        this.offscreenCanvas.width = 150;
        this.offscreenCanvas.height = 150;
        this.offscreenCtx = this.offscreenCanvas.getContext('2d');
      }

      this.resetearCache();
      this.aplicarEdicionVisual();
      this.rotarVersiculoMenu();
    },

    seleccionarTabModal: function (grupo, idPanelActivo) {
      if (!grupo || !idPanelActivo) return;
      var btns = document.querySelectorAll('.modal-tab-btn[data-tab-grupo="' + grupo + '"]');
      for (var i = 0; i < btns.length; i++) {
        var activo = (btns[i].getAttribute('data-tab-panel') === idPanelActivo);
        btns[i].classList.toggle('activo', activo);
        btns[i].setAttribute('aria-selected', activo ? 'true' : 'false');
      }
      var panels = document.querySelectorAll('.modal-tab-panel[data-tab-grupo="' + grupo + '"]');
      for (var j = 0; j < panels.length; j++) {
        panels[j].classList.toggle('oculto', panels[j].id !== idPanelActivo);
      }
    },

    aplicarEdicionVisual: function () {
      var esSusi = !!(window.CK.esEdicionRegaloSusi && window.CK.esEdicionRegaloSusi());
      if (!esSusi) return;

      if (this.els.btnAbrirDedicatoria) {
        this.els.btnAbrirDedicatoria.setAttribute('aria-label', 'Abrir dedicatoria especial de 1er aniversario de bodas para Susi');
        this.els.btnAbrirDedicatoria.innerHTML =
          '<span class="icono-amor">💝</span> Para <strong>Susi</strong> · <em>1.er Aniv.</em> <span class="badge-leer-carta">💌 Carta</span>';
      }
      var resHistTxt = document.getElementById('res-historia-texto');
      if (resHistTxt) {
        resHistTxt.innerHTML = '📖 <strong>¿Sabías que existe un Modo Historia?</strong> Vive 13 capítulos (3 Temporadas) con cartas especiales de aniversario, travesías largas y retos únicos.';
      }
      var titCron = document.getElementById('titulo-cronicas');
      if (titCron) titCron.textContent = 'Crónicas del Peregrino & Pacto de Amor';
      var subCron = document.getElementById('cronicas-subtitulo');
      if (subCron) subCron.textContent = 'Un viaje de fe, compañerismo y consagración a Dios · Regalo de Efraín a su amada Susi';
      var btnFotoFirma = document.getElementById('btn-foto-firma');
      if (btnFotoFirma) {
        btnFotoFirma.textContent = '💍 Firma: SÍ';
        btnFotoFirma.setAttribute('aria-label', 'Incluir dedicatoria de aniversario en la postal');
      }
    },

    obtenerVersiculoAleatorioNoRepetido: function () {
      var lista = window.CK.CONFIG.VERSICULOS || [];
      if (!lista.length) {
        return { texto: '«¿No saben que los que corren en el estadio, todos en verdad corren, pero solo uno obtiene el premio? Corran de tal modo que ganen.»', cita: '1 Corintios 9:24 (NBLA)' };
      }
      var idx = Math.floor(Math.random() * lista.length);
      if (lista.length > 1 && idx === this.ultimoIndiceVersiculo) {
        idx = (idx + 1 + Math.floor(Math.random() * (lista.length - 1))) % lista.length;
      }
      this.ultimoIndiceVersiculo = idx;
      return lista[idx];
    },

    rotarVersiculoMenu: function () {
      var v = this.obtenerVersiculoAleatorioNoRepetido();
      if (this.els.menuVersiculoTexto) this.els.menuVersiculoTexto.textContent = v.texto;
      if (this.els.menuVersiculoCita) this.els.menuVersiculoCita.textContent = '— ' + v.cita;
    },

    mostrarVersiculoEnCarrera: function () {
      // Desactivado durante la conducción para mantener la vista 100% despejada
    },

    mostrarRebaseDeFe: function (info) {
      if (!info || !this.mostrarFeedbackRapido) return;
      var nom = info.nombre ? (' A ' + info.nombre) : '';
      var monTxt = ' +' + (info.monedas || 5) + ' 🪙';
      var texto = '';
      var estilo = 'estilo-turbo';
      if (info.esLiderato) {
        texto = '👑 ¡LIDERATO!' + (info.nombre ? (' PASASTE A ' + info.nombre) : '') + monTxt;
        estilo = 'estilo-turbo';
      } else if (info.racha && info.racha >= 3) {
        texto = '⚡ ¡TRIPLE REBASE ×' + info.racha + nom + '!' + monTxt;
        estilo = 'estilo-turbo';
      } else if (info.racha === 2) {
        texto = '🔥 ¡DOBLE REBASE' + nom + '!' + monTxt;
        estilo = 'estilo-turbo';
      } else if (info.fueRasante) {
        texto = '💨 ¡REBASE RASANTE' + nom + '!' + monTxt;
        estilo = 'estilo-anillo';
      } else {
        texto = '🚀 ¡REBASE' + nom + '!' + monTxt;
        estilo = 'estilo-anillo';
      }
      this.mostrarFeedbackRapido(texto, estilo);
    },

    notificarPoderRival: function () {
      // Silenciado para evitar ruido visual de textos constantes durante la carrera
    },

    resetearCache: function () {
      this.cache.posicion = '';
      this.cache.vuelta = '';
      this.cache.monedas = -1;
      this.cache.tiempo = '';
      this.cache.item = 'NONE';
      this.cache.velocidad = -1;
      this.cache.cuenta = '';
      this.cache.terreno = '';
      this.cache.top3Key = '';
      this.cache.avatarId = '';
      this.cache.contravia = false;
      this.cache.tacoBoostTxt = '';
      this.cache.poderEstadoTxt = '';
      this.cache.poderEstadoPct = -1;
      this.cache.escudoTxt = '';
      this.cache.lineasVelKey = '';
      this.cache.touchItemTxt = '✨ PODER';
      this.cache.touchItemTema = '';
      this.cache.objetivoTxt = '';
      this.cache.objetivoOk = false;
      this.cache.objetivoVis = false;
      this.cache.angelClase = 'hud-angel-copiloto oculto';
      this.cache.angelArrow = '';
      this.cache.angelMsg = '';
      this.cache.angelNivelKey = 'angel-intensidad-barras oculto';
      this.cache.angelPrioridad = 0;
      this.cache.angelHoldHasta = 0;
      this.cache.ultimaVuelta = false;
      this.cache.ultimoRankNum = 99;
      this.cache.dueloGapKey = '';
      this.cache.progresoPct = -1;
      this.cache.tacoTierClase = '';
      this.cache.lockKey = '';
      this.cache.itemDoble = false;
      this.cache.flancoKey = '';
      this.cache.driftBarKey = '';
      this.cache.vueloKey = '';
      if (this.els.hudSemaforo) {
        this.els.hudSemaforo.classList.add('oculto');
        this.els.hudSemaforo.classList.remove('salida-lista');
      }
      if (this.els.hudVueloBadge) {
        this.els.hudVueloBadge.className = 'hud-vuelo-badge oculto';
      }
      if (this.els.hudLadoIzq) this.els.hudLadoIzq.className = 'hud-flanco-alerta flanco-izq oculto';
      if (this.els.hudLadoDer) this.els.hudLadoDer.className = 'hud-flanco-alerta flanco-der oculto';
      if (this.els.hudDriftBarra) this.els.hudDriftBarra.classList.add('oculto');
      if (this.els.hudDriftFill) {
        this.els.hudDriftFill.style.width = '0%';
        this.els.hudDriftFill.className = 'hud-drift-fill';
      }
      if (this.els.btnTouchDerrape) {
        this.els.btnTouchDerrape.classList.remove('drift-tier-1', 'drift-tier-2', 'drift-tier-3');
      }
      if (this.ruletaItemTimer) {
        clearInterval(this.ruletaItemTimer);
        this.ruletaItemTimer = null;
      }
      this.ruletaActiva = false;
      if (this.hitmarkerTimer) {
        clearTimeout(this.hitmarkerTimer);
        this.hitmarkerTimer = null;
      }
      if (this.els.hudLockBadge) {
        this.els.hudLockBadge.className = 'hud-lock-badge oculto';
      }
      if (this.els.itemDoble) {
        this.els.itemDoble.classList.add('oculto');
      }
      if (this.els.hudHitmarker) {
        this.els.hudHitmarker.className = 'hud-hitmarker oculto';
      }
      if (this.els.itemSlot) {
        this.els.itemSlot.classList.remove('blanco-fijado', 'blanco-optimo', 'item-doble-activo', 'girando-ruleta');
      }
      if (this.els.btnTouchItem) {
        this.els.btnTouchItem.classList.remove('blanco-fijado');
      }
      if (this.els.hudDueloGap) {
        this.els.hudDueloGap.className = 'hud-duelo-gap oculto';
        this.els.hudDueloGap.textContent = '';
      }
      if (this.els.hudCarreraProgresoFill) {
        this.els.hudCarreraProgresoFill.style.width = '0%';
      }
      if (this.els.bannerCentral) {
        this.els.bannerCentral.classList.remove('ultima-vuelta');
      }
      if (this.feedbackRapidoTimer) {
        clearTimeout(this.feedbackRapidoTimer);
        this.feedbackRapidoTimer = null;
      }
      if (this.els.hudFeedbackRapido) {
        this.els.hudFeedbackRapido.className = 'hud-feedback-rapido oculto';
      }
      if (this.els.cuentaTip) {
        this.els.cuentaTip.classList.add('oculto');
      }
      if (this.els.avisoContraVia) {
        this.els.avisoContraVia.classList.add('oculto');
      }
      if (this.els.rebaseFeBanner) {
        this.els.rebaseFeBanner.classList.add('oculto');
      }
      if (this.els.tacoAguja) {
        this.els.tacoAguja.setAttribute('x2', '18.0');
        this.els.tacoAguja.setAttribute('y2', '56.0');
      }
      if (this.els.tacoArco) {
        this.els.tacoArco.style.strokeDashoffset = 129;
      }
      if (this.els.tacoBoostBadge) {
        this.els.tacoBoostBadge.classList.add('oculto');
      }
      if (this.els.hudLineasVelocidad) {
        this.els.hudLineasVelocidad.classList.add('oculto');
        this.els.hudLineasVelocidad.classList.remove('activo');
      }
      if (this.els.hudMiniTurboBanner) {
        this.els.hudMiniTurboBanner.classList.add('oculto');
      }
      if (this.els.hudPoderEstado) {
        this.els.hudPoderEstado.classList.add('oculto');
      }
      if (this.els.hudEscudoBadge) {
        this.els.hudEscudoBadge.classList.add('oculto');
      }
      if (this.els.hudObjetivoVivo) {
        this.els.hudObjetivoVivo.classList.add('oculto');
      }
      aplicarTemaControlItem(this.els.itemSlot, null);
      aplicarTemaControlItem(this.els.btnTouchItem, null);
      aplicarTemaControlItem(this.els.btnPoderLateral, null);
      if (this.els.btnTouchItem) {
        this.els.btnTouchItem.textContent = '✨';
      }
      if (this.els.btnPoderLateral) {
        this.els.btnPoderLateral.classList.add('oculto');
        this.els.btnPoderLateral.classList.remove('blanco-fijado', 'alerta-defensa', 'pulso-item', 'pulso-activacion', 'activo');
      }
      if (this.els.btnPoderLateralDoble) {
        this.els.btnPoderLateralDoble.classList.add('oculto');
      }
      if (this.els.btnPoderLateralMira) {
        this.els.btnPoderLateralMira.textContent = '🎯';
        this.els.btnPoderLateralMira.classList.add('oculto');
      }
      if (this.els.btnSalidaTurbo) {
        this.els.btnSalidaTurbo.classList.add('oculto');
        this.els.btnSalidaTurbo.classList.remove('ventana-optima', 'cargado', 'activo');
        if (this.els.btnSalidaTurboTxt) this.els.btnSalidaTurboTxt.textContent = 'ACELERAR';
      }
      if (this.els.hudAngelCopiloto) {
        this.els.hudAngelCopiloto.className = 'hud-angel-copiloto oculto';
      }
      if (this.els.angelFlechaBox) {
        this.els.angelFlechaBox.classList.add('oculto');
      }
      if (this.els.angelIntensidadBarras) {
        this.els.angelIntensidadBarras.className = 'angel-intensidad-barras oculto';
      }
      if (this.els.angelCopilotoMsg) {
        this.els.angelCopilotoMsg.textContent = '';
      }
      if (this._timeoutDialogo) {
        clearTimeout(this._timeoutDialogo);
        this._timeoutDialogo = null;
      }
      if (this.els.hudDialogoHistoria) {
        this.els.hudDialogoHistoria.classList.add('oculto');
      }
    },

    toggleVistaPreviaMenu: function (activar) {
      if (!this.els.menuInicio) return;
      var enVista = !!activar;
      this.els.menuInicio.classList.toggle('vista-limpia-3d', enVista);
      if (this.els.btnSalirVista3d) {
        this.els.btnSalirVista3d.classList.toggle('oculto', !enVista);
      }
    },

    mostrarPantalla: function (nombre) {
      if (!this.els.menuInicio) this.inicializar();
      if (nombre !== 'MENU') {
        this.toggleVistaPreviaMenu(false);
      }
      if (nombre !== 'TIENDA') {
        this.ultimoDesbloqueadoId = '';
        if (this.els.tiendaBannerDesbloqueo) this.els.tiendaBannerDesbloqueo.classList.add('oculto');
      }
      if (nombre === 'MENU') {
        this.rotarVersiculoMenu();
      }
      this.els.menuInicio.classList.toggle('oculto', nombre !== 'MENU');
      this.els.tienda.classList.toggle('oculto', nombre !== 'TIENDA');
      this.els.hud.classList.toggle('oculto', nombre !== 'CARRERA' && nombre !== 'CUENTA_REGRESIVA' && nombre !== 'PAUSA' && nombre !== 'CELEBRACION');
      this.els.pantallaResultados.classList.toggle('oculto', nombre !== 'RESULTADOS');
      if (this.els.modalPausa) {
        this.els.modalPausa.classList.toggle('oculto', nombre !== 'PAUSA');
      }
      if (this.els.overlayModoFoto) {
        this.els.overlayModoFoto.classList.toggle('oculto', nombre !== 'FOTO');
      }
      if (this.els.modalMatchmaking) {
        this.els.modalMatchmaking.classList.toggle('oculto', nombre !== 'MATCHMAKING');
      }
      if (this.els.hudCelebracion) {
        this.els.hudCelebracion.classList.toggle('oculto', nombre !== 'CELEBRACION');
      }
      // Al cambiar de pantalla principal, cerrar cualquier modal secundario para evitar superposiciones detrás o encima
      if (this.els.modalPrologo) {
        this.els.modalPrologo.classList.add('oculto');
      }
      if (this.els.modalEpilogo) {
        this.els.modalEpilogo.classList.add('oculto');
      }
      if (this.els.modalLore) {
        this.els.modalLore.classList.add('oculto');
      }
      if (this.els.pantallaBienvenidaRegalo) {
        this.els.pantallaBienvenidaRegalo.classList.add('oculto');
      }
      if (this.els.modalDedicatoria) {
        this.els.modalDedicatoria.classList.add('oculto');
      }
      if (this.els.modalLicencia) {
        this.els.modalLicencia.classList.add('oculto');
      }
      if (this.els.modalDiscipulado) {
        this.els.modalDiscipulado.classList.add('oculto');
      }
      if (this.els.modalTrofeos) {
        this.els.modalTrofeos.classList.add('oculto');
      }
      if (this.els.modalCronicas) {
        this.els.modalCronicas.classList.add('oculto');
      }
      if (this.els.avisoContraVia && nombre !== 'CARRERA') {
        this.els.avisoContraVia.classList.add('oculto');
        this.cache.contravia = false;
      }
      if (this.els.btnPoderLateral) {
        this.els.btnPoderLateral.classList.toggle('oculto', nombre !== 'CARRERA' || !this.cache.item);
      }
      if (this.els.btnSalidaTurbo && nombre !== 'CUENTA_REGRESIVA') {
        this.els.btnSalidaTurbo.classList.add('oculto');
      }
    },

    cerrarModalActivo: function () {
      var estaAbierto = function (el) { return !!(el && !el.classList.contains('oculto')); };
      if (this.els.menuInicio && this.els.menuInicio.classList.contains('vista-limpia-3d')) {
        this.toggleVistaPreviaMenu(false);
        return true;
      }
      if (estaAbierto(this.els.modalLore)) {
        this.cerrarLorePersonaje();
        return true;
      }
      if (estaAbierto(this.els.pantallaBienvenidaRegalo)) {
        this.cerrarBienvenidaRegalo(false);
        return true;
      }
      if (estaAbierto(this.els.modalDedicatoria)) {
        this.cerrarDedicatoria();
        return true;
      }
      if (estaAbierto(this.els.modalLicencia)) {
        if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        this.els.modalLicencia.classList.add('oculto');
        return true;
      }
      if (estaAbierto(this.els.modalDiscipulado)) {
        this.cerrarDiscipulado();
        return true;
      }
      if (estaAbierto(this.els.modalTrofeos)) {
        this.cerrarTrofeos();
        return true;
      }
      if (estaAbierto(this.els.modalCronicas) && window.CK.Story && window.CK.Story.cerrarCronicas) {
        window.CK.Story.cerrarCronicas();
        return true;
      }
      if (estaAbierto(this.els.modalPrologo) && window.CK.Story && window.CK.Story.cerrarPrologo) {
        window.CK.Story.cerrarPrologo();
        return true;
      }
      if (estaAbierto(this.els.tienda)) {
        if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        this.actualizarMenuInfo();
        this.mostrarPantalla('MENU');
        return true;
      }
      return false;
    },

    actualizarEnlacesContactoCorreo: function () {
      var perfil = (window.CK.Storage && window.CK.Storage.perfil) || {};
      var nomJug = (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '';
      var persCat = (window.CK.CONFIG && window.CK.CONFIG.PERSONAJES) || [];
      var nomPiloto = 'Moisés';
      for (var i = 0; i < persCat.length; i++) {
        if (persCat[i].id === perfil.seleccionado) {
          nomPiloto = persCat[i].nombre;
          break;
        }
      }
      var carrerasTot = perfil.carrerasTotales || 0;
      var asunto = nomJug ? ('Bless Kart — Mensaje de ' + nomJug) : 'Bless Kart — Comentarios';
      var cuerpo = nomJug
        ? ('Hola Efraín,\n\nTe escribe ' + nomJug + ' desde Bless Kart (Piloto: ' + nomPiloto + ', ' + carrerasTot + ' carreras).\n\nComentarios o ideas:\n\n\n— Enviado por ' + nomJug)
        : ('Hola Efraín,\n\nTe escribo desde Bless Kart (Piloto: ' + nomPiloto + ').\n\nComentarios o ideas:\n');
      var hrefCorreo = 'mailto:efraingbtech@gmail.com?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);
      if (this.els.linkContactoMenu) {
        this.els.linkContactoMenu.setAttribute('href', hrefCorreo);
      }
      if (this.els.linkContactoLicencia) {
        this.els.linkContactoLicencia.setAttribute('href', hrefCorreo);
      }
    },

    actualizarMenuInfo: function () {
      var perfil = window.CK.Storage.perfil;
      var nomJug = (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '';
      if (this.els.inputNombreJugador && document.activeElement !== this.els.inputNombreJugador) {
        this.els.inputNombreJugador.value = nomJug;
      }
      this.actualizarEnlacesContactoCorreo();
      if (this.els.menuMonedas) {
        this.els.menuMonedas.textContent = perfil.monedas;
      }
      // Mostrar corredor actual en el menú + insignia si hay alguno desbloqueable
      var catalogoPers = window.CK.CONFIG.PERSONAJES || [];
      var persSel = catalogoPers[0] || { nombre: 'Moisés', rasgoAvatar: 'BARBA_BLANCA' };
      var desbloqueables = 0;
      var listaDesb = perfil.personajes || [];
      for (var ip = 0; ip < catalogoPers.length; ip++) {
        var cp = catalogoPers[ip];
        if (cp.id === perfil.seleccionado) persSel = cp;
        if (listaDesb.indexOf(cp.id) === -1 && (perfil.monedas || 0) >= cp.precio) {
          desbloqueables++;
        }
      }
      if (this.els.menuPilotoActual) {
        this.els.menuPilotoActual.textContent = persSel.nombre;
      }
      if (this.els.menuPilotoIcono) {
        this.els.menuPilotoIcono.textContent = ICONOS_RASGO[persSel.rasgoAvatar] || '👑';
      }
      if (this.els.menuDonTexto) {
        var donSel = persSel.donEspiritual || { nombre: 'Gracia Celestial', desc: 'Impulso equilibrado en pista' };
        this.els.menuDonTexto.textContent = '✨ ' + donSel.nombre + ': ' + donSel.desc;
      }
      if (this.els.menuDonStats) {
        var stSel = persSel.stats || { velocidad: 1, aceleracion: 1, giro: 1 };
        this.els.menuDonStats.textContent =
          '⚡' + Math.round((stSel.velocidad || 1) * 100) +
          ' · 🚀' + Math.round((stSel.aceleracion || 1) * 100) +
          ' · 🎯' + Math.round((stSel.giro || 1) * 100);
      }
      if (this.els.badgeTiendaNuevo) {
        this.els.badgeTiendaNuevo.textContent = '+' + desbloqueables;
        this.els.badgeTiendaNuevo.classList.toggle('oculto', desbloqueables <= 0);
      }
      if (this.els.badgeTrofeosMenu) {
        var vpMenu = perfil.victoriasPistas || {};
        var pistasIds = ['calles_oro', 'penascos_agua_viva', 'rio_vida', 'monte_sion', 'autopista_cielos', 'islas_planeta_azul', 'cristales_alba', 'finca_sueno'];
        var copasGanadas = 0;
        for (var iv = 0; iv < pistasIds.length; iv++) {
          if ((vpMenu[pistasIds[iv]] || 0) > 0) copasGanadas++;
        }
        this.els.badgeTrofeosMenu.textContent = copasGanadas + '/' + pistasIds.length;
      }
      if (this.els.badgeRachaMenu) {
        var racha = perfil.rachaDias || 1;
        var reclamado = !!perfil.devocionalHoyReclamado;
        this.els.badgeRachaMenu.textContent = (reclamado ? '✓ ' : '🔥 ') + racha;
      }
      if (this.els.menuReto21 && window.CK.Storage && window.CK.Storage.obtenerEstadoRetoDia21) {
        var st21 = window.CK.Storage.obtenerEstadoRetoDia21();
        if (st21.activoHoy) {
          this.els.menuReto21.classList.remove('oculto');
          this.els.menuReto21.classList.toggle('completado', !!st21.completadoMes);
          this.els.menuReto21.textContent = st21.completadoMes
            ? ('💍 ✓ Reto del Día 21 completado este mes (+' + st21.premio + ' 🪙) · ¡Vuelve el próximo 21!')
            : ('💍 ¡RETO ESPECIAL DEL DÍA 21! · Llega al Top 3 hoy y gana +' + st21.premio + ' 🪙 (Solo los días 21)');
        } else {
          this.els.menuReto21.classList.add('oculto');
        }
      }
      if (this.els.menuRecord) {
        var pistaRecId = perfil.pistaSeleccionada || 'calles_oro';
        var vueltasRec = 3;
        if (perfil.historiaModoActivo && window.CK.Story) {
          var capRec = window.CK.Story.obtenerCapituloActual();
          if (capRec) {
            pistaRecId = capRec.pistaId || pistaRecId;
            vueltasRec = capRec.vueltas || 3;
          }
        } else {
          var vPref = perfil.vueltasConfig || 'AUTO';
          if (typeof vPref === 'number') {
            vueltasRec = vPref;
          } else {
            var catRec = window.CK.CONFIG.PISTAS_CATALOGO || [];
            for (var ir = 0; ir < catRec.length; ir++) {
              if (catRec[ir].id === pistaRecId) {
                vueltasRec = catRec[ir].vueltas || 3;
                break;
              }
            }
          }
        }
        var claveMenu = pistaRecId + '_' + vueltasRec;
        var mapaRecs = perfil.recordsPorCircuito || {};
        var tieneMapa = Object.keys(mapaRecs).length > 0;
        var valRec = (window.CK.Storage.obtenerRecordParaClave)
          ? window.CK.Storage.obtenerRecordParaClave(claveMenu)
          : perfil.record_tiempo;
        if (valRec >= 999 && !tieneMapa) {
          valRec = perfil.record_tiempo;
        }
        this.els.menuRecord.textContent = valRec >= 999 ? '--:--.-' : formatearTiempo(valRec);
      }
      if (this.els.btnDificultad) {
        var dif = perfil.dificultad || 'ADAPTATIVA';
        var difCfg = (window.CK.CONFIG.DIFICULTAD && window.CK.CONFIG.DIFICULTAD[dif]) || { nombre: 'Adaptativa', icono: '⚖️' };
        var nomDifCorto = (difCfg.nombre || 'Adaptativa').split(' (')[0];
        this.els.btnDificultad.textContent = (difCfg.icono || '⚖️') + ' Dificultad: ' + nomDifCorto;
      }
      var m = !!perfil.mute;
      if (this.els.btnMute) {
        this.els.btnMute.textContent = m ? '🔇 Sonido: NO' : '🔊 Sonido: SÍ';
        this.els.btnMute.setAttribute('aria-pressed', m ? 'true' : 'false');
      }
      if (this.els.btnHudMute) {
        this.els.btnHudMute.textContent = m ? '🔇' : '🔊';
        this.els.btnHudMute.setAttribute('aria-pressed', m ? 'true' : 'false');
      }
      if (this.els.btnPausaMute) {
        this.els.btnPausaMute.textContent = m ? '🔇 Sonido: NO' : '🔊 Sonido: SÍ';
        this.els.btnPausaMute.setAttribute('aria-pressed', m ? 'true' : 'false');
      }
      var ladoIzq = !!(perfil && perfil.ladoPoderIzq);
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.toggle('poder-lateral-izq', ladoIzq);
      }
      if (this.els.btnPausaLadoPoder) {
        this.els.btnPausaLadoPoder.textContent = ladoIzq ? '🎯 Botón Poder: Izquierda (Zurdo)' : '🎯 Botón Poder: Derecha';
        this.els.btnPausaLadoPoder.setAttribute('aria-pressed', ladoIzq ? 'true' : 'false');
      }
      this.sincronizarMezcladorAudio();
      if (this.els.btnAutoGas) {
        var auto = !!perfil.autoAcelerar;
        this.els.btnAutoGas.textContent = auto ? '🚀 Auto-Acelerar: SÍ' : '🕹️ Auto-Acelerar: NO';
        this.els.btnAutoGas.setAttribute('aria-pressed', auto ? 'true' : 'false');
      }
      if (this.els.btnTouchAcelerar) {
        this.els.btnTouchAcelerar.classList.toggle('oculto', !!perfil.autoAcelerar);
      }
      if (this.els.btnSensibilidad) {
        var sens = perfil.sensibilidad || 'SUAVE';
        var sensCfg = (window.CK.CONFIG.SENSIBILIDAD && window.CK.CONFIG.SENSIBILIDAD[sens]) || { nombre: sens };
        var nomSensCorto = (sensCfg.nombre || sens).split(' (')[0];
        this.els.btnSensibilidad.textContent = '🎯 Dirección: ' + nomSensCorto;
      }
      if (this.els.btnAsistenciaGiro) {
        var asist = !!perfil.asistenciaGiro;
        this.els.btnAsistenciaGiro.textContent = asist ? '🛡️ Asistencia: SÍ' : '⚠️ Asistencia: NO';
        this.els.btnAsistenciaGiro.setAttribute('aria-pressed', asist ? 'true' : 'false');
      }
      if (this.els.btnFantasma) {
        var verFan = (perfil.mostrarFantasma !== false);
        this.els.btnFantasma.textContent = verFan ? '👻 Fantasma: SÍ' : '👻 Fantasma: NO';
        this.els.btnFantasma.setAttribute('aria-pressed', verFan ? 'true' : 'false');
      }
      if (this.els.selectCalidad) {
        this.els.selectCalidad.value = perfil.calidad || 'auto';
      }
      if (this.els.selectPista) {
        this.els.selectPista.value = perfil.pistaSeleccionada || 'calles_oro';
        var catalogo = window.CK.CONFIG.PISTAS_CATALOGO || [];
        for (var i = 0; i < catalogo.length; i++) {
          if (catalogo[i].id === this.els.selectPista.value && this.els.pistaSubtitulo) {
            var vueltasPistaDef = catalogo[i].vueltas || 3;
            var medCfgSub = window.CK.CONFIG && window.CK.CONFIG.MEDALLAS_TIEMPO_PISTAS && window.CK.CONFIG.MEDALLAS_TIEMPO_PISTAS[catalogo[i].id];
            var txtOroSub = medCfgSub ? (' · 🥇 Meta Oro: ' + formatearTiempo(medCfgSub.oro)) : '';
            this.els.pistaSubtitulo.textContent = catalogo[i].subtitulo + ' · (' + vueltasPistaDef + ' vueltas base' + txtOroSub + ')';
            break;
          }
        }
      }

      var modoLibreTipo = perfil.modoCarreraLibre || 'CLASICA';
      var modosCfg = window.CK.CONFIG.MODOS_CARRERA || {};
      var modoCfg = modosCfg[modoLibreTipo] || { nombre: '🏆 Carrera Clásica' };
      if (this.els.btnModoLibreTipo) {
        this.els.btnModoLibreTipo.textContent = '🎮 ' + modoCfg.nombre;
      }

      var vueltasCfg = perfil.vueltasConfig || 'AUTO';
      if (this.els.btnVueltasConfig) {
        this.els.btnVueltasConfig.textContent = (vueltasCfg === 'AUTO')
          ? '🔁 Vueltas: Auto'
          : ('🔁 Vueltas: ' + vueltasCfg);
      }

      // Actualizar Pestañas y Tarjeta de Modo Historia
      var modoHistoria = !!perfil.historiaModoActivo;
      if (this.els.tabModoHistoria) {
        this.els.tabModoHistoria.classList.toggle('activo', modoHistoria);
        this.els.tabModoHistoria.setAttribute('aria-selected', modoHistoria ? 'true' : 'false');
      }
      if (this.els.tabModoLibre) {
        this.els.tabModoLibre.classList.toggle('activo', !modoHistoria);
        this.els.tabModoLibre.setAttribute('aria-selected', !modoHistoria ? 'true' : 'false');
      }
      if (this.els.panelModoHistoria) {
        this.els.panelModoHistoria.classList.toggle('oculto', !modoHistoria);
      }
      if (this.els.bloqueSelectorPista) {
        this.els.bloqueSelectorPista.classList.toggle('oculto', modoHistoria);
      }

      if (window.CK.Story) {
        var totalCaps = (window.CK.Story.capitulos && window.CK.Story.capitulos.length) || 5;
        var capNum = perfil.historiaCapituloActual || 1;
        var cap = window.CK.Story.obtenerCapitulo(capNum);
        var pct = window.CK.Story.calcularProgresoPorcentaje ? window.CK.Story.calcularProgresoPorcentaje() : Math.round(((capNum - 1) / totalCaps) * 100);
        if (cap) {
          var nomPista = cap.nombrePista || cap.pistaNombre || '';
          var objPos = cap.puestoObjetivo || cap.objetivoPosicion || 3;
          var vueltasCap = cap.vueltas || 3;
          if (this.els.textoProgresoHistoria) {
            this.els.textoProgresoHistoria.textContent = 'Capítulo ' + cap.numero + ' de ' + totalCaps + ' · ' + nomPista + ' (' + vueltasCap + ' v.)';
          }
          if (this.els.subtituloCapituloActual) {
            this.els.subtituloCapituloActual.textContent = cap.subtitulo || cap.titulo;
          }
          if (this.els.barraHistoriaRelleno) {
            this.els.barraHistoriaRelleno.style.width = pct + '%';
          }
          if (this.els.menuAngelTexto) {
            var saludoNom = nomJug ? (nomJug + ': ') : '';
            if (modoHistoria) {
              var extraTr = cap.modoTranquilo ? ' · Sin ataques' : '';
              this.els.menuAngelTexto.textContent = saludoNom + (cap.descObjetivo || ('Meta Top ' + objPos)) + ' (' + vueltasCap + 'v' + extraTr + ').';
            } else if (modoLibreTipo === 'GRAN_PREMIO') {
              this.els.menuAngelTexto.textContent = saludoNom + 'Gran Premio de 8 pistas por puntos (15-12-10-8-6-4-2-1).';
            } else {
              var vueltasTxt = (vueltasCfg === 'AUTO') ? 'vueltas base' : (vueltasCfg + ' vueltas');
              this.els.menuAngelTexto.textContent = saludoNom + modoCfg.nombre + ' · ' + vueltasTxt + '.';
            }
          }
        }
      }

      if (this.els.btnJugar) {
        if (modoHistoria) {
          var cNum = perfil.historiaCapituloActual || 1;
          this.els.btnJugar.textContent = '📖 Continuar Historia (Cap. ' + cNum + ')';
        } else if (modoLibreTipo === 'GRAN_PREMIO') {
          this.els.btnJugar.textContent = '👑 ¡Iniciar Gran Premio (8 Pistas)!';
        } else {
          this.els.btnJugar.textContent = '🏁 ¡A la Pista Celestial!';
        }
      }

      this.renderizarTarjetasPistasMenu();
      this.renderizarStepperHistoria();
    },

    renderizarTarjetasPistasMenu: function () {
      var cont = this.els.menuPistasGrid;
      if (!cont) return;
      var perfil = window.CK.Storage.perfil;
      var selId = perfil.pistaSeleccionada || 'calles_oro';
      var vic = perfil.victoriasPistas || {};
      var relsMenu = perfil.reliquiasPistas || [];
      var pistasMenu = [
        { separador: '🏛️ La Nueva Jerusalén · Circuitos 1–5' },
        { id: 'calles_oro', icono: '🏛️', corto: 'Calles de Oro', vueltas: 3 },
        { id: 'penascos_agua_viva', icono: '🎨', corto: 'Lienzo Susi', vueltas: 4 },
        { id: 'rio_vida', icono: '🌊', corto: 'Río de Vida', vueltas: 4 },
        { id: 'monte_sion', icono: '⛰️', corto: 'Monte Sión', vueltas: 5, anchoMedio: true },
        { id: 'autopista_cielos', icono: '✈️', corto: 'Cielos', vueltas: 4, anchoMedio: true },
        { separador: '🎨 Colección Bonus · Mundos de Susi & Trillion Moments (6–8)' },
        { id: 'islas_planeta_azul', icono: '🪐', corto: '6. Planeta Azul', vueltas: 4 },
        { id: 'cristales_alba', icono: '💠', corto: '7. Cristales Alba', vueltas: 4, destacada: 'alba' },
        { id: 'finca_sueno', icono: '🍉', corto: '8. Finca del Amor', vueltas: 4, destacada: 'finca' },
        { separador: '🌟 Circuito Familiar Universal (Todo el Año · Móvil)' },
        { id: 'sendero_estrella', icono: '🌟', corto: '9. Sendero Estrella', vueltas: 3, destacada: 'estrella' }
      ];

      cont.innerHTML = '';
      var self = this;
      for (var i = 0; i < pistasMenu.length; i++) {
        if (pistasMenu[i].separador) {
          var sep = document.createElement('div');
          sep.className = 'menu-pistas-separador';
          sep.textContent = pistasMenu[i].separador;
          cont.appendChild(sep);
          continue;
        }
        (function (pm) {
          var btn = document.createElement('button');
          btn.type = 'button';
          var activa = (pm.id === selId);
          var ganada = (vic[pm.id] || 0) > 0;
          var tieneRel = (relsMenu.indexOf(pm.id) !== -1);
          var tieneFan = !!(window.CK.Storage && window.CK.Storage.obtenerFantasma && window.CK.Storage.obtenerFantasma(pm.id));
          var claseExtra = pm.anchoMedio ? ' pista-ancho-medio' : '';
          if (pm.destacada === 'alba') claseExtra += ' pista-destacada-alba';
          else if (pm.destacada === 'finca') claseExtra += ' pista-destacada-finca';
          else if (pm.destacada === 'estrella') claseExtra += ' pista-destacada-estrella';
          btn.className = 'pista-chip-card' + (activa ? ' activa' : '') + (ganada ? ' conquistada' : '') + claseExtra;
          btn.setAttribute('role', 'radio');
          btn.setAttribute('aria-checked', activa ? 'true' : 'false');
          btn.innerHTML =
            '<span class="pista-chip-icono">' + escaparHTML(pm.icono) + '</span>' +
            '<strong class="pista-chip-nombre">' + escaparHTML(pm.corto) + '</strong>' +
            '<span class="pista-chip-meta">' + pm.vueltas + 'v' + (ganada ? ' 🏆' : '') + (tieneRel ? ' 💎' : ' ◇') + (tieneFan ? ' 👻' : '') + '</span>';

          btn.addEventListener('click', function () {
            if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
            var nuevaPista = window.CK.Storage.setPista(pm.id);
            if (window.CK.Game && window.CK.Game.estado === 'MENU' && window.CK.Track) {
              window.CK.Track.inicializar(window.CK.Game.scene, window.CK.Game.modoCalidad, nuevaPista);
              window.CK.Game.sincronizarAmbientePista();
            }
            self.actualizarMenuInfo();
          });
          cont.appendChild(btn);
        })(pistasMenu[i]);
      }
    },

    renderizarStepperHistoria: function () {
      var cont = this.els.historiaStepperCaps;
      if (!cont || !window.CK.Story || !window.CK.Story.capitulos) return;
      var perfil = window.CK.Storage.perfil;
      var caps = window.CK.Story.capitulos;
      var comp = perfil.historiaCapitulosCompletados || [];
      var capActual = perfil.historiaCapituloActual || 1;

      cont.innerHTML = '';
      for (var i = 0; i < caps.length; i++) {
        if (caps[i].numero === 6) {
          var sepT2 = document.createElement('span');
          sepT2.className = 'stepper-sep-t2';
          sepT2.textContent = 'T2';
          sepT2.title = 'Temporada 2 (Capítulos 6–9)';
          cont.appendChild(sepT2);
        } else if (caps[i].numero === 10) {
          var sepT3 = document.createElement('span');
          sepT3.className = 'stepper-sep-t3';
          sepT3.textContent = 'T3';
          sepT3.title = 'Temporada 3 · Travesías Largas y Contemplativas (Capítulos 10–13)';
          cont.appendChild(sepT3);
        }
        (function (cap) {
          var conquistado = comp.indexOf(cap.id) !== -1;
          var desbloqueado = window.CK.Story.esCapituloDesbloqueado
            ? window.CK.Story.esCapituloDesbloqueado(cap.numero)
            : (cap.numero <= capActual);
          var esActual = (cap.numero === capActual);

          var nodo = document.createElement('button');
          nodo.type = 'button';
          nodo.className = 'stepper-cap-nodo' +
            (cap.temporada === 2 ? ' nodo-t2' : (cap.temporada === 3 ? ' nodo-t3' : '')) +
            (conquistado ? ' conquistado' : '') +
            (esActual ? ' actual' : '') +
            (!desbloqueado ? ' bloqueado' : '');
          nodo.title = 'Capítulo ' + cap.numero + ': ' + cap.nombrePista;
          nodo.setAttribute('aria-label', 'Capítulo ' + cap.numero + ' ' + cap.nombrePista);
          nodo.disabled = !desbloqueado;
          nodo.textContent = conquistado ? ('✓' + cap.numero) : (desbloqueado ? String(cap.numero) : '🔒');

          if (desbloqueado) {
            nodo.addEventListener('click', function () {
              if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
              if (window.CK.Story && window.CK.Story.abrirCronicas) {
                window.CK.Story.abrirCronicas(cap.numero);
              }
            });
          }
          cont.appendChild(nodo);
        })(caps[i]);
      }
    },

    renderizarTienda: function (onCambioPersonaje) {
      var perfil = window.CK.Storage.perfil;
      if (this.els.tiendaSaldo) {
        this.els.tiendaSaldo.textContent = perfil.monedas;
      }
      if (!this.els.tiendaLista) return;

      var personajes = window.CK.CONFIG.PERSONAJES;
      var totalPers = personajes.length;
      var propiosCount = 0;
      var bloqueadosCount = 0;
      var proximoBloq = null;
      var listoParaComprar = null;

      for (var s = 0; s < totalPers; s++) {
        var ps = personajes[s];
        var yaTiene = perfil.personajes.indexOf(ps.id) !== -1;
        if (yaTiene) {
          propiosCount++;
        } else {
          bloqueadosCount++;
          if (perfil.monedas >= ps.precio && !listoParaComprar) {
            listoParaComprar = ps;
          }
          if (!proximoBloq || ps.precio < proximoBloq.precio) {
            proximoBloq = ps;
          }
        }
      }

      if (this.els.tiendaEquipoConteo) {
        this.els.tiendaEquipoConteo.textContent = '👑 Equipo: ' + propiosCount + ' / ' + totalPers + ' Corredores';
      }
      if (this.els.tiendaProgresoFill) {
        var pctEq = Math.round((propiosCount / Math.max(1, totalPers)) * 100);
        this.els.tiendaProgresoFill.style.width = pctEq + '%';
      }
      if (this.els.tiendaProximoTexto) {
        if (bloqueadosCount === 0) {
          this.els.tiendaProximoTexto.textContent = '🏆 ¡Colección completa!';
          this.els.tiendaProximoTexto.className = 'tienda-proximo-texto listo';
        } else if (listoParaComprar) {
          this.els.tiendaProximoTexto.textContent = '✨ ¡Ya puedes desbloquear a ' + listoParaComprar.nombre + ' (' + listoParaComprar.precio + ' 🪙)!';
          this.els.tiendaProximoTexto.className = 'tienda-proximo-texto listo';
        } else if (proximoBloq) {
          var faltanProx = Math.max(0, proximoBloq.precio - perfil.monedas);
          this.els.tiendaProximoTexto.textContent = '🎯 Próximo: ' + proximoBloq.nombre + ' (faltan ' + faltanProx + ' 🪙)';
          this.els.tiendaProximoTexto.className = 'tienda-proximo-texto';
        }
      }

      var filtroAct = this.filtroTienda || 'TODOS';
      if (this.els.filtroTiendaTodos) {
        this.els.filtroTiendaTodos.textContent = 'Todos (' + totalPers + ')';
        this.els.filtroTiendaTodos.classList.toggle('activo', filtroAct === 'TODOS');
      }
      if (this.els.filtroTiendaEquipo) {
        this.els.filtroTiendaEquipo.textContent = 'En mi equipo (' + propiosCount + ')';
        this.els.filtroTiendaEquipo.classList.toggle('activo', filtroAct === 'EQUIPO');
      }
      if (this.els.filtroTiendaBloqueados) {
        this.els.filtroTiendaBloqueados.textContent = 'Por desbloquear (' + bloqueadosCount + ')';
        this.els.filtroTiendaBloqueados.classList.toggle('activo', filtroAct === 'BLOQUEADOS');
      }
      if (this.els.filtroTiendaCosmeticos) {
        var totalCos = (window.CK.CONFIG && window.CK.CONFIG.COSMETICOS) ? window.CK.CONFIG.COSMETICOS.length : 13;
        this.els.filtroTiendaCosmeticos.textContent = '✨ Cosméticos (' + totalCos + ')';
        this.els.filtroTiendaCosmeticos.classList.toggle('activo', filtroAct === 'COSMETICOS');
      }

      this.els.tiendaLista.innerHTML = '';

      if (filtroAct === 'COSMETICOS') {
        this.renderizarCosmeticosTienda(onCambioPersonaje);
        return;
      }
      var self = this;

      for (var i = 0; i < personajes.length; i++) {
        (function (p) {
          var desbloqueado = perfil.personajes.indexOf(p.id) !== -1;
          var seleccionado = perfil.seleccionado === p.id;
          var puedeComprar = perfil.monedas >= p.precio;

          if (filtroAct === 'EQUIPO' && !desbloqueado) return;
          if (filtroAct === 'BLOQUEADOS' && desbloqueado) return;

          var esNuevo = (self.ultimoDesbloqueadoId === p.id);
          var card = document.createElement('article');
          card.className = 'tarjeta-personaje' +
            (seleccionado ? ' seleccionado' : '') +
            (!desbloqueado && puedeComprar ? ' desbloqueable-ahora' : '') +
            (esNuevo ? ' recien-desbloqueado' : '');
          card.setAttribute('role', 'listitem');

          var colorHex = '#' + ('000000' + p.color.toString(16)).slice(-6);
          var pctVel = Math.round((p.stats.velocidad / 1.25) * 100);
          var pctAcel = Math.round((p.stats.aceleracion / 1.25) * 100);
          var pctGiro = Math.round((p.stats.giro / 1.25) * 100);
          var iconoAvatar = ICONOS_RASGO[p.rasgoAvatar] || '👑';
          var nombreVeh = NOMBRES_VEHICULO[p.estiloVehiculo] || 'Carruaje Celestial';

          var btnTexto = seleccionado
            ? '✓ En el Kart'
            : (desbloqueado ? '✓ Elegir' : ('🔓 ' + p.precio + ' 🪙'));

          var donNombre = (p.donEspiritual && p.donEspiritual.nombre) ? p.donEspiritual.nombre : 'Habilidad';
          var donDesc = (p.donEspiritual && p.donEspiritual.desc) ? p.donEspiritual.desc : '';

          var bloqueProgresoMonedas = '';
          if (!desbloqueado && !puedeComprar && p.precio > 0) {
            var pctMon = Math.max(4, Math.min(100, Math.round((perfil.monedas / p.precio) * 100)));
            var faltan = Math.max(0, p.precio - perfil.monedas);
            bloqueProgresoMonedas =
              '<div class="tienda-progreso-monedas">' +
                '<div class="tienda-progreso-monedas-txt"><span>' + perfil.monedas + ' / ' + p.precio + ' 🪙</span><span>Faltan ' + faltan + '</span></div>' +
                '<div class="barra"><i style="width:' + pctMon + '%"></i></div>' +
              '</div>';
          }

          var esInvitadoIP = (p.universo === 'TRILLION_MOMENTS');
          var badgeUniversoHTML = esInvitadoIP
            ? '<span class="ip-badge ip-badge-bonus">✨ Bonus</span>'
            : '';

          card.innerHTML =
            '<div class="tarjeta-cabecera-avatar">' +
              '<div class="avatar-color" style="background:radial-gradient(circle at 30% 30%, #ffffff, ' + colorHex + ')">' + escaparHTML(iconoAvatar) + '</div>' +
              '<div class="tienda-tit-wrap">' +
                badgeUniversoHTML +
                '<h3>' + escaparHTML(p.nombre) + '</h3>' +
                '<p class="subtitulo-personaje">' + escaparHTML(p.titulo || '') + '</p>' +
              '</div>' +
              '<span class="tag-vehiculo-tienda">' + escaparHTML(nombreVeh) + '</span>' +
            '</div>' +
            '<div class="info-personaje">' +
              '<div class="badge-don-tienda">✨ ' + escaparHTML(donNombre) + (donDesc ? (': ' + escaparHTML(donDesc)) : '') + '</div>' +
              '<div class="stats-mini-fila" aria-label="Estadísticas">' +
                '<span>⚡ ' + pctVel + '</span>' +
                '<span>🚀 ' + pctAcel + '</span>' +
                '<span>🎯 ' + pctGiro + '</span>' +
              '</div>' +
              bloqueProgresoMonedas +
            '</div>';

          var filaAcc = document.createElement('div');
          filaAcc.className = 'tienda-acciones-fila';

          var btnLore = document.createElement('button');
          btnLore.type = 'button';
          btnLore.className = 'btn-ver-lore';
          btnLore.textContent = '📜';
          btnLore.title = 'Historia bíblica';
          btnLore.setAttribute('aria-label', 'Ver historia bíblica de ' + p.nombre);
          btnLore.addEventListener('click', function (e) {
            e.stopPropagation();
            self.abrirLorePersonaje(p);
          });

          var btn3d = document.createElement('button');
          btn3d.type = 'button';
          btn3d.className = 'btn-ver-3d-tienda';
          btn3d.textContent = '👁️ 3D';
          btn3d.setAttribute('aria-label', 'Ver modelo 3D de ' + p.nombre);
          btn3d.addEventListener('click', function (e) {
            e.stopPropagation();
            if (window.CK.Game && window.CK.Game.entrarShowroomCorredor) {
              window.CK.Game.entrarShowroomCorredor(p.id);
            }
          });

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn-celestial btn-tienda-accion' + (!desbloqueado && puedeComprar ? ' btn-contratar-listo' : '');
          btn.textContent = btnTexto;
          btn.setAttribute('aria-label', btnTexto + ' ' + p.nombre);

          if (seleccionado || (!desbloqueado && !puedeComprar)) {
            btn.disabled = true;
          }

          btn.addEventListener('click', function () {
            var res = window.CK.Storage.contratarPersonaje(p.id);
            if (res.exito) {
              var fueCompra = (res.accion === 'comprado');
              self.ultimoDesbloqueadoId = fueCompra ? p.id : '';
              if (window.CK.Audio) {
                if (fueCompra && window.CK.Audio.sfxVuelta) window.CK.Audio.sfxVuelta();
                else if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
              }
              if (self.els.tiendaBannerDesbloqueo && self.els.tiendaBannerTexto) {
                self.els.tiendaBannerTexto.textContent = fueCompra
                  ? ('🎉 ¡' + p.nombre + ' se unió a tu equipo!')
                  : ('✓ ' + p.nombre + ' equipado.');
                self.els.tiendaBannerDesbloqueo.classList.remove('oculto');
              }
              if (fueCompra && self.filtroTienda === 'BLOQUEADOS') {
                self.filtroTienda = 'TODOS';
              }
              self.renderizarTienda(onCambioPersonaje);
              self.actualizarMenuInfo();
              if (onCambioPersonaje) onCambioPersonaje(p.id);
            }
          });

          filaAcc.appendChild(btnLore);
          filaAcc.appendChild(btn3d);
          filaAcc.appendChild(btn);
          card.appendChild(filaAcc);
          self.els.tiendaLista.appendChild(card);
        })(personajes[i]);
      }

      if (this.els.tiendaLista.children.length === 0) {
        var vacio = document.createElement('p');
        vacio.className = 'tienda-lista-vacia';
        vacio.textContent = (filtroAct === 'BLOQUEADOS')
          ? '🏆 ¡Felicidades! Ya tienes a todos los corredores en tu equipo.'
          : 'Aún no hay corredores en esta categoría.';
        this.els.tiendaLista.appendChild(vacio);
      }
    },

    renderizarCosmeticosTienda: function (onCambioPersonaje) {
      var cont = this.els.tiendaLista;
      if (!cont) return;
      var perfil = window.CK.Storage.perfil;
      var propios = Array.isArray(perfil.cosmeticosDesbloqueados) ? perfil.cosmeticosDesbloqueados : [];
      var cat = (window.CK.CONFIG && window.CK.CONFIG.COSMETICOS) || [];
      var secciones = [
        { tipo: 'ESTELA', titulo: '🔥 Estelas de Derrape (chispas en curvas)' },
        { tipo: 'CLAXON', titulo: '📯 Cláxones Musicales (pulsa H en carrera)' },
        { tipo: 'CELEBRACION', titulo: '🎆 Estilos de Celebración en la Meta' }
      ];
      var self = this;

      for (var s = 0; s < secciones.length; s++) {
        var sec = secciones[s];
        var hdr = document.createElement('div');
        hdr.className = 'cosmetico-seccion-titulo';
        hdr.textContent = sec.titulo;
        cont.appendChild(hdr);

        for (var i = 0; i < cat.length; i++) {
          var item = cat[i];
          if (item.tipo !== sec.tipo) continue;
          (function (cos) {
            var equipadoId = (cos.tipo === 'ESTELA')
              ? (perfil.estelaEquipada || 'estela_clasica')
              : ((cos.tipo === 'CLAXON') ? (perfil.claxonEquipado || 'claxon_clasico') : (perfil.celebracionEquipada || 'celeb_clasica'));
            var equipado = (equipadoId === cos.id);
            var desbloqueado = (cos.precio <= 0 || propios.indexOf(cos.id) !== -1);
            var puedeComprar = (!desbloqueado && (perfil.monedas || 0) >= cos.precio);

            var card = document.createElement('div');
            card.className = 'tarjeta-personaje tarjeta-cosmetico' +
              (equipado ? ' seleccionado' : '') +
              (!desbloqueado && puedeComprar ? ' desbloqueable-ahora' : '');
            card.setAttribute('role', 'listitem');

            var muestrasHTML = '';
            if (cos.muestra && cos.muestra.length) {
              muestrasHTML = '<div class="cosmetico-muestras" aria-hidden="true">';
              for (var m = 0; m < cos.muestra.length; m++) {
                muestrasHTML += '<span class="cosmetico-swatch" style="background:' + escaparHTML(cos.muestra[m]) + '"></span>';
              }
              muestrasHTML += '</div>';
            }

            var estadoTxt = equipado
              ? '✓ Equipado ahora'
              : (desbloqueado ? 'Disponible en tu taller' : (puedeComprar ? '✨ ¡Listo para desbloquear!' : ('Costo: ' + cos.precio + ' 🪙')));

            var progHTML = '';
            if (!desbloqueado && !puedeComprar && cos.precio > 0) {
              var pctC = Math.max(4, Math.min(100, Math.round(((perfil.monedas || 0) / cos.precio) * 100)));
              var faltC = Math.max(0, cos.precio - (perfil.monedas || 0));
              progHTML =
                '<div class="tienda-progreso-monedas">' +
                  '<div class="tienda-progreso-monedas-txt"><span>' + (perfil.monedas || 0) + ' / ' + cos.precio + ' 🪙</span><span>Faltan ' + faltC + '</span></div>' +
                  '<div class="barra"><i style="width:' + pctC + '%"></i></div>' +
                '</div>';
            }

            card.innerHTML =
              '<div class="tarjeta-cabecera-avatar">' +
                '<div class="avatar-color avatar-cosmetico">' + escaparHTML(cos.icono) + '</div>' +
                muestrasHTML +
              '</div>' +
              '<div class="info-personaje">' +
                '<h3>' + escaparHTML(cos.nombre) + '</h3>' +
                '<p class="subtitulo-personaje">' + escaparHTML(cos.desc) + '</p>' +
                progHTML +
                '<p class="estado-personaje' + (!desbloqueado && puedeComprar ? ' estado-listo' : '') + '">' + escaparHTML(estadoTxt) + '</p>' +
              '</div>';

            if (cos.tipo === 'CLAXON') {
              var btnTest = document.createElement('button');
              btnTest.type = 'button';
              btnTest.className = 'btn-probar-claxon';
              btnTest.textContent = '🔊 Probar sonido';
              btnTest.addEventListener('click', function (e) {
                e.stopPropagation();
                if (window.CK.Audio) {
                  window.CK.Audio.iniciarEnInteraccion();
                  if (window.CK.Audio.sfxClaxon) window.CK.Audio.sfxClaxon(cos.id);
                }
              });
              card.appendChild(btnTest);
            }

            var btnAcc = document.createElement('button');
            btnAcc.type = 'button';
            btnAcc.className = 'btn-celestial btn-tienda-accion' + (!desbloqueado && puedeComprar ? ' btn-contratar-listo' : '');
            btnAcc.textContent = equipado
              ? '✓ Equipado'
              : (desbloqueado ? '✨ Equipar' : ('🔓 Desbloquear (' + cos.precio + ' 🪙)'));
            if (equipado || (!desbloqueado && !puedeComprar)) btnAcc.disabled = true;

            btnAcc.addEventListener('click', function () {
              if (!window.CK.Storage || !window.CK.Storage.comprarOEquiparCosmetico) return;
              var resC = window.CK.Storage.comprarOEquiparCosmetico(cos.id);
              if (resC && resC.exito) {
                if (window.CK.Audio) {
                  if (cos.tipo === 'CLAXON' && window.CK.Audio.sfxClaxon) window.CK.Audio.sfxClaxon(cos.id);
                  else if (resC.accion === 'comprado' && window.CK.Audio.sfxBendicion) window.CK.Audio.sfxBendicion();
                  else if (window.CK.Audio.sfxMoneda) window.CK.Audio.sfxMoneda();
                }
                self.actualizarMenuInfo();
                self.renderizarTienda(onCambioPersonaje);
              }
            });

            card.appendChild(btnAcc);
            cont.appendChild(card);
          })(item);
        }
      }
    },

    precalcularMinimapa: function (track) {
      if (!this.offscreenCtx || !track || !track.waypoints.length) return;
      var wps = track.waypoints;
      var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;

      for (var i = 0; i < wps.length; i++) {
        var p = wps[i].punto;
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      }

      var pad = 22;
      var w = this.offscreenCanvas.width;
      var h = this.offscreenCanvas.height;
      var spanX = Math.max(1, maxX - minX);
      var spanZ = Math.max(1, maxZ - minZ);
      var scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);

      this.boundsPista.minX = minX;
      this.boundsPista.maxX = maxX;
      this.boundsPista.minZ = minZ;
      this.boundsPista.maxZ = maxZ;
      this.boundsPista.scale = scale;
      this.boundsPista.offsetX = (w - spanX * scale) * 0.5;
      this.boundsPista.offsetY = (h - spanZ * scale) * 0.5;

      var ctx = this.offscreenCtx;
      ctx.clearRect(0, 0, w, h);

      ctx.beginPath();
      for (var j = 0; j < wps.length; j++) {
        var pt = wps[j].punto;
        var cx = this.boundsPista.offsetX + (pt.x - minX) * scale;
        var cy = this.boundsPista.offsetY + (pt.z - minZ) * scale;
        if (j === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
      ctx.lineWidth = 9;
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.stroke();

      var p0 = wps[0].punto;
      var mx = this.boundsPista.offsetX + (p0.x - minX) * scale;
      var my = this.boundsPista.offsetY + (p0.z - minZ) * scale;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.fill();
    },

    actualizarHUDCarrera: function (posicionRank, totalCompetidores, vueltaActual, totalVueltas, monedas, tiempoSeg, itemActual, velocidadKmh, competidores, enArcen, jugadorRef, infoExtra) {
      var strPos = posicionRank + '/' + totalCompetidores;
      if (this.cache.posicion !== strPos && this.els.posValor) {
        var subioPuesto = (this.cache.ultimoRankNum < 99 && posicionRank < this.cache.ultimoRankNum);
        this.cache.posicion = strPos;
        this.cache.ultimoRankNum = posicionRank;
        this.els.posValor.textContent = strPos;
        this.els.posValor.classList.toggle('es-lider', posicionRank === 1);
        if (subioPuesto) {
          this.els.posValor.classList.remove('puesto-subio');
          void this.els.posValor.offsetWidth;
          this.els.posValor.classList.add('puesto-subio');
        }
      }

      // Alerta periférica sutil "Rueda a Rueda" cuando un rival va emparejado a tu costado
      var flanco = infoExtra && infoExtra.flanco;
      var flKey = flanco ? ((flanco.izq || '') + '|' + (flanco.cercaIzq ? '1' : '0') + '|' + (flanco.der || '') + '|' + (flanco.cercaDer ? '1' : '0')) : '';
      if (this.cache.flancoKey !== flKey) {
        this.cache.flancoKey = flKey;
        if (this.els.hudLadoIzq) {
          if (flanco && flanco.izq) {
            this.els.hudLadoIzq.textContent = '◀ ' + flanco.izq;
            this.els.hudLadoIzq.className = 'hud-flanco-alerta flanco-izq' + (flanco.cercaIzq ? ' flanco-cerca' : '');
          } else {
            this.els.hudLadoIzq.className = 'hud-flanco-alerta flanco-izq oculto';
          }
        }
        if (this.els.hudLadoDer) {
          if (flanco && flanco.der) {
            this.els.hudLadoDer.textContent = flanco.der + ' ▶';
            this.els.hudLadoDer.className = 'hud-flanco-alerta flanco-der' + (flanco.cercaDer ? ' flanco-cerca' : '');
          } else {
            this.els.hudLadoDer.className = 'hud-flanco-alerta flanco-der oculto';
          }
        }
      }

      if (this.els.hudDueloGap && infoExtra && infoExtra.dueloGap) {
        var dg = infoExtra.dueloGap;
        var gapTxt = '';
        var gapClase = 'hud-duelo-gap oculto';
        if (dg.tipo === 'PELIGRO') {
          gapTxt = '⚠️ Atrás: ' + dg.metros + 'm · ' + dg.nombre;
          gapClase = 'hud-duelo-gap gap-peligro';
        } else if (dg.tipo === 'VENTAJA') {
          gapTxt = '🛡️ Ventaja: +' + dg.metros + 'm';
          gapClase = 'hud-duelo-gap gap-ventaja';
        } else if (dg.tipo === 'CERCA') {
          gapTxt = '🎯 ¡Cerca! ' + dg.metros + 'm · ' + dg.nombre;
          gapClase = 'hud-duelo-gap gap-cerca';
        } else if (dg.tipo === 'ADELANTE') {
          gapTxt = '▲ ' + dg.metros + 'm · ' + dg.nombre;
          gapClase = 'hud-duelo-gap gap-adelante';
        }
        var gapKey = gapClase + '|' + gapTxt;
        if (this.cache.dueloGapKey !== gapKey) {
          this.cache.dueloGapKey = gapKey;
          this.els.hudDueloGap.className = gapClase;
          this.els.hudDueloGap.textContent = gapTxt;
        }
      }

      if (this.els.hudCarreraProgresoFill && infoExtra && typeof infoExtra.progresoCarrera === 'number') {
        var pctProg = Math.max(0, Math.min(100, Math.round(infoExtra.progresoCarrera * 100)));
        if (this.cache.progresoPct !== pctProg) {
          this.cache.progresoPct = pctProg;
          this.els.hudCarreraProgresoFill.style.width = pctProg + '%';
        }
      }

      if (jugadorRef && jugadorRef.personaje && this.els.avatarPiloto) {
        var pid = jugadorRef.personaje.id || 'moises';
        if (this.cache.avatarId !== pid) {
          this.cache.avatarId = pid;
          var hexAv = '#' + ('000000' + (jugadorRef.personaje.color || 0xd4af37).toString(16)).slice(-6);
          this.els.avatarPiloto.style.background = 'radial-gradient(circle at 30% 30%, #ffffff, ' + hexAv + ')';
          this.els.avatarPiloto.textContent = ICONOS_RASGO[jugadorRef.personaje.rasgoAvatar] || '👑';
        }
      }

      var vClamped = Math.max(1, Math.min(totalVueltas, vueltaActual));
      var strVuelta = vClamped + '/' + totalVueltas;
      if (this.cache.vuelta !== strVuelta && this.els.vueltaValor) {
        this.cache.vuelta = strVuelta;
        this.els.vueltaValor.textContent = strVuelta;
      }

      var esUltimaVuelta = (totalVueltas > 1 && vClamped >= totalVueltas);
      if (this.cache.ultimaVuelta !== esUltimaVuelta) {
        this.cache.ultimaVuelta = esUltimaVuelta;
        if (this.els.bannerCentral) {
          this.els.bannerCentral.classList.toggle('ultima-vuelta', esUltimaVuelta);
        }
        if (esUltimaVuelta) {
          this.mostrarFeedbackRapido('🔥 ¡ÚLTIMA VUELTA!', 'estilo-turbo');
        }
      }

      if (this.cache.monedas !== monedas && this.els.monedasValor) {
        this.cache.monedas = monedas;
        this.els.monedasValor.textContent = monedas;
      }

      var strTiempo = formatearTiempo(tiempoSeg);
      if (this.cache.tiempo !== strTiempo && this.els.tiempoValor) {
        this.cache.tiempo = strTiempo;
        this.els.tiempoValor.textContent = strTiempo;
      }

      var velEntera = Math.round(Math.abs(velocidadKmh));
      if (this.cache.velocidad !== velEntera) {
        this.cache.velocidad = velEntera;
        if (this.els.velocidadValor) {
          this.els.velocidadValor.textContent = velEntera;
          this.els.velocidadValor.classList.toggle('velocidad-punta', velEntera >= 148);
        }
        if (this.els.barraBoost) {
          var pctBarra = Math.max(8, Math.min(100, Math.round((velEntera / 220) * 100)));
          this.els.barraBoost.style.width = pctBarra + '%';
        }
        // Actualizar velocímetro analógico/digital sutil
        var pctVel = Math.min(1, Math.max(0, velEntera / 165));
        var ang = Math.PI * (1 - pctVel);
        var nx = 55 - Math.cos(ang) * 36;
        var ny = 56 - Math.sin(ang) * 36;
        if (this.els.tacoAguja) {
          this.els.tacoAguja.setAttribute('x2', nx.toFixed(1));
          this.els.tacoAguja.setAttribute('y2', ny.toFixed(1));
        }
        if (this.els.tacoArco) {
          var offset = Math.max(0, Math.round(129 * (1 - pctVel)));
          this.els.tacoArco.style.strokeDashoffset = offset;
        }
      }

      var boostActivo = jugadorRef && (jugadorRef.turboTimer > 0 || jugadorRef.alasTimer > 0 || jugadorRef.carroFuegoTimer > 0 || jugadorRef.vueloJetTimer > 0 || jugadorRef.pilotoAutoTimer > 0);
      var poderActivoInfo = null;
      if (jugadorRef) {
        if (jugadorRef.pilotoAutoTimer > 0) {
          poderActivoInfo = { tipo: 'PILOTO_AUTO', icono: '👼', texto: '👼 ÁNGEL', t: jugadorRef.pilotoAutoTimer, dur: jugadorRef.pilotoAutoDuracion || 5.2, linea: 'boost-celeste' };
        } else if (jugadorRef.vueloJetTimer > 0) {
          poderActivoInfo = { tipo: 'ALAS_AGUILA', icono: '✈️', texto: '✈️ VUELO JET', t: jugadorRef.vueloJetTimer, dur: jugadorRef.vueloJetDuracion || 4.6, linea: 'boost-celeste' };
        } else if (jugadorRef.carroFuegoTimer > 0) {
          poderActivoInfo = { tipo: 'CARRO_FUEGO', icono: '🔥', texto: '🔥 CARRO FUEGO', t: jugadorRef.carroFuegoTimer, dur: jugadorRef.carroFuegoDuracion || 4.2, linea: 'boost-fuego' };
        } else if (jugadorRef.alasTimer > 0) {
          poderActivoInfo = { tipo: 'ALAS_AGUILA', icono: '🦅', texto: '🦅 ALAS ÁGUILA', t: jugadorRef.alasTimer, dur: jugadorRef.alasDuracion || 4.5, linea: 'boost-celeste' };
        } else if (jugadorRef.turboTimer > 0) {
          poderActivoInfo = { tipo: 'TURBO', icono: '⚡', texto: '⚡ RAYO', t: jugadorRef.turboTimer, dur: jugadorRef.turboDuracion || 3.2, linea: 'boost-oro' };
        }
      }

      var rebufoPct = (infoExtra && infoExtra.rebufoPct) ? infoExtra.rebufoPct : 0;
      var enOverdriveHud = !!(jugadorRef && (jugadorRef.rectaOverdrive || 0) >= 0.72);
      if (this.els.tacoBoostBadge) {
        var tacoTxt = '';
        var tacoTierClase = '';
        if (jugadorRef && jugadorRef.tierDerrapeActual > 0) {
          tacoTxt = (jugadorRef.tierDerrapeActual === 3) ? '🔥 ULTRA' : ((jugadorRef.tierDerrapeActual === 2) ? '✨ SUPER' : '⚡ MINI');
          tacoTierClase = 'drift-tier-' + jugadorRef.tierDerrapeActual;
        } else if (poderActivoInfo) {
          tacoTxt = poderActivoInfo.icono + ' ' + poderActivoInfo.t.toFixed(1) + 's';
        } else if (rebufoPct > 0) {
          tacoTxt = '💨 REBUFO ' + rebufoPct + '%';
          tacoTierClase = 'badge-rebufo';
        } else if (enOverdriveHud) {
          tacoTxt = '⚡ OVERDRIVE';
          tacoTierClase = 'badge-overdrive';
        }
        if (this.cache.tacoBoostTxt !== tacoTxt || this.cache.tacoTierClase !== tacoTierClase) {
          this.cache.tacoBoostTxt = tacoTxt;
          this.cache.tacoTierClase = tacoTierClase;
          this.els.tacoBoostBadge.classList.remove('drift-tier-1', 'drift-tier-2', 'drift-tier-3', 'badge-rebufo', 'badge-overdrive');
          if (tacoTxt) {
            this.els.tacoBoostBadge.textContent = tacoTxt;
            if (tacoTierClase) this.els.tacoBoostBadge.classList.add(tacoTierClase);
            this.els.tacoBoostBadge.classList.remove('oculto');
          } else {
            this.els.tacoBoostBadge.classList.add('oculto');
          }
        }
      }

      // Barra continua de carga de Mini-Turbo al derrapar + color vivo en el botón táctil de derrape
      var driftVis = !!(jugadorRef && jugadorRef.derrapando && (jugadorRef.tiempoCargaDerrape || 0) > 0.08);
      var driftPct = driftVis ? Math.min(100, Math.round(((jugadorRef.tiempoCargaDerrape || 0) / 2.60) * 100)) : 0;
      var driftTierNum = driftVis ? (jugadorRef.tierDerrapeActual || 0) : 0;
      var driftKey = driftVis ? (driftTierNum + '|' + Math.round(driftPct / 4)) : 'OFF';
      if (this.cache.driftBarKey !== driftKey) {
        this.cache.driftBarKey = driftKey;
        if (this.els.hudDriftBarra && this.els.hudDriftFill) {
          this.els.hudDriftBarra.classList.toggle('oculto', !driftVis);
          if (driftVis) {
            this.els.hudDriftFill.style.width = Math.max(6, driftPct) + '%';
            this.els.hudDriftFill.className = 'hud-drift-fill' + (driftTierNum >= 1 ? (' drift-tier-' + driftTierNum) : '');
          }
        }
        if (this.els.btnTouchDerrape) {
          this.els.btnTouchDerrape.classList.remove('drift-tier-1', 'drift-tier-2', 'drift-tier-3');
          if (driftTierNum >= 1) {
            this.els.btnTouchDerrape.classList.add('drift-tier-' + driftTierNum);
          }
        }
      }

      // Indicador vivo de Vuelo Jet: prompt de Acrobacia 360° + combo de anillos aéreos
      var enVueloHud = !!(jugadorRef && jugadorRef.vueloJetTimer > 0);
      var comboVuelo = enVueloHud ? (jugadorRef.anilloCombo || 0) : 0;
      var trucoVuelo = enVueloHud ? !!jugadorRef.trucoAereoHecho : false;
      var vueloKey = enVueloHud ? ((trucoVuelo ? 'T|' : 'P|') + comboVuelo) : 'OFF';
      if (this.cache.vueloKey !== vueloKey) {
        this.cache.vueloKey = vueloKey;
        if (this.els.hudVueloBadge) {
          if (enVueloHud) {
            var txtVuelo = !trucoVuelo
              ? ('✈️ ¡SHIFT / DERRAPE = TRUCO 360°!' + (comboVuelo > 0 ? (' · ⭕ ×' + comboVuelo) : ''))
              : ('✈️ VUELO JET · ✨ 360°' + (comboVuelo > 0 ? (' · ⭕ ×' + comboVuelo) : ''));
            this.els.hudVueloBadge.textContent = txtVuelo;
            this.els.hudVueloBadge.className = 'hud-vuelo-badge' + (trucoVuelo ? ' truco-hecho' : ' truco-listo');
          } else {
            this.els.hudVueloBadge.className = 'hud-vuelo-badge oculto';
          }
        }
      }

      if (this.els.hudPoderEstado) {
        var estadoTxt = poderActivoInfo ? (poderActivoInfo.texto + ' · ' + poderActivoInfo.t.toFixed(1) + 's') : '';
        var estadoPct = poderActivoInfo ? Math.max(0, Math.min(100, Math.round((poderActivoInfo.t / Math.max(0.2, poderActivoInfo.dur)) * 100))) : -1;
        if (this.cache.poderEstadoTxt !== estadoTxt) {
          this.cache.poderEstadoTxt = estadoTxt;
          if (estadoTxt) {
            this.els.hudPoderEstado.classList.remove('oculto');
            if (this.els.hudPoderEstadoTexto) this.els.hudPoderEstadoTexto.textContent = estadoTxt;
          } else {
            this.els.hudPoderEstado.classList.add('oculto');
          }
        }
        if (estadoTxt && this.els.hudPoderBarraFill && this.cache.poderEstadoPct !== estadoPct) {
          this.cache.poderEstadoPct = estadoPct;
          this.els.hudPoderBarraFill.style.width = estadoPct + '%';
        }
      }

      if (this.els.hudEscudoBadge) {
        var escudoTxt = (jugadorRef && jugadorRef.escudoActivo && jugadorRef.escudoTimer > 0)
          ? ('🛡️ ' + jugadorRef.escudoTimer.toFixed(1) + 's')
          : '';
        if (this.cache.escudoTxt !== escudoTxt) {
          this.cache.escudoTxt = escudoTxt;
          if (escudoTxt) {
            this.els.hudEscudoBadge.textContent = escudoTxt;
            this.els.hudEscudoBadge.classList.remove('oculto');
          } else {
            this.els.hudEscudoBadge.classList.add('oculto');
          }
        }
      }

      if (this.els.hudLineasVelocidad) {
        var irHipersonico = (velEntera >= 115) || boostActivo || (rebufoPct >= 20);
        var esHiperRecta = (velEntera >= 146) || boostActivo || enOverdriveHud;
        var lineasKey = irHipersonico ? ('ON|' + (esHiperRecta ? 'H|' : '') + ((poderActivoInfo && poderActivoInfo.linea) || '')) : 'OFF';
        if (this.cache.lineasVelKey !== lineasKey) {
          this.cache.lineasVelKey = lineasKey;
          this.els.hudLineasVelocidad.classList.toggle('oculto', !irHipersonico);
          this.els.hudLineasVelocidad.classList.toggle('activo', irHipersonico);
          this.els.hudLineasVelocidad.classList.toggle('hiper-recta', !!(irHipersonico && esHiperRecta));
          this.els.hudLineasVelocidad.classList.remove('boost-oro', 'boost-fuego', 'boost-celeste');
          if (irHipersonico && poderActivoInfo && poderActivoInfo.linea) {
            this.els.hudLineasVelocidad.classList.add(poderActivoInfo.linea);
          }
        }
      }

      if (this.els.terrenoAviso && !this.els.terrenoAviso.classList.contains('oculto')) {
        this.els.terrenoAviso.classList.add('oculto');
      }

      var contraViaActivo = !!(jugadorRef && jugadorRef.enContraVia);
      if (this.cache.contravia !== contraViaActivo) {
        this.cache.contravia = contraViaActivo;
        if (this.els.avisoContraVia) {
          this.els.avisoContraVia.classList.toggle('oculto', !contraViaActivo);
        }
        if (contraViaActivo && window.CK.Audio) {
          window.CK.Audio.sfxContraVia();
        }
      }

      var keyItem = itemActual || '';
      var esDobleListo = !!(jugadorRef && jugadorRef.disparoDobleListo && keyItem === 'HONDA_DAVID');
      if (this.cache.item !== keyItem) {
        this.cache.item = keyItem;
        if (!keyItem && this.ruletaItemTimer) {
          clearInterval(this.ruletaItemTimer);
          this.ruletaItemTimer = null;
          this.ruletaActiva = false;
          if (this.els.itemSlot) this.els.itemSlot.classList.remove('girando-ruleta');
        }
        if (this.els.itemIcono && !this.ruletaActiva) {
          this.els.itemIcono.textContent = keyItem ? ICONOS_ITEM[keyItem] : '✨';
        }
        // Evitar texto invasivo: el jugador ve el ícono grande en el botón lateral y el objeto 3D en su carro
        if (this.els.itemNombre) {
          this.els.itemNombre.textContent = '';
          this.els.itemNombre.classList.add('oculto');
        }
        if (this.els.itemSlot) {
          this.els.itemSlot.classList.toggle('tiene-item', !!keyItem);
          aplicarTemaControlItem(this.els.itemSlot, keyItem || null);
        }
        if (this.els.btnPoderLateral) {
          this.els.btnPoderLateral.classList.toggle('oculto', !keyItem);
          if (this.els.btnPoderLateralIcono && keyItem) {
            this.els.btnPoderLateralIcono.textContent = (keyItem === 'HONDA_DAVID') ? '🔥' : (ICONOS_ITEM[keyItem] || '✨');
          }
          aplicarTemaControlItem(this.els.btnPoderLateral, keyItem || null);
        }
      }

      if (this.cache.itemDoble !== esDobleListo) {
        this.cache.itemDoble = esDobleListo;
        if (this.els.itemDoble) {
          this.els.itemDoble.classList.toggle('oculto', !esDobleListo);
        }
        if (this.els.btnPoderLateralDoble) {
          this.els.btnPoderLateralDoble.classList.toggle('oculto', !esDobleListo);
        }
        if (this.els.itemSlot) {
          this.els.itemSlot.classList.toggle('item-doble-activo', esDobleListo);
        }
      }

      // Estado de Blanco Fijado (Lock-On) para Honda de David o Alerta Defensiva si se acerca un proyectil por detrás
      var lockInfo = (keyItem === 'HONDA_DAVID' && window.CK.Items && window.CK.Items.blancoLockInfo)
        ? window.CK.Items.blancoLockInfo
        : null;
      var lockActivo = !!(lockInfo && lockInfo.activo);
      var peligroDetras = !!(infoExtra && infoExtra.peligroInfo && infoExtra.peligroInfo.tipo === 'PROYECTIL');
      var esItemDefensivo = (keyItem === 'ESCUDO' || keyItem === 'TRUMPET_ONDA' || keyItem === 'ZARZA_ARDIENTE' || keyItem === 'COLUMNA_NUBE');
      var alertaDefensaActiva = !!(peligroDetras && esItemDefensivo);
      var lockKey = (lockActivo ? ((lockInfo.cerca ? 'C|' : 'L|') + lockInfo.nombre) : '') + (alertaDefensaActiva ? '|DEF' : '');
      if (this.cache.lockKey !== lockKey) {
        this.cache.lockKey = lockKey;
        if (this.els.hudLockBadge) {
          if (lockActivo) {
            this.els.hudLockBadge.textContent = '🎯 ' + lockInfo.nombre.toUpperCase();
            this.els.hudLockBadge.classList.toggle('rango-optimo', !!lockInfo.cerca);
            this.els.hudLockBadge.classList.remove('oculto');
          } else {
            this.els.hudLockBadge.classList.add('oculto');
            this.els.hudLockBadge.classList.remove('rango-optimo');
          }
        }
        if (this.els.itemSlot) {
          this.els.itemSlot.classList.toggle('blanco-fijado', lockActivo);
          this.els.itemSlot.classList.toggle('blanco-optimo', !!(lockActivo && lockInfo.cerca));
        }
        if (this.els.btnTouchItem) {
          this.els.btnTouchItem.classList.toggle('blanco-fijado', lockActivo);
        }
        if (this.els.btnPoderLateral) {
          this.els.btnPoderLateral.classList.toggle('blanco-fijado', lockActivo);
          this.els.btnPoderLateral.classList.toggle('alerta-defensa', alertaDefensaActiva);
        }
        if (this.els.btnPoderLateralMira) {
          this.els.btnPoderLateralMira.textContent = alertaDefensaActiva ? '⚠️' : '🎯';
          this.els.btnPoderLateralMira.classList.toggle('oculto', !lockActivo && !alertaDefensaActiva);
        }
      }

      // Control táctil inferior compacto con ícono visual directo (sin texto largo)
      if (this.els.btnTouchItem) {
        var iconoCorto = (keyItem === 'HONDA_DAVID') ? '🔥' : (keyItem ? (ICONOS_ITEM[keyItem] || '✨') : '');
        var nuevoTouchTxt = keyItem
          ? (esDobleListo ? (iconoCorto + ' ×2') : iconoCorto)
          : (poderActivoInfo ? (poderActivoInfo.icono + ' ' + poderActivoInfo.t.toFixed(0) + 's') : '✨');
        var nuevoTouchTema = keyItem || (poderActivoInfo ? poderActivoInfo.tipo : '');
        if (this.cache.touchItemTxt !== nuevoTouchTxt) {
          this.cache.touchItemTxt = nuevoTouchTxt;
          this.els.btnTouchItem.textContent = nuevoTouchTxt;
        }
        if (this.cache.touchItemTema !== nuevoTouchTema) {
          this.cache.touchItemTema = nuevoTouchTema;
          aplicarTemaControlItem(this.els.btnTouchItem, nuevoTouchTema || null);
        }
      }

      // Actualizar Copiloto Ángel (solo visible cuando hay curva, rampa, peligro o vuelo; con histéresis de 550ms)
      if (this.els.hudAngelCopiloto) {
        var tramo = infoExtra && infoExtra.tramoInfo;
        var peligro = infoExtra && infoExtra.peligroInfo;
        var ahoraMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        var prioridad = 0;
        var claseAngel = 'hud-angel-copiloto oculto';
        var arrow = '';
        var msgAngel = '';
        var nivelCurva = 0;

        if (peligro) {
          prioridad = 4;
          claseAngel = 'hud-angel-copiloto estado-peligro';
          arrow = '⚠️';
          msgAngel = peligro.texto || '¡Obstáculo en la pista!';
        } else if (tramo && tramo.rampaCerca) {
          prioridad = 3;
          claseAngel = 'hud-angel-copiloto estado-rampa';
          arrow = '⏫';
          msgAngel = '¡Rampa de vuelo al frente!';
        } else if (tramo && tramo.direccion && tramo.direccion !== 'RECTA') {
          var sev = tramo.severidad;
          nivelCurva = (sev === 'CERRADA') ? 3 : ((sev === 'MEDIA') ? 2 : 1);
          prioridad = (nivelCurva === 3) ? 3 : 2;
          claseAngel = 'hud-angel-copiloto estado-curva';
          if (tramo.direccion === 'IZQ') {
            arrow = (nivelCurva === 1) ? '↖' : '⬅';
            msgAngel = (nivelCurva === 3)
              ? 'Giro cerrado izquierda (3/3)'
              : ((nivelCurva === 2) ? 'Giro medio izquierda (2/3)' : 'Giro suave izquierda (1/3)');
          } else {
            arrow = (nivelCurva === 1) ? '↗' : '➡';
            msgAngel = (nivelCurva === 3)
              ? 'Giro cerrado derecha (3/3)'
              : ((nivelCurva === 2) ? 'Giro medio derecha (2/3)' : 'Giro suave derecha (1/3)');
          }
        } else if (tramo && tramo.desvioOrilla && !(jugadorRef && (jugadorRef.vueloJetTimer > 0 || jugadorRef.pilotoAutoTimer > 0))) {
          prioridad = 2;
          claseAngel = 'hud-angel-copiloto estado-orilla';
          arrow = (tramo.desvioOrilla < 0) ? '➡' : '⬅';
          msgAngel = 'Mantén tu carril al centro';
        } else if (jugadorRef && jugadorRef.pilotoAutoTimer > 0) {
          prioridad = 1;
          claseAngel = 'hud-angel-copiloto estado-rampa';
          arrow = '👼';
          msgAngel = 'Piloto automático activo';
        } else if (jugadorRef && jugadorRef.vueloJetTimer > 0) {
          prioridad = 1;
          claseAngel = 'hud-angel-copiloto estado-rampa';
          arrow = '✈️';
          msgAngel = '¡Atraviesa los anillos!';
        }

        // Mantener el aviso actual al menos 550ms para evitar parpadeos, salvo señal de mayor prioridad
        var puedeCambiarAngel = (prioridad >= this.cache.angelPrioridad) || (ahoraMs >= this.cache.angelHoldHasta);
        if (puedeCambiarAngel) {
          if (prioridad > 0) {
            this.cache.angelHoldHasta = ahoraMs + 550;
          }
          this.cache.angelPrioridad = prioridad;

          if (this.cache.angelClase !== claseAngel) {
            this.cache.angelClase = claseAngel;
            this.els.hudAngelCopiloto.className = claseAngel;
          }
          if (this.cache.angelArrow !== arrow) {
            this.cache.angelArrow = arrow;
            if (this.els.angelFlechaBox && this.els.angelFlechaSimbolo) {
              if (arrow) {
                this.els.angelFlechaBox.classList.remove('oculto');
                this.els.angelFlechaSimbolo.textContent = arrow;
              } else {
                this.els.angelFlechaBox.classList.add('oculto');
              }
            }
          }
          var nivelKey = (nivelCurva > 0) ? ('angel-intensidad-barras nivel-' + nivelCurva) : 'angel-intensidad-barras oculto';
          if (this.cache.angelNivelKey !== nivelKey) {
            this.cache.angelNivelKey = nivelKey;
            if (this.els.angelIntensidadBarras) {
              this.els.angelIntensidadBarras.className = nivelKey;
            }
          }
          if (this.cache.angelMsg !== msgAngel) {
            this.cache.angelMsg = msgAngel;
            if (this.els.angelCopilotoMsg) {
              this.els.angelCopilotoMsg.textContent = msgAngel;
            }
          }
        }
      }

      // Actualizar Objetivo Vivo en Desafíos de Monedas / Poderes (cacheado)
      if (this.els.hudObjetivoVivo) {
        var modoMeta = infoExtra && infoExtra.modoMeta;
        var objVis = false;
        var objOk = false;
        var objTxt = '';

        var esTranquiloHud = !!(infoExtra && infoExtra.modoTranquilo);
        if (modoMeta === 'MONEDAS') {
          var metaM = infoExtra.metaMonedas || 20;
          objVis = true;
          objOk = monedas >= metaM;
          objTxt = objOk
            ? ('✓ ¡Meta cumplida! (' + monedas + '/' + metaM + ' 🪙)')
            : ('🎯 Monedas: ' + monedas + ' / ' + metaM + ' 🪙');
        } else if (modoMeta === 'MONEDAS_PASEO') {
          var metaMP = infoExtra.metaMonedas || 30;
          objVis = true;
          objOk = (monedas >= metaMP) && (posicionRank <= (infoExtra.metaPos || 4));
          objTxt = '🌿 🪙 ' + monedas + '/' + metaMP + ' · Top ' + (infoExtra.metaPos || 4) + ' · Sin ataques';
        } else if (modoMeta === 'PODERES') {
          var metaP = infoExtra.metaPoderes || 8;
          var podAct = (jugadorRef && jugadorRef.poderesUsadosCarrera) || 0;
          objVis = true;
          objOk = (podAct >= metaP) && (posicionRank <= (infoExtra.metaPos || 4));
          objTxt = '⚡ Poderes: ' + podAct + '/' + metaP + ' · Puesto: ' + posicionRank + 'º (Top ' + (infoExtra.metaPos || 4) + ')';
        } else if (modoMeta === 'MONEDAS_PODERES') {
          var mM = infoExtra.metaMonedas || 18;
          var mP = infoExtra.metaPoderes || 5;
          var pU = (jugadorRef && jugadorRef.poderesUsadosCarrera) || 0;
          objVis = true;
          objOk = (monedas >= mM) && (pU >= mP) && (posicionRank <= (infoExtra.metaPos || 4));
          objTxt = '🪙 ' + monedas + '/' + mM + ' · ⚡ ' + pU + '/' + mP + ' · Top ' + (infoExtra.metaPos || 4);
        } else if (modoMeta === 'GRAN_PREMIO' && infoExtra.gpTexto) {
          objVis = true;
          objOk = (posicionRank <= 3);
          objTxt = infoExtra.gpTexto;
        } else if (esTranquiloHud) {
          objVis = true;
          objOk = (posicionRank <= (infoExtra.metaPos || 4));
          objTxt = '🌿 Travesía Contemplativa · Sin ataques · Meta Top ' + (infoExtra.metaPos || 4);
        }

        if (this.cache.objetivoVis !== objVis) {
          this.cache.objetivoVis = objVis;
          this.els.hudObjetivoVivo.classList.toggle('oculto', !objVis);
        }
        if (objVis) {
          this.els.hudObjetivoVivo.classList.toggle('modo-tranquilo', esTranquiloHud);
          if (this.cache.objetivoOk !== objOk) {
            this.cache.objetivoOk = objOk;
            this.els.hudObjetivoVivo.classList.toggle('cumplido', objOk);
          }
          if (this.cache.objetivoTxt !== objTxt) {
            this.cache.objetivoTxt = objTxt;
            this.els.hudObjetivoVivo.textContent = objTxt;
          }
        }
      }

      // Actualizar Top 3 Clasificación en Vivo (abajo a la derecha, igual al arte conceptual)
      if (competidores && competidores.length && this.els.tablaPosiciones) {
        var top1 = null, top2 = null, top3 = null;
        for (var cIdx = 0; cIdx < competidores.length; cIdx++) {
          var cand = competidores[cIdx];
          if (!top1 || cand.progresoTotal > top1.progresoTotal) {
            top3 = top2;
            top2 = top1;
            top1 = cand;
          } else if (!top2 || cand.progresoTotal > top2.progresoTotal) {
            top3 = top2;
            top2 = cand;
          } else if (!top3 || cand.progresoTotal > top3.progresoTotal) {
            top3 = cand;
          }
        }
        var nuevaKey = (top1 ? top1.personaje.id : '') + '|' + (top2 ? top2.personaje.id : '') + '|' + (top3 ? top3.personaje.id : '');
        if (this.cache.top3Key !== nuevaKey) {
          this.cache.top3Key = nuevaKey;
          var podios = [top1, top2, top3];
          var htmlPodio = '';
          for (var pIdx = 0; pIdx < 3; pIdx++) {
            var corr = podios[pIdx];
            if (!corr) continue;
            var hexDot = '#' + ('000000' + (corr.personaje.color || 0xd4af37).toString(16)).slice(-6);
            var iconoP = ICONOS_RASGO[corr.personaje.rasgoAvatar] || '👑';
            var nombreLider = corr.nombreDisplay || corr.personaje.nombre;
            htmlPodio +=
              '<div class="fila-lider' + (corr.esJugador ? ' es-jugador' : '') + '">' +
                '<span class="lider-puesto">' + (pIdx + 1) + '</span>' +
                '<span class="lider-nombre">' + escaparHTML(nombreLider) + '</span>' +
                '<span class="lider-color-dot" style="background:' + hexDot + '">' + escaparHTML(iconoP) + '</span>' +
              '</div>';
          }
          this.els.tablaPosiciones.innerHTML = htmlPodio;
        }
      }

      this.dibujarMinimapa(competidores, infoExtra && infoExtra.fantasmaPos, infoExtra && infoExtra.reliquiaPos);
    },

    animarRecogerItem: function (itemFinal) {
      if (!this.els.itemSlot) return;
      if (this.ruletaItemTimer) {
        clearInterval(this.ruletaItemTimer);
        this.ruletaItemTimer = null;
      }
      var self = this;
      if (itemFinal && this.els.itemIcono && ICONOS_ITEM[itemFinal]) {
        var poolIconos = ['⚡', '🔥', '🛡️', '🦅', '🌿', '📯', '☁️'];
        var paso = 0;
        this.ruletaActiva = true;
        this.els.itemSlot.classList.add('girando-ruleta');
        this.els.itemIcono.textContent = poolIconos[0];
        if (this.els.btnPoderLateral) {
          this.els.btnPoderLateral.classList.remove('oculto');
          if (this.els.btnPoderLateralIcono) this.els.btnPoderLateralIcono.textContent = poolIconos[0];
        }
        this.ruletaItemTimer = setInterval(function () {
          paso++;
          if (!self.els.itemIcono || !self.els.itemSlot) {
            clearInterval(self.ruletaItemTimer);
            self.ruletaItemTimer = null;
            self.ruletaActiva = false;
            return;
          }
          if (paso < 4) {
            var icoGiro = poolIconos[(paso * 2) % poolIconos.length];
            self.els.itemIcono.textContent = icoGiro;
            if (self.els.btnPoderLateralIcono) self.els.btnPoderLateralIcono.textContent = icoGiro;
          } else {
            clearInterval(self.ruletaItemTimer);
            self.ruletaItemTimer = null;
            self.ruletaActiva = false;
            var claveFinal = self.cache.item || itemFinal;
            self.els.itemSlot.classList.remove('girando-ruleta');
            self.els.itemIcono.textContent = claveFinal ? (ICONOS_ITEM[claveFinal] || ICONOS_ITEM[itemFinal]) : '✨';
            self.els.itemSlot.classList.remove('pulso-item');
            void self.els.itemSlot.offsetWidth;
            self.els.itemSlot.classList.add('pulso-item');
            if (self.els.btnPoderLateral) {
              if (self.els.btnPoderLateralIcono && claveFinal) {
                self.els.btnPoderLateralIcono.textContent = (claveFinal === 'HONDA_DAVID') ? '🔥' : (ICONOS_ITEM[claveFinal] || '✨');
              }
              self.els.btnPoderLateral.classList.remove('pulso-item');
              void self.els.btnPoderLateral.offsetWidth;
              self.els.btnPoderLateral.classList.add('pulso-item');
            }
          }
        }, 62);
      } else {
        this.els.itemSlot.classList.remove('pulso-item');
        void this.els.itemSlot.offsetWidth;
        this.els.itemSlot.classList.add('pulso-item');
      }
    },

    mostrarHitmarker: function (estilo, racha) {
      if (!this.els.hudHitmarker) return;
      var el = this.els.hudHitmarker;
      var clase = 'hud-hitmarker';
      if (estilo === 'escudo') {
        clase += ' hit-escudo';
      } else if (estilo === 'racha' || (racha && racha >= 2)) {
        clase += ' hit-racha';
      }
      el.className = clase;
      void el.offsetWidth;
      el.classList.add('activo');
      if (this.hitmarkerTimer) {
        clearTimeout(this.hitmarkerTimer);
      }
      var self = this;
      this.hitmarkerTimer = setTimeout(function () {
        if (self.els.hudHitmarker) {
          self.els.hudHitmarker.classList.add('oculto');
          self.els.hudHitmarker.classList.remove('activo');
        }
        self.hitmarkerTimer = null;
      }, 270);
    },

    animarUsarItem: function () {
      if (this.ruletaItemTimer) {
        clearInterval(this.ruletaItemTimer);
        this.ruletaItemTimer = null;
        this.ruletaActiva = false;
        if (this.els.itemSlot) this.els.itemSlot.classList.remove('girando-ruleta');
      }
      var botones = [this.els.itemSlot, this.els.btnTouchItem, this.els.btnPoderLateral];
      for (var i = 0; i < botones.length; i++) {
        var b = botones[i];
        if (!b) continue;
        b.classList.remove('pulso-activacion');
        void b.offsetWidth;
        b.classList.add('pulso-activacion');
      }
      var sigueConItem = !!(window.CK.Player && window.CK.Player.corredor && window.CK.Player.corredor.itemActual);
      if (this.els.btnPoderLateral && !sigueConItem) {
        this.els.btnPoderLateral.classList.add('oculto');
      }
    },

    mostrarFeedbackRapido: function (texto, estilo) {
      if (!this.els.hudFeedbackRapido || !texto) return;
      var el = this.els.hudFeedbackRapido;
      el.className = 'hud-feedback-rapido ' + (estilo || 'estilo-acierto');
      el.textContent = texto;
      void el.offsetWidth;
      el.classList.add('anim-pop');
      if (this.feedbackRapidoTimer) {
        clearTimeout(this.feedbackRapidoTimer);
      }
      var self = this;
      this.feedbackRapidoTimer = setTimeout(function () {
        if (self.els.hudFeedbackRapido) {
          self.els.hudFeedbackRapido.classList.add('oculto');
        }
        self.feedbackRapidoTimer = null;
      }, 1250);
    },

    marcarSalidaTurboLista: function () {
      if (this.els.hudSemaforo) {
        this.els.hudSemaforo.classList.add('salida-lista');
      }
      if (this.els.btnSalidaTurbo) {
        this.els.btnSalidaTurbo.classList.remove('ventana-optima');
        this.els.btnSalidaTurbo.classList.add('cargado');
        if (this.els.btnSalidaTurboTxt) {
          this.els.btnSalidaTurboTxt.textContent = '¡TURBO LISTO!';
        }
      }
      if (this.els.cuentaTip) {
        this.els.cuentaTip.textContent = '⚡ ¡ARRANQUE TURBO CARGADO!';
        this.els.cuentaTip.classList.add('tip-turbo-listo');
      }
    },

    mostrarCuentaRegresiva: function (texto) {
      if (!this.els.cuentaOverlay) return;
      if (this.cache.cuenta !== texto) {
        this.cache.cuenta = texto;
        this.els.cuentaOverlay.textContent = texto;
        this.els.cuentaOverlay.classList.toggle('oculto', !texto);
        if (texto) {
          this.els.cuentaOverlay.classList.remove('cuenta-pop');
          void this.els.cuentaOverlay.offsetWidth;
          this.els.cuentaOverlay.classList.add('cuenta-pop');
        }
        if (this.els.btnSalidaTurbo) {
          this.els.btnSalidaTurbo.classList.toggle('oculto', !texto);
          if (!texto) {
            this.els.btnSalidaTurbo.classList.remove('ventana-optima', 'cargado', 'activo');
            if (this.els.btnSalidaTurboTxt) this.els.btnSalidaTurboTxt.textContent = 'ACELERAR';
          } else if (texto === '3' || texto === '2') {
            this.els.btnSalidaTurbo.classList.remove('ventana-optima', 'cargado');
            if (this.els.btnSalidaTurboTxt) this.els.btnSalidaTurboTxt.textContent = 'ACELERAR';
          } else if (texto === '1' && !this.els.btnSalidaTurbo.classList.contains('cargado')) {
            this.els.btnSalidaTurbo.classList.add('ventana-optima');
            if (this.els.btnSalidaTurboTxt) this.els.btnSalidaTurboTxt.textContent = '¡AHORA!';
          }
        }
        if (this.els.btnPoderLateral) {
          this.els.btnPoderLateral.classList.toggle('oculto', !!texto || !this.cache.item);
        }
        if (this.els.hudSemaforo) {
          this.els.hudSemaforo.classList.toggle('oculto', !texto);
          if (!texto) this.els.hudSemaforo.classList.remove('salida-lista');
          var l1 = this.els.semLuz1, l2 = this.els.semLuz2, l3 = this.els.semLuz3;
          if (l1 && l2 && l3) {
            l1.className = 'sem-luz';
            l2.className = 'sem-luz';
            l3.className = 'sem-luz';
            if (texto === '3') {
              l1.classList.add('luz-roja');
            } else if (texto === '2') {
              l1.classList.add('luz-roja');
              l2.classList.add('luz-ambar');
            } else if (texto === '1') {
              l1.classList.add('luz-roja');
              l2.classList.add('luz-ambar');
              l3.classList.add('luz-turbo');
            } else if (texto === '¡YA!') {
              l1.classList.add('luz-verde');
              l2.classList.add('luz-verde');
              l3.className = 'sem-luz luz-verde';
            }
          }
        }
        if (this.els.cuentaTip) {
          this.els.cuentaTip.classList.toggle('oculto', !texto);
          if (!texto) {
            this.els.cuentaTip.classList.remove('tip-turbo-listo');
          } else if (texto === '3' || texto === '2') {
            this.els.cuentaTip.classList.remove('tip-turbo-listo');
            this.els.cuentaTip.textContent = '🚦 ¡Presiona ACELERAR 🚀 cuando prenda el 1!';
          } else if (texto === '1' && !this.els.cuentaTip.classList.contains('tip-turbo-listo')) {
            this.els.cuentaTip.textContent = '⚡ ¡TOCA ACELERAR 🚀 AHORA!';
          } else if (texto === '¡YA!') {
            this.els.cuentaTip.textContent = '🏁 ¡A CORRER!';
          }
        }
      }
    },

    dibujarMinimapa: function (competidores, fantasmaPos, reliquiaPos) {
      if (!this.minimapaCtx || !this.offscreenCanvas || !competidores) return;
      var ahora = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (ahora - this.ultimoDibujoMinimapa < 45) {
        return;
      }
      this.ultimoDibujoMinimapa = ahora;

      var ctx = this.minimapaCtx;
      var w = this.els.minimapa.width;
      var h = this.els.minimapa.height;

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(this.offscreenCanvas, 0, 0);

      var b = this.boundsPista;
      if (reliquiaPos) {
        var rx = b.offsetX + (reliquiaPos.x - b.minX) * b.scale;
        var ry = b.offsetY + (reliquiaPos.z - b.minZ) * b.scale;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(-3.6, -3.6, 7.2, 7.2);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#fef08a';
        ctx.strokeRect(-3.6, -3.6, 7.2, 7.2);
        ctx.restore();
      }
      if (fantasmaPos) {
        var gx = b.offsetX + (fantasmaPos.x - b.minX) * b.scale;
        var gy = b.offsetY + (fantasmaPos.z - b.minZ) * b.scale;
        ctx.save();
        ctx.beginPath();
        ctx.arc(gx, gy, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#e0f2fe';
        ctx.stroke();
        ctx.restore();
      }
      for (var i = competidores.length - 1; i >= 0; i--) {
        var c = competidores[i];
        var px = b.offsetX + (c.posicion.x - b.minX) * b.scale;
        var py = b.offsetY + (c.posicion.z - b.minZ) * b.scale;

        if (c.esJugador) {
          var angDir = Math.atan2(Math.cos(c.rotacion || 0), Math.sin(c.rotacion || 0));
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angDir);
          ctx.beginPath();
          ctx.moveTo(7.8, 0);
          ctx.lineTo(-5.2, -5.0);
          ctx.lineTo(-2.6, 0);
          ctx.lineTo(-5.2, 5.0);
          ctx.closePath();
          ctx.fillStyle = '#fde047';
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
          ctx.restore();
        } else {
          var hex = '#' + ('000000' + c.personaje.color.toString(16)).slice(-6);
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = hex;
          ctx.fill();
        }
      }
    },

    sincronizarMezcladorAudio: function () {
      var perfil = window.CK.Storage && window.CK.Storage.perfil;
      var vm = (perfil && typeof perfil.volMusica === 'number') ? perfil.volMusica : 100;
      var vs = (perfil && typeof perfil.volSfx === 'number') ? perfil.volSfx : 100;
      if (this.els.rangeVolMusicaMenu) this.els.rangeVolMusicaMenu.value = String(vm);
      if (this.els.rangeVolMusicaPausa) this.els.rangeVolMusicaPausa.value = String(vm);
      if (this.els.lblVolMusicaMenu) this.els.lblVolMusicaMenu.textContent = vm + '%';
      if (this.els.lblVolMusicaPausa) this.els.lblVolMusicaPausa.textContent = vm + '%';
      if (this.els.rangeVolSfxMenu) this.els.rangeVolSfxMenu.value = String(vs);
      if (this.els.rangeVolSfxPausa) this.els.rangeVolSfxPausa.value = String(vs);
      if (this.els.lblVolSfxMenu) this.els.lblVolSfxMenu.textContent = vs + '%';
      if (this.els.lblVolSfxPausa) this.els.lblVolSfxPausa.textContent = vs + '%';
    },

    mostrarResultados: function (datos) {
      this.mostrarPantalla('RESULTADOS');
      var medalla = (datos.posicion === 1)
        ? '🥇 ¡1.ER LUGAR · VICTORIA! 🥇'
        : ((datos.posicion === 2)
          ? '🥈 ¡2.º LUGAR · PODIO DE PLATA! 🥈'
          : ((datos.posicion === 3)
            ? '🥉 ¡3.ER LUGAR · PODIO DE BRONCE! 🥉'
            : ('🏁 CARRERA COMPLETADA · ' + datos.posicion + 'º LUGAR 🏁')));
      if (this.els.resMedallaBadge) {
        this.els.resMedallaBadge.textContent = medalla;
      }
      if (this.els.tituloResultados) {
        var nomRes = datos.nombreJugador || ((window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '');
        this.els.tituloResultados.textContent = nomRes
          ? ((datos.posicion === 1) ? ('¡Gran victoria, ' + nomRes + '!') : ('Resultados de ' + nomRes))
          : 'Resultados Celestiales';
      }
      if (this.els.resPistaInfo) {
        var txtPistaRes = datos.nombrePista
          ? (datos.nombrePista + (datos.vueltasCarrera ? (' · ' + datos.vueltasCarrera + ' vueltas') : ''))
          : '';
        this.els.resPistaInfo.textContent = txtPistaRes;
        this.els.resPistaInfo.classList.toggle('oculto', !txtPistaRes);
      }
      if (this.els.resPosicion) {
        var icoPos = (datos.posicion === 1) ? '🥇 ' : ((datos.posicion === 2) ? '🥈 ' : ((datos.posicion === 3) ? '🥉 ' : ''));
        this.els.resPosicion.textContent = icoPos + datos.posicion + 'º Lugar';
      }
      if (this.els.resTiempo) {
        this.els.resTiempo.textContent = formatearTiempo(datos.tiempo);
      }
      if (this.els.resMonedas) {
        var sufijoMon = ' 🪙 (Puesto: +' + datos.premioPosicion + ', Pista: +' + datos.monedasPista + ')' +
          (typeof datos.saldoTotalMonedas === 'number' ? (' · Total: ' + datos.saldoTotalMonedas) : '');
        var metaMon = Math.max(0, Math.round(datos.premioTotal || 0));
        var reduceMot = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduceMot || metaMon <= 5) {
          this.els.resMonedas.textContent = '+' + metaMon + sufijoMon;
        } else {
          var elMonRes = this.els.resMonedas;
          var inicioAnim = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
          var durAnim = 540;
          var stepMon = function (ahora) {
            var p = Math.min(1, ((ahora || Date.now()) - inicioAnim) / durAnim);
            var ease = 1 - Math.pow(1 - p, 3);
            elMonRes.textContent = '+' + Math.round(metaMon * ease) + sufijoMon;
            if (p < 1) requestAnimationFrame(stepMon);
          };
          requestAnimationFrame(stepMon);
        }
      }
      if (this.els.resRecord) {
        var rec = (window.CK.Storage.obtenerRecordParaClave && datos.claveRecord)
          ? window.CK.Storage.obtenerRecordParaClave(datos.claveRecord)
          : window.CK.Storage.perfil.record_tiempo;
        var baseRecTxt = (rec >= 999 ? '--:--.-' : formatearTiempo(rec)) +
          (datos.vueltasCarrera ? (' (' + datos.vueltasCarrera + ' v.)') : '');
        if (datos.nuevoRecord) {
          var deltaTxt = (datos.mejoraRecordSeg && datos.mejoraRecordSeg >= 0.05)
            ? (' (-' + datos.mejoraRecordSeg.toFixed(1) + 's)')
            : '';
          this.els.resRecord.innerHTML = escaparHTML(baseRecTxt) +
            ' <span class="badge-nuevo-record">🆕 ¡NUEVO RÉCORD!' + escaparHTML(deltaTxt) + '</span>';
        } else {
          this.els.resRecord.textContent = baseRecTxt;
        }
      }
      if (this.els.resHazanasChips) {
        var chips = [];
        if (datos.medallaTiempo) {
          chips.push(datos.medallaTiempo);
        }
        if (datos.mejorVueltaSeg && datos.mejorVueltaSeg > 0) {
          chips.push('⏱️ Mejor vuelta: ' + formatearTiempo(datos.mejorVueltaSeg));
        }
        if (datos.reliquiaCapturada) {
          chips.push('💎 Reliquia: ' + datos.reliquiaCapturada);
        }
        if (datos.aciertos > 0) chips.push('🎯 ' + datos.aciertos + (datos.aciertos === 1 ? ' acierto' : ' aciertos'));
        if (datos.anillos > 0) chips.push('✈️ ' + datos.anillos + (datos.anillos === 1 ? ' anillo' : ' anillos'));
        if (datos.atajosUsados > 0) chips.push('⚡ ' + datos.atajosUsados + (datos.atajosUsados === 1 ? ' atajo' : ' atajos'));
        if (datos.poderesUsados > 0) chips.push('⚡ ' + datos.poderesUsados + (datos.poderesUsados === 1 ? ' poder' : ' poderes'));
        if (datos.rebases > 0) chips.push('🔥 ' + datos.rebases + (datos.rebases === 1 ? ' rebase' : ' rebases'));
        if (chips.length > 0) {
          this.els.resHazanasChips.innerHTML = chips.map(function (ch) {
            return '<span class="res-chip-hazana">' + escaparHTML(ch) + '</span>';
          }).join('');
          this.els.resHazanasChips.classList.remove('oculto');
        } else {
          this.els.resHazanasChips.innerHTML = '';
          this.els.resHazanasChips.classList.add('oculto');
        }
      }
      var gp = datos.granPremio || null;
      if (this.els.resGranPremio) {
        if (gp && gp.top4 && gp.top4.length > 0) {
          var tituloGP = gp.esFinal
            ? (gp.puestoGeneral === 1 ? '👑 GRAN PREMIO FINAL · ¡CAMPEÓN!' : ('🏆 GRAN PREMIO FINAL · ' + gp.puestoGeneral + 'º GENERAL'))
            : ('👑 GRAN PREMIO · CARRERA ' + gp.carreraNum + ' DE ' + gp.totalCarreras);
          var medGP = ['🥇', '🥈', '🥉', '4º'];
          var filasGP = '';
          for (var gi = 0; gi < gp.top4.length; gi++) {
            var rGP = gp.top4[gi];
            filasGP += '<div class="gp-fila' + (rGP.esJugador ? ' es-jugador' : '') + '">' +
              '<span class="gp-pos">' + (medGP[gi] || ((gi + 1) + 'º')) + '</span>' +
              '<span class="gp-nom">' + escaparHTML(rGP.nombre) + (rGP.esJugador ? ' (Tú)' : '') + '</span>' +
              '<strong class="gp-pts">' + rGP.puntos + ' pts</strong>' +
              '</div>';
          }
          this.els.resGranPremio.innerHTML =
            '<div class="gp-cabecera">' +
              '<strong>' + escaparHTML(tituloGP) + '</strong>' +
              '<span class="gp-badge-pts">+' + (gp.puntosGanados || 0) + ' pts · Total ' + (gp.puntosTotales || 0) + '</span>' +
            '</div>' +
            '<div class="gp-tabla">' + filasGP + '</div>';
          this.els.resGranPremio.classList.remove('oculto');
        } else {
          this.els.resGranPremio.innerHTML = '';
          this.els.resGranPremio.classList.add('oculto');
        }
      }
      if (this.els.btnVolverJugar) {
        if (gp && !gp.esFinal) {
          this.els.btnVolverJugar.textContent = '🔄 Reiniciar Gran Premio';
        } else if (gp && gp.esFinal) {
          this.els.btnVolverJugar.textContent = '👑 Nuevo Gran Premio';
        } else {
          this.els.btnVolverJugar.textContent = '🔄 Volver a jugar';
        }
      }
      if (this.els.btnSiguienteCircuito) {
        var mostrarSig = gp ? !gp.esFinal : !!datos.esModoLibre;
        this.els.btnSiguienteCircuito.classList.toggle('oculto', !mostrarSig);
        this.els.btnSiguienteCircuito.classList.toggle('btn-gp-siguiente', !!(gp && !gp.esFinal));
        this.els.btnSiguienteCircuito.textContent = (gp && !gp.esFinal)
          ? ('👑 ' + (gp.carreraNum + 1) + '/' + gp.totalCarreras + ' ➔')
          : '⏭️ Siguiente';
        if (this.els.btnSiguienteCircuito.parentElement) {
          this.els.btnSiguienteCircuito.parentElement.classList.toggle('una-columna', !mostrarSig);
        }
      }
      if (this.els.resDesbloqueos) {
        var txtDesb = datos.mensajeHistoria || datos.mensajeModoLibre || datos.mensajeDesbloqueo || '';
        this.els.resDesbloqueos.textContent = txtDesb;
        this.els.resDesbloqueos.classList.toggle('oculto', !txtDesb);
      }
      if (this.els.btnResultadosTienda) {
        this.els.btnResultadosTienda.classList.toggle('oculto', !datos.mensajeDesbloqueo);
      }
      if (this.els.resInvitacionHistoria) {
        var perfInv = window.CK.Storage && window.CK.Storage.perfil;
        var capsComp = (perfInv && perfInv.historiaCapitulosCompletados) ? perfInv.historiaCapitulosCompletados.length : 0;
        var totalCarrInv = (perfInv && perfInv.carrerasTotales) || 0;
        var sugerirHist = !!(datos.esModoLibre && !gp && capsComp === 0 && totalCarrInv >= 2);
        this.els.resInvitacionHistoria.classList.toggle('oculto', !sugerirHist);
      }

      // Mensaje de desafío diario y/o Reto Especial del Día 21 en resultados
      if (this.els.resDesafioBanner) {
        var lineasBanner = [];
        if (datos.desafioInfo && datos.desafioInfo.reto21CompletadoAhora) {
          lineasBanner.push('💍 ¡RETO ESPECIAL DEL DÍA 21 CUMPLIDO! (+' + (datos.desafioInfo.premioReto21 || 350) + ' 🪙)');
        }
        if (datos.desafioInfo && datos.desafioInfo.nuevoDesafioCompletado) {
          var titDes = (datos.desafioInfo.desafio && datos.desafioInfo.desafio.titulo) ? datos.desafioInfo.desafio.titulo : 'Carrera de Fidelidad';
          lineasBanner.push('🎉 ¡Desafío Cumplido! ' + titDes + ' (+' + (datos.desafioInfo.premioDesafio || 60) + ' 🪙)');
        }
        if (lineasBanner.length > 0) {
          this.els.resDesafioBanner.textContent = lineasBanner.join(' · ');
          this.els.resDesafioBanner.classList.remove('oculto');
        } else {
          this.els.resDesafioBanner.classList.add('oculto');
        }
      }

      if (this.els.resMensajeDiscipulado) {
        this.els.resMensajeDiscipulado.textContent = '';
        this.els.resMensajeDiscipulado.classList.add('oculto');
      }

      var v = this.obtenerVersiculoAleatorioNoRepetido();
      if (this.els.resVersiculoTexto) this.els.resVersiculoTexto.textContent = v.texto;
      if (this.els.resVersiculoCita) this.els.resVersiculoCita.textContent = '— ' + v.cita;

      this.renderizarTriviaResultado(datos);
    },

    renderizarTriviaResultado: function (datos) {
      var cont = this.els.resTriviaBiblica;
      if (!cont) return;
      var banco = (window.CK.CONFIG && window.CK.CONFIG.TRIVIA_BIBLICA) || [];
      if (!banco.length) {
        cont.classList.add('oculto');
        return;
      }
      var perfil = (window.CK.Storage && window.CK.Storage.perfil) || {};
      var dominadasArr = Array.isArray(perfil.triviaRespondidasIds) ? perfil.triviaRespondidasIds : [];
      var rachaPrev = perfil.triviaRachaActual || 0;
      var idPistaT = (datos && datos.idPista) || '';
      var idPilotoT = (datos && datos.idPiloto) || '';

      var afinesNuevas = [];
      var afinesTodas = [];
      var otrasNuevas = [];
      var respaldo = [];
      for (var i = 0; i < banco.length; i++) {
        var q = banco[i];
        if (q.id === this._ultimaTriviaId && banco.length > 1) continue;
        var esAfin = !!(q.tags && (q.tags.indexOf(idPistaT) !== -1 || q.tags.indexOf(idPilotoT) !== -1));
        var esNueva = (dominadasArr.indexOf(q.id) === -1);
        if (esAfin && esNueva) afinesNuevas.push(q);
        if (esAfin) afinesTodas.push(q);
        if (esNueva) otrasNuevas.push(q);
        respaldo.push(q);
      }
      var pool = afinesNuevas.length > 0
        ? afinesNuevas
        : (otrasNuevas.length > 0
          ? otrasNuevas
          : (afinesTodas.length > 0 ? afinesTodas : respaldo));
      var elegida = pool[Math.floor(Math.random() * pool.length)];
      this._ultimaTriviaId = elegida.id;

      // Mezclar opciones (Fisher-Yates) para que A/B/C sean siempre equilibradas
      var opcionesMezcladas = [];
      for (var m = 0; m < elegida.opciones.length; m++) {
        opcionesMezcladas.push({ texto: elegida.opciones[m], esCorrecta: (m === elegida.correcta) });
      }
      for (var sh = opcionesMezcladas.length - 1; sh > 0; sh--) {
        var rnd = Math.floor(Math.random() * (sh + 1));
        var tmpOp = opcionesMezcladas[sh];
        opcionesMezcladas[sh] = opcionesMezcladas[rnd];
        opcionesMezcladas[rnd] = tmpOp;
      }

      var premioMostrado = (rachaPrev >= 2) ? '+35 🪙 🔥' : '+25 🪙';
      var txtProg = '📖 ' + dominadasArr.length + '/' + banco.length + (rachaPrev >= 2 ? (' · 🔥 x' + rachaPrev) : '');

      cont.innerHTML =
        '<div class="trivia-cabecera">' +
          '<span class="trivia-etiqueta">⚡ PREGUNTA RELÁMPAGO BÍBLICA (OPCIONAL)</span>' +
          '<div class="trivia-meta-grupo">' +
            '<span class="trivia-progreso-pill">' + escaparHTML(txtProg) + '</span>' +
            '<span class="trivia-premio">' + escaparHTML(premioMostrado) + '</span>' +
            '<button type="button" class="btn-trivia-omitir" aria-label="Omitir pregunta bíblica opcional" title="Omitir">✕</button>' +
          '</div>' +
        '</div>' +
        '<p class="trivia-pregunta">' + escaparHTML(elegida.pregunta) + '</p>' +
        '<div class="trivia-opciones"></div>' +
        '<p class="trivia-feedback oculto"></p>';

      var opsWrap = cont.querySelector('.trivia-opciones');
      var fbEl = cont.querySelector('.trivia-feedback');
      var progPill = cont.querySelector('.trivia-progreso-pill');
      var btnOmitir = cont.querySelector('.btn-trivia-omitir');
      var respondida = false;
      var self = this;

      if (btnOmitir) {
        btnOmitir.addEventListener('click', function () {
          cont.classList.add('oculto');
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        });
      }

      var letras = ['A', 'B', 'C'];
      for (var o = 0; o < opcionesMezcladas.length; o++) {
        (function (idxOp, opObj) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn-trivia-opcion';
          var badgeL = document.createElement('span');
          badgeL.className = 'trivia-letra-badge';
          badgeL.textContent = letras[idxOp] || String(idxOp + 1);
          var txtSpan = document.createElement('span');
          txtSpan.textContent = opObj.texto;
          b.appendChild(badgeL);
          b.appendChild(txtSpan);

          b.addEventListener('click', function () {
            if (respondida) return;
            respondida = true;
            var esOk = !!opObj.esCorrecta;
            var botones = opsWrap.querySelectorAll('.btn-trivia-opcion');
            for (var bi = 0; bi < botones.length; bi++) {
              botones[bi].disabled = true;
              if (opcionesMezcladas[bi].esCorrecta) botones[bi].classList.add('correcta');
              else if (bi === idxOp && !esOk) botones[bi].classList.add('incorrecta');
            }
            if (btnOmitir) btnOmitir.classList.add('oculto');

            var resTriv = (window.CK.Storage && window.CK.Storage.registrarRespuestaTrivia)
              ? window.CK.Storage.registrarRespuestaTrivia(elegida.id, esOk)
              : { monedasGanadas: esOk ? 25 : 0, bonoRacha: 0, rachaActual: esOk ? 1 : 0, dominadas: dominadasArr.length, nuevaInsignia: false, saldoTotal: (perfil.monedas || 0) };

            if (progPill) {
              progPill.textContent = '📖 ' + resTriv.dominadas + '/' + banco.length +
                (resTriv.rachaActual >= 2 ? (' · 🔥 x' + resTriv.rachaActual) : '');
            }

            if (esOk) {
              self.actualizarMenuInfo();
              // Reflejar inmediatamente el bono de trivia en la fila de Recompensa de Resultados
              if (self.els.resMonedas && datos) {
                var nuevoPremioTot = Math.max(0, Math.round((datos.premioTotal || 0) + resTriv.monedasGanadas));
                datos.premioTotal = nuevoPremioTot;
                datos.saldoTotalMonedas = resTriv.saldoTotal;
                self.els.resMonedas.textContent = '+' + nuevoPremioTot + ' 🪙 (Puesto: +' + (datos.premioPosicion || 0) +
                  ', Pista: +' + (datos.monedasPista || 0) + ', Trivia: +' + resTriv.monedasGanadas + ') · Total: ' + resTriv.saldoTotal;
              }
              // Comprobar si las monedas extra ya alcanzan para desbloquear un nuevo corredor
              if (window.CK.CONFIG && window.CK.CONFIG.PERSONAJES && window.CK.Storage && window.CK.Storage.perfil) {
                var desbl = window.CK.Storage.perfil.personajes || [];
                for (var cp = 0; cp < window.CK.CONFIG.PERSONAJES.length; cp++) {
                  var candP = window.CK.CONFIG.PERSONAJES[cp];
                  if (desbl.indexOf(candP.id) === -1 && resTriv.saldoTotal >= candP.precio) {
                    if (self.els.resDesbloqueos && !self.els.resDesbloqueos.textContent) {
                      self.els.resDesbloqueos.textContent = '¡Tienes monedas suficientes para desbloquear a ' + candP.nombre + ' en la Galería!';
                    }
                    if (self.els.btnResultadosTienda) self.els.btnResultadosTienda.classList.remove('oculto');
                    break;
                  }
                }
              }

              if ((resTriv.nuevaInsignia || resTriv.bonoRacha > 0) && window.CK.Audio && window.CK.Audio.sfxBendicion) {
                window.CK.Audio.sfxBendicion();
              } else if (window.CK.Audio && window.CK.Audio.sfxMoneda) {
                window.CK.Audio.sfxMoneda();
              }

              var prefijoOk = '✓ ¡Correcto! (+' + resTriv.monedasGanadas + ' 🪙' +
                (resTriv.bonoRacha > 0 ? ' · Bono racha x' + resTriv.rachaActual : '') + ') ';
              var sufijoIns = resTriv.nuevaInsignia ? ' · 🏆 ¡Nueva insignia: Estudiante de las Escrituras!' : '';
              fbEl.textContent = prefijoOk + elegida.nota + ' (' + elegida.cita + ')' + sufijoIns;
              fbEl.className = 'trivia-feedback ok';
            } else {
              if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
              fbEl.textContent = '📖 Respuesta correcta: ' + elegida.opciones[elegida.correcta] + '. ' + elegida.nota + ' (' + elegida.cita + ')';
              fbEl.className = 'trivia-feedback info';
            }
          });
          opsWrap.appendChild(b);
        })(o, opcionesMezcladas[o]);
      }
      cont.classList.remove('oculto');
    },

    abrirLorePersonaje: function (p) {
      if (!p || !this.els.modalLore) return;
      if (this.els.loreNombre) this.els.loreNombre.textContent = p.nombre;
      if (this.els.loreTitulo) this.els.loreTitulo.textContent = p.titulo || '';
      if (this.els.loreDonNombre) {
        this.els.loreDonNombre.textContent = (p.donEspiritual && p.donEspiritual.nombre) ? p.donEspiritual.nombre : 'Habilidad de Pista';
      }
      if (this.els.loreDonDesc) {
        this.els.loreDonDesc.textContent = (p.donEspiritual && p.donEspiritual.desc) ? p.donEspiritual.desc : 'Ventaja especial en la carrera';
      }
      if (this.els.loreHistoria) {
        this.els.loreHistoria.textContent = p.historia || '';
      }
      if (this.els.loreCita) {
        this.els.loreCita.textContent = p.cita ? ('— ' + p.cita) : '';
      }
      this.els.modalLore.classList.remove('oculto');
    },

    cerrarLorePersonaje: function () {
      if (this.els.modalLore) {
        this.els.modalLore.classList.add('oculto');
      }
    },

    mostrarBienvenidaRegaloSiCorresponde: function () {
      var perfil = window.CK.Storage && window.CK.Storage.perfil;
      if (!this.els.pantallaBienvenidaRegalo || !perfil) return;
      // Edición Pública Familiar por defecto; el sobre sorpresa se abre automáticamente solo con enlace ?para=susi, ?susi=1 o #para=susi
      var esEnlaceSusi = !!(window.CK.esEdicionRegaloSusi && window.CK.esEdicionRegaloSusi());
      if (!esEnlaceSusi) return;
      var forzarSobre = !!(window.CK.forzarSobreRegalo && window.CK.forzarSobreRegalo());
      if (perfil.dedicatoriaVista && !forzarSobre) return;
      this.els.pantallaBienvenidaRegalo.classList.remove('oculto');
      if (this.els.btnAbrirRegaloEntrar) {
        try { this.els.btnAbrirRegaloEntrar.focus(); } catch (e) {}
      }
    },

    cerrarBienvenidaRegalo: function (abrirCartaDespues) {
      if (this.els.pantallaBienvenidaRegalo) {
        this.els.pantallaBienvenidaRegalo.classList.add('oculto');
      }
      if (window.CK.Storage && window.CK.Storage.marcarDedicatoriaVista) {
        window.CK.Storage.marcarDedicatoriaVista();
      }
      if (abrirCartaDespues) {
        this.abrirDedicatoria();
      }
    },

    abrirDedicatoria: function () {
      if (this.els.modalDedicatoria) {
        this.els.modalDedicatoria.classList.remove('oculto');
        if (window.CK.Audio) window.CK.Audio.sfxPilotoAuto();
      }
    },

    cerrarDedicatoria: function () {
      if (this.els.modalDedicatoria) {
        this.els.modalDedicatoria.classList.add('oculto');
        if (window.CK.Audio) window.CK.Audio.sfxMoneda();
      }
    },

    // -------------------------------------------------------------
    // VITRINA DE TROFEOS & REGISTRO DE HONOR CELESTIAL
    // -------------------------------------------------------------
    abrirTrofeos: function () {
      if (!this.els.modalTrofeos) return;
      this.seleccionarTabModal('trofeos', 'panel-trof-copas');
      this.renderizarTrofeos();
      this.els.modalTrofeos.classList.remove('oculto');
      if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
    },

    cerrarTrofeos: function () {
      if (this.els.modalTrofeos) {
        this.els.modalTrofeos.classList.add('oculto');
        if (window.CK.Audio && window.CK.Audio.sfxMoneda) window.CK.Audio.sfxMoneda();
      }
    },

    renderizarTrofeos: function () {
      var perfil = window.CK.Storage.perfil;
      var nomTrof = (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '';
      if (this.els.tituloTrofeos) {
        this.els.tituloTrofeos.textContent = nomTrof ? ('Vitrina de Trofeos · ' + nomTrof) : 'Vitrina de Trofeos';
      }
      var vicPistas = perfil.victoriasPistas || { calles_oro: 0, penascos_agua_viva: 0, rio_vida: 0, monte_sion: 0, autopista_cielos: 0, islas_planeta_azul: 0, cristales_alba: 0, finca_sueno: 0 };

      // 1. Estadísticas históricas del corredor
      if (this.els.statCarrerasTotal) this.els.statCarrerasTotal.textContent = perfil.carrerasTotales || 0;
      if (this.els.statVictoriasTotal) this.els.statVictoriasTotal.textContent = perfil.victoriasTotales || 0;
      if (this.els.statMiniTurbosTotal) this.els.statMiniTurbosTotal.textContent = perfil.ultraMiniTurbosTotal || 0;
      if (this.els.statMonedasTotal) this.els.statMonedasTotal.textContent = perfil.monedas || 0;

      // 2. Copas de Circuitos Celestiales
      var copasInfo = [
        {
          id: 'calles_oro',
          nombre: 'Copa Calles de Oro',
          circuito: 'Calles de Oro',
          icono: '🏆',
          descripcion: 'Corona de Gloria en la Plaza de Cristal de la Nueva Jerusalén',
          victorias: vicPistas.calles_oro || 0
        },
        {
          id: 'penascos_agua_viva',
          nombre: 'Copa Lienzo de Susi',
          circuito: 'Peñascos de Agua Viva',
          icono: '🎨',
          descripcion: 'Cascada azul cerúleo y riscos dorados inspirados en la pintura de Susi',
          victorias: vicPistas.penascos_agua_viva || 0
        },
        {
          id: 'rio_vida',
          nombre: 'Copa Río de Vida',
          circuito: 'Río de Agua de Vida',
          icono: '🌊',
          descripcion: 'Galardón del Manantial Cristalino que fluye del Trono de Dios',
          victorias: vicPistas.rio_vida || 0
        },
        {
          id: 'monte_sion',
          nombre: 'Copa Monte Sión',
          circuito: 'Cumbres del Monte Sión',
          icono: '⛰️',
          descripcion: 'Copa de las Cumbres del Monte Sión y los Carros de Fuego',
          victorias: vicPistas.monte_sion || 0
        },
        {
          id: 'autopista_cielos',
          nombre: 'Copa de los Cielos',
          circuito: 'Autopista de los Cielos',
          icono: '✈️',
          descripcion: 'Vuelos largos entre 12 anillos aéreos y acción intensa de disparos',
          victorias: vicPistas.autopista_cielos || 0
        },
        {
          id: 'islas_planeta_azul',
          nombre: 'Copa Planeta Azul',
          circuito: 'Islas del Planeta Azul',
          icono: '🪐',
          descripcion: 'Asfalto con bordillos rojo y blanco, islas con palmeras y planeta azul pintado por Susi',
          victorias: vicPistas.islas_planeta_azul || 0
        },
        {
          id: 'cristales_alba',
          nombre: 'Copa Cristales del Alba',
          circuito: 'Cristales del Alba (Trillion Moments)',
          icono: '💠',
          descripcion: 'Puerta estelar, la Cruz del valle, Casa-Árbol, Ciudadela, Galeón y caminos de Buris Lao, Norewes y Bismen',
          victorias: vicPistas.cristales_alba || 0
        },
        {
          id: 'finca_sueno',
          nombre: 'Copa Finca del Amor',
          circuito: 'Finca del Amor · Mi Especial Tesoro (Bonus)',
          icono: '🍉',
          descripcion: 'Nuestra casa soñada en el campo, casita de paja con sandías, molino giratorio, huertas, granero y mensaje SER ❤️',
          victorias: vicPistas.finca_sueno || 0
        },
        {
          id: 'sendero_estrella',
          nombre: 'Copa Sendero de la Estrella',
          circuito: 'Sendero de la Estrella (Familiar · Móvil)',
          icono: '🌟',
          descripcion: 'Puente cubierto del Edén, nubes navideñas con bastones de caramelo y espiral alrededor del Gran Árbol iluminado',
          victorias: vicPistas.sendero_estrella || 0
        }
      ];

      if (this.els.gridCopasCircuitos) {
        this.els.gridCopasCircuitos.innerHTML = '';
        var mapaRecTrofeos = perfil.recordsPorCircuito || {};
        var clavesRecTrofeos = Object.keys(mapaRecTrofeos);
        for (var c = 0; c < copasInfo.length; c++) {
          var copa = copasInfo[c];
          var ganada = copa.victorias > 0;
          var mejorRecCopa = 999.9;
          var prefijoCopa = copa.id + '_';
          for (var riT = 0; riT < clavesRecTrofeos.length; riT++) {
            var ckT = clavesRecTrofeos[riT];
            if (ckT.indexOf(prefijoCopa) === 0 && mapaRecTrofeos[ckT] < mejorRecCopa) {
              mejorRecCopa = mapaRecTrofeos[ckT];
            }
          }
          var fanCopa = (window.CK.Storage && window.CK.Storage.obtenerFantasma)
            ? window.CK.Storage.obtenerFantasma(copa.id)
            : null;
          var mapaRelT = (window.CK.CONFIG && window.CK.CONFIG.RELIQUIAS_PISTAS) || {};
          var cfgRelT = mapaRelT[copa.id];
          var relCapturadaT = (perfil.reliquiasPistas && perfil.reliquiasPistas.indexOf(copa.id) !== -1);
          var mapaMedT = (window.CK.CONFIG && window.CK.CONFIG.MEDALLAS_TIEMPO_PISTAS) || {};
          var cfgMedT = mapaMedT[copa.id];
          var medCopaTxt = '';
          if (cfgMedT && mejorRecCopa < 999) {
            if (mejorRecCopa <= cfgMedT.oro) medCopaTxt = '🥇 Oro';
            else if (mejorRecCopa <= cfgMedT.plata) medCopaTxt = '🥈 Plata';
            else if (mejorRecCopa <= cfgMedT.bronce) medCopaTxt = '🥉 Bronce';
          }
          var partesRec = [];
          if (mejorRecCopa < 999) partesRec.push('⏱️ ' + formatearTiempo(mejorRecCopa) + (medCopaTxt ? (' (' + medCopaTxt + ')') : ''));
          if (fanCopa && fanCopa.tiempo < 999) partesRec.push('👻 ' + formatearTiempo(fanCopa.tiempo));
          if (cfgRelT) {
            partesRec.push(relCapturadaT ? ('💎 ' + cfgRelT.nombre) : ('◇ Reliquia: ' + cfgRelT.nombre));
          }
          var htmlRecCopa = partesRec.length > 0
            ? ('<div class="copa-records-linea">' + escaparHTML(partesRec.join(' · ')) + '</div>')
            : '';

          var esCopaBonus = (copa.id === 'islas_planeta_azul' || copa.id === 'cristales_alba' || copa.id === 'finca_sueno');
          var badgeCopaIP = esCopaBonus
            ? '<span class="ip-badge ip-badge-bonus">🎨 Colección Bonus · Trillion Moments</span>'
            : '<span class="ip-badge ip-badge-biblico">🏛️ Universo Bíblico</span>';

          var card = document.createElement('div');
          card.className = 'tarjeta-copa' + (ganada ? ' copa-obtenida' : ' copa-bloqueada');
          card.innerHTML =
            '<div class="copa-icono">' + (ganada ? copa.icono : '🔒') + '</div>' +
            badgeCopaIP +
            '<strong class="copa-nombre">' + copa.nombre + '</strong>' +
            '<span class="copa-circuito">' + copa.circuito + '</span>' +
            '<p class="copa-desc">' + copa.descripcion + '</p>' +
            htmlRecCopa +
            '<div class="copa-estado-badge">' +
              (ganada ? ('✓ ' + copa.victorias + ' ' + (copa.victorias === 1 ? 'Victoria' : 'Victorias')) : 'Por Conquistar') +
            '</div>';
          this.els.gridCopasCircuitos.appendChild(card);
        }
      }

      // 3. Insignias Celestes de Honor
      var catalogoInsignias = [
        {
          clave: '⚡ Rayo de Fe (3 Ultra Mini-Turbos)',
          titulo: '⚡ Rayo de Fe',
          desc: 'Carga y desata al menos 3 Ultra Mini-Turbos Púrpuras en curvas cerradas',
          icono: '⚡'
        },
        {
          clave: '🏃 Constancia del Atleta (5 Carreras)',
          titulo: '🏃 Constancia del Atleta',
          desc: 'Completa 5 carreras celestiales con paciencia y perseverancia',
          icono: '🏃'
        },
        {
          clave: '🏆 Conquistador de Sion (3 Victorias)',
          titulo: '🏆 Conquistador de Sión',
          desc: 'Alcanza el 1.er lugar en al menos 3 carreras en la Nueva Jerusalén',
          icono: '🏆'
        },
        {
          clave: '🤝 Hermandad Celestial (4 Corredores)',
          titulo: '🤝 Equipo de Corredores',
          desc: 'Desbloquea al menos 4 personajes en la Galería de Corredores',
          icono: '🤝'
        },
        {
          clave: '📖 Sabiduría Atesorada',
          titulo: '📖 Sabiduría Atesorada',
          desc: 'Colecciona al menos 5 gemas de sabiduría en el Pan de Vida Diario',
          icono: '📖',
          check: function (p) { return (p.versiculosColeccionados && p.versiculosColeccionados.length >= 5); }
        },
        {
          clave: '🔥 Siervo Perseverante',
          titulo: '🔥 Racha de Fidelidad',
          desc: 'Mantén una racha de al menos 3 días de discipulado constante',
          icono: '🔥',
          check: function (p) { return (p.rachaDias && p.rachaDias >= 3); }
        },
        {
          clave: '🎨 Lienzo Vivo de Susi',
          titulo: '🎨 Lienzo Vivo de Susi',
          desc: 'Conquista el 1.er lugar en «Peñascos de Agua Viva», la pista nacida del dibujo de Susi',
          icono: '🎨'
        },
        {
          clave: '🪙 Explorador de Monedas y Poderes',
          titulo: '🪙 Prueba Especial de Circuito',
          desc: 'Completa el capítulo extra reuniendo 18 monedas, usando 5 poderes y quedando Top 4',
          icono: '🪙'
        },
        {
          clave: '✈️ As de los Cielos',
          titulo: '✈️ As de los Cielos',
          desc: 'Gana el 1.er lugar en «Autopista de los Cielos (Vuelo y Disparos)»',
          icono: '✈️'
        },
        {
          clave: '🪐 Planeta Azul de Susi',
          titulo: '🪐 Planeta Azul de Susi',
          desc: 'Conquista el 1.er lugar en «Islas del Planeta Azul», la nueva pista pintada por Susi',
          icono: '🪐'
        },
        {
          clave: '💠 Guardián de Cristales del Alba',
          titulo: '💠 Guardián de Cristales del Alba',
          desc: 'Conquista el 1.er lugar en «Cristales del Alba (Trillion Moments)», inspirada en los 6 dibujos de Susi',
          icono: '💠'
        },
        {
          clave: '🏡 Finca de Nuestros Sueños',
          titulo: '🏡 Finca de Nuestros Sueños',
          desc: 'Conquista el 1.er lugar en la pista bonus «Finca del Amor · Mi Especial Tesoro»',
          icono: '🍉'
        },
        {
          clave: '🏆 Campeón del Gran Premio',
          titulo: '👑 Campeón del Gran Premio',
          desc: 'Termina 1.º en la tabla general tras correr todos los circuitos del Gran Premio Celestial',
          icono: '👑'
        },
        {
          clave: '💎 Buscador de Reliquias (6/6)',
          titulo: '💎 Buscador de Reliquias',
          desc: 'Captura la Reliquia Celestial secreta en cada uno de los 8 circuitos',
          icono: '💎',
          check: function (p) { return (p.reliquiasPistas && p.reliquiasPistas.length >= 8); }
        },
        {
          clave: '💍 Fieles Cada Día 21',
          titulo: '💍 Fieles Cada Día 21',
          desc: 'Completa el Reto Especial disponible exclusivamente los días 21 de cada mes (Top 3 · +350 🪙)',
          icono: '💍'
        },
        {
          clave: '📖 Estudiante de las Escrituras',
          titulo: '📖 Estudiante de las Escrituras',
          desc: 'Responde correctamente 10 Preguntas Relámpago Bíblicas distintas al terminar tus carreras (' +
            ((perfil.triviaRespondidasIds && perfil.triviaRespondidasIds.length) || 0) + '/10)',
          icono: '📖',
          check: function (p) { return (p.triviaRespondidasIds && p.triviaRespondidasIds.length >= 10); }
        },
        {
          clave: '⏱️ Maestro del Cronómetro',
          titulo: '⏱️ Maestro del Cronómetro',
          desc: 'Conquista al menos 3 Medallas de Oro de tiempo en circuitos distintos aprovechando derrapes y atajos secretos',
          icono: '⏱️',
          check: function (p) {
            var mr = (p && p.recordsPorCircuito) || {};
            var mm = (window.CK.CONFIG && window.CK.CONFIG.MEDALLAS_TIEMPO_PISTAS) || {};
            var cp = (window.CK.CONFIG && window.CK.CONFIG.PISTAS_CATALOGO) || [];
            var cOro = 0;
            for (var ci = 0; ci < cp.length; ci++) {
              var rv = mr[cp[ci].id + '_' + (cp[ci].vueltas || 3)];
              if (mm[cp[ci].id] && typeof rv === 'number' && rv <= mm[cp[ci].id].oro) cOro++;
            }
            return cOro >= 3;
          }
        },
        {
          clave: '💍 Amor de Pacto Eterno (1.er Aniversario Susi & Efraín)',
          titulo: '💍 Amor de Pacto Eterno',
          desc: 'Conquista la Temporada 1 (Capítulos 1–5) de la Gran Jornada de Historia',
          icono: '💍'
        },
        {
          clave: '🌟 Leyenda de las Dos Temporadas',
          titulo: '🌟 Leyenda de las Dos Temporadas',
          desc: 'Completa los 9 capítulos de Temporada 1 y Temporada 2 desde Calles de Oro hasta la Finca del Amor',
          icono: '🌟',
          check: function (p) { return (p.historiaCapitulosCompletados && p.historiaCapitulosCompletados.indexOf('cap_9') !== -1); }
        },
        {
          clave: '🏆 Campeón de las Tres Temporadas',
          titulo: '🏆 Campeón de las Tres Temporadas',
          desc: 'Completa los 13 capítulos de las 3 Temporadas, incluidas las travesías contemplativas largas',
          icono: '👑',
          check: function (p) { return (p.historiaCapitulosCompletados && p.historiaCapitulosCompletados.indexOf('cap_13') !== -1); }
        }
      ];

      var desbloqueadas = perfil.insignias || [];
      var conteo = 0;

      if (this.els.gridInsigniasVitrina) {
        this.els.gridInsigniasVitrina.innerHTML = '';
        for (var k = 0; k < catalogoInsignias.length; k++) {
          var ins = catalogoInsignias[k];
          var esDesb = (desbloqueadas.indexOf(ins.clave) !== -1) || (ins.check && ins.check(perfil));
          if (esDesb) conteo++;

          var cardIns = document.createElement('div');
          cardIns.className = 'tarjeta-insignia-vitrina' + (esDesb ? ' insignia-ganada' : ' insignia-pendiente');
          cardIns.innerHTML =
            '<div class="insignia-icono-box">' + (esDesb ? ins.icono : '🔒') + '</div>' +
            '<div class="insignia-vitrina-info">' +
              '<strong>' + ins.titulo + '</strong>' +
              '<p>' + ins.desc + '</p>' +
              '<span class="insignia-tag-estado">' + (esDesb ? '✓ Desbloqueada' : 'En Progreso') + '</span>' +
            '</div>';
          this.els.gridInsigniasVitrina.appendChild(cardIns);
        }
      }

      if (this.els.contadorInsigniasVitrina) {
        this.els.contadorInsigniasVitrina.textContent = conteo + ' / ' + catalogoInsignias.length + ' Desbloqueadas';
      }
    },

    mostrarAvisoMiniTurbo: function (tier) {
      if (tier === 3) {
        this.mostrarFeedbackRapido('🔥 ¡ULTRA MINI-TURBO!', 'estilo-turbo');
      } else if (tier === 2) {
        this.mostrarFeedbackRapido('✨ ¡SUPER MINI-TURBO!', 'estilo-turbo');
      } else if (tier === 1) {
        this.mostrarFeedbackRapido('⚡ ¡MINI-TURBO!', 'estilo-anillo');
      }
    },

    mostrarSusurroHistoria: function (avatar, speaker, texto, estilo) {
      if (!window.CK.Storage || !window.CK.Storage.perfil.historiaModoActivo) return;
      if (!this.els.hudDialogoHistoria) return;
      var el = this.els.hudDialogoHistoria;
      if (this.els.dialogoHistoriaAvatar) this.els.dialogoHistoriaAvatar.textContent = avatar || '🌸';
      if (this.els.dialogoHistoriaSpeaker) this.els.dialogoHistoriaSpeaker.textContent = speaker || 'Susi';
      if (this.els.dialogoHistoriaTexto) this.els.dialogoHistoriaTexto.textContent = texto || '';

      el.className = 'hud-dialogo-historia' + (estilo ? (' ' + estilo) : '');
      el.classList.remove('oculto');

      if (this._timeoutDialogo) clearTimeout(this._timeoutDialogo);
      var self = this;
      this._timeoutDialogo = setTimeout(function () {
        el.classList.add('oculto');
        self._timeoutDialogo = null;
      }, 1800);
    },

    // -------------------------------------------------------------
    // MODAL DE DISCIPULADO Y PAN DE VIDA DIARIO
    // -------------------------------------------------------------
    abrirDiscipulado: function () {
      if (!this.els.modalDiscipulado) return;
      this.seleccionarTabModal('discipulado', 'panel-dev-hoy');
      this.renderizarDiscipulado();
      this.renderizarGlosarioBiblico();
      this.els.modalDiscipulado.classList.remove('oculto');
      if (window.CK.Audio && window.CK.Audio.sfxDevocional) {
        window.CK.Audio.sfxDevocional();
      }
    },

    renderizarGlosarioBiblico: function (idActivo) {
      var chipsEl = document.getElementById('glosario-chips');
      var detEl = document.getElementById('glosario-detalle');
      var lista = (window.CK.CONFIG && window.CK.CONFIG.GLOSARIO_BIBLICO) || [];
      if (!chipsEl || !detEl || !lista.length) return;

      var elegido = lista[0];
      var targetId = idActivo || this._glosarioActivoId || lista[0].id;
      for (var i = 0; i < lista.length; i++) {
        if (lista[i].id === targetId) { elegido = lista[i]; break; }
      }
      this._glosarioActivoId = elegido.id;

      chipsEl.innerHTML = '';
      var self = this;
      for (var j = 0; j < lista.length; j++) {
        (function (item) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'glosario-chip' + (item.id === elegido.id ? ' activo' : '');
          btn.setAttribute('role', 'tab');
          btn.setAttribute('aria-selected', item.id === elegido.id ? 'true' : 'false');
          btn.textContent = item.icono + ' ' + item.termino;
          btn.addEventListener('click', function () {
            if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
            self.renderizarGlosarioBiblico(item.id);
          });
          chipsEl.appendChild(btn);
        })(lista[j]);
      }

      detEl.innerHTML =
        '<div class="glosario-det-cabecera">' +
          '<span class="glosario-det-icono" aria-hidden="true">' + escaparHTML(elegido.icono) + '</span>' +
          '<strong>' + escaparHTML(elegido.termino) + '</strong>' +
        '</div>' +
        '<p class="glosario-det-def">' + escaparHTML(elegido.def) + '</p>' +
        '<cite class="glosario-det-cita">— ' + escaparHTML(elegido.cita) + '</cite>';
    },

    cerrarDiscipulado: function () {
      if (this.els.modalDiscipulado) {
        this.els.modalDiscipulado.classList.add('oculto');
        if (window.CK.Audio && window.CK.Audio.sfxMoneda) {
          window.CK.Audio.sfxMoneda();
        }
      }
    },

    renderizarDiscipulado: function () {
      var perfil = window.CK.Storage.perfil;
      var estadoRacha = window.CK.Storage.verificarRachaDiaria();
      var racha = estadoRacha.racha || 1;
      var tablaRacha = (window.CK.CONFIG && window.CK.CONFIG.RACHA_RECOMPENSAS) || [50, 65, 80, 100, 125, 150, 200];
      var idxRacha = Math.min(racha - 1, tablaRacha.length - 1);
      var premioHoy = tablaRacha[idxRacha] || 50;

      // 1. Racha de Fidelidad
      if (this.els.discipuladoRachaTexto) {
        this.els.discipuladoRachaTexto.textContent = 'Racha de Fidelidad: Día ' + racha;
      }
      if (this.els.btnReclamarDevocional) {
        if (perfil.devocionalHoyReclamado) {
          this.els.btnReclamarDevocional.textContent = '✓ Lectura de Hoy Completada';
          this.els.btnReclamarDevocional.disabled = true;
        } else {
          this.els.btnReclamarDevocional.textContent = '📖 Confirmar Lectura (+' + premioHoy + ' 🪙)';
          this.els.btnReclamarDevocional.disabled = false;
        }
      }

      // 2. Indicadores Semanales (Días 1 a 7)
      if (this.els.rachaSemanaPills) {
        this.els.rachaSemanaPills.innerHTML = '';
        var nombresDias = ['Día 1', 'Día 2', 'Día 3', 'Día 4', 'Día 5', 'Día 6', 'Día 7'];
        var diaSemanaCiclo = ((racha - 1) % 7) + 1;
        for (var d = 1; d <= 7; d++) {
          var itemD = document.createElement('div');
          var esCompletado = (d < diaSemanaCiclo) || (d === diaSemanaCiclo && perfil.devocionalHoyReclamado);
          var esActivoHoy = (d === diaSemanaCiclo && !perfil.devocionalHoyReclamado);
          itemD.className = 'racha-dia-item' + (esCompletado ? ' completado' : '') + (esActivoHoy ? ' activo-hoy' : '');
          var iconoEstado = esCompletado ? '✓' : (esActivoHoy ? '🔥' : '🔒');
          var monedasDia = tablaRacha[d - 1] || 50;
          itemD.innerHTML =
            '<span class="racha-dia-num">' + nombresDias[d - 1] + '</span>' +
            '<span>' + iconoEstado + '</span>' +
            '<span class="racha-dia-monedas">+' + monedasDia + '🪙</span>';
          this.els.rachaSemanaPills.appendChild(itemD);
        }
      }

      // 3. Devocional de Hoy
      var dev = window.CK.Storage.obtenerDevocionalHoy();
      if (dev) {
        if (this.els.devTemaTexto) this.els.devTemaTexto.textContent = '✨ ' + (dev.tema || 'Caminar en Fe');
        if (this.els.devTituloTexto) this.els.devTituloTexto.textContent = dev.titulo || 'La Carrera de la Fe';
        if (this.els.devVersiculoTexto) this.els.devVersiculoTexto.textContent = dev.versiculo || '';
        if (this.els.devCitaTexto) this.els.devCitaTexto.textContent = '— ' + (dev.cita || '');
        if (this.els.devReflexionTexto) this.els.devReflexionTexto.textContent = dev.reflexion || '';
        if (this.els.devOracionTexto) this.els.devOracionTexto.textContent = dev.oracion || '';
      }

      // 4. Desafío de Carrera de Hoy
      var desafio = window.CK.Storage.obtenerDesafioHoy();
      if (desafio) {
        if (this.els.desafioTitulo) this.els.desafioTitulo.textContent = desafio.titulo || 'Carrera de Fidelidad';
        if (this.els.desafioDesc) this.els.desafioDesc.textContent = desafio.desc || '';
        if (this.els.desafioRecompensaBadge) this.els.desafioRecompensaBadge.textContent = '+' + (desafio.premio || 60) + ' 🪙';
        if (this.els.desafioEstadoTexto) {
          if (perfil.desafioCompletadoHoy) {
            this.els.desafioEstadoTexto.textContent = '✓ ¡Cumplido con Fe!';
            this.els.desafioEstadoTexto.className = 'estado-desafio-pill completado';
          } else {
            this.els.desafioEstadoTexto.textContent = 'Progreso: ' + (perfil.carrerasHoy || 0) + ' / ' + desafio.objetivo;
            this.els.desafioEstadoTexto.className = 'estado-desafio-pill';
          }
        }
      }

      // 5. Colección de Sabiduría (Perlas Atesoradas)
      var devocionalesTodos = (window.CK.CONFIG && window.CK.CONFIG.DEVOCIONALES) || [];
      var coleccionados = perfil.versiculosColeccionados || [];
      if (this.els.contadorGemas) {
        this.els.contadorGemas.textContent = coleccionados.length + ' / ' + devocionalesTodos.length + ' Pasajes Atesorados';
      }
      if (this.els.listaVersiculosColeccionados) {
        this.els.listaVersiculosColeccionados.innerHTML = '';
        for (var i = 0; i < devocionalesTodos.length; i++) {
          var itemG = devocionalesTodos[i];
          var desbloqueado = (coleccionados.indexOf(itemG.id) !== -1);
          var cardGema = document.createElement('div');
          cardGema.className = 'tarjeta-gema-sabiduria';
          if (desbloqueado) {
            cardGema.innerHTML =
              '<strong>💎 ' + escaparHTML(itemG.titulo) + '</strong>' +
              '<p>' + escaparHTML(itemG.versiculo) + '</p>' +
              '<cite>— ' + escaparHTML(itemG.cita) + '</cite>';
          } else {
            cardGema.style.opacity = '0.55';
            cardGema.innerHTML =
              '<strong>🔒 ' + escaparHTML(itemG.titulo) + '</strong>' +
              '<p><em>Completa carreras y devocionales diarios para atesorar este pasaje bíblico.</em></p>' +
              '<cite>— ' + escaparHTML(itemG.cita) + '</cite>';
          }
          this.els.listaVersiculosColeccionados.appendChild(cardGema);
        }
      }
    },

    mostrarMensajeChatMulti: function (nick, frase) {
      if (!this.els.hudMultiChat) return;
      var item = document.createElement('div');
      item.className = 'mensaje-chat-item';
      item.innerHTML = '<strong>💬 ' + escaparHTML(nick || 'Hermano') + ':</strong> ' + escaparHTML(frase || '¡Gloria a Dios!');
      this.els.hudMultiChat.appendChild(item);
      this.els.hudMultiChat.classList.remove('oculto');

      while (this.els.hudMultiChat.children.length > 3) {
        this.els.hudMultiChat.removeChild(this.els.hudMultiChat.firstChild);
      }

      setTimeout(function () {
        if (item.parentNode) {
          item.style.opacity = '0';
          item.style.transition = 'opacity 0.4s ease';
          setTimeout(function () {
            if (item.parentNode) item.parentNode.removeChild(item);
          }, 400);
        }
      }, 4200);
    },

    iniciarMatchmaking: function (jugadorPersonaje, rivales, onCompleto) {
      if (!this.els.modalMatchmaking) {
        if (onCompleto) onCompleto();
        return;
      }
      this.mostrarPantalla('MATCHMAKING');
      var lista = this.els.matchmakingLista;
      if (lista) {
        lista.innerHTML = '';
        // 1. Jugador
        var nomJugM = (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '';
        var itemJugador = document.createElement('div');
        itemJugador.className = 'matchmaking-piloto es-tu';
        itemJugador.innerHTML =
          '<span class="piloto-dot-estado">🟢</span>' +
          '<div class="piloto-info-multi">' +
            '<strong>' + escaparHTML(nomJugM ? (nomJugM + ' · ' + jugadorPersonaje.nombre) : (jugadorPersonaje.nombre + ' (Tú)')) + '</strong>' +
            '<span>18ms · ' + escaparHTML(jugadorPersonaje.titulo || 'Corredor') + '</span>' +
          '</div>';
        lista.appendChild(itemJugador);

        // 2. Rivales
        for (var r = 0; r < rivales.length; r++) {
          var riv = rivales[r];
          var multi = riv.perfilMulti || { nick: 'Hno. Corredor', region: 'Comunidad', ping: 25 };
          var itemRiv = document.createElement('div');
          itemRiv.className = 'matchmaking-piloto';
          itemRiv.innerHTML =
            '<span class="piloto-dot-estado">🟢</span>' +
            '<div class="piloto-info-multi">' +
              '<strong>' + escaparHTML(riv.personaje.nombre) + ' (' + escaparHTML(multi.nick) + ')</strong>' +
              '<span>' + escaparHTML(multi.ping) + 'ms · ' + escaparHTML(multi.region) + '</span>' +
            '</div>';
          lista.appendChild(itemRiv);
        }
      }

      var barra = this.els.matchmakingBarra;
      if (barra) barra.style.width = '0%';

      var finalizado = false;
      function terminar() {
        if (finalizado) return;
        finalizado = true;
        if (onCompleto) onCompleto();
      }

      if (this.els.btnSaltarMatchmaking) {
        this.els.btnSaltarMatchmaking.onclick = function () {
          terminar();
        };
      }

      var inicio = performance.now();
      var duracion = 2200;
      function animarBarra(ahora) {
        if (finalizado) return;
        var p = Math.min(1, (ahora - inicio) / duracion);
        if (barra) barra.style.width = (p * 100) + '%';
        if (p < 1) {
          requestAnimationFrame(animarBarra);
        } else {
          setTimeout(terminar, 350);
        }
      }
      requestAnimationFrame(animarBarra);
    },

    mostrarCelebracion: function (onContinuar, infoPodio) {
      if (this.els.hud) {
        this.els.hud.classList.add('modo-celebracion');
      }
      if (this.els.hudCelebracion) {
        this.els.hudCelebracion.classList.remove('oculto');
        var pos = (infoPodio && infoPodio.posicionJugador) || 1;
        var ico = (pos === 1) ? '🥇' : ((pos === 2) ? '🥈' : ((pos === 3) ? '🥉' : '🏁'));
        var tit = (pos === 1)
          ? '¡VICTORIA! 1.ER LUGAR'
          : ((pos === 2)
            ? '¡PODIO DE PLATA! 2.º LUGAR'
            : ((pos === 3)
              ? '¡PODIO DE BRONCE! 3.ER LUGAR'
              : ('¡META CRUZADA! ' + pos + 'º LUGAR')));
        var sub = (infoPodio && infoPodio.tiempo)
          ? ('· Tiempo: ' + formatearTiempo(infoPodio.tiempo) + ' · Espacio para continuar')
          : '· Los 3 primeros en formación de honor';

        if (this.els.celebIcono) this.els.celebIcono.textContent = ico;
        if (this.els.celebTitulo) this.els.celebTitulo.textContent = tit;
        if (this.els.celebSubtitulo) this.els.celebSubtitulo.textContent = sub;

        if (this.els.celebPodioChips) {
          var podio = (infoPodio && infoPodio.ganadoresPodio) || [];
          var medallas = ['🥇', '🥈', '🥉'];
          var htmlPod = '';
          for (var i = 0; i < Math.min(3, podio.length); i++) {
            var g = podio[i];
            if (!g) continue;
            var nomG = g.nombreDisplay || (g.personaje && g.personaje.nombre) || ('Piloto ' + (i + 1));
            htmlPod += '<span class="celeb-podio-chip' + (g.esJugador ? ' es-jugador' : '') + '">' +
              medallas[i] + ' ' + (i + 1) + 'º ' + escaparHTML(nomG) + (g.esJugador ? ' (Tú)' : '') +
              '</span>';
          }
          this.els.celebPodioChips.innerHTML = htmlPod;
        }

        if (this.els.btnSaltarCelebracion) {
          this.els.btnSaltarCelebracion.onclick = function () {
            if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
            if (onContinuar) onContinuar();
          };
        }
      }
    },

    ocultarCelebracion: function () {
      if (this.els.hud) {
        this.els.hud.classList.remove('modo-celebracion');
      }
      if (this.els.hudCelebracion) {
        this.els.hudCelebracion.classList.add('oculto');
      }
    }
  };

  window.CK.HUD = HUD;
})();
