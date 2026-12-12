/**
 * @fileoverview BLESS KART — Expansión Aditiva: "Copa Navidad en Familia" (window.CK.CopaNavidad)
 * @module CK.CopaNavidad
 *
 * Módulo 100% frontend y autónomo (sin backend, persistencia en localStorage `ck_copa_navidad_v1`),
 * diseñado para no alterar ni interferir con Modo Arcade, Gran Premio ni Modo Historia:
 *   - Vista (A) Jugar en Celular (Modo Relevo 1, 2 o 3 pilotos · 2 vueltas c/u, Manejo Suave,
 *     pausa automática de cambio de piloto y Tarjeta de Podio PNG para WhatsApp con versículo NBLA).
 *   - Vista (B) Pantalla Gigante — Árbol Comunitario (encendido progresivo hasta ~94%, controles
 *     ocultables con [H], panel de récord por WhatsApp, carrera de Gran Final y encendido climático
 *     de la Estrella de Belén con mensaje del evento y versículo NBLA).
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var STORAGE_KEY = 'ck_copa_navidad_v1';

  function escaparHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function limpiarTexto(str, maxLen, fallback) {
    if (typeof str !== 'string') return fallback || '';
    var limpio = str.replace(/[\u0000-\u001F<>]/g, '').trim();
    if (!limpio) return fallback || '';
    return limpio.slice(0, maxLen || 36);
  }

  function formatearTiempoMs(seg) {
    var total = Math.max(0, isFinite(seg) ? seg : 0);
    var min = Math.floor(total / 60);
    var rem = total - min * 60;
    var sEnt = Math.floor(rem);
    var cent = Math.floor((rem - sEnt) * 100 + 0.0001);
    if (cent >= 100) cent = 99;
    var txtMin = (min < 10 ? '0' : '') + min;
    var txtSeg = (sEnt < 10 ? '0' : '') + sEnt;
    var txtCent = (cent < 10 ? '0' : '') + cent;
    return txtMin + ':' + txtSeg + '.' + txtCent;
  }

  function crearEstadoDefecto() {
    return {
      nombreEquipo: '',
      pilotos: 2,
      modoOptimizadoCelular: true,
      manejoSuave: true,
      estrellasActuales: 0,
      metaEstrellas: 15,
      estrellaFinalEncendida: false,
      recordEquipo: '',
      recordTiempo: '',
      textoEvento: 'Navidad en Familia',
      mensajeFinalEvento: '¡Feliz Navidad en Familia!',
      versiculoFinalId: 'nv_4'
    };
  }

  function cargarEstadoLocal() {
    var def = crearEstadoDefecto();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return def;
      var pil = parseInt(d.pilotos, 10);
      if (pil !== 1 && pil !== 2 && pil !== 3) pil = 2;
      var estAct = parseInt(d.estrellasActuales, 10);
      if (!isFinite(estAct) || estAct < 0) estAct = 0;
      if (estAct > 999) estAct = 999;
      var meta = parseInt(d.metaEstrellas, 10);
      if (!isFinite(meta) || meta < 1) meta = 15;
      if (meta > 999) meta = 999;

      return {
        nombreEquipo: limpiarTexto(d.nombreEquipo, 28, ''),
        pilotos: pil,
        modoOptimizadoCelular: typeof d.modoOptimizadoCelular === 'boolean' ? d.modoOptimizadoCelular : true,
        manejoSuave: typeof d.manejoSuave === 'boolean' ? d.manejoSuave : true,
        estrellasActuales: estAct,
        metaEstrellas: meta,
        estrellaFinalEncendida: !!d.estrellaFinalEncendida,
        recordEquipo: limpiarTexto(d.recordEquipo, 28, ''),
        recordTiempo: limpiarTexto(d.recordTiempo, 16, ''),
        textoEvento: limpiarTexto(d.textoEvento, 42, 'Navidad en Familia'),
        mensajeFinalEvento: limpiarTexto(d.mensajeFinalEvento, 48, '¡Feliz Navidad en Familia!'),
        versiculoFinalId: limpiarTexto(d.versiculoFinalId, 12, 'nv_4')
      };
    } catch (e) {
      return def;
    }
  }

  var CopaNavidad = {
    datos: cargarEstadoLocal(),
    inicializado: false,
    els: {},

    // Estado de sesión activa (aislado de Arcade e Historia)
    sesionCarrera: {
      activa: false,
      esGranFinal: false,
      nombreCorredor: '',
      pilotosTotal: 1,
      pilotoActual: 1,
      vueltasTotal: 2,
      manejoSuaveSesion: true,
      relevosCompletados: {},
      ultimoVersiculoPodio: null,
      ultimoResultado: null
    },

    // Estado visual del Árbol Comunitario (Pantalla Gigante)
    arbolUI: {
      abierto: false,
      rafId: 0,
      ultimoTs: 0,
      tiempo: 0,
      controlesOcultos: false,
      estrellasViajeras: [],
      destellosClimax: [],
      coposNieve: [],
      estrellasFondo: [],
      progresoLuzSuave: 0.08,
      climaxFlash: 0
    },

    guardarDatos: function () {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.datos));
      } catch (e) {}
      if (window.CK.TrackBiomes && window.CK.TrackBiomes.SENDERO_ESTRELLA && window.CK.TrackBiomes.SENDERO_ESTRELLA.refrescarCartelEvento) {
        window.CK.TrackBiomes.SENDERO_ESTRELLA.refrescarCartelEvento();
      }
    },

    obtenerBancoVersiculos: function () {
      var lista = window.CK.CONFIG && window.CK.CONFIG.VERSICULOS_NAVIDAD_NBLA;
      if (Array.isArray(lista) && lista.length > 0) return lista;
      return [
        { id: 'nv_1', cita: 'Salmos 127:3 (NBLA)', texto: '«Un don del Señor son los hijos, y recompensa es el fruto del vientre.»' },
        { id: 'nv_2', cita: 'Lucas 2:11 (NBLA)', texto: '«porque les ha nacido hoy, en la ciudad de David, un Salvador, que es Cristo el Señor.»' },
        { id: 'nv_3', cita: 'Mateo 2:10 (NBLA)', texto: '«Cuando vieron la estrella, se regocijaron mucho con gran alegría.»' },
        { id: 'nv_4', cita: 'Números 6:24-26 (NBLA)', texto: '«El Señor te bendiga y te guarde; el Señor haga resplandecer Su rostro sobre ti, y tenga de ti misericordia; el Señor alce sobre ti Su rostro, y te dé paz.»' }
      ];
    },

    sortearVersiculoNBLA: function () {
      var banco = this.obtenerBancoVersiculos();
      var idx = Math.floor(Math.random() * banco.length);
      return banco[idx] || banco[0];
    },

    obtenerVersiculoPorId: function (id) {
      var banco = this.obtenerBancoVersiculos();
      for (var i = 0; i < banco.length; i++) {
        if (banco[i].id === id) return banco[i];
      }
      return banco[0];
    },

    obtenerTextoCartelPista: function () {
      return (this.datos && this.datos.textoEvento) ? this.datos.textoEvento : 'Navidad en Familia';
    },

    estaEnCarreraActiva: function () {
      return !!(this.sesionCarrera && this.sesionCarrera.activa);
    },

    esManejoSuaveActivo: function () {
      return !!(this.sesionCarrera && this.sesionCarrera.activa && this.sesionCarrera.manejoSuaveSesion);
    },

    esOptimizacionMovilActiva: function () {
      return !!(this.sesionCarrera && this.sesionCarrera.activa && this.datos.modoOptimizadoCelular);
    },

    aplicarClaseConfortMovil: function (activo) {
      if (!document || !document.body) return;
      document.body.classList.toggle('modo-celular-confort', !!activo);
      var btnGas = document.getElementById('btn-touch-acelerar');
      if (btnGas) {
        if (activo && this.esManejoSuaveActivo()) {
          btnGas.classList.add('oculto');
        } else if (!activo && window.CK.Storage && window.CK.Storage.perfil) {
          btnGas.classList.toggle('oculto', !!window.CK.Storage.perfil.autoAcelerar);
        } else {
          btnGas.classList.remove('oculto');
        }
      }
    },

    inicializar: function () {
      if (this.inicializado) return;
      this.inicializado = true;

      var byId = function (id) { return document.getElementById(id); };
      this.els = {
        btnAbrirMenu: byId('btn-abrir-copa-navidad'),
        pantallaCopa: byId('pantalla-copa-navidad'),
        btnCerrarCopa: byId('btn-cerrar-copa-navidad'),
        tabVistaCelular: byId('cn-tab-celular'),
        tabVistaArbol: byId('cn-tab-arbol'),

        inputEquipo: byId('cn-input-equipo'),
        btnPilotos1: byId('cn-pilotos-1'),
        btnPilotos2: byId('cn-pilotos-2'),
        btnPilotos3: byId('cn-pilotos-3'),
        resumenVueltas: byId('cn-resumen-vueltas'),
        btnToggleMovil: byId('cn-toggle-movil'),
        btnToggleSuave: byId('cn-toggle-suave'),
        inputTextoEvento: byId('cn-input-evento-pista'),
        btnPresetFamilia: byId('cn-preset-familia'),
        btnPresetBaby: byId('cn-preset-baby'),
        btnIniciarRelevo: byId('cn-btn-iniciar-relevo'),
        btnIrArbolDirecto: byId('cn-btn-abrir-arbol-gigante'),

        // Modal de Cambio de Piloto (cada 2 vueltas)
        modalRelevo: byId('modal-relevo-navidad'),
        relevoTituloTurno: byId('cn-relevo-turno'),
        relevoTiempo: byId('cn-relevo-tiempo'),
        relevoPuesto: byId('cn-relevo-puesto'),
        btnRelevoSuave: byId('cn-relevo-btn-suave'),
        btnRelevoContinuar: byId('cn-relevo-btn-listo'),

        // Modal Tarjeta de Podio / Ánimo post-carrera
        modalPodio: byId('modal-podio-navidad'),
        podioCardWrap: byId('cn-podio-card-wrap'),
        podioEventoTag: byId('cn-podio-evento-tag'),
        podioMedalla: byId('cn-podio-medalla'),
        podioEquipo: byId('cn-podio-equipo'),
        podioBadgeEstrella: byId('cn-podio-badge-estrella'),
        podioTiempo: byId('cn-podio-tiempo'),
        podioDetalleVueltas: byId('cn-podio-detalle-vueltas'),
        podioVersiculoTexto: byId('cn-podio-versiculo-texto'),
        podioVersiculoCita: byId('cn-podio-versiculo-cita'),
        podioNotaPie: byId('cn-podio-nota-pie'),
        podioSugerenciaSuave: byId('cn-podio-sugerencia-suave'),
        btnCompartirWhatsApp: byId('cn-btn-compartir-whatsapp'),
        btnActivarSuaveReintentar: byId('cn-btn-suave-reintentar'),
        btnPodioRepetir: byId('cn-btn-podio-repetir'),
        btnPodioMenu: byId('cn-btn-podio-menu'),

        // Pantalla Gigante — Árbol Comunitario
        pantallaArbol: byId('pantalla-arbol-comunitario'),
        canvasArbol: byId('canvas-arbol-comunitario'),
        arbolTituloEvento: byId('cn-arbol-titulo-evento'),
        arbolContadorTexto: byId('cn-arbol-contador-texto'),
        arbolBarraFill: byId('cn-arbol-barra-fill'),
        arbolRecordBanner: byId('cn-arbol-record-banner'),
        arbolRecordTexto: byId('cn-arbol-record-texto'),
        arbolClimaxBanner: byId('cn-arbol-climax-banner'),
        arbolClimaxTitulo: byId('cn-arbol-climax-titulo'),
        arbolClimaxVerso: byId('cn-arbol-climax-verso'),
        arbolClimaxCita: byId('cn-arbol-climax-cita'),

        btnToggleControlesHost: byId('cn-btn-toggle-host'),
        panelHost: byId('cn-arbol-host-bar'),
        btnSumarEstrella: byId('cn-btn-mas-estrella'),
        btnRestarEstrella: byId('cn-btn-menos-estrella'),
        btnMeta10: byId('cn-btn-meta-10'),
        btnMeta15: byId('cn-btn-meta-15'),
        btnMeta20: byId('cn-btn-meta-20'),
        inputMetaLibre: byId('cn-input-meta-libre'),
        inputRecordNombre: byId('cn-input-record-nombre'),
        inputRecordTiempo: byId('cn-input-record-tiempo'),
        inputHostEvento: byId('cn-input-host-evento'),
        btnHostPresetFam: byId('cn-host-preset-fam'),
        btnHostPresetSarai: byId('cn-host-preset-sarai'),
        selectVersoFinal: byId('cn-select-verso-final'),
        btnCorrerGranFinal: byId('cn-btn-correr-gran-final'),
        btnEncenderEstrellaFinal: byId('cn-btn-encender-final'),
        btnEnsayarEstrellaFinal: byId('cn-btn-ensayar-final'),
        btnArbolMute: byId('cn-btn-arbol-mute'),
        btnArbolSalir: byId('cn-btn-arbol-salir')
      };

      this.inicializarParticulasArbol();
      this.vincularEventos();
      this.sincronizarUIConfig();
    },

    inicializarParticulasArbol: function () {
      this.arbolUI.estrellasFondo = [];
      for (var i = 0; i < 110; i++) {
        this.arbolUI.estrellasFondo.push({
          x: Math.random(),
          y: Math.random() * 0.78,
          r: 0.7 + Math.random() * 1.9,
          fase: Math.random() * Math.PI * 2,
          vel: 1.2 + Math.random() * 2.4
        });
      }
      this.arbolUI.coposNieve = [];
      for (var j = 0; j < 65; j++) {
        this.arbolUI.coposNieve.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.2 + Math.random() * 2.5,
          vy: 0.025 + Math.random() * 0.045,
          vx: (Math.random() - 0.5) * 0.018,
          fase: Math.random() * Math.PI * 2
        });
      }
    },

    vincularEventos: function () {
      var self = this;
      var el = this.els;

      var clickSfx = function () {
        if (window.CK.Audio) {
          window.CK.Audio.iniciarEnInteraccion();
          if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        }
      };

      if (el.btnAbrirMenu) {
        el.btnAbrirMenu.addEventListener('click', function () {
          clickSfx();
          self.abrirPantallaConfig();
        });
      }
      if (el.btnCerrarCopa) {
        el.btnCerrarCopa.addEventListener('click', function () {
          clickSfx();
          self.cerrarTodoYVolverAlMenu();
        });
      }
      if (el.tabVistaArbol) {
        el.tabVistaArbol.addEventListener('click', function () {
          clickSfx();
          self.abrirArbolComunitario();
        });
      }
      if (el.btnIrArbolDirecto) {
        el.btnIrArbolDirecto.addEventListener('click', function () {
          clickSfx();
          self.abrirArbolComunitario();
        });
      }

      if (el.inputEquipo) {
        el.inputEquipo.addEventListener('input', function () {
          self.datos.nombreEquipo = limpiarTexto(el.inputEquipo.value, 28, '');
          self.guardarDatos();
        });
      }

      var bindPilotos = function (btn, cant) {
        if (!btn) return;
        btn.addEventListener('click', function () {
          clickSfx();
          self.datos.pilotos = cant;
          self.guardarDatos();
          self.sincronizarUIConfig();
        });
      };
      bindPilotos(el.btnPilotos1, 1);
      bindPilotos(el.btnPilotos2, 2);
      bindPilotos(el.btnPilotos3, 3);

      if (el.btnToggleMovil) {
        el.btnToggleMovil.addEventListener('click', function () {
          clickSfx();
          self.datos.modoOptimizadoCelular = !self.datos.modoOptimizadoCelular;
          self.guardarDatos();
          self.sincronizarUIConfig();
        });
      }
      if (el.btnToggleSuave) {
        el.btnToggleSuave.addEventListener('click', function () {
          clickSfx();
          self.datos.manejoSuave = !self.datos.manejoSuave;
          self.guardarDatos();
          self.sincronizarUIConfig();
        });
      }

      if (el.inputTextoEvento) {
        el.inputTextoEvento.addEventListener('input', function () {
          var v = limpiarTexto(el.inputTextoEvento.value, 42, 'Navidad en Familia');
          self.datos.textoEvento = v;
          self.datos.mensajeFinalEvento = v;
          self.guardarDatos();
          self.sincronizarUIArbol();
        });
      }
      if (el.btnPresetFamilia) {
        el.btnPresetFamilia.addEventListener('click', function () {
          clickSfx();
          self.aplicarPresetEvento('Navidad en Familia', '¡Feliz Navidad en Familia!', 'nv_4');
        });
      }
      if (el.btnPresetBaby) {
        el.btnPresetBaby.addEventListener('click', function () {
          clickSfx();
          self.aplicarPresetEvento('Sarai Hadasa - Baby Shower', '¡Bienvenida Sarai Hadasa!', 'nv_1');
        });
      }

      if (el.btnIniciarRelevo) {
        el.btnIniciarRelevo.addEventListener('click', function () {
          clickSfx();
          if (el.inputEquipo) {
            self.datos.nombreEquipo = limpiarTexto(el.inputEquipo.value, 28, '');
            self.guardarDatos();
          }
          self.iniciarCarreraModoRelevo(false);
        });
      }

      // Controles de Cambio de Piloto
      if (el.btnRelevoSuave) {
        el.btnRelevoSuave.addEventListener('click', function () {
          clickSfx();
          self.sesionCarrera.manejoSuaveSesion = !self.sesionCarrera.manejoSuaveSesion;
          self.aplicarClaseConfortMovil(self.datos.modoOptimizadoCelular);
          if (window.CK.Player && window.CK.Player.sincronizarEstadoInput) {
            window.CK.Player.sincronizarEstadoInput();
          }
          self.actualizarBotonSuaveRelevo();
        });
      }
      if (el.btnRelevoContinuar) {
        el.btnRelevoContinuar.addEventListener('click', function () {
          clickSfx();
          self.reanudarTrasCambioPiloto();
        });
      }

      // Controles de Tarjeta de Podio
      if (el.btnCompartirWhatsApp) {
        el.btnCompartirWhatsApp.addEventListener('click', function () {
          clickSfx();
          self.compartirTarjetaPodioPNG();
        });
      }
      if (el.btnActivarSuaveReintentar) {
        el.btnActivarSuaveReintentar.addEventListener('click', function () {
          clickSfx();
          self.datos.manejoSuave = true;
          self.guardarDatos();
          self.sincronizarUIConfig();
          self.ocultarModalesCarrera();
          self.iniciarCarreraModoRelevo(false);
        });
      }
      if (el.btnPodioRepetir) {
        el.btnPodioRepetir.addEventListener('click', function () {
          clickSfx();
          self.ocultarModalesCarrera();
          self.abrirPantallaConfig();
        });
      }
      if (el.btnPodioMenu) {
        el.btnPodioMenu.addEventListener('click', function () {
          clickSfx();
          self.cerrarTodoYVolverAlMenu();
        });
      }

      // Controles de Pantalla Gigante — Árbol Comunitario
      if (el.btnToggleControlesHost) {
        el.btnToggleControlesHost.addEventListener('click', function () {
          clickSfx();
          self.alternarControlesHost();
        });
      }
      if (el.btnSumarEstrella) {
        el.btnSumarEstrella.addEventListener('click', function () {
          if (window.CK.Audio) window.CK.Audio.iniciarEnInteraccion();
          self.modificarEstrellas(+1);
        });
      }
      if (el.btnRestarEstrella) {
        el.btnRestarEstrella.addEventListener('click', function () {
          clickSfx();
          self.modificarEstrellas(-1);
        });
      }

      var bindMetaPreset = function (btn, valor) {
        if (!btn) return;
        btn.addEventListener('click', function () {
          clickSfx();
          self.datos.metaEstrellas = valor;
          self.guardarDatos();
          self.sincronizarUIArbol();
        });
      };
      bindMetaPreset(el.btnMeta10, 10);
      bindMetaPreset(el.btnMeta15, 15);
      bindMetaPreset(el.btnMeta20, 20);

      if (el.inputMetaLibre) {
        el.inputMetaLibre.addEventListener('change', function () {
          var v = parseInt(el.inputMetaLibre.value, 10);
          if (isFinite(v) && v >= 1 && v <= 999) {
            self.datos.metaEstrellas = v;
            self.guardarDatos();
            self.sincronizarUIArbol();
          } else {
            el.inputMetaLibre.value = String(self.datos.metaEstrellas);
          }
        });
      }

      if (el.inputRecordNombre) {
        el.inputRecordNombre.addEventListener('input', function () {
          self.datos.recordEquipo = limpiarTexto(el.inputRecordNombre.value, 28, '');
          self.guardarDatos();
          self.sincronizarUIArbol();
        });
      }
      if (el.inputRecordTiempo) {
        el.inputRecordTiempo.addEventListener('input', function () {
          self.datos.recordTiempo = limpiarTexto(el.inputRecordTiempo.value, 16, '');
          self.guardarDatos();
          self.sincronizarUIArbol();
        });
      }
      if (el.inputHostEvento) {
        el.inputHostEvento.addEventListener('input', function () {
          var v = limpiarTexto(el.inputHostEvento.value, 42, 'Navidad en Familia');
          self.datos.textoEvento = v;
          self.datos.mensajeFinalEvento = v;
          self.guardarDatos();
          self.sincronizarUIConfig();
          self.sincronizarUIArbol();
        });
      }
      if (el.btnHostPresetFam) {
        el.btnHostPresetFam.addEventListener('click', function () {
          clickSfx();
          self.aplicarPresetEvento('Navidad en Familia', '¡Feliz Navidad en Familia!', 'nv_4');
        });
      }
      if (el.btnHostPresetSarai) {
        el.btnHostPresetSarai.addEventListener('click', function () {
          clickSfx();
          self.aplicarPresetEvento('Sarai Hadasa - Baby Shower', '¡Bienvenida Sarai Hadasa!', 'nv_1');
        });
      }
      if (el.selectVersoFinal) {
        el.selectVersoFinal.addEventListener('change', function () {
          self.datos.versiculoFinalId = limpiarTexto(el.selectVersoFinal.value, 12, 'nv_4');
          self.guardarDatos();
          self.sincronizarUIArbol();
        });
      }

      if (el.btnCorrerGranFinal) {
        el.btnCorrerGranFinal.addEventListener('click', function () {
          clickSfx();
          self.iniciarCarreraModoRelevo(true);
        });
      }
      if (el.btnEncenderEstrellaFinal) {
        el.btnEncenderEstrellaFinal.addEventListener('click', function () {
          if (window.CK.Audio) window.CK.Audio.iniciarEnInteraccion();
          if (self.arbolUI.ensayoTimer) {
            clearTimeout(self.arbolUI.ensayoTimer);
            self.arbolUI.ensayoTimer = 0;
            self.arbolUI.enEnsayo = false;
          }
          self.activarEncendidoFinal(!self.datos.estrellaFinalEncendida);
        });
      }
      if (el.btnEnsayarEstrellaFinal) {
        el.btnEnsayarEstrellaFinal.addEventListener('click', function () {
          if (window.CK.Audio) window.CK.Audio.iniciarEnInteraccion();
          self.ensayarEncendidoFinal();
        });
      }
      if (el.btnArbolMute) {
        el.btnArbolMute.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.toggleMute) {
            window.CK.Audio.toggleMute();
          }
          if (window.CK.HUD && window.CK.HUD.actualizarMenuInfo) {
            window.CK.HUD.actualizarMenuInfo();
          }
          self.sincronizarBotonMuteArbol();
        });
      }
      if (el.btnArbolSalir) {
        el.btnArbolSalir.addEventListener('click', function () {
          clickSfx();
          self.cerrarArbolComunitario();
          self.abrirPantallaConfig();
        });
      }

      // Atajo global [H] en Pantalla Gigante para ocultar/mostrar controles del anfitrión
      window.addEventListener('keydown', function (e) {
        if (!self.arbolUI.abierto) return;
        var tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.code === 'KeyH') {
          e.preventDefault();
          self.alternarControlesHost();
        } else if (e.code === 'KeyM') {
          setTimeout(function () { self.sincronizarBotonMuteArbol(); }, 25);
        }
      });

      window.addEventListener('resize', function () {
        if (self.arbolUI.abierto) self.ajustarCanvasArbol();
      });
    },

    aplicarPresetEvento: function (txtCartel, txtClimax, versoId) {
      this.datos.textoEvento = txtCartel;
      this.datos.mensajeFinalEvento = txtClimax || txtCartel;
      if (versoId) this.datos.versiculoFinalId = versoId;
      this.guardarDatos();
      this.sincronizarUIConfig();
      this.sincronizarUIArbol();
    },

    sincronizarUIConfig: function () {
      var el = this.els;
      var d = this.datos;
      if (!el.pantallaCopa) return;

      if (el.inputEquipo && document.activeElement !== el.inputEquipo) {
        var sugerido = d.nombreEquipo || ((window.CK.Storage && window.CK.Storage.getNombreJugador && window.CK.Storage.getNombreJugador()) || '');
        el.inputEquipo.value = sugerido;
      }

      var p = d.pilotos || 2;
      if (el.btnPilotos1) el.btnPilotos1.classList.toggle('activo', p === 1);
      if (el.btnPilotos2) el.btnPilotos2.classList.toggle('activo', p === 2);
      if (el.btnPilotos3) el.btnPilotos3.classList.toggle('activo', p === 3);

      var vueltas = p * 2;
      if (el.resumenVueltas) {
        el.resumenVueltas.textContent = (p === 1)
          ? '🏁 1 piloto · 2 vueltas rápidas'
          : ('🤝 ' + p + ' pilotos · ' + vueltas + ' vueltas (relevo c/2 v.)');
      }

      if (el.btnToggleMovil) {
        el.btnToggleMovil.classList.toggle('activo', !!d.modoOptimizadoCelular);
        el.btnToggleMovil.setAttribute('aria-pressed', d.modoOptimizadoCelular ? 'true' : 'false');
        el.btnToggleMovil.textContent = d.modoOptimizadoCelular
          ? '📱 Modo Celular: SÍ'
          : '📱 Modo Celular: NO';
      }

      if (el.btnToggleSuave) {
        el.btnToggleSuave.classList.toggle('activo', !!d.manejoSuave);
        el.btnToggleSuave.setAttribute('aria-pressed', d.manejoSuave ? 'true' : 'false');
        el.btnToggleSuave.textContent = d.manejoSuave
          ? '🛡️ Manejo Suave: SÍ'
          : '🕹️ Manejo: Manual';
      }

      if (el.inputTextoEvento && document.activeElement !== el.inputTextoEvento) {
        el.inputTextoEvento.value = d.textoEvento || 'Navidad en Familia';
      }
    },

    abrirPantallaConfig: function () {
      this.inicializar();
      this.cerrarArbolComunitario();
      this.ocultarModalesCarrera();
      this.sincronizarUIConfig();

      if (window.CK.Track && window.CK.Game && window.CK.Game.estado === 'MENU' && window.CK.Game.scene) {
        // Previsualizar de fondo el Sendero de la Estrella al entrar a la Copa Navidad
        window.CK.Track.inicializar(window.CK.Game.scene, window.CK.Game.modoCalidad || 'BAJA', 'sendero_estrella');
        if (window.CK.Game.sincronizarAmbientePista) window.CK.Game.sincronizarAmbientePista();
      }
      if (this.els.pantallaCopa) {
        this.els.pantallaCopa.classList.remove('oculto');
      }
    },

    ocultarModalesCarrera: function () {
      if (this.els.pantallaCopa) this.els.pantallaCopa.classList.add('oculto');
      if (this.els.modalRelevo) this.els.modalRelevo.classList.add('oculto');
      if (this.els.modalPodio) this.els.modalPodio.classList.add('oculto');
    },

    cerrarTodoYVolverAlMenu: function () {
      this.sesionCarrera.activa = false;
      this.sesionCarrera.esGranFinal = false;
      this.aplicarClaseConfortMovil(false);
      this.ocultarModalesCarrera();
      this.cerrarArbolComunitario();
      if (window.CK.Game && window.CK.Game.volverAlMenu) {
        window.CK.Game.volverAlMenu();
      }
    },

    // =========================================================================
    // FLUJO DE CARRERA: RELEVO EN CELULAR Y GRAN FINAL EN PANTALLA GIGANTE
    // =========================================================================
    iniciarCarreraModoRelevo: function (esGranFinal) {
      this.inicializar();
      this.cerrarArbolComunitario();
      this.ocultarModalesCarrera();

      var nomInput = (this.els.inputEquipo && this.els.inputEquipo.value) ? limpiarTexto(this.els.inputEquipo.value, 28, '') : '';
      if (nomInput) {
        this.datos.nombreEquipo = nomInput;
        this.guardarDatos();
      }

      var nombreFinal = esGranFinal
        ? (this.datos.recordEquipo || this.datos.nombreEquipo || 'Finalista Estrella')
        : (this.datos.nombreEquipo || (window.CK.Storage && window.CK.Storage.getNombreJugador && window.CK.Storage.getNombreJugador()) || 'Familia Celestial');

      var cantPilotos = esGranFinal ? 1 : (this.datos.pilotos || 2);
      var vueltasTotales = esGranFinal ? 3 : (cantPilotos * 2);

      this.sesionCarrera = {
        activa: true,
        esGranFinal: !!esGranFinal,
        nombreCorredor: nombreFinal,
        pilotosTotal: cantPilotos,
        pilotoActual: 1,
        vueltasTotal: vueltasTotales,
        manejoSuaveSesion: esGranFinal ? false : !!this.datos.manejoSuave,
        relevosCompletados: {},
        ultimoVersiculoPodio: null,
        ultimoResultado: null
      };

      this.aplicarClaseConfortMovil(!esGranFinal && this.datos.modoOptimizadoCelular);

      if (window.CK.Game && window.CK.Game.iniciarPartidaCopaNavidad) {
        window.CK.Game.iniciarPartidaCopaNavidad({
          pistaId: 'sendero_estrella',
          vueltas: vueltasTotales,
          nombreCorredor: nombreFinal,
          forzarCalidadMovil: !esGranFinal && !!this.datos.modoOptimizadoCelular
        });
      }
    },

    actualizarBotonSuaveRelevo: function () {
      if (!this.els.btnRelevoSuave) return;
      var activo = !!this.sesionCarrera.manejoSuaveSesion;
      this.els.btnRelevoSuave.classList.toggle('activo', activo);
      this.els.btnRelevoSuave.setAttribute('aria-pressed', activo ? 'true' : 'false');
      this.els.btnRelevoSuave.textContent = activo
        ? '🛡️ Manejo Suave para este piloto: ACTIVADO'
        : '🕹️ Manejo Suave para este piloto: DESACTIVADO';
    },

    /**
     * Llamado por `Game` al detectar cambio de vuelta en carrera activa de Copa Navidad.
     * Si se acaba de completar un bloque de 2 vueltas y quedan pilotos pendientes, pausa para relevo.
     */
    verificarCambioPiloto: function (nuevaVuelta, tiempoAcumulado, puestoActual) {
      var s = this.sesionCarrera;
      if (!s || !s.activa || s.esGranFinal) return false;
      if (s.pilotosTotal <= 1) return false;

      // Nueva vuelta 3 => se completaron vueltas 1-2; nueva vuelta 5 => se completaron vueltas 3-4
      var vueltasCompletadas = nuevaVuelta - 1;
      if (vueltasCompletadas <= 0 || vueltasCompletadas >= s.vueltasTotal) return false;
      if (vueltasCompletadas % 2 !== 0) return false;
      if (s.relevosCompletados[vueltasCompletadas]) return false;

      s.relevosCompletados[vueltasCompletadas] = true;
      s.pilotoActual = Math.min(s.pilotosTotal, Math.floor(vueltasCompletadas / 2) + 1);

      if (this.els.relevoTituloTurno) {
        var vIni = vueltasCompletadas + 1;
        var vFin = Math.min(s.vueltasTotal, vueltasCompletadas + 2);
        this.els.relevoTituloTurno.textContent =
          'Turno del Piloto ' + s.pilotoActual + ' de ' + s.pilotosTotal + ' · Vueltas ' + vIni + ' y ' + vFin;
      }
      if (this.els.relevoTiempo) {
        this.els.relevoTiempo.textContent = formatearTiempoMs(tiempoAcumulado);
      }
      if (this.els.relevoPuesto) {
        this.els.relevoPuesto.textContent = (puestoActual || 1) + '.° lugar actual';
      }
      this.actualizarBotonSuaveRelevo();

      if (this.els.modalRelevo) {
        this.els.modalRelevo.classList.remove('oculto');
      }
      if (window.CK.Audio && window.CK.Audio.sfxBendicion) {
        window.CK.Audio.sfxBendicion();
      }
      return true;
    },

    reanudarTrasCambioPiloto: function () {
      if (this.els.modalRelevo) {
        this.els.modalRelevo.classList.add('oculto');
      }
      this.aplicarClaseConfortMovil(this.datos.modoOptimizadoCelular);
      if (window.CK.Game && window.CK.Game.reanudarDesdeRelevoNavidad) {
        window.CK.Game.reanudarDesdeRelevoNavidad();
      }
    },

    /**
     * Llamado por `Game.finalizarPartida()` cuando una carrera de Copa Navidad concluye.
     */
    finalizarCarreraCopa: function (info) {
      var s = this.sesionCarrera;
      var eraGranFinal = !!(s && s.esGranFinal);
      var nombreEq = (s && s.nombreCorredor) || this.datos.nombreEquipo || 'Familia Celestial';
      var pilTot = (s && s.pilotosTotal) || 1;
      var vuelTot = (s && s.vueltasTotal) || 2;
      var manejoEraSuave = !!(s && s.manejoSuaveSesion);

      s.activa = false;
      this.aplicarClaseConfortMovil(false);

      // Si era la Gran Final de Pantalla Gigante: regresar directo al Árbol Comunitario y encender la Estrella de Belén
      if (eraGranFinal) {
        this.abrirArbolComunitario();
        var self = this;
        setTimeout(function () {
          self.activarEncendidoFinal(true);
        }, 420);
        return;
      }

      var puesto = (info && info.posicion) || 1;
      var tiempo = (info && info.tiempo) || 0;
      var esPodio = (puesto <= 3);
      var verso = this.sortearVersiculoNBLA();

      s.ultimoVersiculoPodio = verso;
      s.ultimoResultado = {
        esPodio: esPodio,
        puesto: puesto,
        tiempo: tiempo,
        tiempoFmt: formatearTiempoMs(tiempo),
        nombreEquipo: nombreEq,
        pilotos: pilTot,
        vueltas: vuelTot,
        evento: this.obtenerTextoCartelPista(),
        versiculo: verso
      };

      this.renderizarModalPodio(s.ultimoResultado, manejoEraSuave);
    },

    renderizarModalPodio: function (res, manejoEraSuave) {
      var el = this.els;
      if (!el.modalPodio) return;

      if (el.podioCardWrap) {
        el.podioCardWrap.classList.toggle('es-podio', !!res.esPodio);
        el.podioCardWrap.classList.toggle('fuera-podio', !res.esPodio);
      }
      if (el.podioEventoTag) {
        el.podioEventoTag.textContent = '🎄 ' + (res.evento || 'Navidad en Familia');
      }

      var etiquetasPodio = {
        1: '🥇 ¡1.° LUGAR EN EL PODIO!',
        2: '🥈 ¡2.° LUGAR EN EL PODIO!',
        3: '🥉 ¡3.° LUGAR EN EL PODIO!'
      };
      if (el.podioMedalla) {
        el.podioMedalla.textContent = res.esPodio
          ? (etiquetasPodio[res.puesto] || '🏅 ¡PODIO!')
          : ('✨ ' + res.puesto + '.° Lugar · ¡Muy buen recorrido!');
      }
      if (el.podioEquipo) {
        el.podioEquipo.textContent = res.nombreEquipo;
      }
      if (el.podioBadgeEstrella) {
        el.podioBadgeEstrella.classList.toggle('oculto', !res.esPodio);
      }
      if (el.podioTiempo) {
        el.podioTiempo.textContent = res.tiempoFmt;
      }
      if (el.podioDetalleVueltas) {
        el.podioDetalleVueltas.textContent = (res.pilotos === 1)
          ? ('1 piloto · ' + res.vueltas + ' vueltas · Sendero de la Estrella')
          : (res.pilotos + ' pilotos en relevo · ' + res.vueltas + ' vueltas totales');
      }
      if (el.podioVersiculoTexto && res.versiculo) {
        el.podioVersiculoTexto.textContent = res.versiculo.texto;
      }
      if (el.podioVersiculoCita && res.versiculo) {
        el.podioVersiculoCita.textContent = '— ' + res.versiculo.cita;
      }

      if (el.podioNotaPie) {
        el.podioNotaPie.textContent = res.esPodio
          ? '📲 Toma captura o comparte esta tarjeta por WhatsApp para sumar tu estrella al árbol'
          : '💛 ¡Estuvieron muy cerca del Top 3! Inténtenlo una vez más para ganar su estrella.';
      }

      if (el.btnCompartirWhatsApp) {
        el.btnCompartirWhatsApp.classList.toggle('oculto', !res.esPodio);
      }
      if (el.podioSugerenciaSuave) {
        el.podioSugerenciaSuave.classList.toggle('oculto', !!res.esPodio || !!manejoEraSuave);
      }
      if (el.btnActivarSuaveReintentar) {
        el.btnActivarSuaveReintentar.classList.toggle('oculto', !!res.esPodio || !!manejoEraSuave);
      }
      if (el.btnPodioRepetir) {
        el.btnPodioRepetir.textContent = res.esPodio ? '🎄 Nueva carrera / Otro equipo' : '💪 ¡Intentar de nuevo!';
      }

      el.modalPodio.classList.remove('oculto');
    },

    // =========================================================================
    // GENERADOR DE TARJETA DE PODIO VERTICAL PNG (1080x1600) PARA WHATSAPP
    // =========================================================================
    compartirTarjetaPodioPNG: function () {
      var res = this.sesionCarrera && this.sesionCarrera.ultimoResultado;
      if (!res) return;

      try {
        var cv = document.createElement('canvas');
        cv.width = 1080;
        cv.height = 1600;
        var ctx = cv.getContext('2d');

        // Fondo festivo estrellado cálido
        var bg = ctx.createLinearGradient(0, 0, 0, 1600);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(0.38, '#1e1b4b');
        bg.addColorStop(0.76, '#14532d');
        bg.addColorStop(1, '#091526');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1080, 1600);

        // Resplandor radial dorado superior
        var rad = ctx.createRadialGradient(540, 290, 20, 540, 290, 520);
        rad.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
        rad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, 1080, 900);

        // Estrellas decorativas
        ctx.fillStyle = 'rgba(254, 249, 195, 0.7)';
        for (var s = 0; s < 55; s++) {
          var sx = ((s * 193) % 980) + 50;
          var sy = ((s * 271) % 1480) + 60;
          ctx.beginPath();
          ctx.arc(sx, sy, (s % 3) + 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Marco doble dorado elegante
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 10;
        ctx.strokeRect(36, 36, 1008, 1528);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(56, 56, 968, 1488);

        // Encabezado del evento
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.font = '800 36px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText('🎄 ' + (res.evento || 'COPA NAVIDAD EN FAMILIA').toUpperCase() + ' 🎄', 540, 135);

        ctx.fillStyle = '#bae6fd';
        ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText('BLESS KART · SENDERO DE LA ESTRELLA', 540, 185);

        // Medalla y Puesto
        var txtPuesto = res.puesto === 1 ? '🥇 1.° LUGAR' : (res.puesto === 2 ? '🥈 2.° LUGAR' : '🥉 3.° LUGAR');
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 84px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText(txtPuesto, 540, 315);

        // Nombre del Equipo / Familia
        var nomEq = res.nombreEquipo || 'Familia Celestial';
        ctx.fillStyle = '#fef08a';
        ctx.font = (nomEq.length > 18 ? '900 56px ' : '900 68px ') + 'system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText(nomEq, 540, 415);

        // Insignia Dorada: ★ +1 Estrella para el Árbol
        ctx.fillStyle = 'rgba(250, 204, 21, 0.20)';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.rect(140, 475, 800, 118);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = '900 50px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText('★ +1 Estrella para el Árbol', 540, 550);

        // Bloque grande de Tiempo Total (para que el anfitrión identifique el récord al instante)
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.rect(110, 645, 860, 255);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#93c5fd';
        ctx.font = '800 32px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText('TIEMPO TOTAL DE CARRERA', 540, 706);

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 112px ui-monospace, SFMono-Regular, Consolas, monospace';
        ctx.fillText(res.tiempoFmt, 540, 822);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 28px system-ui, -apple-system, Segoe UI, sans-serif';
        var subPil = (res.pilotos === 1)
          ? ('1 piloto · ' + res.vueltas + ' vueltas')
          : (res.pilotos + ' pilotos en relevo · ' + res.vueltas + ' vueltas');
        ctx.fillText(subPil, 540, 875);

        // Versículo NBLA envuelto con pulcritud
        var txtVerso = (res.versiculo && res.versiculo.texto) || '';
        var txtCita = (res.versiculo && res.versiculo.cita) || '';
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'italic 600 35px Georgia, serif';

        var palabras = txtVerso.split(' ');
        var lineas = [];
        var actual = '';
        for (var w = 0; w < palabras.length; w++) {
          var prueba = actual ? (actual + ' ' + palabras[w]) : palabras[w];
          if (ctx.measureText(prueba).width > 840 && actual) {
            lineas.push(actual);
            actual = palabras[w];
          } else {
            actual = prueba;
          }
        }
        if (actual) lineas.push(actual);
        if (lineas.length > 6) lineas = lineas.slice(0, 6);

        var startY = 1020 - Math.max(0, (lineas.length - 3) * 20);
        for (var l = 0; l < lineas.length; l++) {
          ctx.fillText(lineas[l], 540, startY + l * 48);
        }

        ctx.fillStyle = '#fde047';
        ctx.font = '800 31px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText('— ' + txtCita, 540, startY + lineas.length * 48 + 26);

        // Pie de instrucción WhatsApp
        ctx.fillStyle = 'rgba(250, 204, 21, 0.94)';
        ctx.fillRect(36, 1460, 1008, 104);
        ctx.fillStyle = '#1c1917';
        ctx.font = '800 28px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText('Comparte esta tarjeta por WhatsApp para sumar tu estrella al árbol ★', 540, 1522);

        var slug = (nomEq || 'familia').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'familia';
        var nombreArchivo = 'podio-estrella-' + slug + '.png';
        var btn = this.els.btnCompartirWhatsApp;

        var avisarBtn = function (msg) {
          if (!btn) return;
          var orig = btn.getAttribute('data-orig') || btn.textContent;
          btn.setAttribute('data-orig', orig);
          btn.textContent = msg;
          clearTimeout(btn._t);
          btn._t = setTimeout(function () {
            btn.textContent = btn.getAttribute('data-orig') || '📲 Guardar / Compartir por WhatsApp';
          }, 2600);
        };

        var descargarPNG = function (blobOpt) {
          var a = document.createElement('a');
          var objUrl = '';
          if (blobOpt && window.URL && window.URL.createObjectURL) {
            try {
              objUrl = window.URL.createObjectURL(blobOpt);
            } catch (eUrl) {
              objUrl = '';
            }
          }
          a.href = objUrl || cv.toDataURL('image/png');
          a.download = nombreArchivo;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          if (objUrl && window.URL && window.URL.revokeObjectURL) {
            setTimeout(function () {
              try { window.URL.revokeObjectURL(objUrl); } catch (eRev) {}
            }, 4000);
          }
          avisarBtn('✅ ¡Tarjeta PNG guardada! Envíala por WhatsApp');
        };

        if (cv.toBlob) {
          cv.toBlob(function (blob) {
            if (!blob) { descargarPNG(null); return; }
            if (navigator.share && navigator.canShare) {
              try {
                var file = new File([blob], nombreArchivo, { type: 'image/png' });
                if (navigator.canShare({ files: [file] })) {
                  navigator.share({
                    title: '★ +1 Estrella · ' + nomEq + ' (' + res.tiempoFmt + ')',
                    text: '🎄 ' + nomEq + ' logró ' + txtPuesto + ' (' + res.tiempoFmt + ') — ★ +1 Estrella para el Árbol',
                    files: [file]
                  }).then(function () {
                    avisarBtn('✅ ¡Compartida con éxito!');
                  }).catch(function (err) {
                    if (!err || err.name !== 'AbortError') descargarPNG(blob);
                  });
                  return;
                }
              } catch (eShare) {}
            }
            descargarPNG(blob);
          }, 'image/png');
        } else {
          descargarPNG(null);
        }

        if (window.CK.Audio && window.CK.Audio.sfxFotoCamara) {
          window.CK.Audio.sfxFotoCamara();
        }
      } catch (errGen) {}
    },

    // =========================================================================
    // VISTA (B): PANTALLA GIGANTE — ÁRBOL COMUNITARIO (100% LOCAL)
    // =========================================================================
    abrirArbolComunitario: function () {
      this.inicializar();
      this.ocultarModalesCarrera();
      if (!this.els.pantallaArbol) return;

      this.arbolUI.abierto = true;
      this.els.pantallaArbol.classList.remove('oculto');
      this.sincronizarUIArbol();
      this.sincronizarBotonMuteArbol();
      this.ajustarCanvasArbol();

      var meta = Math.max(1, this.datos.metaEstrellas || 15);
      var ratio = Math.min(1, (this.datos.estrellasActuales || 0) / meta);
      this.arbolUI.progresoLuzSuave = this.datos.estrellaFinalEncendida ? 1.0 : (0.08 + ratio * 0.86);

      if (!this.arbolUI.rafId) {
        var self = this;
        this.arbolUI.ultimoTs = performance.now();
        var loop = function (ts) {
          if (!self.arbolUI.abierto) {
            self.arbolUI.rafId = 0;
            return;
          }
          var dt = Math.min(0.05, Math.max(0.001, (ts - self.arbolUI.ultimoTs) / 1000));
          self.arbolUI.ultimoTs = ts;
          self.renderizarEscenaArbol(dt);
          self.arbolUI.rafId = requestAnimationFrame(loop);
        };
        this.arbolUI.rafId = requestAnimationFrame(loop);
      }
    },

    cerrarArbolComunitario: function () {
      this.arbolUI.abierto = false;
      if (this.arbolUI.rafId) {
        cancelAnimationFrame(this.arbolUI.rafId);
        this.arbolUI.rafId = 0;
      }
      if (this.els.pantallaArbol) {
        this.els.pantallaArbol.classList.add('oculto');
      }
    },

    alternarControlesHost: function () {
      this.arbolUI.controlesOcultos = !this.arbolUI.controlesOcultos;
      if (this.els.panelHost) {
        this.els.panelHost.classList.toggle('oculto', this.arbolUI.controlesOcultos);
      }
      if (this.els.btnToggleControlesHost) {
        this.els.btnToggleControlesHost.textContent = this.arbolUI.controlesOcultos
          ? '⚙️ Controles [H]'
          : '👁️ Ocultar Barra [H]';
      }
    },

    sincronizarBotonMuteArbol: function () {
      if (!this.els.btnArbolMute) return;
      var m = !!(window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.mute);
      this.els.btnArbolMute.textContent = m ? '🔇 Silenciado [M]' : '🔊 Sonido ON [M]';
      this.els.btnArbolMute.setAttribute('aria-pressed', m ? 'true' : 'false');
    },

    modificarEstrellas: function (delta) {
      var prev = this.datos.estrellasActuales || 0;
      var nuevo = Math.max(0, Math.min(999, prev + delta));
      this.datos.estrellasActuales = nuevo;
      this.guardarDatos();
      this.sincronizarUIArbol();

      if (delta > 0) {
        // Lanzar estrella luminosa ascendente hacia una rama del árbol
        this.arbolUI.estrellasViajeras.push({
          t: 0,
          inicioX: 0.18 + Math.random() * 0.64,
          inicioY: 0.94,
          destinoX: 0.5 + (Math.random() - 0.5) * 0.22,
          destinoY: 0.27 + Math.random() * 0.44
        });
        if (window.CK.Audio && window.CK.Audio.sfxEstrellaArbol) {
          window.CK.Audio.sfxEstrellaArbol();
        }
      }
    },

    ensayarEncendidoFinal: function () {
      var self = this;
      if (this.arbolUI.ensayoTimer) {
        clearTimeout(this.arbolUI.ensayoTimer);
        this.arbolUI.ensayoTimer = 0;
        this.arbolUI.enEnsayo = false;
        this.sincronizarUIArbol();
        return;
      }
      this.arbolUI.enEnsayo = true;
      this.sincronizarUIArbol();

      this.arbolUI.climaxFlash = 1.0;
      for (var i = 0; i < 48; i++) {
        var ang = (i / 48) * Math.PI * 2 + Math.random() * 0.2;
        var vel = 0.08 + Math.random() * 0.26;
        this.arbolUI.destellosClimax.push({
          x: 0.5,
          y: 0.19,
          vx: Math.cos(ang) * vel,
          vy: Math.sin(ang) * vel * 0.75,
          vida: 1.8 + Math.random() * 1.4,
          maxVida: 3.0,
          r: 2.5 + Math.random() * 4.0
        });
      }
      if (window.CK.Audio && window.CK.Audio.sfxGranFinalEstrella) {
        window.CK.Audio.sfxGranFinalEstrella();
      }
      this.arbolUI.ensayoTimer = setTimeout(function () {
        self.arbolUI.ensayoTimer = 0;
        self.arbolUI.enEnsayo = false;
        self.sincronizarUIArbol();
      }, 6500);
    },

    activarEncendidoFinal: function (encender) {
      this.datos.estrellaFinalEncendida = !!encender;
      this.guardarDatos();
      this.sincronizarUIArbol();

      if (encender) {
        this.arbolUI.climaxFlash = 1.0;
        // Ráfaga de destellos dorados suaves desde la Estrella de Belén en la cima
        for (var i = 0; i < 48; i++) {
          var ang = (i / 48) * Math.PI * 2 + Math.random() * 0.2;
          var vel = 0.08 + Math.random() * 0.26;
          this.arbolUI.destellosClimax.push({
            x: 0.5,
            y: 0.19,
            vx: Math.cos(ang) * vel,
            vy: Math.sin(ang) * vel * 0.75,
            vida: 1.8 + Math.random() * 1.4,
            maxVida: 3.0,
            r: 2.5 + Math.random() * 4.0
          });
        }
        if (window.CK.Audio && window.CK.Audio.sfxGranFinalEstrella) {
          window.CK.Audio.sfxGranFinalEstrella();
        }
      }
    },

    sincronizarUIArbol: function () {
      var el = this.els;
      var d = this.datos;
      if (!el.pantallaArbol) return;

      var meta = Math.max(1, d.metaEstrellas || 15);
      var act = d.estrellasActuales || 0;
      var pct = d.estrellaFinalEncendida ? 100 : Math.min(94, Math.round((act / meta) * 94));

      if (el.arbolTituloEvento) {
        el.arbolTituloEvento.textContent = '🎄 ' + (d.textoEvento || 'Navidad en Familia');
      }
      if (el.arbolContadorTexto) {
        el.arbolContadorTexto.textContent = d.estrellaFinalEncendida
          ? ('🌟 ¡Árbol Completo! (' + act + ' Estrellas reunidas)')
          : ('★ ' + act + ' / ' + meta + ' Estrellas en el Árbol');
      }
      if (el.arbolBarraFill) {
        el.arbolBarraFill.style.width = pct + '%';
      }

      if (el.btnMeta10) el.btnMeta10.classList.toggle('activo', meta === 10);
      if (el.btnMeta15) el.btnMeta15.classList.toggle('activo', meta === 15);
      if (el.btnMeta20) el.btnMeta20.classList.toggle('activo', meta === 20);
      if (el.inputMetaLibre && document.activeElement !== el.inputMetaLibre) {
        el.inputMetaLibre.value = String(meta);
      }

      var tieneRecord = !!(d.recordEquipo || d.recordTiempo);
      if (el.arbolRecordBanner) {
        el.arbolRecordBanner.classList.toggle('oculto', !tieneRecord);
      }
      if (el.arbolRecordTexto && tieneRecord) {
        el.arbolRecordTexto.textContent =
          '🏆 Mejor Tiempo WhatsApp: ' + (d.recordEquipo || 'Participante') +
          (d.recordTiempo ? (' — ' + d.recordTiempo) : '');
      }

      if (el.inputRecordNombre && document.activeElement !== el.inputRecordNombre) {
        el.inputRecordNombre.value = d.recordEquipo || '';
      }
      if (el.inputRecordTiempo && document.activeElement !== el.inputRecordTiempo) {
        el.inputRecordTiempo.value = d.recordTiempo || '';
      }
      if (el.inputHostEvento && document.activeElement !== el.inputHostEvento) {
        el.inputHostEvento.value = d.textoEvento || 'Navidad en Familia';
      }
      if (el.selectVersoFinal) {
        el.selectVersoFinal.value = d.versiculoFinalId || 'nv_4';
      }

      if (el.btnEncenderEstrellaFinal) {
        el.btnEncenderEstrellaFinal.textContent = d.estrellaFinalEncendida
          ? '✨ Apagar / Reiniciar Estrella Final'
          : '🌟 Encender Estrella Final';
      }
      if (el.btnEnsayarEstrellaFinal) {
        el.btnEnsayarEstrellaFinal.textContent = this.arbolUI.enEnsayo ? '⏹️ Fin Ensayo' : '✨ Ensayar';
        el.btnEnsayarEstrellaFinal.classList.toggle('activo', !!this.arbolUI.enEnsayo);
      }

      var mostrarClimax = !!(d.estrellaFinalEncendida || this.arbolUI.enEnsayo);
      if (el.arbolClimaxBanner) {
        el.arbolClimaxBanner.classList.toggle('oculto', !mostrarClimax);
      }
      if (mostrarClimax) {
        var versoCierre = this.obtenerVersiculoPorId(d.versiculoFinalId || 'nv_4');
        var msgGrande = (d.textoEvento === 'Sarai Hadasa - Baby Shower')
          ? '¡Bienvenida Sarai Hadasa!'
          : (d.textoEvento || 'Navidad en Familia');
        if (el.arbolClimaxTitulo) el.arbolClimaxTitulo.textContent = '🌟 ' + msgGrande + ' 🌟';
        if (el.arbolClimaxVerso && versoCierre) el.arbolClimaxVerso.textContent = versoCierre.texto;
        if (el.arbolClimaxCita && versoCierre) el.arbolClimaxCita.textContent = '— ' + versoCierre.cita;
      }
    },

    ajustarCanvasArbol: function () {
      var cv = this.els.canvasArbol;
      if (!cv) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.max(320, window.innerWidth || 1280);
      var h = Math.max(320, window.innerHeight || 720);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    },

    dibujarEstrellaCanvas: function (ctx, cx, cy, puntas, rExt, rInt, colorFill, rot) {
      ctx.save();
      ctx.translate(cx, cy);
      if (rot) ctx.rotate(rot);
      ctx.beginPath();
      for (var i = 0; i < puntas * 2; i++) {
        var r = (i % 2 === 0) ? rExt : rInt;
        var a = (i / (puntas * 2)) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = colorFill;
      ctx.fill();
      ctx.restore();
    },

    renderizarEscenaArbol: function (dt) {
      var cv = this.els.canvasArbol;
      if (!cv) return;
      var ctx = cv.getContext('2d');
      var w = cv.width;
      var h = cv.height;
      var ui = this.arbolUI;
      ui.tiempo += dt;

      var meta = Math.max(1, this.datos.metaEstrellas || 15);
      var ratioMeta = Math.min(1, (this.datos.estrellasActuales || 0) / meta);
      var cimaEncendida = !!(this.datos.estrellaFinalEncendida || ui.enEnsayo);
      var targetLuz = cimaEncendida ? 1.0 : (0.08 + ratioMeta * 0.86);
      ui.progresoLuzSuave += (targetLuz - ui.progresoLuzSuave) * Math.min(1, dt * 3.2);
      var luz = ui.progresoLuzSuave;

      // 1. Cielo nocturno celestial profundo
      var gSky = ctx.createLinearGradient(0, 0, 0, h);
      gSky.addColorStop(0, '#050816');
      gSky.addColorStop(0.52, '#0f172a');
      gSky.addColorStop(0.88, '#1e1b4b');
      gSky.addColorStop(1, '#111827');
      ctx.fillStyle = gSky;
      ctx.fillRect(0, 0, w, h);

      // Resplandor ambiental proporcional al progreso del árbol
      var cx = w * 0.5;
      var baseArbolY = h * 0.83;
      var cimaArbolY = h * 0.19;
      var altoArbol = baseArbolY - cimaArbolY;
      var anchoBase = Math.min(w * 0.44, altoArbol * 0.72);

      var radAura = ctx.createRadialGradient(cx, h * 0.48, altoArbol * 0.05, cx, h * 0.48, altoArbol * 0.85);
      radAura.addColorStop(0, 'rgba(250, 204, 21, ' + (0.06 + luz * 0.28).toFixed(3) + ')');
      radAura.addColorStop(0.55, 'rgba(56, 189, 248, ' + (0.03 + luz * 0.10).toFixed(3) + ')');
      radAura.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = radAura;
      ctx.fillRect(0, 0, w, h);

      // 2. Estrellas titilantes de fondo
      for (var s = 0; s < ui.estrellasFondo.length; s++) {
        var st = ui.estrellasFondo[s];
        var alphaS = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(ui.tiempo * st.vel + st.fase));
        ctx.fillStyle = 'rgba(254, 249, 195, ' + alphaS.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Colina nevada luminosa bajo el árbol
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(cx, baseArbolY + altoArbol * 0.09, anchoBase * 1.15, altoArbol * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tronco cálido
      var trW = anchoBase * 0.14;
      var trH = altoArbol * 0.13;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - trW * 0.5, baseArbolY - trH * 0.65, trW, trH);

      // 4. Capas cónicas del Gran Árbol Celestial (de tenue a verde esmeralda vivo según luz)
      var pisos = 5;
      for (var p = 0; p < pisos; p++) {
        var fracP = p / (pisos - 1);
        var yTopP = baseArbolY - altoArbol * (0.28 + fracP * 0.72);
        var yBotP = baseArbolY - altoArbol * (0.04 + fracP * 0.58);
        var halfW = anchoBase * (0.52 - fracP * 0.34);

        var verdeR = Math.round(12 + luz * 14);
        var verdeG = Math.round(52 + luz * 92 + p * 6);
        var verdeB = Math.round(32 + luz * 30);
        ctx.fillStyle = 'rgb(' + verdeR + ',' + verdeG + ',' + verdeB + ')';

        ctx.beginPath();
        ctx.moveTo(cx, yTopP);
        ctx.lineTo(cx - halfW, yBotP);
        ctx.quadraticCurveTo(cx, yBotP + altoArbol * 0.045, cx + halfW, yBotP);
        ctx.closePath();
        ctx.fill();

        // Borde dorado sutil en las ramas iluminadas
        if (luz > 0.18) {
          ctx.strokeStyle = 'rgba(253, 224, 71, ' + (luz * 0.35).toFixed(2) + ')';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // 5. Regalos en la base que se iluminan conforme llegan las estrellas
      var totalRegalos = 6;
      var regalosEncendidos = Math.round(ratioMeta * totalRegalos);
      var colCajas = ['#dc2626', '#0284c7', '#9333ea', '#16a34a', '#ea580c', '#db2777'];
      for (var rg = 0; rg < totalRegalos; rg++) {
        var rxPos = cx + (rg - (totalRegalos - 1) * 0.5) * (anchoBase * 0.20);
        var ryPos = baseArbolY + altoArbol * 0.02 + (rg % 2) * (altoArbol * 0.025);
        var tamR = altoArbol * 0.068;
        var activoR = (rg < regalosEncendidos) || this.datos.estrellaFinalEncendida;
        ctx.globalAlpha = activoR ? 1.0 : 0.28;
        ctx.fillStyle = colCajas[rg % colCajas.length];
        ctx.fillRect(rxPos - tamR * 0.5, ryPos - tamR, tamR, tamR);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(rxPos - tamR * 0.1, ryPos - tamR, tamR * 0.2, tamR);
        ctx.fillRect(rxPos - tamR * 0.5, ryPos - tamR * 0.58, tamR, tamR * 0.18);
        ctx.globalAlpha = 1.0;
      }

      // 6. Esferas y luces en espiral que se encienden progresivamente hasta el 94%
      var totalLuces = 38;
      var lucesActivas = this.datos.estrellaFinalEncendida
        ? totalLuces
        : Math.min(totalLuces, Math.round(ratioMeta * totalLuces));
      var palEsf = ['#fde047', '#f87171', '#38bdf8', '#f472b6', '#ffffff'];

      for (var lIdx = 0; lIdx < totalLuces; lIdx++) {
        var uL = (lIdx + 0.5) / totalLuces;
        var yLuz = baseArbolY - altoArbol * (0.09 + uL * 0.82);
        var maxRadioY = anchoBase * (0.46 * (1 - uL * 0.82));
        var xLuz = cx + Math.sin(lIdx * 2.15) * maxRadioY * 0.82;
        var encendida = (lIdx < lucesActivas);

        if (encendida) {
          var pulso = 0.78 + 0.22 * Math.sin(ui.tiempo * 4.2 + lIdx);
          var rLuz = Math.max(4, altoArbol * 0.015) * pulso;
          var gGlow = ctx.createRadialGradient(xLuz, yLuz, 1, xLuz, yLuz, rLuz * 3.2);
          gGlow.addColorStop(0, palEsf[lIdx % palEsf.length]);
          gGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = gGlow;
          ctx.beginPath();
          ctx.arc(xLuz, yLuz, rLuz * 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.arc(xLuz, yLuz, rLuz * 0.85, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.20)';
          ctx.beginPath();
          ctx.arc(xLuz, yLuz, Math.max(3, altoArbol * 0.010), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. Estrellas viajeras al pulsar "+1 Estrella"
      for (var v = ui.estrellasViajeras.length - 1; v >= 0; v--) {
        var ev = ui.estrellasViajeras[v];
        ev.t += dt * 1.15;
        if (ev.t >= 1) {
          ui.estrellasViajeras.splice(v, 1);
          continue;
        }
        var ease = 1 - Math.pow(1 - ev.t, 3);
        var vx = (ev.inicioX + (ev.destinoX - ev.inicioX) * ease + Math.sin(ev.t * Math.PI * 2) * 0.05) * w;
        var vy = (ev.inicioY + (ev.destinoY - ev.inicioY) * ease) * h;
        var gViaje = ctx.createRadialGradient(vx, vy, 2, vx, vy, altoArbol * 0.07);
        gViaje.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        gViaje.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = gViaje;
        ctx.beginPath();
        ctx.arc(vx, vy, altoArbol * 0.07, 0, Math.PI * 2);
        ctx.fill();
        this.dibujarEstrellaCanvas(ctx, vx, vy, 5, altoArbol * 0.032, altoArbol * 0.014, '#fef08a', ev.t * 4);
      }

      // 8. Gran Estrella de Belén en la cima (pendiente en silueta tenue hasta la Gran Final)
      var tamEstrellaCima = altoArbol * 0.082;
      if (cimaEncendida) {
        var rayGlow = ctx.createRadialGradient(cx, cimaArbolY, 4, cx, cimaArbolY, tamEstrellaCima * 4.2);
        rayGlow.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
        rayGlow.addColorStop(0.35, 'rgba(250, 204, 21, 0.62)');
        rayGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = rayGlow;
        ctx.beginPath();
        ctx.arc(cx, cimaArbolY, tamEstrellaCima * 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Rayos largos de la Estrella de Belén
        ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - tamEstrellaCima * 2.4, cimaArbolY);
        ctx.lineTo(cx + tamEstrellaCima * 2.4, cimaArbolY);
        ctx.moveTo(cx, cimaArbolY - tamEstrellaCima * 2.6);
        ctx.lineTo(cx, cimaArbolY + tamEstrellaCima * 2.9);
        ctx.stroke();

        this.dibujarEstrellaCanvas(ctx, cx, cimaArbolY, 5, tamEstrellaCima, tamEstrellaCima * 0.44, '#fffbeb', Math.sin(ui.tiempo * 1.5) * 0.08);
      } else {
        this.dibujarEstrellaCanvas(ctx, cx, cimaArbolY, 5, tamEstrellaCima * 0.86, tamEstrellaCima * 0.38, 'rgba(253, 224, 71, 0.22)', 0);
      }

      // Destellos del encendido climático
      for (var dIdx = ui.destellosClimax.length - 1; dIdx >= 0; dIdx--) {
        var sp = ui.destellosClimax[dIdx];
        sp.vida -= dt;
        if (sp.vida <= 0) {
          ui.destellosClimax.splice(dIdx, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 0.05 * dt;
        var alSp = Math.max(0, sp.vida / sp.maxVida);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + alSp.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(sp.x * w, sp.y * h, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nieve suave cayendo
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (var n = 0; n < ui.coposNieve.length; n++) {
        var cp = ui.coposNieve[n];
        cp.y += cp.vy * dt;
        cp.x += (cp.vx + Math.sin(ui.tiempo + cp.fase) * 0.008) * dt;
        if (cp.y > 1.02) { cp.y = -0.02; cp.x = Math.random(); }
        if (cp.x < -0.02) cp.x = 1.02;
        if (cp.x > 1.02) cp.x = -0.02;
        ctx.beginPath();
        ctx.arc(cp.x * w, cp.y * h, cp.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (ui.climaxFlash > 0) {
        ui.climaxFlash = Math.max(0, ui.climaxFlash - dt * 1.4);
        ctx.fillStyle = 'rgba(255, 251, 235, ' + (ui.climaxFlash * 0.45).toFixed(2) + ')';
        ctx.fillRect(0, 0, w, h);
      }
    }
  };

  window.CK.CopaNavidad = CopaNavidad;

  window.addEventListener('DOMContentLoaded', function () {
    CopaNavidad.inicializar();
  });
})();
