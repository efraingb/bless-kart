/**
 * @fileoverview BLESS KART — Motor Principal, Cámara Dinámica y Máquina de Estados (window.CK.Game)
 * @module CK.Game
 *
 * Orden de carga en index.html: #11 (último script; orquestador principal).
 * Requiere: THREE, CK.CONFIG, CK.Storage, CK.Audio, CK.Skybox, CK.Track, CK.Items,
 *           CK.Player, CK.AIRivals, CK.HUD, CK.Story.
 *
 * Máquina de estados (`this.estado`):
 *   MENU -> CUENTA_REGRESIVA -> CARRERA <-> PAUSA -> CELEBRACION -> RESULTADOS
 *
 * Responsabilidades clave:
 *   - Inicialización de escena Three.js, renderer, niebla y bucle `requestAnimationFrame`.
 *   - Cámara de seguimiento con efecto suelo (ground-effect en recta), bank en curvas,
 *     micro-vibración aerodinámica, shake táctil y vista trasera instantánea (`B`/`C`).
 *   - Mecánicas de carrera a nivel global: Salida Turbo, Rebufo (Slipstream), Rebases con
 *     racha/identidad/rebase rasante/onda 3D, alerta lateral Rueda a Rueda y Giro Triunfal 360°.
 *
 * Invariante de rendimiento: reutiliza vectores y objetos scratch (`_camDesiredPos`,
 * `_dueloGapScratch`, `_flancoScratch`, `_tramoInfoScratch`) para evitar GC en carrera.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var _camDesiredPos = new THREE.Vector3();
  var _camLookAtPos = new THREE.Vector3();
  var _camCurrentLookAt = new THREE.Vector3();
  var _fireworkPos = new THREE.Vector3();
  var _tmpTanReub = new THREE.Vector3();
  var _fotoCamPosGuardada = new THREE.Vector3();
  var _fotoLookAtGuardado = new THREE.Vector3();
  var _fotoTarget = new THREE.Vector3();

  function obtenerPersonajePorId(id) {
    var lista = window.CK.CONFIG.PERSONAJES;
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].id === id) return lista[i];
    }
    return lista[0];
  }

  var Game = {
    estado: 'MENU',
    renderer: null,
    scene: null,
    camera: null,
    modoCalidad: 'ALTA',
    todosCompetidores: [],
    tiempoCarrera: 0,
    maxVueltasActual: 3,
    modoCarreraActual: 'CLASICA',
    metaMonedasActual: 0,
    metaPoderesActual: 0,
    metaPosActual: 4,
    _tramoInfoScratch: {},
    _dueloGapScratch: { tipo: '', metros: 0, nombre: '' },
    _flancoScratch: { izq: '', der: '', cercaIzq: false, cercaDer: false },
    granPremio: null,
    fantasmaDatos: null,
    fantasmaMesh: null,
    fantasmaHaloMesh: null,
    fantasmaMat: null,
    fantasmaHaloMat: null,
    grabacionVueltaActual: null,
    fantasmaSampleAccum: 0,
    modoFoto: {
      yaw: 0,
      pitch: 0.26,
      dist: 11.5,
      fovGuardado: 62,
      conFirma: true,
      arrastrando: false,
      ultimoX: 0,
      ultimoY: 0,
      teclas: { izq: false, der: false, arr: false, aba: false, zoomMas: false, zoomMenos: false },
      msgTimer: null
    },
    cuentaTimer: 0,
    ultimoPasoCuenta: 0,
    salidaTurboLista: false,
    salidaTurboUsada: false,
    shakeTimer: 0,
    shakeDuracion: 0.001,
    shakeIntensidad: 0,
    _shakeOffsetX: 0,
    _shakeOffsetY: 0,
    ultimoTimestamp: 0,
    showroom: { activo: false, idActual: null, grupo: null, modeloPrev: null, aroPedestal: null, angulo: 0, arrastrando: false, ultimoX: 0, zoomDist: 8.6, autoGiroPausa: 0 },
    ultimoResultadoDatos: null,
    rafId: null,
    _boundResize: null,
    _boundVisibility: null,
    _boundGlobalKey: null,
    _boundLoop: null,

    inicializar: function () {
      window.CK.Storage.cargar();
      window.CK.Storage.verificarRachaDiaria();
      if (window.CK.Story && window.CK.Story.inicializar) {
        window.CK.Story.inicializar();
      }
      window.CK.HUD.inicializar();
      window.CK.HUD.actualizarMenuInfo();

      this.modoCalidad = window.CK.Storage.obtenerCalidadEfectiva();
      var cfgCalidad = window.CK.CONFIG.CALIDAD[this.modoCalidad] || window.CK.CONFIG.CALIDAD.ALTA;

      var contenedor = document.getElementById('canvas-container');
      var usarAntialias = (this.modoCalidad !== 'BAJA');
      try {
        this.renderer = new THREE.WebGLRenderer({ antialias: usarAntialias, powerPreference: 'high-performance' });
      } catch (eGl) {
        this.renderer = new THREE.WebGLRenderer({ antialias: false });
      }
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfgCalidad.pixelRatioMax || 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (THREE.sRGBEncoding !== undefined) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }
      if (THREE.ACESFilmicToneMapping !== undefined) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.12;
      }
      this.renderer.shadowMap.enabled = !!cfgCalidad.sombras;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      contenedor.appendChild(this.renderer.domElement);

      var selfGl = this;
      this.renderer.domElement.addEventListener('webglcontextlost', function (e) {
        e.preventDefault();
        if (selfGl.estado === 'CARRERA') {
          selfGl.pausarPartida();
        }
      }, false);
      this.renderer.domElement.addEventListener('webglcontextrestored', function () {
        if (selfGl._boundResize) selfGl._boundResize();
      }, false);

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x2e1a5f, 0.00105);

      this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 1600);
      this.camera.position.set(0, 14, -22);
      _camCurrentLookAt.set(0, 2, 0);

      var idPistaInicial = window.CK.Storage.perfil.pistaSeleccionada || 'calles_oro';
      window.CK.Skybox.crear(this.scene, this.modoCalidad);
      this.sincronizarAnisotropiaTrack();
      window.CK.Track.inicializar(this.scene, this.modoCalidad, idPistaInicial);
      this.sincronizarAmbientePista();

      this.vincularEventosUI();
      this.vincularEventosVentana();

      // Registrar Service Worker PWA solo en HTTPS / GitHub Pages / localhost (nunca en file://)
      try {
        var proto = window.location && window.location.protocol;
        var host = window.location && window.location.hostname;
        var esOrigenSeguro = (proto === 'https:' || host === 'localhost' || host === '127.0.0.1');
        if (esOrigenSeguro && navigator.serviceWorker && navigator.serviceWorker.register) {
          navigator.serviceWorker.register('./sw.js').catch(function () {});
        }
      } catch (eSw) {}

      window.CK.HUD.mostrarPantalla('MENU');
      if (window.CK.HUD && window.CK.HUD.mostrarBienvenidaRegaloSiCorresponde) {
        window.CK.HUD.mostrarBienvenidaRegaloSiCorresponde();
      }

      var self = this;
      this._boundLoop = function (timestamp) {
        self.buclePrincipal(timestamp);
      };
      this.ultimoTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this._boundLoop);
    },

    sincronizarAnisotropiaTrack: function () {
      if (!this.renderer || !window.CK.Track || !window.CK.Track.aplicarAnisotropia) return;
      var capAniso = (this.renderer.capabilities && this.renderer.capabilities.getMaxAnisotropy)
        ? this.renderer.capabilities.getMaxAnisotropy()
        : 4;
      var objetivo = (this.modoCalidad === 'BAJA') ? Math.min(4, capAniso) : Math.min(8, capAniso);
      window.CK.Track.aplicarAnisotropia(objetivo);
    },

    aplicarCalidad: function (nuevaCalidadPref) {
      window.CK.Storage.setCalidad(nuevaCalidadPref);
      this.modoCalidad = window.CK.Storage.obtenerCalidadEfectiva();
      var cfgCal = window.CK.CONFIG.CALIDAD[this.modoCalidad] || window.CK.CONFIG.CALIDAD.ALTA;
      if (this.renderer) {
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfgCal.pixelRatioMax || 2));
        this.renderer.shadowMap.enabled = !!cfgCal.sombras;
      }
      this.sincronizarAnisotropiaTrack();
      if (this.scene) {
        window.CK.Skybox.crear(this.scene, this.modoCalidad);
      }
    },

    iniciarGranPremio: function () {
      var catGP = (window.CK.CONFIG && window.CK.CONFIG.PISTAS_CATALOGO) || [];
      var pistasGP = [];
      for (var i = 0; i < catGP.length; i++) {
        if (!catGP[i].excluirGranPremio) {
          pistasGP.push(catGP[i].id);
        }
      }
      if (pistasGP.length === 0) pistasGP = ['calles_oro'];
      this.granPremio = {
        activo: true,
        pistas: pistasGP,
        indice: 0,
        tablaPuntos: {},
        rivalesIds: null,
        carreraPuntuada: -1
      };
      window.CK.Storage.setPista(pistasGP[0]);
      window.CK.HUD.actualizarMenuInfo();
      this.iniciarPartida();
    },

    iniciarSegunModoHistoria: function (desdeResultados) {
      var self = this;
      var perfil = window.CK.Storage.perfil;
      var st = window.CK.Story;
      if (st && st.cerrarPrologo) st.cerrarPrologo();
      if (st && st.cerrarEpilogo) st.cerrarEpilogo();
      if (st && perfil.historiaModoActivo && st.capituloEnCarrera !== 'aniversario') {
        this.granPremio = null;
        var cap = st.obtenerCapituloEnJuego ? st.obtenerCapituloEnJuego() : st.obtenerCapituloActual();
        window.CK.Storage.setPista(cap.pistaId);
        window.CK.HUD.actualizarMenuInfo();
        var vistos = perfil.historiaPrologosVistos || [];
        if (vistos.indexOf(cap.id) === -1) {
          // Si pulsa "Volver a jugar" desde Resultados en el mismo capítulo que acaba de correr, reiniciar directo sin trabar en prólogo
          if (desdeResultados && this.idPistaActual === cap.pistaId) {
            vistos.push(cap.id);
            perfil.historiaPrologosVistos = vistos;
            window.CK.Storage.guardar();
            self.iniciarPartida();
            return;
          }
          st.mostrarPrologo(cap, function () {
            if (vistos.indexOf(cap.id) === -1) {
              vistos.push(cap.id);
              perfil.historiaPrologosVistos = vistos;
              window.CK.Storage.guardar();
            }
            self.iniciarPartida();
          });
          return;
        }
      } else if (!perfil.historiaModoActivo && !(st && st.capituloEnCarrera === 'aniversario') && perfil.modoCarreraLibre === 'GRAN_PREMIO') {
        this.iniciarGranPremio();
        return;
      } else {
        this.granPremio = null;
      }
      self.iniciarPartida();
    },

    vincularEventosUI: function () {
      var self = this;

      var btnJugar = document.getElementById('btn-jugar');
      if (btnJugar) {
        btnJugar.addEventListener('click', function () {
          window.CK.Audio.iniciarEnInteraccion();
          if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (window.CK.Story) window.CK.Story.capituloEnCarrera = null;
          self.iniciarSegunModoHistoria();
        });
      }

      var btnAbrirTienda = document.getElementById('btn-abrir-tienda');
      var abrirTiendaFn = function () {
        window.CK.Audio.iniciarEnInteraccion();
        if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        window.CK.HUD.renderizarTienda();
        window.CK.HUD.mostrarPantalla('TIENDA');
      };
      if (btnAbrirTienda) {
        btnAbrirTienda.addEventListener('click', abrirTiendaFn);
      }
      var btnMenuPiloto = document.getElementById('btn-menu-piloto');
      if (btnMenuPiloto) {
        btnMenuPiloto.addEventListener('click', abrirTiendaFn);
      }
      var btnMenuDonChip = document.getElementById('menu-piloto-don-chip');
      if (btnMenuDonChip) {
        btnMenuDonChip.addEventListener('click', abrirTiendaFn);
      }

      var btnCerrarTienda = document.getElementById('btn-cerrar-tienda');
      if (btnCerrarTienda) {
        btnCerrarTienda.addEventListener('click', function () {
          if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          window.CK.HUD.actualizarMenuInfo();
          window.CK.HUD.mostrarPantalla('MENU');
        });
      }

      var btnMute = document.getElementById('btn-mute');
      var toggleMuteFn = function () {
        window.CK.Audio.iniciarEnInteraccion();
        window.CK.Audio.toggleMute();
        window.CK.HUD.actualizarMenuInfo();
      };
      if (btnMute) {
        btnMute.addEventListener('click', toggleMuteFn);
      }
      var btnHudMute = document.getElementById('btn-hud-mute');
      if (btnHudMute) {
        btnHudMute.addEventListener('click', toggleMuteFn);
      }
      var btnPausaMute = document.getElementById('btn-pausa-mute');
      if (btnPausaMute) {
        btnPausaMute.addEventListener('click', toggleMuteFn);
      }

      var btnAutoGas = document.getElementById('btn-auto-gas');
      if (btnAutoGas) {
        btnAutoGas.addEventListener('click', function () {
          if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          window.CK.Storage.toggleAutoAcelerar();
          window.CK.HUD.actualizarMenuInfo();
        });
      }

      var btnFantasma = document.getElementById('btn-fantasma');
      if (btnFantasma) {
        btnFantasma.addEventListener('click', function () {
          if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (window.CK.Storage.toggleMostrarFantasma) window.CK.Storage.toggleMostrarFantasma();
          window.CK.HUD.actualizarMenuInfo();
        });
      }

      var selectPista = document.getElementById('select-pista');
      if (selectPista) {
        selectPista.addEventListener('change', function (e) {
          var nuevaPista = window.CK.Storage.setPista(e.target.value);
          window.CK.HUD.actualizarMenuInfo();
          if (self.estado === 'MENU') {
            window.CK.Track.inicializar(self.scene, self.modoCalidad, nuevaPista);
            self.sincronizarAmbientePista();
          }
        });
      }

      var selectCalidad = document.getElementById('select-calidad');
      if (selectCalidad) {
        selectCalidad.addEventListener('change', function (e) {
          self.aplicarCalidad(e.target.value);
        });
      }

      var btnPausa = document.getElementById('btn-pausa');
      if (btnPausa) {
        btnPausa.addEventListener('click', function () {
          if (self.estado === 'CARRERA') {
            self.pausarPartida();
          } else if (self.estado === 'PAUSA') {
            self.reanudarPartida();
          }
        });
      }

      var btnReanudar = document.getElementById('btn-reanudar');
      if (btnReanudar) {
        btnReanudar.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.reanudarPartida();
        });
      }

      var btnPausaFoto = document.getElementById('btn-pausa-foto');
      if (btnPausaFoto) {
        btnPausaFoto.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.entrarModoFoto();
        });
      }

      var btnFotoCapturar = document.getElementById('btn-foto-capturar');
      if (btnFotoCapturar) {
        btnFotoCapturar.addEventListener('click', function () {
          self.capturarFotoPostal();
        });
      }

      var btnFotoZoomMas = document.getElementById('btn-foto-zoom-mas');
      if (btnFotoZoomMas) {
        btnFotoZoomMas.addEventListener('click', function () {
          self.modoFoto.dist = Math.max(4.8, self.modoFoto.dist - 2.0);
        });
      }

      var btnFotoZoomMenos = document.getElementById('btn-foto-zoom-menos');
      if (btnFotoZoomMenos) {
        btnFotoZoomMenos.addEventListener('click', function () {
          self.modoFoto.dist = Math.min(28.0, self.modoFoto.dist + 2.0);
        });
      }

      var btnFotoFirma = document.getElementById('btn-foto-firma');
      if (btnFotoFirma) {
        btnFotoFirma.addEventListener('click', function () {
          self.modoFoto.conFirma = !self.modoFoto.conFirma;
          var iconoFirma = (window.CK.esEdicionRegaloSusi && window.CK.esEdicionRegaloSusi()) ? '💍' : '✨';
          btnFotoFirma.textContent = self.modoFoto.conFirma ? (iconoFirma + ' Firma: SÍ') : (iconoFirma + ' Firma: NO');
          btnFotoFirma.setAttribute('aria-pressed', self.modoFoto.conFirma ? 'true' : 'false');
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        });
      }

      var btnFotoReset = document.getElementById('btn-foto-reset');
      if (btnFotoReset) {
        btnFotoReset.addEventListener('click', function () {
          var jug = window.CK.Player && window.CK.Player.corredor;
          self.modoFoto.yaw = (jug ? jug.rotacion : 0) + 0.58;
          self.modoFoto.pitch = 0.26;
          self.modoFoto.dist = 11.5;
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
        });
      }

      var btnFotoSalir = document.getElementById('btn-foto-salir');
      if (btnFotoSalir) {
        btnFotoSalir.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.salirModoFoto();
        });
      }

      if (this.renderer && this.renderer.domElement) {
        var canvasEl = this.renderer.domElement;
        canvasEl.addEventListener('pointerdown', function (e) {
          if (self.estado === 'FOTO') {
            self.modoFoto.arrastrando = true;
            self.modoFoto.ultimoX = e.clientX;
            self.modoFoto.ultimoY = e.clientY;
          } else if (self.estado === 'MENU' && self.showroom && self.showroom.activo) {
            self.showroom.arrastrando = true;
            self.showroom.ultimoX = e.clientX;
            self.showroom.autoGiroPausa = 2.4;
          }
        });
        window.addEventListener('pointermove', function (e) {
          if (self.estado === 'FOTO' && self.modoFoto.arrastrando) {
            var dx = e.clientX - self.modoFoto.ultimoX;
            var dy = e.clientY - self.modoFoto.ultimoY;
            self.modoFoto.ultimoX = e.clientX;
            self.modoFoto.ultimoY = e.clientY;
            self.modoFoto.yaw -= dx * 0.0075;
            self.modoFoto.pitch = Math.max(0.06, Math.min(1.18, self.modoFoto.pitch + dy * 0.0055));
          } else if (self.estado === 'MENU' && self.showroom && self.showroom.activo && self.showroom.arrastrando) {
            var dxS = e.clientX - self.showroom.ultimoX;
            self.showroom.ultimoX = e.clientX;
            self.showroom.angulo += dxS * 0.011;
            self.showroom.autoGiroPausa = 2.4;
          }
        });
        window.addEventListener('pointerup', function () {
          self.modoFoto.arrastrando = false;
          if (self.showroom) self.showroom.arrastrando = false;
        });
        canvasEl.addEventListener('wheel', function (e) {
          if (self.estado === 'FOTO') {
            e.preventDefault();
            var dirW = (e.deltaY > 0) ? 1 : -1;
            self.modoFoto.dist = Math.max(4.8, Math.min(28.0, self.modoFoto.dist + dirW * 1.25));
          } else if (self.estado === 'MENU' && self.showroom && self.showroom.activo) {
            e.preventDefault();
            var dirS = (e.deltaY > 0) ? 1 : -1;
            self.showroom.zoomDist = Math.max(5.4, Math.min(12.6, (self.showroom.zoomDist || 8.6) + dirS * 0.65));
          }
        }, { passive: false });
      }

      var btnPausaReiniciar = document.getElementById('btn-pausa-reiniciar');
      if (btnPausaReiniciar) {
        btnPausaReiniciar.addEventListener('click', function () {
          window.CK.Audio.iniciarEnInteraccion();
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (self.esPartidaCopaNavidad && window.CK.CopaNavidad && window.CK.CopaNavidad.iniciarCarreraModoRelevo) {
            window.CK.CopaNavidad.iniciarCarreraModoRelevo(!!(window.CK.CopaNavidad.sesionCarrera && window.CK.CopaNavidad.sesionCarrera.esGranFinal));
            return;
          }
          self.iniciarPartida();
        });
      }

      var btnSalirMenu = document.getElementById('btn-salir-menu');
      if (btnSalirMenu) {
        btnSalirMenu.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.volverAlMenu();
        });
      }

      var btnVolverJugar = document.getElementById('btn-volver-jugar');
      if (btnVolverJugar) {
        btnVolverJugar.addEventListener('click', function () {
          window.CK.Audio.iniciarEnInteraccion();
          if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.iniciarSegunModoHistoria(true);
        });
      }

      var btnSiguienteCircuito = document.getElementById('btn-siguiente-circuito');
      if (btnSiguienteCircuito) {
        btnSiguienteCircuito.addEventListener('click', function () {
          window.CK.Audio.iniciarEnInteraccion();
          if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          if (self.granPremio && self.granPremio.activo) {
            self.granPremio.indice++;
            if (self.granPremio.indice < self.granPremio.pistas.length) {
              var proxId = self.granPremio.pistas[self.granPremio.indice];
              window.CK.Storage.setPista(proxId);
              window.CK.HUD.actualizarMenuInfo();
              self.iniciarPartida();
            } else {
              self.iniciarGranPremio();
            }
            return;
          }
          var catalogo = window.CK.CONFIG.PISTAS_CATALOGO || [];
          if (catalogo.length > 0) {
            var idActual = self.idPistaActual || window.CK.Storage.perfil.pistaSeleccionada || catalogo[0].id;
            var idxAct = 0;
            for (var pi = 0; pi < catalogo.length; pi++) {
              if (catalogo[pi].id === idActual) {
                idxAct = pi;
                break;
              }
            }
            var siguiente = catalogo[(idxAct + 1) % catalogo.length];
            window.CK.Storage.setPista(siguiente.id);
            window.CK.HUD.actualizarMenuInfo();
          }
          self.iniciarPartida();
        });
      }

      var btnResultadosMenu = document.getElementById('btn-resultados-menu');
      if (btnResultadosMenu) {
        btnResultadosMenu.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.volverAlMenu();
        });
      }

      var btnResultadosTienda = document.getElementById('btn-resultados-tienda');
      if (btnResultadosTienda) {
        btnResultadosTienda.addEventListener('click', function () {
          window.CK.Audio.iniciarEnInteraccion();
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.volverAlMenu();
          window.CK.HUD.filtroTienda = 'BLOQUEADOS';
          window.CK.HUD.renderizarTienda();
          window.CK.HUD.mostrarPantalla('TIENDA');
        });
      }

      var btnResultadosHistoria = document.getElementById('btn-resultados-historia');
      if (btnResultadosHistoria) {
        btnResultadosHistoria.addEventListener('click', function () {
          window.CK.Audio.iniciarEnInteraccion();
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.granPremio = null;
          if (window.CK.Story) window.CK.Story.capituloEnCarrera = null;
          window.CK.Storage.setHistoriaModoActivo(true);
          window.CK.HUD.actualizarMenuInfo();
          self.iniciarSegunModoHistoria();
        });
      }

      // Respaldo y restauración segura de progreso (firmado y validado)
      var btnExportar = document.getElementById('btn-exportar-progreso');
      var btnImportar = document.getElementById('btn-importar-progreso');
      var inputImportar = document.getElementById('input-importar-progreso');
      var estadoRespaldo = document.getElementById('estado-respaldo-seguro');
      var mostrarEstadoRespaldo = function (msg, esError) {
        if (!estadoRespaldo) return;
        estadoRespaldo.textContent = msg;
        estadoRespaldo.className = 'estado-respaldo-seguro ' + (esError ? 'err' : 'ok');
      };

      if (btnExportar) {
        btnExportar.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          try {
            var jsonStr = window.CK.Storage.exportarRespaldoJSON();
            var blob = new Blob([jsonStr], { type: 'application/json' });
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = 'bless-kart-respaldo.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
            mostrarEstadoRespaldo('✓ Respaldo firmado descargado (bless-kart-respaldo.json).', false);
          } catch (e) {
            mostrarEstadoRespaldo('No se pudo generar el respaldo en este navegador.', true);
          }
        });
      }

      if (btnImportar && inputImportar) {
        btnImportar.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          inputImportar.value = '';
          inputImportar.click();
        });
        inputImportar.addEventListener('change', function (ev) {
          var archivo = ev.target && ev.target.files && ev.target.files[0];
          if (!archivo) return;
          if (archivo.size > 65536) {
            mostrarEstadoRespaldo('Archivo rechazado: supera el límite seguro de 64 KB.', true);
            return;
          }
          var lector = new FileReader();
          lector.onload = function () {
            var res = window.CK.Storage.importarRespaldoJSON(String(lector.result || ''));
            if (res.exito) {
              if (window.CK.Audio && window.CK.Audio.sfxMoneda) window.CK.Audio.sfxMoneda();
              window.CK.HUD.actualizarMenuInfo();
              var pistaRest = window.CK.Storage.perfil.pistaSeleccionada || 'calles_oro';
              if (self.estado === 'MENU' && window.CK.Track) {
                window.CK.Track.inicializar(self.scene, self.modoCalidad, pistaRest);
                self.sincronizarAmbientePista();
              }
              mostrarEstadoRespaldo('✓ Progreso verificado y restaurado con éxito.', false);
            } else {
              mostrarEstadoRespaldo('⚠️ ' + (res.motivo || 'Respaldo rechazado.'), true);
            }
          };
          lector.onerror = function () {
            mostrarEstadoRespaldo('Error al leer el archivo seleccionado.', true);
          };
          lector.readAsText(archivo);
        });
      }
    },

    vincularEventosVentana: function () {
      var self = this;

      this._boundResize = function () {
        if (!self.camera || !self.renderer) return;
        var vw = (window.visualViewport && window.visualViewport.width) ? Math.round(window.visualViewport.width) : window.innerWidth;
        var vh = (window.visualViewport && window.visualViewport.height) ? Math.round(window.visualViewport.height) : window.innerHeight;
        if (!vw || !vh) {
          vw = window.innerWidth;
          vh = window.innerHeight;
        }
        self.camera.aspect = vw / vh;
        self.camera.updateProjectionMatrix();
        self.renderer.setSize(vw, vh);
      };

      this._boundVisibility = function () {
        if (document.hidden && self.estado === 'CARRERA') {
          self.pausarPartida();
        } else if (!document.hidden && window.CK.Audio && window.CK.Audio.iniciarEnInteraccion) {
          if (self.estado !== 'CARRERA') {
            window.CK.Audio.iniciarEnInteraccion();
          }
        }
      };

      this._boundGlobalKey = function (e) {
        var tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

        if (self.estado === 'FOTO') {
          var tf = self.modoFoto.teclas;
          if (e.code === 'ArrowLeft' || e.code === 'KeyA') { tf.izq = true; e.preventDefault(); return; }
          if (e.code === 'ArrowRight' || e.code === 'KeyD') { tf.der = true; e.preventDefault(); return; }
          if (e.code === 'ArrowUp' || e.code === 'KeyW') { tf.arr = true; e.preventDefault(); return; }
          if (e.code === 'ArrowDown' || e.code === 'KeyS') { tf.aba = true; e.preventDefault(); return; }
          if (e.code === 'Equal' || e.code === 'NumpadAdd') { tf.zoomMas = true; e.preventDefault(); return; }
          if (e.code === 'Minus' || e.code === 'NumpadSubtract') { tf.zoomMenos = true; e.preventDefault(); return; }
          if (e.repeat) return;
          if (e.code === 'Escape' || e.code === 'KeyF') {
            e.preventDefault();
            self.salirModoFoto();
            return;
          }
          if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            self.capturarFotoPostal();
            return;
          }
          if (e.code === 'KeyH') {
            e.preventDefault();
            var barraF = document.getElementById('foto-barra-ui');
            if (barraF) barraF.classList.toggle('oculta-ui');
            return;
          }
          return;
        }

        if (e.repeat) return;

        if (self.showroom && self.showroom.activo) {
          if (e.code === 'Escape') {
            e.preventDefault();
            self.salirShowroomCorredor(true);
            return;
          }
          if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
            e.preventDefault();
            self.navegarShowroom(-1);
            return;
          }
          if (e.code === 'ArrowRight' || e.code === 'KeyD') {
            e.preventDefault();
            self.navegarShowroom(1);
            return;
          }
        }

        if (e.code === 'KeyF' && self.estado === 'PAUSA') {
          e.preventDefault();
          self.entrarModoFoto();
          return;
        }

        if (e.code === 'Escape' || e.code === 'KeyP') {
          if (self.estado === 'CARRERA') {
            e.preventDefault();
            self.pausarPartida();
          } else if (self.estado === 'PAUSA') {
            e.preventDefault();
            self.reanudarPartida();
          } else if (e.code === 'Escape' && window.CK.HUD && window.CK.HUD.cerrarModalActivo) {
            if (window.CK.HUD.cerrarModalActivo()) {
              e.preventDefault();
            }
          }
        } else if (e.code === 'KeyH' && self.estado === 'CARRERA') {
          var ahoraClax = Date.now();
          if (ahoraClax - (self._ultimoClaxonMs || 0) >= 650) {
            self._ultimoClaxonMs = ahoraClax;
            if (window.CK.Audio && window.CK.Audio.sfxClaxon) {
              window.CK.Audio.sfxClaxon();
            }
            var jugClax = window.CK.Player && window.CK.Player.corredor;
            if (jugClax && jugClax.posicion && window.CK.Items) {
              window.CK.Items.emitirChispas(jugClax.posicion, 6, 0xfde047);
            }
          }
        } else if (e.code === 'KeyM') {
          window.CK.Audio.iniciarEnInteraccion();
          var sil = window.CK.Audio.toggleMute();
          window.CK.HUD.actualizarMenuInfo();
          if (self.estado === 'CARRERA' && window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
            window.CK.HUD.mostrarFeedbackRapido(sil ? '🔇 Sonido silenciado' : '🔊 Sonido activo', 'estilo-anillo');
          }
        } else if (e.code === 'KeyR' && self.estado === 'CARRERA') {
          self.reubicarJugadorEnPista();
        } else if ((e.code === 'Space' || e.code === 'Enter') && self.estado === 'CELEBRACION' && (self.celebracionTimer || 0) < 5.4) {
          e.preventDefault();
          self.finalizarPartida();
        } else if (e.code === 'Enter' && self.estado === 'RESULTADOS') {
          e.preventDefault();
          var btnSigGP = document.getElementById('btn-siguiente-circuito');
          if (self.granPremio && self.granPremio.activo && btnSigGP && !btnSigGP.classList.contains('oculto')) {
            btnSigGP.click();
          } else {
            self.iniciarSegunModoHistoria(true);
          }
        }
      };

      window.addEventListener('resize', this._boundResize);
      window.addEventListener('orientationchange', function () {
        setTimeout(self._boundResize, 180);
        setTimeout(self._boundResize, 420);
      });
      if (window.visualViewport && window.visualViewport.addEventListener) {
        window.visualViewport.addEventListener('resize', this._boundResize);
      }
      // Garantizar desbloqueo y recuperación de Web Audio en iOS Safari / Android Chrome / WebViews (incluso al volver de WhatsApp)
      var reactivarAudioGesto = function () {
        if (window.CK.Audio) {
          if (window.CK.Audio.asegurarActivoEnGesto) {
            window.CK.Audio.asegurarActivoEnGesto();
          } else if (window.CK.Audio.iniciarEnInteraccion) {
            window.CK.Audio.iniciarEnInteraccion();
          }
        }
      };
      window.addEventListener('touchend', reactivarAudioGesto, { passive: true });
      window.addEventListener('pointerdown', reactivarAudioGesto, { passive: true });
      document.addEventListener('visibilitychange', this._boundVisibility);
      window.addEventListener('keydown', this._boundGlobalKey);
      window.addEventListener('keyup', function (e) {
        var tf = self.modoFoto.teclas;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') tf.izq = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') tf.der = false;
        if (e.code === 'ArrowUp' || e.code === 'KeyW') tf.arr = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') tf.aba = false;
        if (e.code === 'Equal' || e.code === 'NumpadAdd') tf.zoomMas = false;
        if (e.code === 'Minus' || e.code === 'NumpadSubtract') tf.zoomMenos = false;
      });
    },

    limpiarFantasma: function () {
      if (this.fantasmaMesh && this.scene) {
        this.fantasmaMesh.traverse(function (obj) {
          if (obj.geometry && obj.geometry.dispose) obj.geometry.dispose();
        });
        this.scene.remove(this.fantasmaMesh);
      }
      if (this.fantasmaMat && this.fantasmaMat.dispose) this.fantasmaMat.dispose();
      if (this.fantasmaHaloMat && this.fantasmaHaloMat.dispose) this.fantasmaHaloMat.dispose();
      this.fantasmaMesh = null;
      this.fantasmaHaloMesh = null;
      this.fantasmaMat = null;
      this.fantasmaHaloMat = null;
      this.fantasmaDatos = null;
      this.grabacionVueltaActual = [];
      this.fantasmaSampleAccum = 0;
    },

    crearFantasmaMesh: function () {
      if (!this.scene || this.fantasmaMesh) return;
      var grupo = new THREE.Group();
      var matCuerpo = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      var matHalo = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      var chasis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 3.05), matCuerpo);
      chasis.position.set(0, 0.52, 0);
      grupo.add(chasis);

      var cabina = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.55, 1.25), matCuerpo);
      cabina.position.set(0, 1.02, -0.15);
      grupo.add(cabina);

      var aleron = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.48), matHalo);
      aleron.position.set(0, 1.15, -1.35);
      grupo.add(aleron);

      var geoRueda = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10);
      geoRueda.rotateZ(Math.PI / 2);
      var coordsR = [[-0.95, 0.36, 0.98], [0.95, 0.36, 0.98], [-0.95, 0.36, -0.95], [0.95, 0.36, -0.95]];
      for (var ri = 0; ri < coordsR.length; ri++) {
        var rueda = new THREE.Mesh(geoRueda, matCuerpo);
        rueda.position.set(coordsR[ri][0], coordsR[ri][1], coordsR[ri][2]);
        grupo.add(rueda);
      }

      var halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 8, 22), matHalo);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 2.05, -0.15);
      grupo.add(halo);

      grupo.visible = false;
      this.scene.add(grupo);
      this.fantasmaMesh = grupo;
      this.fantasmaHaloMesh = halo;
      this.fantasmaMat = matCuerpo;
      this.fantasmaHaloMat = matHalo;
    },

    prepararFantasmaPista: function (idPista) {
      this.limpiarFantasma();
      this.grabacionVueltaActual = [];
      this.fantasmaSampleAccum = 0;
      var perfil = window.CK.Storage && window.CK.Storage.perfil;
      if (perfil && perfil.mostrarFantasma === false) return;
      if (!window.CK.Storage || !window.CK.Storage.obtenerFantasma) return;
      var datosF = window.CK.Storage.obtenerFantasma(idPista);
      if (datosF && datosF.muestras && datosF.muestras.length >= 10) {
        this.fantasmaDatos = datosF;
        this.crearFantasmaMesh();
        var m0 = datosF.muestras[0];
        if (this.fantasmaMesh && m0) {
          this.fantasmaMesh.position.set(m0[0], m0[1], m0[2]);
          this.fantasmaMesh.rotation.y = m0[3] || 0;
          this.fantasmaMesh.visible = true;
        }
      }
    },

    actualizarFantasmaYGrabacion: function (delta, jugador) {
      if (!jugador) return;
      // 1. Grabar trayectoria de la vuelta actual a 5 Hz (0.20s por muestra)
      if (jugador.vuelta >= 1 && this.grabacionVueltaActual) {
        this.fantasmaSampleAccum += delta;
        if ((this.grabacionVueltaActual.length === 0 || this.fantasmaSampleAccum >= 0.20) && this.grabacionVueltaActual.length < 1500) {
          this.fantasmaSampleAccum = 0;
          this.grabacionVueltaActual.push([
            Math.round(jugador.posicion.x * 10) / 10,
            Math.round(jugador.posicion.y * 10) / 10,
            Math.round(jugador.posicion.z * 10) / 10,
            Math.round((jugador.rotacion || 0) * 100) / 100
          ]);
        }
      }

      // 2. Reproducir fantasma holográfico interpolado a 60 FPS sin asignaciones
      if (this.fantasmaMesh && this.fantasmaDatos && this.fantasmaDatos.muestras) {
        var tVuelta = Math.max(0, this.tiempoCarrera - (this.inicioVueltaTiempo || 0));
        var muestras = this.fantasmaDatos.muestras;
        if (tVuelta > this.fantasmaDatos.tiempo + 0.35 || muestras.length < 2) {
          this.fantasmaMesh.visible = false;
        } else {
          this.fantasmaMesh.visible = true;
          var posFloat = tVuelta / 0.20;
          var idx0 = Math.min(muestras.length - 1, Math.floor(posFloat));
          var idx1 = Math.min(muestras.length - 1, idx0 + 1);
          var frac = Math.max(0, Math.min(1, posFloat - idx0));
          var a = muestras[idx0];
          var b = muestras[idx1];
          this.fantasmaMesh.position.set(
            a[0] + (b[0] - a[0]) * frac,
            a[1] + (b[1] - a[1]) * frac,
            a[2] + (b[2] - a[2]) * frac
          );
          var dRot = (b[3] || 0) - (a[3] || 0);
          while (dRot > Math.PI) dRot -= Math.PI * 2;
          while (dRot < -Math.PI) dRot += Math.PI * 2;
          this.fantasmaMesh.rotation.y = (a[3] || 0) + dRot * frac;
          if (this.fantasmaHaloMesh) {
            this.fantasmaHaloMesh.position.y = 2.05 + Math.sin(this.tiempoCarrera * 5.2) * 0.14;
            this.fantasmaHaloMesh.rotation.z = this.tiempoCarrera * 1.8;
          }
          if (this.fantasmaMat) {
            this.fantasmaMat.opacity = 0.36 + Math.sin(this.tiempoCarrera * 4.0) * 0.08;
          }
        }
      }
    },

    limpiarEntidadesPartida: function () {
      window.CK.Audio.detenerMotor();
      this.limpiarShowroom();
      this.limpiarFantasma();
      window.CK.Player.limpiar(this.scene);
      window.CK.AIRivals.limpiar(this.scene);
      window.CK.Items.limpiar();
      window.CK.Track.limpiar();
      this.todosCompetidores = [];
    },

    resolverConfigPartida: function (idPista) {
      var pistas = window.CK.CONFIG.PISTAS_CATALOGO || [];
      var pistaCfg = null;
      for (var i = 0; i < pistas.length; i++) {
        if (pistas[i].id === idPista) {
          pistaCfg = pistas[i];
          break;
        }
      }
      var perfil = window.CK.Storage.perfil;
      var st = window.CK.Story;
      var vueltasBasePista = (pistaCfg && pistaCfg.vueltas) || window.CK.CONFIG.PISTA.VUELTAS || 3;

      if (st && perfil.historiaModoActivo && st.capituloEnCarrera !== 'aniversario') {
        var cap = st.obtenerCapituloEnJuego ? st.obtenerCapituloEnJuego() : st.obtenerCapituloActual();
        if (cap && cap.pistaId === idPista) {
          return {
            vueltas: cap.vueltas || vueltasBasePista,
            modoMeta: cap.tipoMision || 'CLASICA',
            metaMonedas: cap.metaMonedas || 0,
            metaPoderes: cap.metaPoderes || 0,
            metaPos: cap.puestoObjetivo || 4,
            modoTranquilo: !!cap.modoTranquilo,
            sinCazador: !!(cap.sinCazador || cap.modoTranquilo)
          };
        }
      }

      var vueltasPref = perfil.vueltasConfig || 'AUTO';
      var vueltasFinal = (typeof vueltasPref === 'number') ? vueltasPref : vueltasBasePista;
      var modoLibre = (st && st.capituloEnCarrera === 'aniversario') ? 'CLASICA' : (perfil.modoCarreraLibre || 'CLASICA');
      var modosCfg = window.CK.CONFIG.MODOS_CARRERA || {};
      var cfgModo = modosCfg[modoLibre] || {};

      return {
        vueltas: vueltasFinal,
        modoMeta: modoLibre,
        metaMonedas: cfgModo.metaMonedas || 0,
        metaPoderes: cfgModo.metaPoderes || 0,
        metaPos: (modoLibre === 'PODERES') ? 4 : 8,
        modoTranquilo: false,
        sinCazador: false
      };
    },

    iniciarPartida: function () {
      var self = this;
      this.esPartidaCopaNavidad = false;
      if (window.CK.CopaNavidad) {
        if (window.CK.CopaNavidad.sesionCarrera) window.CK.CopaNavidad.sesionCarrera.activa = false;
        if (window.CK.CopaNavidad.aplicarClaseConfortMovil) window.CK.CopaNavidad.aplicarClaseConfortMovil(false);
      }
      this.limpiarEntidadesPartida();

      this.modoCalidad = window.CK.Storage.obtenerCalidadEfectiva();
      var cfgCalidad = window.CK.CONFIG.CALIDAD[this.modoCalidad] || window.CK.CONFIG.CALIDAD.ALTA;

      var idPista = window.CK.Storage.perfil.pistaSeleccionada || 'calles_oro';
      this.idPistaActual = idPista;

      var cfgPartida = this.resolverConfigPartida(idPista);
      this.maxVueltasActual = cfgPartida.vueltas;
      this.modoCarreraActual = cfgPartida.modoMeta;
      this.metaMonedasActual = cfgPartida.metaMonedas;
      this.metaPoderesActual = cfgPartida.metaPoderes;
      this.metaPosActual = cfgPartida.metaPos;
      this.modoTranquiloActual = !!cfgPartida.modoTranquilo;

      window.CK.Track.inicializar(this.scene, this.modoCalidad, idPista);
      if (window.CK.Skybox && window.CK.Skybox.setProgresoDia) {
        window.CK.Skybox.setProgresoDia(0);
      }
      this.sincronizarAmbientePista();

      var opcionesCarrera = {
        modoTranquilo: this.modoTranquiloActual,
        sinCazador: !!cfgPartida.sinCazador
      };
      window.CK.Items.inicializar(this.scene, window.CK.Track, this.modoCalidad, this.modoCarreraActual, opcionesCarrera);

      var idSel = window.CK.Storage.perfil.seleccionado || 'moises';
      var cfgPersonaje = obtenerPersonajePorId(idSel);

      var jugador = window.CK.Player.inicializar(
        this.scene,
        window.CK.Track,
        cfgPersonaje,
        !!cfgCalidad.sombras,
        function () {
          var corr = window.CK.Player.corredor;
          if (!corr) return;
          if (self.estado === 'CUENTA_REGRESIVA' || self.estado === 'CUENTA_REGRESIVA_RELEVO') {
            self.intentarCargaSalidaTurbo();
            return;
          }
          if (self.estado === 'CARRERA') {
            if (!corr.itemActual && !self.salidaTurboUsada && self.tiempoCarrera <= 0.28) {
              self.aplicarSalidaTurbo(corr);
              return;
            }
            if (!corr.itemActual && corr.vueloJetTimer > 0.52 && corr.ejecutarAcrobaciaAerea) {
              corr.ejecutarAcrobaciaAerea();
              return;
            }
            if (corr.itemActual) {
              corr.poderesUsadosCarrera = (corr.poderesUsadosCarrera || 0) + 1;
              window.CK.Items.usarItem(corr, self.todosCompetidores);
              if (window.CK.HUD && window.CK.HUD.animarUsarItem) {
                window.CK.HUD.animarUsarItem();
              }
            }
          }
        }
      );

      var rivalesFijosGP = (this.granPremio && this.granPremio.activo && this.granPremio.rivalesIds)
        ? this.granPremio.rivalesIds
        : null;
      var rivales = window.CK.AIRivals.inicializar(
        this.scene,
        window.CK.Track,
        idSel,
        !!cfgCalidad.sombras,
        function (nombreRival, poderUsado) {
          window.CK.HUD.notificarPoderRival(nombreRival, poderUsado);
        },
        rivalesFijosGP,
        opcionesCarrera
      );
      if (this.granPremio && this.granPremio.activo && !this.granPremio.rivalesIds) {
        var idsCapturados = [];
        for (var rci = 0; rci < rivales.length; rci++) {
          if (!rivales[rci].esCazador && rivales[rci].personaje && rivales[rci].personaje.id) {
            idsCapturados.push(rivales[rci].personaje.id);
          }
        }
        this.granPremio.rivalesIds = idsCapturados;
      }

      this.todosCompetidores = [jugador].concat(rivales);
      this.rebasesRealizadosTotal = 0;

      var nomJugAct = (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '';
      jugador.nombreDisplay = nomJugAct || cfgPersonaje.nombre;

      // Iniciar de inmediato la cuenta regresiva en la parrilla de salida sin pantallas intermedias ni saltos de cámara
      self.comenzarCuentaRegresiva(jugador);
    },

    iniciarPartidaCopaNavidad: function (opts) {
      var self = this;
      this.granPremio = null;
      this.esPartidaCopaNavidad = true;
      this.limpiarEntidadesPartida();

      var o = opts || {};
      var idPista = o.pistaId || 'sendero_estrella';
      this.idPistaActual = idPista;

      // Priorizar fluidez en celulares de gama media/baja cuando está activo el modo optimizado móvil
      this.modoCalidad = o.forzarCalidadMovil ? 'BAJA' : window.CK.Storage.obtenerCalidadEfectiva();
      var cfgCalidad = window.CK.CONFIG.CALIDAD[this.modoCalidad] || window.CK.CONFIG.CALIDAD.BAJA;

      this.maxVueltasActual = o.vueltas || 2;
      this.modoCarreraActual = 'CLASICA';
      this.metaMonedasActual = 0;
      this.metaPoderesActual = 0;
      this.metaPosActual = 3;
      this.modoTranquiloActual = false;

      window.CK.Track.inicializar(this.scene, this.modoCalidad, idPista);
      if (window.CK.Skybox && window.CK.Skybox.setProgresoDia) {
        window.CK.Skybox.setProgresoDia(0);
      }
      this.sincronizarAmbientePista();

      var opcionesCarrera = {
        modoTranquilo: false,
        sinCazador: true,
        modoCopaNavidad: true
      };
      window.CK.Items.inicializar(this.scene, window.CK.Track, this.modoCalidad, 'CLASICA', opcionesCarrera);

      var idSel = window.CK.Storage.perfil.seleccionado || 'moises';
      var cfgPersonaje = obtenerPersonajePorId(idSel);

      var jugador = window.CK.Player.inicializar(
        this.scene,
        window.CK.Track,
        cfgPersonaje,
        !!cfgCalidad.sombras,
        function () {
          var corr = window.CK.Player.corredor;
          if (!corr) return;
          if (self.estado === 'CUENTA_REGRESIVA' || self.estado === 'CUENTA_REGRESIVA_RELEVO') {
            self.intentarCargaSalidaTurbo();
            return;
          }
          if (self.estado === 'CARRERA') {
            if (!corr.itemActual && !self.salidaTurboUsada && self.tiempoCarrera <= 0.28) {
              self.aplicarSalidaTurbo(corr);
              return;
            }
            if (!corr.itemActual && corr.vueloJetTimer > 0.52 && corr.ejecutarAcrobaciaAerea) {
              corr.ejecutarAcrobaciaAerea();
              return;
            }
            if (corr.itemActual) {
              corr.poderesUsadosCarrera = (corr.poderesUsadosCarrera || 0) + 1;
              window.CK.Items.usarItem(corr, self.todosCompetidores);
              if (window.CK.HUD && window.CK.HUD.animarUsarItem) window.CK.HUD.animarUsarItem();
            }
          }
        }
      );

      var rivales = window.CK.AIRivals.inicializar(
        this.scene,
        window.CK.Track,
        idSel,
        !!cfgCalidad.sombras,
        function (nombreRival, poderUsado) {
          window.CK.HUD.notificarPoderRival(nombreRival, poderUsado);
        },
        null,
        opcionesCarrera
      );

      this.todosCompetidores = [jugador].concat(rivales);
      this.rebasesRealizadosTotal = 0;
      jugador.nombreDisplay = o.nombreCorredor || cfgPersonaje.nombre;

      self.comenzarCuentaRegresiva(jugador);
    },

    intentarCargaSalidaTurbo: function () {
      if (this.estado !== 'CUENTA_REGRESIVA' && this.estado !== 'CUENTA_REGRESIVA_RELEVO') return false;
      if (this.cuentaTimer > 1.45 || this.salidaTurboLista) return false;
      var corr = window.CK.Player && window.CK.Player.corredor;
      if (!corr) return false;
      this.salidaTurboLista = true;
      if (window.CK.Items) {
        window.CK.Items.emitirChispas(corr.posicion, 12, 0xfacc15);
        if (window.CK.Items.lanzarOndaImpacto) {
          window.CK.Items.lanzarOndaImpacto(corr.posicion, 0xfacc15, 4.8, 0.24);
        }
      }
      if (window.CK.Audio && window.CK.Audio.sfxCargaMiniTurbo) window.CK.Audio.sfxCargaMiniTurbo(2);
      if (window.CK.Player && window.CK.Player.vibrar) window.CK.Player.vibrar(20);
      if (window.CK.HUD && window.CK.HUD.marcarSalidaTurboLista) window.CK.HUD.marcarSalidaTurboLista();
      return true;
    },

    reanudarDesdeRelevoNavidad: function () {
      if (this.estado !== 'RELEVO_NAVIDAD') return;
      this.cuentaTimer = 2.6;
      this.ultimoPasoCuenta = 4;
      this.salidaTurboLista = false;
      this.salidaTurboUsada = false;
      window.CK.HUD.mostrarPantalla('CUENTA_REGRESIVA');
      window.CK.HUD.mostrarCuentaRegresiva('3');
      if (window.CK.Audio) window.CK.Audio.sfxCuenta(false);
      this.estado = 'CUENTA_REGRESIVA_RELEVO';
    },

    comenzarCuentaRegresiva: function (jugador) {
      this.tiempoCarrera = 0;
      this.cuentaTimer = 3.2;
      this.ultimoPasoCuenta = 4;
      this.salidaTurboLista = false;
      this.salidaTurboUsada = false;
      this.shakeTimer = 0;
      this._shakeOffsetX = 0;
      this._shakeOffsetY = 0;
      this.posicionFinalJugador = null;
      this.ganadoresPodio = null;
      this.ultimoPuestoJugador = this.calcularPosicionJugador();
      this.ultimaVueltaJugador = 1;
      this.inicioVueltaTiempo = 0;
      this.mejorVueltaSeg = Infinity;
      this.sectorActual = 0;
      this.mejoresSectores = [Infinity, Infinity];
      this.rebaseCooldown = 0;
      this.rachaRebases = 0;
      this.ultimoRebaseTiempo = -99;
      this.rebufoTimer = 0;
      this.rebufoCooldown = 0;
      this.rebufoSparkTimer = 0;
      this.reubicarCooldown = 0;
      this.esquiveCooldown = 0;
      this.dueloFinalAvisado = false;
      this.hitoAlbaVisto = {};
      this.terminoPorVueltas = false;
      if (jugador) {
        jugador.poderesUsadosCarrera = 0;
        jugador.aciertosCarrera = 0;
        jugador.anillosCarrera = 0;
        jugador.reliquiaCapturadaCarrera = '';
        jugador.disparoDobleListo = false;
        jugador.cadenaBoost = 0;
        jugador.cadenaVentanaTimer = 0;
        jugador.chocoEnVuelta = false;
        jugador.driftVisualYaw = 0;
      }

      // Restablecer ciclo día/noche a plena luz del día desde el primer fotograma de la cuenta regresiva
      if (window.CK.Skybox && window.CK.Skybox.setProgresoDia) {
        window.CK.Skybox.setProgresoDia(0);
      }

      // Colocar cámara directamente detrás del kart desde el fotograma 1
      this.prepararFantasmaPista(this.idPistaActual);
      this.actualizarCamaraSeguimiento(1.0, jugador);
      window.CK.Track.actualizarStreaming(jugador.progresoT);

      window.CK.HUD.resetearCache();
      window.CK.HUD.precalcularMinimapa(window.CK.Track);
      window.CK.HUD.mostrarPantalla('CUENTA_REGRESIVA');
      window.CK.HUD.mostrarCuentaRegresiva('3');
      window.CK.Audio.sfxCuenta(false);
      if (window.CK.Audio && window.CK.Audio.iniciarMusica) {
        var temaAudio = (window.CK.Track && window.CK.Track.pistaCfg && window.CK.Track.pistaCfg.tema) || 'CIUDAD';
        window.CK.Audio.iniciarMusica('CARRERA', temaAudio);
      }

      this.estado = 'CUENTA_REGRESIVA';
    },

    pausarPartida: function () {
      if (this.estado !== 'CARRERA') return;
      this.estado = 'PAUSA';
      window.CK.Audio.detenerMotor();
      if (window.CK.Audio && window.CK.Audio.pausarMusica) {
        window.CK.Audio.pausarMusica();
      }
      var elTemaPausa = document.getElementById('pausa-tema-actual');
      if (elTemaPausa && window.CK.Audio && window.CK.Audio.obtenerInfoMusicaActual) {
        var infoMus = window.CK.Audio.obtenerInfoMusicaActual();
        elTemaPausa.textContent = '🎵 Ahora suena: ' + (infoMus.titulo || 'Sintetizador Bless Kart');
      }
      window.CK.Player.resetearInput();
      window.CK.HUD.mostrarPantalla('PAUSA');
    },

    reanudarPartida: function () {
      if (this.estado !== 'PAUSA') return;
      this.estado = 'CARRERA';
      this.ultimoTimestamp = performance.now();
      window.CK.Audio.iniciarMotor();
      if (window.CK.Audio && window.CK.Audio.reanudarMusica) {
        window.CK.Audio.reanudarMusica();
      }
      window.CK.HUD.mostrarPantalla('CARRERA');
    },

    entrarModoFoto: function () {
      if (this.estado !== 'PAUSA') return;
      var jugador = window.CK.Player && window.CK.Player.corredor;
      if (!jugador || !this.camera) return;

      _fotoCamPosGuardada.copy(this.camera.position);
      _fotoLookAtGuardado.copy(_camCurrentLookAt);
      this.modoFoto.fovGuardado = this.camera.fov;
      this.modoFoto.yaw = (jugador.rotacion || 0) + 0.58;
      this.modoFoto.pitch = 0.26;
      this.modoFoto.dist = 11.5;
      this.modoFoto.arrastrando = false;
      this.modoFoto.teclas.izq = false;
      this.modoFoto.teclas.der = false;
      this.modoFoto.teclas.arr = false;
      this.modoFoto.teclas.aba = false;
      this.modoFoto.teclas.zoomMas = false;
      this.modoFoto.teclas.zoomMenos = false;

      var barraF = document.getElementById('foto-barra-ui');
      if (barraF) barraF.classList.remove('oculta-ui');

      this.camera.fov = 54;
      this.camera.updateProjectionMatrix();
      this.estado = 'FOTO';
      window.CK.HUD.mostrarPantalla('FOTO');
      this.actualizarCamaraFoto(0);
    },

    salirModoFoto: function () {
      if (this.estado !== 'FOTO') return;
      this.modoFoto.arrastrando = false;
      this.modoFoto.teclas.izq = false;
      this.modoFoto.teclas.der = false;
      this.modoFoto.teclas.arr = false;
      this.modoFoto.teclas.aba = false;
      this.modoFoto.teclas.zoomMas = false;
      this.modoFoto.teclas.zoomMenos = false;

      if (this.camera) {
        this.camera.position.copy(_fotoCamPosGuardada);
        this.camera.fov = this.modoFoto.fovGuardado || 62;
        this.camera.updateProjectionMatrix();
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(_fotoLookAtGuardado);
      }
      this.estado = 'PAUSA';
      window.CK.HUD.mostrarPantalla('PAUSA');
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    },

    actualizarCamaraFoto: function (delta) {
      var jugador = window.CK.Player && window.CK.Player.corredor;
      if (!jugador || !this.camera) return;
      var f = this.modoFoto;
      var tf = f.teclas;
      if (delta > 0) {
        if (tf.izq) f.yaw += 1.65 * delta;
        if (tf.der) f.yaw -= 1.65 * delta;
        if (tf.arr) f.pitch = Math.min(1.18, f.pitch + 1.15 * delta);
        if (tf.aba) f.pitch = Math.max(0.06, f.pitch - 1.15 * delta);
        if (tf.zoomMas) f.dist = Math.max(4.8, f.dist - 10.0 * delta);
        if (tf.zoomMenos) f.dist = Math.min(28.0, f.dist + 10.0 * delta);
      }
      _fotoTarget.set(jugador.posicion.x, jugador.posicion.y + 1.55, jugador.posicion.z);
      var horiz = Math.cos(f.pitch) * f.dist;
      this.camera.position.set(
        _fotoTarget.x - Math.sin(f.yaw) * horiz,
        _fotoTarget.y + Math.sin(f.pitch) * f.dist,
        _fotoTarget.z - Math.cos(f.yaw) * horiz
      );
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(_fotoTarget);
    },

    capturarFotoPostal: function () {
      if (this.estado !== 'FOTO' || !this.renderer || !this.scene || !this.camera) return;
      var self = this;
      try {
        this.renderer.render(this.scene, this.camera);
        var src = this.renderer.domElement;
        var outCanvas = document.createElement('canvas');
        outCanvas.width = src.width || window.innerWidth;
        outCanvas.height = src.height || window.innerHeight;
        var ctx = outCanvas.getContext('2d');
        ctx.drawImage(src, 0, 0, outCanvas.width, outCanvas.height);

        if (this.modoFoto.conFirma) {
          var h = outCanvas.height;
          var w = outCanvas.width;
          var bandaH = Math.max(46, Math.round(h * 0.075));
          var grad = ctx.createLinearGradient(0, h - bandaH * 1.4, 0, h);
          grad.addColorStop(0, 'rgba(9, 3, 20, 0)');
          grad.addColorStop(1, 'rgba(9, 3, 20, 0.78)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, h - bandaH * 1.4, w, bandaH * 1.4);

          ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
          ctx.lineWidth = Math.max(1, Math.round(h * 0.002));
          ctx.beginPath();
          ctx.moveTo(Math.round(w * 0.03), h - bandaH + 6);
          ctx.lineTo(w - Math.round(w * 0.03), h - bandaH + 6);
          ctx.stroke();

          var nomPista = (window.CK.Track && window.CK.Track.pistaCfg && window.CK.Track.pistaCfg.nombre) || 'La Nueva Jerusalén';
          var fontSize = Math.max(14, Math.round(h * 0.023));
          ctx.font = 'bold ' + fontSize + 'px system-ui, -apple-system, sans-serif';
          ctx.textBaseline = 'middle';
          var yTexto = h - Math.round(bandaH * 0.44);
          var padX = Math.round(w * 0.035);

          ctx.fillStyle = '#fef08a';
          ctx.textAlign = 'left';
          var nomJugFoto = (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '';
          ctx.fillText('✨ BLESS KART · ' + nomPista + (nomJugFoto ? (' · ' + nomJugFoto) : ''), padX, yTexto);

          ctx.fillStyle = '#fbcfe8';
          ctx.textAlign = 'right';
          var esSusiFoto = !!(window.CK.esEdicionRegaloSusi && window.CK.esEdicionRegaloSusi());
          ctx.fillText(esSusiFoto ? 'Para Susi · 1.er Aniversario 💍' : 'La Nueva Jerusalén · 1 Cor 9:24 ✨', w - padX, yTexto);
        }

        var urlData = outCanvas.toDataURL('image/png');
        var enlace = document.createElement('a');
        var slugPista = (this.idPistaActual || 'nueva_jerusalen').replace(/[^a-z0-9_-]/gi, '_');
        enlace.href = urlData;
        enlace.download = 'bless-kart-' + slugPista + '.png';
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);

        if (window.CK.Audio && window.CK.Audio.sfxFotoCamara) {
          window.CK.Audio.sfxFotoCamara();
        }
        var flashEl = document.getElementById('foto-flash');
        if (flashEl) {
          flashEl.classList.remove('activo');
          void flashEl.offsetWidth;
          flashEl.classList.add('activo');
        }
        var msgEl = document.getElementById('foto-estado-msg');
        if (msgEl) {
          msgEl.textContent = '📸 ¡Postal guardada en PNG!';
          msgEl.classList.remove('oculto');
          if (this.modoFoto.msgTimer) clearTimeout(this.modoFoto.msgTimer);
          this.modoFoto.msgTimer = setTimeout(function () {
            msgEl.classList.add('oculto');
            self.modoFoto.msgTimer = null;
          }, 2200);
        }
      } catch (e) {
        var msgErr = document.getElementById('foto-estado-msg');
        if (msgErr) {
          msgErr.textContent = '⚠️ No se pudo guardar la imagen en este navegador.';
          msgErr.classList.remove('oculto');
        }
      }
    },

    volverAlMenu: function () {
      window.CK.HUD.ocultarCelebracion();
      this.granPremio = null;
      this.esPartidaCopaNavidad = false;
      if (window.CK.CopaNavidad) {
        if (window.CK.CopaNavidad.sesionCarrera) window.CK.CopaNavidad.sesionCarrera.activa = false;
        if (window.CK.CopaNavidad.aplicarClaseConfortMovil) window.CK.CopaNavidad.aplicarClaseConfortMovil(false);
        if (window.CK.CopaNavidad.ocultarModalesCarrera) window.CK.CopaNavidad.ocultarModalesCarrera();
      }
      this.limpiarEntidadesPartida();
      if (window.CK.Story) {
        window.CK.Story.capituloEnCarrera = null;
      }
      var idPista = window.CK.Storage.perfil.pistaSeleccionada || 'calles_oro';
      if (window.CK.Story && window.CK.Storage.perfil.historiaModoActivo) {
        idPista = window.CK.Story.obtenerCapituloActual().pistaId;
        window.CK.Storage.setPista(idPista);
      }
      window.CK.Track.inicializar(this.scene, this.modoCalidad, idPista);
      if (window.CK.Skybox && window.CK.Skybox.setProgresoDia) {
        window.CK.Skybox.setProgresoDia(0);
      }
      this.sincronizarAmbientePista();
      this.estado = 'MENU';
      window.CK.HUD.actualizarMenuInfo();
      window.CK.HUD.mostrarPantalla('MENU');
      if (window.CK.Audio && window.CK.Audio.iniciarMusica) {
        window.CK.Audio.iniciarMusica('MENU');
      }
    },

    calcularPosicionJugador: function () {
      var jugador = window.CK.Player.corredor;
      if (!jugador) return 1;
      var puesto = 1;
      for (var i = 0; i < this.todosCompetidores.length; i++) {
        var otro = this.todosCompetidores[i];
        if (otro !== jugador && otro.progresoTotal > jugador.progresoTotal) {
          puesto++;
        }
      }
      return puesto;
    },

    obtenerPaletaCelebracion: function () {
      var defPal = [0xfde047, 0x38bdf8, 0xf472b6, 0x34d399, 0xc084fc, 0xf97316];
      var idCel = (window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.celebracionEquipada) || 'celeb_clasica';
      var cat = (window.CK.CONFIG && window.CK.CONFIG.COSMETICOS) || [];
      for (var i = 0; i < cat.length; i++) {
        if (cat[i].id === idCel && cat[i].colores && cat[i].colores.length) {
          return cat[i].colores;
        }
      }
      return defPal;
    },

    iniciarCelebracionTriunfal: function () {
      if (this.estado === 'CELEBRACION' || this.estado === 'RESULTADOS') return;
      this.estado = 'CELEBRACION';
      this.celebracionTimer = 6.2;
      this.chispaCelebTimer = 0;

      // CONGELAR INMEDIATAMENTE la posición final del jugador al cruzar la meta
      this.posicionFinalJugador = this.calcularPosicionJugador();

      // Identificar los 3 primeros corredores para el Giro Triunfal 3D
      var ordenados = this.todosCompetidores.slice().sort(function (a, b) {
        return b.progresoTotal - a.progresoTotal;
      });
      this.ganadoresPodio = ordenados.slice(0, 3);

      window.CK.Audio.detenerMotor();
      if (window.CK.Audio && window.CK.Audio.detenerMusica) {
        window.CK.Audio.detenerMusica();
      }
      if (window.CK.Audio) window.CK.Audio.sfxFanfarriaTriunfal();

      // Salva inmediata desde ambos cañones de confeti del Arco de Meta (paleta personalizada equipada)
      if (window.CK.Items && window.CK.Track && window.CK.Track.canonesMetaPos && window.CK.Track.canonesMetaPos.length > 0) {
        var coloresSalva = this.obtenerPaletaCelebracion();
        for (var sc = 0; sc < window.CK.Track.canonesMetaPos.length; sc++) {
          var posBoca = window.CK.Track.canonesMetaPos[sc];
          window.CK.Items.emitirChispas(posBoca, 18, coloresSalva[sc % coloresSalva.length]);
          window.CK.Items.emitirChispas(posBoca, 12, coloresSalva[(sc + 2) % coloresSalva.length]);
          if (window.CK.Items.lanzarOndaImpacto) {
            window.CK.Items.lanzarOndaImpacto(posBoca, 0xfde047, 6.2, 0.42);
          }
        }
      }

      var self = this;
      this.colorFuegoIdx = 0;
      window.CK.HUD.mostrarCelebracion(function () {
        self.finalizarPartida();
      }, {
        posicionJugador: this.posicionFinalJugador,
        ganadoresPodio: this.ganadoresPodio,
        tiempo: this.tiempoCarrera
      });
    },

    finalizarPartida: function () {
      window.CK.HUD.ocultarCelebracion();
      this.estado = 'RESULTADOS';
      window.CK.Audio.detenerMotor();
      window.CK.Audio.sfxVictoria();
      window.CK.HUD.mostrarCuentaRegresiva('');

      var jugador = window.CK.Player.corredor;
      // Usar la posición exacta congelada en la meta (evita que los rivales la alteren durante el giro triunfal)
      var posicionFinal = this.posicionFinalJugador || this.calcularPosicionJugador();
      var tablaPremios = window.CK.CONFIG.RECOMPENSAS.POR_POSICION;
      var premioPosicion = tablaPremios[Math.min(posicionFinal - 1, tablaPremios.length - 1)] || 10;
      var monedasPista = (jugador ? jugador.monedasCarrera : 0) * window.CK.CONFIG.RECOMPENSAS.POR_MONEDA;
      var premioTotal = premioPosicion + monedasPista;

      // Salomón ("Esplendor del Templo") y Rey Melquisedec ("Corona de Salem"): +50% monedas al cruzar la meta
      if (jugador && jugador.personaje && jugador.personaje.donEspiritual && (jugador.personaje.donEspiritual.efecto === 'BONO_META' || jugador.personaje.donEspiritual.efecto === 'CORONA_ETERNA')) {
        premioTotal = Math.round(premioTotal * 1.5);
      }

      var nuevoTotalMonedas = window.CK.Storage.agregarMonedas(premioTotal);
      var idPistaActual = this.idPistaActual || window.CK.Storage.perfil.pistaSeleccionada || 'calles_oro';
      var claveRecord = idPistaActual + '_' + (this.maxVueltasActual || 3);
      var esCarreraCompletaPorVueltas = !!this.terminoPorVueltas && this.modoCarreraActual !== 'MONEDAS';
      var recordPrevio = (window.CK.Storage.obtenerRecordParaClave)
        ? window.CK.Storage.obtenerRecordParaClave(claveRecord)
        : 999.9;
      var nuevoRecord = esCarreraCompletaPorVueltas
        ? window.CK.Storage.actualizarRecord(this.tiempoCarrera, claveRecord)
        : false;
      var mejoraRecordSeg = (nuevoRecord && recordPrevio < 999 && this.tiempoCarrera < recordPrevio)
        ? (recordPrevio - this.tiempoCarrera)
        : 0;
      var mejorVueltaRes = (isFinite(this.mejorVueltaSeg) && this.mejorVueltaSeg < 900) ? this.mejorVueltaSeg : 0;

      // Registrar avance en el sistema de discipulado y retos diarios de fidelidad
      var poderesUsados = jugador ? (jugador.poderesUsadosCarrera || 0) : 0;
      var rebasesTotal = this.rebasesRealizadosTotal || 0;
      var desafioInfo = window.CK.Storage.registrarCarreraCompletada(
        posicionFinal,
        this.tiempoCarrera,
        monedasPista,
        idPistaActual,
        poderesUsados,
        rebasesTotal
      );
      if (desafioInfo && (desafioInfo.nuevoDesafioCompletado || desafioInfo.reto21CompletadoAhora)) {
        if (window.CK.Audio && window.CK.Audio.sfxBendicion) {
          window.CK.Audio.sfxBendicion();
        }
      }

      // Registrar estadísticas históricas de la Vitrina de Trofeos y Galardones
      if (window.CK.Storage && window.CK.Storage.registrarEstadisticaCarrera) {
        window.CK.Storage.registrarEstadisticaCarrera(posicionFinal, idPistaActual);
      }

      // Expansión Aditiva: Si la carrera pertenece a Copa Navidad en Familia, delegar cierre sin tocar Historia ni Arcade
      if (this.esPartidaCopaNavidad && window.CK.CopaNavidad && window.CK.CopaNavidad.finalizarCarreraCopa) {
        this.esPartidaCopaNavidad = false;
        window.CK.CopaNavidad.finalizarCarreraCopa({
          posicion: posicionFinal,
          tiempo: this.tiempoCarrera
        });
        return;
      }

      // Evaluar avance si se jugó en Modo Historia (La Gran Jornada del Peregrino)
      var resultadoHistoria = null;
      if (window.CK.Story && window.CK.Storage.perfil.historiaModoActivo) {
        resultadoHistoria = window.CK.Story.evaluarFinDeCarrera(
          posicionFinal,
          this.tiempoCarrera,
          idPistaActual,
          { monedas: jugador ? (jugador.monedasCarrera || 0) : 0, poderes: poderesUsados }
        );
        if (resultadoHistoria && resultadoHistoria.cumplido) {
          window.CK.HUD.actualizarMenuInfo();
          var self = this;
          window.CK.Story.mostrarEpilogo(resultadoHistoria, function () {
            self.volverAlMenu();
          });
          return;
        }
      }

      var mensajeHistoria = '';
      if (resultadoHistoria && !resultadoHistoria.cumplido && resultadoHistoria.capitulo) {
        mensajeHistoria = '📖 Misión del ' + resultadoHistoria.capitulo.titulo + ': ' +
          (resultadoHistoria.detalleFaltante || ('Objetivo: ' + resultadoHistoria.capitulo.descObjetivo + '. Quedaste ' + posicionFinal + 'º.'));
      }

      var mensajeModoLibre = '';
      var granPremioInfo = null;
      if (!window.CK.Storage.perfil.historiaModoActivo && this.modoCarreraActual === 'GRAN_PREMIO' && this.granPremio && this.granPremio.activo) {
        var gp = this.granPremio;
        var tablaPts = (window.CK.CONFIG.RECOMPENSAS && window.CK.CONFIG.RECOMPENSAS.PUNTOS_GRAN_PREMIO) || [15, 12, 10, 8, 6, 4, 2, 1];
        var puntosGanadosJug = tablaPts[Math.min(posicionFinal - 1, tablaPts.length - 1)] || 1;
        if (gp.carreraPuntuada !== gp.indice) {
          gp.carreraPuntuada = gp.indice;
          // Ordenar rivales por progresoTotal y encajar al jugador en su posicionFinal exacta
          var soloRivales = [];
          for (var ri = 0; ri < this.todosCompetidores.length; ri++) {
            if (!this.todosCompetidores[ri].esJugador) soloRivales.push(this.todosCompetidores[ri]);
          }
          soloRivales.sort(function (a, b) { return (b.progresoTotal || 0) - (a.progresoTotal || 0); });
          var ordenCarrera = soloRivales.slice();
          var idxJug = Math.max(0, Math.min(ordenCarrera.length, posicionFinal - 1));
          if (jugador) ordenCarrera.splice(idxJug, 0, jugador);

          for (var oi = 0; oi < ordenCarrera.length; oi++) {
            var compGP = ordenCarrera[oi];
            var claveGP = compGP.esJugador ? '__JUGADOR__' : ((compGP.personaje && compGP.personaje.id) || ('rival_' + oi));
            var nomGP = compGP.nombreDisplay || (compGP.personaje && compGP.personaje.nombre) || 'Corredor';
            if (!gp.tablaPuntos[claveGP]) {
              gp.tablaPuntos[claveGP] = { id: claveGP, nombre: nomGP, esJugador: !!compGP.esJugador, puntos: 0 };
            }
            gp.tablaPuntos[claveGP].nombre = nomGP;
            gp.tablaPuntos[claveGP].puntos += (tablaPts[Math.min(oi, tablaPts.length - 1)] || 1);
          }
        }

        var clasificacion = [];
        var clavesGP = Object.keys(gp.tablaPuntos);
        for (var ci = 0; ci < clavesGP.length; ci++) {
          clasificacion.push(gp.tablaPuntos[clavesGP[ci]]);
        }
        clasificacion.sort(function (a, b) {
          if (b.puntos !== a.puntos) return b.puntos - a.puntos;
          return a.esJugador ? -1 : (b.esJugador ? 1 : 0);
        });

        var puestoGeneral = 1;
        var puntosTotalesJug = puntosGanadosJug;
        for (var piGP = 0; piGP < clasificacion.length; piGP++) {
          if (clasificacion[piGP].esJugador) {
            puestoGeneral = piGP + 1;
            puntosTotalesJug = clasificacion[piGP].puntos;
            break;
          }
        }

        var carreraNum = gp.indice + 1;
        var totalCarreras = gp.pistas.length;
        var esFinalGP = (carreraNum >= totalCarreras);
        var bonoFinalGP = 0;
        if (esFinalGP) {
          bonoFinalGP = (puestoGeneral === 1) ? 120 : ((puestoGeneral === 2) ? 70 : ((puestoGeneral === 3) ? 40 : 0));
          if (bonoFinalGP > 0) {
            nuevoTotalMonedas = window.CK.Storage.agregarMonedas(bonoFinalGP);
            premioTotal += bonoFinalGP;
          }
          if (puestoGeneral === 1) {
            window.CK.Storage.desbloquearInsignia('🏆 Campeón del Gran Premio');
            if (window.CK.Audio && window.CK.Audio.sfxBendicion) {
              window.CK.Audio.sfxBendicion();
            }
            mensajeModoLibre = '👑 ¡CAMPEÓN DEL GRAN PREMIO CELESTIAL! (' + puntosTotalesJug + ' pts · Bono +' + bonoFinalGP + ' 🪙 · Insignia desbloqueada)';
          } else if (puestoGeneral <= 3) {
            mensajeModoLibre = '🏆 ¡Podio Final del Gran Premio (' + puestoGeneral + 'º general · ' + puntosTotalesJug + ' pts · Bono +' + bonoFinalGP + ' 🪙)!';
          } else {
            mensajeModoLibre = '🏁 Gran Premio completado: ' + puestoGeneral + 'º general con ' + puntosTotalesJug + ' puntos.';
          }
          this.granPremio = null;
        }

        granPremioInfo = {
          carreraNum: carreraNum,
          totalCarreras: totalCarreras,
          esFinal: esFinalGP,
          puestoGeneral: puestoGeneral,
          puntosGanados: puntosGanadosJug,
          puntosTotales: puntosTotalesJug,
          bonoFinal: bonoFinalGP,
          top4: clasificacion.slice(0, 4)
        };
      } else if (!window.CK.Storage.perfil.historiaModoActivo && this.modoCarreraActual !== 'CLASICA') {
        var monRec = jugador ? (jugador.monedasCarrera || 0) : 0;
        if (this.modoCarreraActual === 'MONEDAS') {
          var metaM = this.metaMonedasActual || 20;
          if (monRec >= metaM) {
            window.CK.Storage.agregarMonedas(40);
            premioTotal += 40;
            mensajeModoLibre = '🪙 ¡Desafío de Monedas cumplido! (' + monRec + '/' + metaM + ' · Bono +40 🪙)';
          } else {
            mensajeModoLibre = '🪙 Desafío de Monedas: reuniste ' + monRec + ' de ' + metaM + ' monedas.';
          }
        } else if (this.modoCarreraActual === 'PODERES') {
          var metaP = this.metaPoderesActual || 8;
          if (poderesUsados >= metaP && posicionFinal <= (this.metaPosActual || 4)) {
            window.CK.Storage.agregarMonedas(50);
            premioTotal += 50;
            mensajeModoLibre = '⚡ ¡Desafío de Poderes cumplido! (' + poderesUsados + '/' + metaP + ' poderes · Top ' + posicionFinal + ' · Bono +50 🪙)';
          } else {
            mensajeModoLibre = '⚡ Desafío de Poderes: usaste ' + poderesUsados + '/' + metaP + ' poderes · Puesto ' + posicionFinal + 'º (Meta Top 4).';
          }
        }
      }

      var mensajeDesbloqueo = '';
      var catalogo = window.CK.CONFIG.PERSONAJES;
      var desbloqueados = window.CK.Storage.perfil.personajes;
      for (var i = 0; i < catalogo.length; i++) {
        var p = catalogo[i];
        if (desbloqueados.indexOf(p.id) === -1 && nuevoTotalMonedas >= p.precio) {
          mensajeDesbloqueo = '¡Tienes monedas suficientes para desbloquear a ' + p.nombre + ' en la Galería!';
          break;
        }
      }

      var nombrePistaRes = (window.CK.Track && window.CK.Track.pistaCfg && window.CK.Track.pistaCfg.nombre) || '';
      var idPistaRes = this.idPistaActual || 'calles_oro';
      var pilotoRes = (jugador && jugador.personaje) ? jugador.personaje : null;
      var esModoLibreRes = !(window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.historiaModoActivo);
      var medallaTiempo = '';
      var cfgMedMap = window.CK.CONFIG && window.CK.CONFIG.MEDALLAS_TIEMPO_PISTAS;
      var cfgPistaActual = window.CK.Track && window.CK.Track.pistaCfg;
      var vueltasBaseP = (cfgPistaActual && cfgPistaActual.vueltas) || 3;
      if (esCarreraCompletaPorVueltas && cfgMedMap && cfgMedMap[idPistaRes] && this.maxVueltasActual === vueltasBaseP) {
        var mt = cfgMedMap[idPistaRes];
        if (this.tiempoCarrera <= mt.oro) {
          medallaTiempo = '🥇 Medalla Oro (+30 🪙)';
          window.CK.Storage.agregarMonedas(30);
          premioTotal += 30;
          // Comprobar si ya posee 3+ Medallas de Oro en distintos circuitos
          var mapaRecOro = (window.CK.Storage.perfil && window.CK.Storage.perfil.recordsPorCircuito) || {};
          var catPistasOro = (window.CK.CONFIG && window.CK.CONFIG.PISTAS_CATALOGO) || [];
          var totalOros = 0;
          for (var oiM = 0; oiM < catPistasOro.length; oiM++) {
            var po = catPistasOro[oiM];
            var limOro = cfgMedMap[po.id] && cfgMedMap[po.id].oro;
            var recPo = mapaRecOro[po.id + '_' + (po.vueltas || 3)];
            if (limOro && typeof recPo === 'number' && recPo <= limOro) totalOros++;
          }
          if (totalOros >= 3 && window.CK.Storage.desbloquearInsignia) {
            window.CK.Storage.desbloquearInsignia('⏱️ Maestro del Cronómetro');
          }
        } else if (this.tiempoCarrera <= mt.plata) {
          var difOro = Math.max(0.1, this.tiempoCarrera - mt.oro).toFixed(1);
          medallaTiempo = '🥈 Medalla Plata (a ' + difOro + 's de 🥇 Oro)';
        } else if (this.tiempoCarrera <= mt.bronce) {
          var difPla = Math.max(0.1, this.tiempoCarrera - mt.plata).toFixed(1);
          medallaTiempo = '🥉 Medalla Bronce (a ' + difPla + 's de 🥈 Plata)';
        }
      }
      var datosResultados = {
        posicion: posicionFinal,
        tiempo: this.tiempoCarrera,
        premioPosicion: premioPosicion,
        monedasPista: monedasPista,
        premioTotal: premioTotal,
        saldoTotalMonedas: window.CK.Storage.perfil.monedas || nuevoTotalMonedas,
        nuevoRecord: nuevoRecord,
        mejoraRecordSeg: mejoraRecordSeg,
        mejorVueltaSeg: mejorVueltaRes,
        claveRecord: claveRecord,
        vueltasCarrera: this.maxVueltasActual,
        idPista: idPistaRes,
        nombrePista: nombrePistaRes,
        idPiloto: pilotoRes ? pilotoRes.id : '',
        nombrePiloto: pilotoRes ? pilotoRes.nombre : 'Corredor',
        nombreJugador: (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '',
        medallaTiempo: medallaTiempo,
        esModoLibre: esModoLibreRes,
        poderesUsados: poderesUsados,
        aciertos: jugador ? (jugador.aciertosCarrera || 0) : 0,
        anillos: jugador ? (jugador.anillosCarrera || 0) : 0,
        atajosUsados: jugador ? (jugador.atajosUsadosCarrera || 0) : 0,
        reliquiaCapturada: jugador ? (jugador.reliquiaCapturadaCarrera || '') : '',
        rebases: rebasesTotal,
        mensajeDesbloqueo: mensajeDesbloqueo,
        mensajeHistoria: mensajeHistoria,
        mensajeModoLibre: mensajeModoLibre,
        granPremio: granPremioInfo,
        desafioInfo: desafioInfo
      };
      this.ultimoResultadoDatos = datosResultados;
      window.CK.HUD.actualizarMenuInfo();
      window.CK.HUD.mostrarResultados(datosResultados);
    },

    sincronizarAmbientePista: function () {
      if (!window.CK.Track || !window.CK.Track.pistaCfg) return;
      if (window.CK.Skybox && window.CK.Skybox.setTemaPista) {
        window.CK.Skybox.setTemaPista(window.CK.Track.pistaCfg.tema);
      }
      if (this.scene && this.scene.fog) {
        this.scene.fog.color.setHex(window.CK.Track.pistaCfg.fogColor || 0x2e1a5f);
        this.scene.fog.density = window.CK.Track.pistaCfg.enfoqueContemplativo ? 0.00058 : 0.00105;
      }
    },

    limpiarShowroom: function () {
      if (this.showroom && this.showroom.grupo) {
        if (this.scene) this.scene.remove(this.showroom.grupo);
        if (window.CK.Track && window.CK.Track.disposeObject) {
          window.CK.Track.disposeObject(this.showroom.grupo);
        }
        this.showroom.grupo = null;
      }
      if (this.showroom) {
        this.showroom.activo = false;
        this.showroom.idActual = null;
        this.showroom.modeloPrev = null;
        this.showroom.aroPedestal = null;
        this.showroom.arrastrando = false;
      }
    },

    actualizarUIShowroom: function (pCfg, idxActual, totalP) {
      if (!pCfg) return;
      var perfil = (window.CK.Storage && window.CK.Storage.perfil) || { monedas: 0, personajes: [], seleccionado: '' };
      var desbloqueado = (perfil.personajes && perfil.personajes.indexOf(pCfg.id) !== -1);
      var seleccionado = (perfil.seleccionado === pCfg.id);
      var monedas = perfil.monedas || 0;
      var precio = pCfg.precio || 0;
      var puedeComprar = (!desbloqueado && monedas >= precio);

      var badgeEl = document.getElementById('showroom-badge');
      var monEl = document.getElementById('showroom-monedas');
      var nomEl = document.getElementById('showroom-nombre');
      var titEl = document.getElementById('showroom-titulo');
      var habEl = document.getElementById('showroom-habilidad');
      var barVel = document.getElementById('showroom-bar-vel');
      var barAcel = document.getElementById('showroom-bar-acel');
      var barGiro = document.getElementById('showroom-bar-giro');
      var btnAcc = document.getElementById('btn-showroom-accion');

      if (badgeEl) badgeEl.textContent = '👁️ SHOWROOM 3D · ' + (idxActual + 1) + ' / ' + totalP;
      if (monEl) monEl.textContent = '🪙 ' + monedas;
      if (nomEl) nomEl.textContent = pCfg.nombre;
      if (titEl) {
        var ipPref = (pCfg.universo === 'TRILLION_MOMENTS') ? '✨ Invitado Trillion Moments · ' : '📖 Personaje Bíblico · ';
        titEl.textContent = ipPref + (pCfg.titulo || '');
      }
      if (habEl) {
        habEl.textContent = (pCfg.donEspiritual && pCfg.donEspiritual.nombre)
          ? ('✨ ' + pCfg.donEspiritual.nombre + ': ' + pCfg.donEspiritual.desc)
          : '';
      }
      var st = pCfg.stats || { velocidad: 1, aceleracion: 1, giro: 1 };
      if (barVel) barVel.style.width = Math.min(100, Math.round((st.velocidad / 1.25) * 100)) + '%';
      if (barAcel) barAcel.style.width = Math.min(100, Math.round((st.aceleracion / 1.25) * 100)) + '%';
      if (barGiro) barGiro.style.width = Math.min(100, Math.round((st.giro / 1.25) * 100)) + '%';

      if (btnAcc) {
        btnAcc.classList.remove('btn-showroom-activo', 'btn-showroom-desbloquear', 'btn-showroom-bloqueado');
        if (seleccionado) {
          btnAcc.textContent = '✓ Piloto Activo en tu Kart';
          btnAcc.disabled = true;
          btnAcc.classList.add('btn-showroom-activo');
        } else if (desbloqueado) {
          btnAcc.textContent = '🏁 Seleccionar Corredor';
          btnAcc.disabled = false;
        } else if (puedeComprar) {
          btnAcc.textContent = '🔓 Desbloquear Ahora (' + precio + ' 🪙)';
          btnAcc.disabled = false;
          btnAcc.classList.add('btn-showroom-desbloquear');
        } else {
          var faltan = Math.max(0, precio - monedas);
          btnAcc.textContent = '🔒 Necesitas ' + precio + ' 🪙 (faltan ' + faltan + ' 🪙)';
          btnAcc.disabled = true;
          btnAcc.classList.add('btn-showroom-bloqueado');
        }
      }
    },

    entrarShowroomCorredor: function (idPersonaje) {
      if (this.estado !== 'MENU' || !this.scene || !window.CK.Player || !window.CK.Player.crearModeloPreview) return;
      var listaP = (window.CK.CONFIG && window.CK.CONFIG.PERSONAJES) || [];
      var pCfg = null;
      var idxActual = 0;
      for (var i = 0; i < listaP.length; i++) {
        if (listaP[i].id === idPersonaje) { pCfg = listaP[i]; idxActual = i; break; }
      }
      if (!pCfg) { pCfg = listaP[0]; idxActual = 0; }
      if (!pCfg) return;

      var zoomPrev = (this.showroom && this.showroom.zoomDist) ? this.showroom.zoomDist : 8.6;
      this.limpiarShowroom();
      var grp = new THREE.Group();
      var basePos = new THREE.Vector3(0, 0, 0);
      if (window.CK.Track && window.CK.Track.curva) {
        window.CK.Track.getPuntoEn(0.02, basePos);
        window.CK.Track.actualizarStreaming(0.02);
      }
      grp.position.set(basePos.x, basePos.y + 0.15, basePos.z);

      var pedGeo = new THREE.CylinderGeometry(2.65, 3.05, 0.36, 28);
      var pedMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x312e81, emissiveIntensity: 0.45, roughness: 0.32, metalness: 0.62 });
      var ped = new THREE.Mesh(pedGeo, pedMat);
      ped.position.y = 0.18;
      grp.add(ped);

      var discoBrilloGeo = new THREE.CircleGeometry(2.55, 28);
      discoBrilloGeo.rotateX(-Math.PI / 2);
      var discoBrilloMat = new THREE.MeshBasicMaterial({ color: pCfg.color || 0xfde047, transparent: true, opacity: 0.16, depthWrite: false });
      var discoBrillo = new THREE.Mesh(discoBrilloGeo, discoBrilloMat);
      discoBrillo.position.y = 0.37;
      grp.add(discoBrillo);

      var aroGeo = new THREE.TorusGeometry(2.74, 0.095, 10, 40);
      aroGeo.rotateX(Math.PI / 2);
      var aroMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      var aro = new THREE.Mesh(aroGeo, aroMat);
      aro.position.y = 0.38;
      grp.add(aro);

      var modeloPrev = window.CK.Player.crearModeloPreview(pCfg);
      if (modeloPrev && modeloPrev.raiz) {
        modeloPrev.raiz.position.y = 0.38;
        grp.add(modeloPrev.raiz);
      }

      this.scene.add(grp);
      this.showroom.activo = true;
      this.showroom.idActual = pCfg.id;
      this.showroom.grupo = grp;
      this.showroom.modeloPrev = modeloPrev || null;
      this.showroom.aroPedestal = aro;
      this.showroom.angulo = 0.52;
      this.showroom.zoomDist = zoomPrev;
      this.showroom.autoGiroPausa = 0;

      var elTienda = document.getElementById('tienda');
      if (elTienda) elTienda.classList.add('oculto');
      var elMenu = document.getElementById('menu-inicio');
      if (elMenu) elMenu.classList.add('oculto');
      var ov = document.getElementById('overlay-showroom-3d');
      if (ov) ov.classList.remove('oculto');

      this.actualizarUIShowroom(pCfg, idxActual, listaP.length);
      if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
    },

    accionShowroomActual: function () {
      if (!this.showroom || !this.showroom.activo || !this.showroom.idActual) return;
      if (!window.CK.Storage || !window.CK.Storage.contratarPersonaje) return;
      var idP = this.showroom.idActual;
      var res = window.CK.Storage.contratarPersonaje(idP);
      if (!res || !res.exito) return;

      var fueCompra = (res.accion === 'comprado');
      if (window.CK.Audio) {
        if (fueCompra && window.CK.Audio.sfxBendicion) window.CK.Audio.sfxBendicion();
        else if (window.CK.Audio.sfxMoneda) window.CK.Audio.sfxMoneda();
      }
      if (window.CK.HUD) {
        if (fueCompra) window.CK.HUD.ultimoDesbloqueadoId = idP;
        window.CK.HUD.actualizarMenuInfo();
      }
      var listaP = (window.CK.CONFIG && window.CK.CONFIG.PERSONAJES) || [];
      for (var i = 0; i < listaP.length; i++) {
        if (listaP[i].id === idP) {
          this.actualizarUIShowroom(listaP[i], i, listaP.length);
          break;
        }
      }
    },

    salirShowroomCorredor: function (reabrirTienda) {
      this.limpiarShowroom();
      var ov = document.getElementById('overlay-showroom-3d');
      if (ov) ov.classList.add('oculto');
      if (reabrirTienda) {
        if (window.CK.HUD && window.CK.HUD.renderizarTienda) {
          window.CK.HUD.renderizarTienda();
        }
        var elTienda = document.getElementById('tienda');
        if (elTienda) elTienda.classList.remove('oculto');
      } else {
        var elMenu = document.getElementById('menu-inicio');
        if (elMenu && this.estado === 'MENU') elMenu.classList.remove('oculto');
      }
    },

    navegarShowroom: function (paso) {
      if (!this.showroom || !this.showroom.activo) return;
      var listaP = (window.CK.CONFIG && window.CK.CONFIG.PERSONAJES) || [];
      if (!listaP.length) return;
      var idx = 0;
      for (var i = 0; i < listaP.length; i++) {
        if (listaP[i].id === this.showroom.idActual) { idx = i; break; }
      }
      var sig = (idx + (paso || 1) + listaP.length) % listaP.length;
      this.entrarShowroomCorredor(listaP[sig].id);
    },

    compartirPostalResultado: function () {
      var d = this.ultimoResultadoDatos;
      if (!d) return;
      try {
        var cv = document.createElement('canvas');
        cv.width = 1080;
        cv.height = 608;
        var ctx = cv.getContext('2d');

        // 1. Fondo nocturno celestial con halo radial y campo de estrellas determinista
        var bg = ctx.createLinearGradient(0, 0, 1080, 608);
        bg.addColorStop(0, '#070318');
        bg.addColorStop(0.52, '#1b0f42');
        bg.addColorStop(1, '#0b1530');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1080, 608);

        var halo = ctx.createRadialGradient(540, 180, 20, 540, 210, 460);
        halo.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
        halo.addColorStop(0.55, 'rgba(56, 189, 248, 0.08)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, 1080, 608);

        for (var st = 0; st < 72; st++) {
          var sx = ((st * 197 + 43) % 1020) + 30;
          var sy = ((st * 131 + 29) % 470) + 28;
          var sr = (st % 5 === 0) ? 2.1 : 1.15;
          ctx.fillStyle = (st % 3 === 0) ? 'rgba(254, 240, 138, 0.65)' : 'rgba(224, 242, 254, 0.45)';
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }

        // Franja dorada inferior estilo portada oficial
        var bandaGrad = ctx.createLinearGradient(0, 520, 1080, 608);
        bandaGrad.addColorStop(0, '#854d0e');
        bandaGrad.addColorStop(0.5, '#ca8a04');
        bandaGrad.addColorStop(1, '#a16207');
        ctx.fillStyle = bandaGrad;
        ctx.fillRect(0, 536, 1080, 72);

        // Marco doble dorado
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.strokeRect(20, 20, 1040, 568);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(30, 30, 1020, 548);

        // Encabezado
        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦  BLESS KART — LA NUEVA JERUSALÉN  ✦', 540, 70);

        // Puesto destacado
        var medPos = d.posicion === 1 ? '🥇 1.ER LUGAR' : (d.posicion === 2 ? '🥈 2.º LUGAR' : (d.posicion === 3 ? '🥉 3.ER LUGAR' : (d.posicion + 'º LUGAR')));
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.font = '900 66px system-ui, -apple-system, sans-serif';
        ctx.fillText(medPos, 543, 155);
        ctx.fillStyle = '#fde047';
        ctx.fillText(medPos, 540, 152);

        // Nombre del circuito
        ctx.fillStyle = '#fffbeb';
        ctx.font = 'bold 30px Georgia, serif';
        ctx.fillText(d.nombrePista || 'Circuito Celestial', 540, 208);

        // Tiempo y Medalla de tiempo
        var min = Math.floor((d.tiempo || 0) / 60);
        var seg = ((d.tiempo || 0) % 60).toFixed(1);
        var tFmt = (min < 10 ? '0' : '') + min + ':' + (parseFloat(seg) < 10 ? '0' : '') + seg;
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 48px Consolas, monospace';
        ctx.fillText('⏱️ ' + tFmt + (d.medallaTiempo ? ('  ·  ' + d.medallaTiempo) : ''), 540, 276);

        // Pastillas de logros (Jugador, Piloto, Vueltas, Récord, Reliquia)
        var pills = [];
        if (d.nombreJugador) pills.push('👤 ' + d.nombreJugador);
        pills.push('🏎️ ' + (d.nombrePiloto || 'Corredor'));
        pills.push('🔁 ' + (d.vueltasCarrera || 3) + ' vueltas');
        if (d.nuevoRecord) pills.push('🆕 ¡NUEVO RÉCORD!');
        if (d.reliquiaCapturada) pills.push('💎 Reliquia');

        ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
        var pillWidths = [];
        var totalW = 0;
        var gapP = 14;
        for (var pi = 0; pi < pills.length; pi++) {
          var wP = Math.round(ctx.measureText(pills[pi]).width + 32);
          pillWidths.push(wP);
          totalW += wP + (pi > 0 ? gapP : 0);
        }
        var curX = Math.round((1080 - totalW) / 2);
        var pillY = 314;
        for (var pj = 0; pj < pills.length; pj++) {
          var esDest = (pills[pj].indexOf('RÉCORD') !== -1);
          ctx.fillStyle = esDest ? 'rgba(250, 204, 21, 0.24)' : 'rgba(15, 23, 42, 0.72)';
          ctx.strokeStyle = esDest ? '#fde047' : 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 2;
          ctx.fillRect(curX, pillY, pillWidths[pj], 38);
          ctx.strokeRect(curX, pillY, pillWidths[pj], 38);
          ctx.fillStyle = esDest ? '#fef08a' : '#f1f5f9';
          ctx.textAlign = 'center';
          ctx.fillText(pills[pj], curX + pillWidths[pj] / 2, pillY + 26);
          curX += pillWidths[pj] + gapP;
        }

        // Versículo bíblico con ajuste limpio multi-línea (cero desbordamiento horizontal)
        var elVer = document.getElementById('res-versiculo-texto');
        var elCit = document.getElementById('res-versiculo-cita');
        var txtVer = (elVer && elVer.textContent) ? elVer.textContent : '«Corran de tal modo que ganen.»';
        var txtCit = (elCit && elCit.textContent) ? elCit.textContent : '— 1 Corintios 9:24 (NBLA)';
        ctx.fillStyle = '#fef9c3';
        ctx.font = 'italic 22px Georgia, serif';
        ctx.textAlign = 'center';
        var palabras = txtVer.split(/\s+/);
        var lineas = [];
        var linActual = '';
        for (var wi = 0; wi < palabras.length; wi++) {
          var prueba = linActual ? (linActual + ' ' + palabras[wi]) : palabras[wi];
          if (ctx.measureText(prueba).width > 900 && linActual) {
            lineas.push(linActual);
            linActual = palabras[wi];
            if (lineas.length === 2) break;
          } else {
            linActual = prueba;
          }
        }
        if (linActual && lineas.length < 3) {
          if (lineas.length === 2 && wi < palabras.length) linActual += '…»';
          lineas.push(linActual);
        }
        var baseVerY = (lineas.length >= 3) ? 396 : 412;
        for (var li = 0; li < lineas.length; li++) {
          ctx.fillText(lineas[li], 540, baseVerY + li * 30);
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 19px system-ui, -apple-system, sans-serif';
        ctx.fillText(txtCit, 540, baseVerY + lineas.length * 30 + 10);

        // Pie de franja dorada
        ctx.fillStyle = '#1c1917';
        ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
        ctx.fillText('Juega gratis 100% offline en PC, Android e iOS  ·  Bless Kart — La Nueva Jerusalén', 540, 577);

        var slug = (d.idPista || 'carrera').replace(/[^a-z0-9_-]/gi, '_');
        var nombreArchivo = 'bless-kart-record-' + slug + '.png';
        var notificarBoton = function (msgBtn) {
          var btnComp = document.getElementById('btn-compartir-record');
          if (!btnComp) return;
          var orig = btnComp.getAttribute('data-orig-txt') || btnComp.textContent;
          btnComp.setAttribute('data-orig-txt', orig);
          btnComp.textContent = msgBtn;
          clearTimeout(btnComp._resetTimer);
          btnComp._resetTimer = setTimeout(function () {
            btnComp.textContent = btnComp.getAttribute('data-orig-txt') || '📤 Compartir Postal de Récord';
          }, 2400);
        };
        var descargarFallback = function () {
          var a = document.createElement('a');
          a.href = cv.toDataURL('image/png');
          a.download = nombreArchivo;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          notificarBoton('✅ ¡Postal PNG descargada!');
        };

        var urlPublica = (window.location && window.location.protocol === 'https:')
          ? (window.location.origin + window.location.pathname)
          : '';

        if (cv.toBlob && navigator.share && navigator.canShare) {
          cv.toBlob(function (blob) {
            if (!blob) { descargarFallback(); return; }
            try {
              var archivo = new File([blob], nombreArchivo, { type: 'image/png' });
              if (navigator.canShare({ files: [archivo] })) {
                var shareData = {
                  title: d.nombreJugador ? ('Récord de ' + d.nombreJugador + ' en Bless Kart') : 'Mi récord en Bless Kart',
                  text: (d.nombreJugador ? (d.nombreJugador + ': ') : '') + medPos + ' en ' + (d.nombrePista || 'Bless Kart') + ' (' + tFmt + ')' + (urlPublica ? (' — ' + urlPublica) : ''),
                  files: [archivo]
                };
                navigator.share(shareData).then(function () {
                  notificarBoton('✅ ¡Postal compartida!');
                }).catch(function (err) {
                  if (!err || err.name !== 'AbortError') descargarFallback();
                });
                return;
              }
            } catch (eSh) {}
            descargarFallback();
          }, 'image/png');
        } else {
          descargarFallback();
        }
        if (window.CK.Audio && window.CK.Audio.sfxFotoCamara) window.CK.Audio.sfxFotoCamara();
      } catch (e) {}
    },

    sacudirCamara: function (intensidad, duracion) {
      var nuevaInt = intensidad || 0.22;
      var nuevaDur = duracion || 0.16;
      if (nuevaInt >= this.shakeIntensidad || this.shakeTimer <= 0) {
        this.shakeIntensidad = Math.min(0.48, nuevaInt);
        this.shakeDuracion = Math.max(0.06, nuevaDur);
        this.shakeTimer = this.shakeDuracion;
      }
    },

    reubicarJugadorEnPista: function () {
      var jugador = window.CK.Player && window.CK.Player.corredor;
      var track = window.CK.Track;
      if (!jugador || !track || !track.obtenerPosicionEnPista || this.reubicarCooldown > 0) return;
      this.reubicarCooldown = 2.2;
      var tAct = jugador.progresoT || 0;
      track.obtenerPosicionEnPista(tAct, 0, jugador.posicion);
      if (track.getTangente) {
        track.getTangente(tAct, _tmpTanReub);
        jugador.rotacion = Math.atan2(_tmpTanReub.x, _tmpTanReub.z);
        jugador.mesh.rotation.y = jugador.rotacion;
      }
      jugador.velLateral = 0;
      jugador.enContraVia = false;
      jugador.contraViaTimer = 0;
      jugador.velocidad = Math.max(16, Math.min(jugador.velocidad, 24));
      if (window.CK.Items) window.CK.Items.emitirChispas(jugador.posicion, 10, 0x38bdf8);
      if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
        window.CK.HUD.mostrarFeedbackRapido('🔄 Reubicado en pista', 'estilo-anillo');
      }
    },

    aplicarSalidaTurbo: function (jugador) {
      if (!jugador || this.salidaTurboUsada) return;
      this.salidaTurboUsada = true;
      this.salidaTurboLista = false;
      jugador.activarTurbo(1.85);
      jugador.velocidad = Math.max(jugador.velocidad, 36);
      if (window.CK.Audio && window.CK.Audio.sfxSalidaTurbo) {
        window.CK.Audio.sfxSalidaTurbo();
      } else if (window.CK.Audio) {
        window.CK.Audio.sfxTurbo();
      }
      if (window.CK.Items) {
        window.CK.Items.emitirChispas(jugador.posicion, 18, 0xfacc15);
        if (window.CK.Items.lanzarOndaImpacto) {
          window.CK.Items.lanzarOndaImpacto(jugador.posicion, 0xfde047, 7.2, 0.30);
        }
      }
      this.sacudirCamara(0.28, 0.20);
      if (window.CK.Player && window.CK.Player.vibrar) {
        window.CK.Player.vibrar([24, 16, 36]);
      }
      if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
        window.CK.HUD.mostrarFeedbackRapido('🚀 ¡SALIDA TURBO!', 'estilo-turbo');
      }
    },

    actualizarCamaraSeguimiento: function (factorLerp, jugador, delta) {
      if (!jugador || !this.camera) return;

      // Retirar cualquier desplazamiento temporal de sacudida antes de interpolar
      if (this._shakeOffsetX !== 0 || this._shakeOffsetY !== 0) {
        this.camera.position.x -= this._shakeOffsetX;
        this.camera.position.y -= this._shakeOffsetY;
        this._shakeOffsetX = 0;
        this._shakeOffsetY = 0;
      }

      var sinYaw = Math.sin(jugador.rotacion);
      var cosYaw = Math.cos(jugador.rotacion);

      var kmhCam = Math.abs(jugador.velocidad) * 3.2;
      var enSuperVel = (jugador.turboTimer > 0 || jugador.alasTimer > 0 || jugador.carroFuegoTimer > 0 || jugador.pilotoAutoTimer > 0);
      var enVuelo = (jugador.vueloJetTimer > 0);
      var mirandoAtras = !!(this.estado === 'CARRERA' && window.CK.Player && window.CK.Player.input && window.CK.Player.input.mirarAtras);
      // Efecto suelo ("Ground-Effect") en recta rápida: la cámara baja suavemente y alarga la perspectiva del asfalto
      var factorRectaVel = (!enVuelo && !mirandoAtras && !jugador.derrapando)
        ? Math.max(0, Math.min(1, (kmhCam - 118) / 56))
        : 0;
      var distDetras = enVuelo ? 16.0 : (enSuperVel ? 14.9 : (13.6 + factorRectaVel * 0.65));
      var alturaCam = enVuelo ? 7.2 : (6.2 - factorRectaVel * 0.62);

      // Sutil desplazamiento lateral en derrape y vista dinámica hacia adelante (acotado para evitar sacudidas de cámara tras giros aéreos)
      var rawRotZ = (jugador.modelo && jugador.modelo.inclinacionGroup && !(jugador.trucoSpinTimer > 0))
        ? jugador.modelo.inclinacionGroup.rotation.z
        : 0;
      while (rawRotZ > Math.PI) rawRotZ -= Math.PI * 2;
      while (rawRotZ < -Math.PI) rawRotZ += Math.PI * 2;
      var rotZCam = Math.max(-0.32, Math.min(0.32, rawRotZ));
      var lateralOffset = rotZCam * 3.8;

      if (mirandoAtras) {
        _camDesiredPos.set(
          jugador.posicion.x + sinYaw * 12.2,
          jugador.posicion.y + alturaCam * 0.92,
          jugador.posicion.z + cosYaw * 12.2
        );
        _camLookAtPos.set(
          jugador.posicion.x - sinYaw * 14.0,
          jugador.posicion.y + 1.9,
          jugador.posicion.z - cosYaw * 14.0
        );
        this.camera.position.lerp(_camDesiredPos, Math.max(factorLerp, 0.55));
        _camCurrentLookAt.lerp(_camLookAtPos, Math.max(factorLerp, 0.65));
      } else {
        var lookAhead = 9.0 + factorRectaVel * 2.8;
        _camDesiredPos.set(
          jugador.posicion.x - sinYaw * distDetras + cosYaw * lateralOffset * 0.45,
          jugador.posicion.y + alturaCam,
          jugador.posicion.z - cosYaw * distDetras - sinYaw * lateralOffset * 0.45
        );

        _camLookAtPos.set(
          jugador.posicion.x + sinYaw * lookAhead - cosYaw * lateralOffset * 0.35,
          jugador.posicion.y + (enVuelo ? 2.4 : (1.85 - factorRectaVel * 0.16)),
          jugador.posicion.z + cosYaw * lookAhead + sinYaw * lateralOffset * 0.35
        );

        this.camera.position.lerp(_camDesiredPos, factorLerp);
        _camCurrentLookAt.lerp(_camLookAtPos, factorLerp * 1.28);
      }

      // Micro-sacudida táctil de cámara o micro-vibración aerodinámica de alta velocidad en recta
      if (this.shakeTimer > 0) {
        this.shakeTimer -= (delta || 0.016);
        if (this.shakeTimer > 0) {
          var ratioShake = this.shakeTimer / Math.max(0.05, this.shakeDuracion);
          var amp = this.shakeIntensidad * ratioShake;
          this._shakeOffsetX = (Math.random() - 0.5) * 2 * amp;
          this._shakeOffsetY = (Math.random() - 0.5) * 2 * amp * 0.85;
          this.camera.position.x += this._shakeOffsetX;
          this.camera.position.y += this._shakeOffsetY;
        } else {
          this.shakeTimer = 0;
          this.shakeIntensidad = 0;
        }
      } else if (this.estado === 'CARRERA' && !mirandoAtras && !enVuelo && (kmhCam > 134 || enSuperVel)) {
        var vibAmp = Math.min(0.052, (Math.max(0, kmhCam - 134) / 70) * 0.036 + (enSuperVel ? 0.022 : 0));
        var tVib = (this.tiempoCarrera || 0) * 46;
        this._shakeOffsetX = Math.sin(tVib) * vibAmp;
        this._shakeOffsetY = Math.cos(tVib * 1.37) * vibAmp * 0.72;
        this.camera.position.x += this._shakeOffsetX;
        this.camera.position.y += this._shakeOffsetY;
      }

      // Leve inclinación de cámara en curvas (Camera Bank) para mayor dinamismo arcade
      var bankObjetivo = -rotZCam * 0.16;
      this.camera.up.set(
        Math.sin(bankObjetivo) * cosYaw,
        Math.cos(bankObjetivo),
        -Math.sin(bankObjetivo) * sinYaw
      );
      this.camera.lookAt(_camCurrentLookAt);

      var kmh = kmhCam;
      var fovBase = 60.0 + Math.min(12.5, (kmh / 132) * 12.5);
      var bonusOverdriveFov = (jugador.rectaOverdrive || 0) * 3.8 + Math.min(2.2, (this.rebufoTimer || 0) * 2.0);
      var bonusCadenaFov = ((jugador.cadenaBoost || 0) >= 2 && jugador.turboTimer > 0) ? 3.2 : 0;
      var fovObjetivo = mirandoAtras
        ? 66
        : (enVuelo
          ? 82
          : (enSuperVel
            ? Math.min(83, fovBase + 7.2 + bonusCadenaFov)
            : (jugador.derrapando ? fovBase + 2.5 : Math.min(77, fovBase + bonusOverdriveFov))));
      if (Math.abs(this.camera.fov - fovObjetivo) > 0.1) {
        this.camera.fov += (fovObjetivo - this.camera.fov) * Math.min(1, factorLerp * 2.2);
        this.camera.updateProjectionMatrix();
      }
    },

    buclePrincipal: function (timestamp) {
      this.rafId = requestAnimationFrame(this._boundLoop);

      var deltaRaw = (timestamp - this.ultimoTimestamp) * 0.001;
      this.ultimoTimestamp = timestamp;
      var delta = Math.min(Math.max(0.001, deltaRaw), 0.05);

      if (this.estado === 'MENU' || this.estado === 'RESULTADOS') {
        if (this.estado === 'MENU' && this.showroom && this.showroom.activo && this.showroom.grupo) {
          if (this.showroom.autoGiroPausa > 0) {
            this.showroom.autoGiroPausa = Math.max(0, this.showroom.autoGiroPausa - delta);
          } else if (!this.showroom.arrastrando) {
            this.showroom.angulo += delta * 0.62;
          }
          this.showroom.grupo.rotation.y = this.showroom.angulo;
          if (this.showroom.aroPedestal) {
            var pulsoAro = 1.0 + Math.sin(timestamp * 0.004) * 0.022;
            this.showroom.aroPedestal.scale.set(pulsoAro, 1, pulsoAro);
          }
          if (this.showroom.modeloPrev && this.showroom.modeloPrev.ruedas) {
            var rPrev = this.showroom.modeloPrev.ruedas;
            for (var rp = 0; rp < rPrev.length; rp++) {
              if (rPrev[rp] && rPrev[rp].children && rPrev[rp].children[1]) {
                rPrev[rp].children[1].rotation.x += delta * 2.2;
              }
            }
          }
          var sp = this.showroom.grupo.position;
          var distZ = this.showroom.zoomDist || 8.6;
          this.camera.position.set(sp.x + distZ * 0.64, sp.y + distZ * 0.34, sp.z + distZ * 0.74);
          this.camera.up.set(0, 1, 0);
          this.camera.lookAt(sp.x, sp.y + 1.15, sp.z);
          window.CK.Track.actualizar(delta);
          window.CK.Skybox.actualizar(delta, this.camera.position);
          this.renderer.render(this.scene, this.camera);
          return;
        }
        var tMenu = timestamp * 0.00012;
        if (window.CK.Track.curva) {
          var tCurva = (tMenu * 0.18) % 1;
          window.CK.Track.getPuntoEn(tCurva, _camDesiredPos);
          window.CK.Track.getPuntoEn((tCurva + 0.03) % 1, _camLookAtPos);
          this.camera.position.set(_camDesiredPos.x, _camDesiredPos.y + 12, _camDesiredPos.z);
          this.camera.up.set(0, 1, 0);
          this.camera.lookAt(_camLookAtPos.x, _camLookAtPos.y + 3, _camLookAtPos.z);
          window.CK.Track.actualizarStreaming(tCurva);
        }
        window.CK.Track.actualizar(delta);
        window.CK.Skybox.actualizar(delta, this.camera.position);
        this.renderer.render(this.scene, this.camera);
        return;
      }

      if (this.estado === 'FOTO') {
        this.actualizarCamaraFoto(delta);
        window.CK.Skybox.actualizar(0, this.camera.position);
        this.renderer.render(this.scene, this.camera);
        return;
      }

      if (this.estado === 'PAUSA') {
        if (window.CK.Player && window.CK.Player.leerGamepad) window.CK.Player.leerGamepad(false);
        this.renderer.render(this.scene, this.camera);
        return;
      }

      var jugador = window.CK.Player.corredor;

      if (this.estado === 'RELEVO_NAVIDAD') {
        this.renderer.render(this.scene, this.camera);
        return;
      }

      if (this.estado === 'CUENTA_REGRESIVA_RELEVO') {
        this.cuentaTimer -= delta;
        if (this.cuentaTimer <= 1.25 && !this.salidaTurboLista && window.CK.Player && window.CK.Player.estaPulsandoArranque && window.CK.Player.estaPulsandoArranque()) {
          this.intentarCargaSalidaTurbo();
        }
        var pasoRel = Math.ceil(this.cuentaTimer);
        if (pasoRel !== this.ultimoPasoCuenta && pasoRel >= 1 && pasoRel <= 3) {
          this.ultimoPasoCuenta = pasoRel;
          window.CK.HUD.mostrarCuentaRegresiva(String(pasoRel));
          if (window.CK.Audio) window.CK.Audio.sfxCuenta(false);
        } else if (this.cuentaTimer <= 0.32 && this.ultimoPasoCuenta !== 0) {
          this.ultimoPasoCuenta = 0;
          window.CK.HUD.mostrarCuentaRegresiva('¡YA!');
          if (window.CK.Audio) window.CK.Audio.sfxCuenta(true);
        }
        if (this.cuentaTimer <= 0) {
          window.CK.HUD.mostrarCuentaRegresiva('');
          this.estado = 'CARRERA';
          window.CK.HUD.mostrarPantalla('CARRERA');
          if (window.CK.Audio) window.CK.Audio.iniciarMotor();
          if (this.salidaTurboLista && jugador) {
            this.aplicarSalidaTurbo(jugador);
          } else if (jugador) {
            jugador.activarTurbo(1.1);
            jugador.velocidad = Math.max(jugador.velocidad, 32);
          }
          if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
            window.CK.HUD.mostrarFeedbackRapido('🤝 ¡NUEVO PILOTO EN PISTA!', 'estilo-turbo');
          }
        }
        if (jugador) {
          this.actualizarCamaraSeguimiento(Math.min(1, delta * 9.5), jugador, delta);
        }
        this.renderer.render(this.scene, this.camera);
        return;
      }

      if (this.estado === 'CUENTA_REGRESIVA') {
        if (window.CK.Player && window.CK.Player.leerGamepad) window.CK.Player.leerGamepad(false);
        this.cuentaTimer -= delta;
        if (this.cuentaTimer <= 1.25 && !this.salidaTurboLista && window.CK.Player && window.CK.Player.estaPulsandoArranque && window.CK.Player.estaPulsandoArranque()) {
          this.intentarCargaSalidaTurbo();
        }
        var paso = Math.ceil(this.cuentaTimer);
        if (paso !== this.ultimoPasoCuenta && paso >= 1 && paso <= 3) {
          this.ultimoPasoCuenta = paso;
          window.CK.HUD.mostrarCuentaRegresiva(String(paso));
          window.CK.Audio.sfxCuenta(false);
        } else if (this.cuentaTimer <= 0.35 && this.ultimoPasoCuenta !== 0) {
          this.ultimoPasoCuenta = 0;
          window.CK.HUD.mostrarCuentaRegresiva('¡YA!');
          window.CK.Audio.sfxCuenta(true);
        }

        if (this.cuentaTimer <= 0) {
          window.CK.HUD.mostrarCuentaRegresiva('');
          this.estado = 'CARRERA';
          this.ultimoPuestoJugador = this.calcularPosicionJugador();
          window.CK.Audio.iniciarMotor();
          if (this.salidaTurboLista && jugador) {
            this.aplicarSalidaTurbo(jugador);
          } else if (this.fantasmaDatos && this.fantasmaMesh && window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
            var mF = Math.floor(this.fantasmaDatos.tiempo / 60);
            var sF = (this.fantasmaDatos.tiempo - mF * 60).toFixed(1);
            var tFan = (mF > 0 ? (mF + ':' + (this.fantasmaDatos.tiempo - mF * 60 < 10 ? '0' : '')) : '') + sF + 's';
            var nomFan = this.fantasmaDatos.piloto ? (' de ' + this.fantasmaDatos.piloto) : '';
            window.CK.HUD.mostrarFeedbackRapido('👻 Fantasma' + nomFan + ' · ' + tFan, 'estilo-anillo');
          }
          if (window.CK.Story && window.CK.Story.onInicioCarrera) {
            window.CK.Story.onInicioCarrera(this.idPistaActual);
          }
        }

        if (jugador) {
          // Barrido cinematográfico de cámara en parrilla (de 3/4 lateral hacia la espalda del kart)
          var progParrilla = Math.max(0, Math.min(1, 1.0 - (this.cuentaTimer / 3.2)));
          var easeParrilla = 1.0 - Math.pow(1.0 - progParrilla, 2.2);
          var angSweep = (1.0 - easeParrilla) * 1.15;
          var yawCamP = jugador.rotacion + angSweep;
          var distCamP = 11.4 + easeParrilla * 2.2;
          var altCamP = 4.6 + easeParrilla * 1.6;
          _camDesiredPos.set(
            jugador.posicion.x - Math.sin(yawCamP) * distCamP,
            jugador.posicion.y + altCamP,
            jugador.posicion.z - Math.cos(yawCamP) * distCamP
          );
          _camLookAtPos.set(
            jugador.posicion.x + Math.sin(jugador.rotacion) * (4.0 + easeParrilla * 5.0),
            jugador.posicion.y + 1.85,
            jugador.posicion.z + Math.cos(jugador.rotacion) * (4.0 + easeParrilla * 5.0)
          );
          this.camera.position.lerp(_camDesiredPos, Math.min(1, delta * 9.5));
          _camCurrentLookAt.lerp(_camLookAtPos, Math.min(1, delta * 11));
          this.camera.up.set(0, 1, 0);
          this.camera.lookAt(_camCurrentLookAt);
          window.CK.HUD.actualizarHUDCarrera(
            1,
            this.todosCompetidores.length,
            1,
            this.maxVueltasActual || window.CK.CONFIG.PISTA.VUELTAS || 3,
            0,
            0,
            null,
            0,
            this.todosCompetidores,
            false,
            jugador,
            {
              modoMeta: this.modoCarreraActual,
              metaMonedas: this.metaMonedasActual,
              metaPoderes: this.metaPoderesActual,
              metaPos: this.metaPosActual,
              modoTranquilo: !!this.modoTranquiloActual
            }
          );
        }
        window.CK.Skybox.actualizar(delta, this.camera.position, 0);
        this.renderer.render(this.scene, this.camera);
        return;
      }

      if (this.estado === 'CELEBRACION' && jugador) {
        this.celebracionTimer -= delta;
        this.chispaCelebTimer -= delta;

        var tCeleb = Math.max(0, 6.2 - this.celebracionTimer);
        var velTriunfal = 6.2;
        var podio = this.ganadoresPodio || [jugador];
        var lider = podio[0] || jugador;

        // 1. El líder avanza en el centro con alas desplegadas, llamas festivas y saltos de alegría
        lider.velocidad += (velTriunfal - lider.velocidad) * delta * 2.8;
        window.CK.Player.actualizarFisicaKart(lider, { acelerar: false, frenar: false, izq: false, der: false }, delta, window.CK.Track);
        var saltoLider = Math.abs(Math.sin(tCeleb * 5.2)) * 0.72;
        lider.posicion.y += saltoLider;
        if (lider.modelo) {
          if (lider.modelo.alasGroup) {
            lider.modelo.alasGroup.visible = true;
            var aleteoCel = Math.sin(tCeleb * 9.5) * 0.24;
            if (lider.modelo.alaIzq) lider.modelo.alaIzq.rotation.z = 0.22 + aleteoCel;
            if (lider.modelo.alaDer) lider.modelo.alaDer.rotation.z = -0.22 - aleteoCel;
          }
          if (lider.modelo.llamasBoostGroup) {
            lider.modelo.llamasBoostGroup.visible = true;
            lider.modelo.llamasBoostGroup.scale.set(1, 1, 0.95 + Math.sin(tCeleb * 26) * 0.22);
          }
        }

        // 2. Escoltas del 2° y 3° puesto avanzando sincronizados en formación V con saltitos festivos (cero asignaciones)
        if (podio[1] && podio[1] !== lider) {
          var k2 = podio[1];
          k2.velocidad += (velTriunfal - k2.velocidad) * delta * 2.8;
          var t2 = (lider.progresoT - 0.0038 + 1) % 1;
          window.CK.Track.obtenerPosicionEnPista(t2, -3.4, k2.posicion);
          k2.posicion.y += Math.abs(Math.sin(tCeleb * 4.8 + 1.1)) * 0.42;
          window.CK.Track.getTangente(t2, _tmpTanReub);
          k2.rotacion = Math.atan2(_tmpTanReub.x, _tmpTanReub.z);
          k2.mesh.rotation.y = k2.rotacion;
        }
        if (podio[2] && podio[2] !== lider) {
          var k3 = podio[2];
          k3.velocidad += (velTriunfal - k3.velocidad) * delta * 2.8;
          var t3 = (lider.progresoT - 0.0038 + 1) % 1;
          window.CK.Track.obtenerPosicionEnPista(t3, 3.4, k3.posicion);
          k3.posicion.y += Math.abs(Math.sin(tCeleb * 4.8 + 2.2)) * 0.42;
          window.CK.Track.getTangente(t3, _tmpTanReub);
          k3.rotacion = Math.atan2(_tmpTanReub.x, _tmpTanReub.z);
          k3.mesh.rotation.y = k3.rotacion;
        }

        // 3. Los demás competidores frenan suavemente y quedan rezagados respetando la vuelta de honor
        for (var iRest = 0; iRest < this.todosCompetidores.length; iRest++) {
          var cRest = this.todosCompetidores[iRest];
          if (cRest !== lider && cRest !== podio[1] && cRest !== podio[2]) {
            cRest.velocidad = Math.max(0, cRest.velocidad - delta * 12);
          }
        }

        window.CK.Track.actualizarStreaming(lider.progresoT);
        window.CK.Track.actualizar(delta);

        // Cámara orbital panorámica que acerca suavemente y rodea a los 3 ganadores
        var anguloOrbital = tCeleb * 0.94;
        var radioOrbital = 15.2 - Math.sin(Math.min(1, tCeleb / 6.2) * Math.PI) * 2.6;
        var altCam = 4.6 + Math.sin(anguloOrbital * 0.85) * 1.4;

        _camDesiredPos.set(
          lider.posicion.x + Math.sin(anguloOrbital) * radioOrbital,
          lider.posicion.y + altCam,
          lider.posicion.z + Math.cos(anguloOrbital) * radioOrbital
        );
        _camLookAtPos.set(lider.posicion.x, lider.posicion.y + 1.35, lider.posicion.z);
        this.camera.position.lerp(_camDesiredPos, delta * 4.5);
        _camCurrentLookAt.lerp(_camLookAtPos, delta * 5.0);
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(_camCurrentLookAt);

        // Fuegos artificiales multicolor animados en 3D (actualizando el pool de chispas cada fotograma)
        if (this.chispaCelebTimer <= 0) {
          this.chispaCelebTimer = 0.28;
          var paletaFuegos = this.obtenerPaletaCelebracion();
          var colorFuego = paletaFuegos[(this.colorFuegoIdx || 0) % paletaFuegos.length];
          this.colorFuegoIdx = ((this.colorFuegoIdx || 0) + 1) % paletaFuegos.length;
          _fireworkPos.set(
            lider.posicion.x + (Math.random() - 0.5) * 18,
            lider.posicion.y + 4.8 + Math.random() * 8.5,
            lider.posicion.z + (Math.random() - 0.5) * 18
          );
          if (window.CK.Items) {
            window.CK.Items.emitirChispas(_fireworkPos, 14, colorFuego);
            if (window.CK.Track && window.CK.Track.canonesMetaPos && window.CK.Track.canonesMetaPos.length > 0 && (this.colorFuegoIdx % 2 === 0)) {
              for (var cm = 0; cm < window.CK.Track.canonesMetaPos.length; cm++) {
                window.CK.Items.emitirChispas(window.CK.Track.canonesMetaPos[cm], 10, paletaFuegos[(this.colorFuegoIdx + cm) % paletaFuegos.length]);
              }
            }
          }
          if (window.CK.Audio && Math.random() < 0.65) {
            if (window.CK.Audio.sfxFuegoArtificial) window.CK.Audio.sfxFuegoArtificial();
            else window.CK.Audio.sfxMoneda();
          }
        }
        if (window.CK.Items && window.CK.Items.actualizarChispasSolo) {
          window.CK.Items.actualizarChispasSolo(delta);
        }

        window.CK.Skybox.actualizar(delta, this.camera.position, 1.0);
        this.renderer.render(this.scene, this.camera);

        if (this.celebracionTimer <= 0) {
          this.finalizarPartida();
        }
        return;
      }

      if (this.estado === 'CARRERA' && jugador) {
        this.tiempoCarrera += delta;
        if (this.rebaseCooldown > 0) this.rebaseCooldown -= delta;
        if (this.rebufoCooldown > 0) this.rebufoCooldown -= delta;
        if (this.reubicarCooldown > 0) this.reubicarCooldown -= delta;
        if (this.esquiveCooldown > 0) this.esquiveCooldown -= delta;

        window.CK.Player.actualizar(delta, window.CK.Track);
        window.CK.AIRivals.actualizar(delta, window.CK.Track, jugador, this.todosCompetidores, window.CK.Items);
        window.CK.Items.actualizar(
          delta,
          this.todosCompetidores,
          function (itemTipo) {
            window.CK.HUD.animarRecogerItem(itemTipo);
          },
          null
        );

        // Mecánica de Rebufo (Slipstream / Drafting): ir pegado detrás de un rival carga impulso para rebasarlo
        if (this.rebufoCooldown <= 0 && jugador.velocidad > 20 && jugador.vueloJetTimer <= 0 && jugador.aturdidoTimer <= 0 && jugador.pilotoAutoTimer <= 0) {
          var enRebufo = false;
          for (var rf = 0; rf < this.todosCompetidores.length; rf++) {
            var riv = this.todosCompetidores[rf];
            if (riv === jugador || riv.vueloJetTimer > 0) continue;
            var diffTRef = (riv.progresoT - jugador.progresoT + 1) % 1;
            var diffLatRef = Math.abs((riv.distanciaLateral || 0) - (jugador.distanciaLateral || 0));
            if (diffTRef > 0.002 && diffTRef < 0.022 && diffLatRef < 3.5) {
              enRebufo = true;
              break;
            }
          }
          if (enRebufo) {
            this.rebufoTimer = (this.rebufoTimer || 0) + delta;
            this.rebufoSparkTimer = (this.rebufoSparkTimer || 0) - delta;
            if (this.rebufoSparkTimer <= 0) {
              this.rebufoSparkTimer = 0.12;
              if (window.CK.Items) window.CK.Items.emitirChispas(jugador.posicion, 1, 0x7dd3fc);
            }
            if (this.rebufoTimer >= 1.05) {
              this.rebufoTimer = 0;
              this.rebufoCooldown = 3.5;
              jugador.activarTurbo(1.35);
              jugador.velocidad = Math.max(jugador.velocidad, window.CK.CONFIG.FISICAS.VELOCIDAD_MAX * 1.42);
              if (window.CK.Audio && window.CK.Audio.sfxTurbo) window.CK.Audio.sfxTurbo();
              if (window.CK.Items) window.CK.Items.emitirChispas(jugador.posicion, 12, 0x38bdf8);
              this.sacudirCamara(0.20, 0.15);
              if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
                window.CK.HUD.mostrarFeedbackRapido('💨 ¡REBUFO!', 'estilo-anillo');
              }
            }
          } else if (this.rebufoTimer > 0) {
            this.rebufoTimer = Math.max(0, this.rebufoTimer - delta * 1.4);
          }
        } else {
          this.rebufoTimer = 0;
        }

        window.CK.Track.actualizarStreaming(jugador.progresoT);
        window.CK.Track.actualizar(delta);

        var velNorm = Math.abs(jugador.velocidad) / window.CK.CONFIG.FISICAS.VELOCIDAD_MAX;
        var boostActivo = (jugador.turboTimer > 0 || jugador.alasTimer > 0 || jugador.carroFuegoTimer > 0 || jugador.pilotoAutoTimer > 0);
        var vientoExtra = Math.max(jugador.rectaOverdrive || 0, Math.min(1, (this.rebufoTimer || 0) / 1.05));
        window.CK.Audio.actualizarMotor(velNorm, boostActivo, vientoExtra);

        // Ciclo evolutivo del cielo: 0.0 (Día al iniciar) -> 0.5 (Atardecer) -> 1.0 (Noche estrellada al final)
        var maxVueltas = this.maxVueltasActual || window.CK.CONFIG.PISTA.VUELTAS || 3;
        var progresoCarrera = Math.max(0, Math.min(1, jugador.progresoTotal / maxVueltas));

        this.actualizarCamaraSeguimiento(Math.min(1, delta * 9.5), jugador, delta);
        this.actualizarFantasmaYGrabacion(delta, jugador);
        window.CK.Skybox.actualizar(delta, this.camera.position, progresoCarrera);

        var posRank = this.calcularPosicionJugador();

        // Detectar Esquive Perfecto (pasar a centímetros de un proyectil o trampa rival a alta velocidad sin recibir impacto)
        if (this.esquiveCooldown <= 0 && jugador.velocidad > 24 && jugador.aturdidoTimer <= 0 && jugador.vueloJetTimer <= 0 && window.CK.Items) {
          var logroEsquive = false;
          var poolsPel = [window.CK.Items.proyectilesPool, window.CK.Items.zarzasPool, window.CK.Items.nubesPool];
          for (var pp = 0; pp < poolsPel.length && !logroEsquive; pp++) {
            var listaPel = poolsPel[pp] || [];
            for (var ip = 0; ip < listaPel.length; ip++) {
              var objPel = listaPel[ip];
              if (!objPel.activa || objPel.emisor === jugador) continue;
              var dxP = jugador.posicion.x - objPel.posicion.x;
              var dzP = jugador.posicion.z - objPel.posicion.z;
              var dSqP = dxP * dxP + dzP * dzP;
              if (dSqP > 13.5 && dSqP < 29.0) {
                logroEsquive = true;
                break;
              }
            }
          }
          if (logroEsquive) {
            this.esquiveCooldown = 3.2;
            jugador.monedasCarrera = (jugador.monedasCarrera || 0) + 3;
            jugador.activarTurbo(0.48, true);
            window.CK.Items.emitirChispas(jugador.posicion, 10, 0x38bdf8);
            if (window.CK.Audio && window.CK.Audio.sfxEsquive) window.CK.Audio.sfxEsquive();
            if (window.CK.Player && window.CK.Player.vibrar) window.CK.Player.vibrar(14);
            if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              window.CK.HUD.mostrarFeedbackRapido('⚡ ¡ESQUIVE PERFECTO! +3 🪙', 'estilo-anillo');
            }
          }
        }

        // Susurro panorámico de los hitos especiales durante la Vuelta 1 (Cristales del Alba, Finca del Amor y Sendero de la Estrella)
        if ((this.idPistaActual === 'cristales_alba' || this.idPistaActual === 'finca_sueno' || this.idPistaActual === 'sendero_estrella') && jugador.vuelta === 1 && window.CK.Track && window.CK.Track.totalChunks > 0) {
          var chkAct = Math.floor((jugador.progresoT || 0) * window.CK.Track.totalChunks) % window.CK.Track.totalChunks;
          if (chkAct > 0 && chkAct <= 9 && this.hitoAlbaVisto && !this.hitoAlbaVisto[chkAct]) {
            var nombresHitos = (this.idPistaActual === 'sendero_estrella')
              ? {
                2: '🏡 Tramo 1 · Puente del Edén: Familia, Amor y Crecer Juntos',
                5: '🎁 Tramo 2 · Nubes Navideñas y Bastones de Caramelo',
                9: '🌟 Tramo 3 · Espiral del Gran Árbol de la Estrella'
              }
              : ((this.idPistaActual === 'finca_sueno')
                ? {
                  1: '🏡 Nuestra Casa Soñada · Mi Especial Tesoro',
                  2: '🍉 La Casita de Paja de las Sandías',
                  3: '🌾 Molino de Viento y Casita Roja',
                  4: '🌻 Huerta Gigante de Sandías y Girasoles',
                  5: '🚜 Granero Rojo, Silo y Huerto Frutal',
                  6: '❤️ First Year, Amadísimo · Te Amo · SER'
                }
                : {
                  1: '🚪 Puerta Dimensional del Alba',
                  2: '✝️ La Cruz del Valle y Picos Gemelos',
                  3: '🌳 Casa del Árbol Antiguo',
                  4: '🏰 La Ciudadela del Risco',
                  5: '⛵ El Galeón Volador del Alba',
                  6: '🪧 Cruce: Buris Lao · Norewes · Bismen'
                });
            if (nombresHitos[chkAct]) {
              this.hitoAlbaVisto[chkAct] = true;
              if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
                window.CK.HUD.mostrarFeedbackRapido(nombresHitos[chkAct], 'estilo-anillo');
              }
            }
          }
        }

        // Tiempos parciales por sector (S1 en t=0.33, S2 en t=0.66) comparados contra tu mejor parcial
        if (jugador.vuelta >= 1 && this.mejoresSectores) {
          var tSec = jugador.progresoT || 0;
          var sIdx = -1;
          if (this.sectorActual === 0 && tSec >= 0.33 && tSec < 0.62) {
            this.sectorActual = 1;
            sIdx = 0;
          } else if (this.sectorActual === 1 && tSec >= 0.66 && tSec < 0.94) {
            this.sectorActual = 2;
            sIdx = 1;
          }
          if (sIdx !== -1) {
            var parcialActual = this.tiempoCarrera - (this.inicioVueltaTiempo || 0);
            var mejorParcial = this.mejoresSectores[sIdx];
            if (isFinite(mejorParcial) && mejorParcial < 900) {
              var difSec = parcialActual - mejorParcial;
              if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
                var etiqS = '⏱️ S' + (sIdx + 1) + ' ';
                if (difSec <= -0.05) {
                  window.CK.HUD.mostrarFeedbackRapido(etiqS + difSec.toFixed(1) + 's ⚡', 'estilo-anillo');
                } else if (difSec >= 0.05) {
                  window.CK.HUD.mostrarFeedbackRapido(etiqS + '+' + difSec.toFixed(1) + 's', 'estilo-sector-lento');
                }
              }
            }
            if (parcialActual > 3 && parcialActual < mejorParcial) {
              this.mejoresSectores[sIdx] = parcialActual;
            }
          }
        }

        // Susurros de la historia, Mejor Vuelta y Música acelerada en Última Vuelta
        if (jugador.vuelta !== this.ultimaVueltaJugador) {
          var vueltaAnterior = this.ultimaVueltaJugador;
          this.ultimaVueltaJugador = jugador.vuelta;
          this.sectorActual = 0;

          // Pausa automática de Cambio de Piloto cada 2 vueltas en Copa Navidad en Familia
          if (this.esPartidaCopaNavidad && window.CK.CopaNavidad && window.CK.CopaNavidad.verificarCambioPiloto) {
            if (window.CK.CopaNavidad.verificarCambioPiloto(jugador.vuelta, this.tiempoCarrera, posRank)) {
              this.estado = 'RELEVO_NAVIDAD';
              window.CK.Audio.detenerMotor();
              if (window.CK.Player && window.CK.Player.resetearInput) {
                window.CK.Player.resetearInput();
              }
              this.renderer.render(this.scene, this.camera);
              return;
            }
          }

          if (jugador.vuelta > vueltaAnterior && vueltaAnterior >= 1 && this.tiempoCarrera > 5) {
            var durVuelta = this.tiempoCarrera - (this.inicioVueltaTiempo || 0);
            this.inicioVueltaTiempo = this.tiempoCarrera;
            var esNuevaMejorVuelta = (durVuelta > 3 && durVuelta < (this.mejorVueltaSeg || Infinity));
            if (esNuevaMejorVuelta) {
              this.mejorVueltaSeg = durVuelta;
            }
            // Guardar Fantasma 3D local si esta vuelta supera el mejor registro en esta pista
            var guardoFantasmaNuevo = false;
            if (window.CK.Storage && window.CK.Storage.guardarFantasma && this.grabacionVueltaActual && this.grabacionVueltaActual.length >= 15) {
              var nomPilF = jugador.nombreDisplay || (jugador.personaje && jugador.personaje.nombre) || 'Corredor';
              guardoFantasmaNuevo = window.CK.Storage.guardarFantasma(this.idPistaActual, durVuelta, nomPilF, this.grabacionVueltaActual);
              if (guardoFantasmaNuevo) {
                var mostrarFan = !(window.CK.Storage.perfil && window.CK.Storage.perfil.mostrarFantasma === false);
                if (mostrarFan) {
                  this.fantasmaDatos = { tiempo: durVuelta, piloto: nomPilF, muestras: this.grabacionVueltaActual.slice() };
                  if (!this.fantasmaMesh) this.crearFantasmaMesh();
                }
              }
            }
            this.grabacionVueltaActual = [];
            this.fantasmaSampleAccum = 0;
            var fueVueltaLimpia = !jugador.chocoEnVuelta;
            jugador.chocoEnVuelta = false;
            if (fueVueltaLimpia && jugador.vuelta <= maxVueltas) {
              jugador.monedasCarrera = (jugador.monedasCarrera || 0) + 15;
              jugador.activarTurbo(1.1);
            }
            if (jugador.vuelta === maxVueltas && maxVueltas > 1) {
              if (window.CK.Audio) {
                if (window.CK.Audio.setRitmoFinal) window.CK.Audio.setRitmoFinal(true);
                if (window.CK.Audio.sfxUltimaVuelta) window.CK.Audio.sfxUltimaVuelta();
              }
            } else if (fueVueltaLimpia && jugador.vuelta <= maxVueltas && window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              window.CK.HUD.mostrarFeedbackRapido('✨ ¡VUELTA LIMPIA! +15 🪙', 'estilo-turbo');
            } else if (esNuevaMejorVuelta && vueltaAnterior >= 2 && window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              var mV = Math.floor(durVuelta / 60);
              var sV = (durVuelta - mV * 60).toFixed(1);
              var txtBestLap = (mV > 0 ? (mV + ':' + (durVuelta - mV * 60 < 10 ? '0' : '')) : '') + sV + 's';
              window.CK.HUD.mostrarFeedbackRapido((guardoFantasmaNuevo ? '👻 ¡FANTASMA NUEVO! ' : '⏱️ ¡MEJOR VUELTA! ') + txtBestLap, 'estilo-anillo');
            } else if (guardoFantasmaNuevo && jugador.vuelta <= maxVueltas && window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              window.CK.HUD.mostrarFeedbackRapido('👻 ¡Fantasma de vuelta guardado!', 'estilo-anillo');
            }
          }

          if (window.CK.Story && window.CK.Story.onCambioVuelta) {
            window.CK.Story.onCambioVuelta(jugador.vuelta, maxVueltas, posRank);
          }
        }

        // Susurro de aliento al tomar el primer puesto
        if (posRank === 1 && this.ultimoPuestoJugador > 1) {
          if (window.CK.Story && window.CK.Story.onTomaPrimerPuesto) {
            window.CK.Story.onTomaPrimerPuesto();
          }
        }

        // ¡¡REBASES DE FE!! (Adelantamiento con identidad del rival, racha, rebase rasante, onda 3D y audio Doppler)
        if (this.tiempoCarrera > 2.2 && posRank < this.ultimoPuestoJugador && this.rebaseCooldown <= 0) {
          var puestosGanados = Math.max(1, this.ultimoPuestoJugador - posRank);
          this.rebaseCooldown = 0.85;
          if (this.tiempoCarrera - (this.ultimoRebaseTiempo || -99) <= 5.5) {
            this.rachaRebases = (this.rachaRebases || 0) + puestosGanados;
          } else {
            this.rachaRebases = puestosGanados;
          }
          this.ultimoRebaseTiempo = this.tiempoCarrera;

          // Identificar al rival recién rebasado más cercano detrás del jugador
          var longPistaReb = (window.CK.Track && window.CK.Track.longitudTotal) ? window.CK.Track.longitudTotal : 1650;
          var rivalRebasado = null;
          var menorDifReb = Infinity;
          for (var rr = 0; rr < this.todosCompetidores.length; rr++) {
            var candReb = this.todosCompetidores[rr];
            if (candReb === jugador) continue;
            var difReb = jugador.progresoTotal - candReb.progresoTotal;
            if (difReb >= -0.002 && difReb < menorDifReb) {
              menorDifReb = difReb;
              rivalRebasado = candReb;
            }
          }
          var nomRebasado = rivalRebasado
            ? (rivalRebasado.nombreDisplay || (rivalRebasado.personaje && rivalRebasado.personaje.nombre) || 'Rival').split(' ')[0].toUpperCase()
            : '';
          var distLatReb = rivalRebasado
            ? Math.abs((rivalRebasado.distanciaLateral || 0) - (jugador.distanciaLateral || 0))
            : 99;
          var fueRasante = !!(rivalRebasado && distLatReb < 5.5 && (menorDifReb * longPistaReb) < 18);
          var esLiderato = (posRank === 1 && this.ultimoPuestoJugador > 1);

          var durTurboRebase = fueRasante ? 1.55 : 1.3;
          var bonusMonedasRebase = 5 + (esLiderato ? 3 : 0) + (fueRasante ? 2 : 0) + Math.min(4, (this.rachaRebases - 1) * 2);
          // Rey David: Don "Victoria del Pastor" potencia los rebases de fe
          if (jugador.personaje && jugador.personaje.donEspiritual && jugador.personaje.donEspiritual.efecto === 'REBASE_PODEROSO') {
            durTurboRebase = Math.max(durTurboRebase, 2.5);
            bonusMonedasRebase += 5;
          }
          jugador.activarTurbo(durTurboRebase);
          jugador.monedasCarrera += bonusMonedasRebase;

          if (window.CK.Audio) {
            if (window.CK.Audio.sfxRebase) {
              window.CK.Audio.sfxRebase(esLiderato, this.rachaRebases, fueRasante);
            } else {
              window.CK.Audio.sfxTurbo();
            }
          }
          if (window.CK.Items) {
            window.CK.Items.emitirChispas(jugador.posicion, fueRasante ? 18 : 14, esLiderato ? 0xfde047 : 0x38bdf8);
            if (window.CK.Items.lanzarOndaImpacto) {
              window.CK.Items.lanzarOndaImpacto(jugador.posicion, esLiderato ? 0xfde047 : 0x38bdf8, fueRasante ? 6.2 : 5.0, 0.25);
            }
          }
          // Ligero vaivén visual por corriente de aire sobre el rival rebasado de cerca
          if (fueRasante && rivalRebasado && rivalRebasado.modelo && rivalRebasado.modelo.inclinacionGroup) {
            var signoAire = ((rivalRebasado.distanciaLateral || 0) >= (jugador.distanciaLateral || 0)) ? 1 : -1;
            rivalRebasado.modelo.inclinacionGroup.rotation.z += signoAire * 0.22;
          }

          this.sacudirCamara(esLiderato ? 0.24 : (fueRasante ? 0.21 : 0.17), 0.16);
          if (window.CK.Player && window.CK.Player.vibrar) {
            window.CK.Player.vibrar(esLiderato ? [24, 18, 34] : 22);
          }
          this.rebasesRealizadosTotal = (this.rebasesRealizadosTotal || 0) + puestosGanados;
          if (window.CK.HUD && window.CK.HUD.mostrarRebaseDeFe) {
            window.CK.HUD.mostrarRebaseDeFe({
              nombre: nomRebasado,
              esLiderato: esLiderato,
              racha: this.rachaRebases,
              fueRasante: fueRasante,
              monedas: bonusMonedasRebase
            });
          }
        }
        this.ultimoPuestoJugador = posRank;

        var tramoInfo = (window.CK.Track && window.CK.Track.analizarProximoTramo)
          ? window.CK.Track.analizarProximoTramo(jugador.progresoT, this._tramoInfoScratch, jugador.velocidad, jugador.distanciaLateral)
          : null;
        var peligroInfo = (window.CK.Items && window.CK.Items.detectarPeligroAdelante)
          ? window.CK.Items.detectarPeligroAdelante(jugador)
          : null;

        // Calcular distancia real en metros al rival clave + alerta lateral rueda a rueda (sin asignaciones)
        var gapObj = this._dueloGapScratch;
        gapObj.tipo = '';
        gapObj.metros = 0;
        gapObj.nombre = '';
        var flancoObj = this._flancoScratch;
        flancoObj.izq = '';
        flancoObj.der = '';
        flancoObj.cercaIzq = false;
        flancoObj.cercaDer = false;
        var menorLatIzq = 10.5;
        var menorLatDer = 10.5;
        var longPistaGap = (window.CK.Track && window.CK.Track.longitudTotal) ? window.CK.Track.longitudTotal : 1650;
        var rivalClave = null;
        var menorDifProg = Infinity;
        for (var gi = 0; gi < this.todosCompetidores.length; gi++) {
          var gc = this.todosCompetidores[gi];
          if (gc === jugador) continue;
          var difP = gc.progresoTotal - jugador.progresoTotal;
          if (posRank === 1) {
            if (difP < 0 && -difP < menorDifProg) {
              menorDifProg = -difP;
              rivalClave = gc;
            }
          } else {
            if (difP > 0 && difP < menorDifProg) {
              menorDifProg = difP;
              rivalClave = gc;
            }
          }
          // Detección rueda a rueda (emparejado a izquierda o derecha en +/- 11.5m)
          var distLongM = Math.abs(difP) * longPistaGap;
          if (distLongM <= 11.5 && gc.vueloJetTimer <= 0 && jugador.vueloJetTimer <= 0) {
            var diffLatG = (gc.distanciaLateral || 0) - (jugador.distanciaLateral || 0);
            var absLatG = Math.abs(diffLatG);
            var nomFl = (gc.nombreDisplay || (gc.personaje && gc.personaje.nombre) || 'Rival').split(' ')[0].toUpperCase();
            if (diffLatG < 0 && absLatG < menorLatIzq) {
              menorLatIzq = absLatG;
              flancoObj.izq = nomFl;
              flancoObj.cercaIzq = (absLatG <= 4.6);
            } else if (diffLatG >= 0 && absLatG < menorLatDer) {
              menorLatDer = absLatG;
              flancoObj.der = nomFl;
              flancoObj.cercaDer = (absLatG <= 4.6);
            }
          }
        }
        if (rivalClave && isFinite(menorDifProg)) {
          var metrosGap = Math.max(1, Math.round(menorDifProg * longPistaGap));
          gapObj.metros = metrosGap;
          gapObj.nombre = (rivalClave.nombreDisplay || (rivalClave.personaje && rivalClave.personaje.nombre) || 'Rival').split(' ')[0];
          if (posRank === 1) {
            gapObj.tipo = (metrosGap <= 15) ? 'PELIGRO' : 'VENTAJA';
          } else {
            gapObj.tipo = (metrosGap <= 20) ? 'CERCA' : 'ADELANTE';
          }
          // Suspenso de Foto-Finish en la recta final de la última vuelta
          if (!this.dueloFinalAvisado && jugador.vuelta === maxVueltas && (jugador.progresoT || 0) > 0.72 && posRank <= 2 && metrosGap <= 15) {
            this.dueloFinalAvisado = true;
            if (window.CK.Player && window.CK.Player.vibrar) window.CK.Player.vibrar([16, 12, 22]);
            if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              window.CK.HUD.mostrarFeedbackRapido('🔥 ¡RECTA FINAL · DUELO CERRADO!', 'estilo-turbo');
            }
          }
        }

        var kmh = Math.abs(jugador.velocidad) * 3.2;
        window.CK.HUD.actualizarHUDCarrera(
          posRank,
          this.todosCompetidores.length,
          Math.max(1, jugador.vuelta),
          maxVueltas,
          jugador.monedasCarrera,
          this.tiempoCarrera,
          jugador.itemActual,
          kmh,
          this.todosCompetidores,
          jugador.enArcen,
          jugador,
          {
            modoMeta: this.modoCarreraActual,
            modoTranquilo: !!this.modoTranquiloActual,
            metaMonedas: this.metaMonedasActual,
            metaPoderes: this.metaPoderesActual,
            metaPos: this.metaPosActual,
            tramoInfo: tramoInfo,
            peligroInfo: peligroInfo,
            progresoCarrera: progresoCarrera,
            dueloGap: gapObj,
            flanco: flancoObj,
            gpTexto: (this.granPremio && this.granPremio.activo)
              ? ('👑 GP ' + (this.granPremio.indice + 1) + '/' + this.granPremio.pistas.length + ' · ' + ((this.granPremio.tablaPuntos.__JUGADOR__ && this.granPremio.tablaPuntos.__JUGADOR__.puntos) || 0) + ' pts')
              : '',
            fantasmaPos: (this.fantasmaMesh && this.fantasmaMesh.visible) ? this.fantasmaMesh.position : null,
            reliquiaPos: (window.CK.Items && window.CK.Items.reliquiaPista && !window.CK.Items.reliquiaPista.capturada) ? window.CK.Items.reliquiaPista.posicion : null,
            rebufoPct: (this.rebufoTimer > 0.12) ? Math.min(99, Math.round((this.rebufoTimer / 1.05) * 100)) : 0
          }
        );

        var tiempoLim = Math.max(window.CK.CONFIG.PISTA.TIEMPO_LIMITE_SEG || 300, maxVueltas * 120);
        var metaMonedasDirecta = (this.modoCarreraActual === 'MONEDAS' && jugador.monedasCarrera >= (this.metaMonedasActual || 20));
        var completoVueltas = (jugador.vuelta > maxVueltas);
        if (metaMonedasDirecta || completoVueltas || this.tiempoCarrera >= tiempoLim) {
          this.terminoPorVueltas = completoVueltas && !metaMonedasDirecta;
          this.iniciarCelebracionTriunfal();
        }
      }

      this.renderer.render(this.scene, this.camera);
    }
  };

  window.CK.Game = Game;

  window.addEventListener('DOMContentLoaded', function () {
    window.CK.Game.inicializar();
  });
})();
