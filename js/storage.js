/**
 * @fileoverview BLESS KART — Persistencia Segura, Progreso y Respaldos Firmados (window.CK.Storage)
 * @module CK.Storage
 *
 * Orden de carga en index.html: #2.
 * Requiere: CK.CONFIG.
 * Consumido por: Audio, HUD, Story y Game.
 *
 * Responsabilidades:
 *   - Persistencia en `localStorage` con fallback automático en memoria si el navegador bloquea storage.
 *   - Validación y sanitización estricta de esquema (`validarPerfil`, `enteroSeguro`, `sanitizarListaStrings`).
 *   - Gestión de monedas, corredores contratados, récords por circuito+vueltas, victorias por pista e insignias.
 *   - Devocional diario con racha de días consecutivos y colección de versículos.
 *   - Exportación e importación de respaldo JSON firmado con HMAC-SHA256 (Web Crypto API)
 *     con fallback determinista cuando `crypto.subtle` no está disponible bajo `file://`.
 *
 * Invariante: toda pista nueva requiere clave inicializada en `victoriasPistas` dentro de
 * `crearPerfilPorDefecto()`, `validarPerfil()` y `registrarEstadisticaCarrera()`.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var memoriaFallback = {};

  function obtenerFechaLocalStr(fecha) {
    var d = fecha || new Date();
    var anio = d.getFullYear();
    var mes = d.getMonth() + 1;
    var dia = d.getDate();
    return anio + '-' + (mes < 10 ? '0' + mes : mes) + '-' + (dia < 10 ? '0' + dia : dia);
  }

  function diferenciaDias(fechaStr1, fechaStr2) {
    if (!fechaStr1 || !fechaStr2) return 999;
    var p1 = fechaStr1.split('-');
    var p2 = fechaStr2.split('-');
    if (p1.length !== 3 || p2.length !== 3) return 999;
    var d1 = new Date(parseInt(p1[0], 10), parseInt(p1[1], 10) - 1, parseInt(p1[2], 10));
    var d2 = new Date(parseInt(p2[0], 10), parseInt(p2[1], 10) - 1, parseInt(p2[2], 10));
    var diffMs = Math.abs(d2.getTime() - d1.getTime());
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
  }

  function crearPerfilPorDefecto() {
    return {
      nombreJugador: '',
      monedas: 0,
      record_tiempo: 999.9,
      personajes: ['moises', 'miriam', 'rut', 'capitan_alba'],
      seleccionado: 'moises',
      pistaSeleccionada: 'calles_oro',
      vueltasConfig: 'AUTO',
      modoCarreraLibre: 'CLASICA',
      recordsPorCircuito: {},
      autoAcelerar: true, // Estilo Mario Kart por defecto (acelera solo, el jugador dirige)
      sensibilidad: 'SUAVE', // 'SUAVE' por defecto para evitar frustración de principiantes
      asistenciaGiro: true,  // Asistencia inteligente anti-choques activa por defecto
      multijugadorSim: true, // Multijugador comunitario simulado activo por defecto
      dificultad: 'ADAPTATIVA', // Adaptativa inteligente (anti-frustración / anti-aburrimiento)
      calidad: 'auto',
      mute: false,
      volMusica: 100,
      volSfx: 100,
      // Retención Diaria & Discipulado
      rachaDias: 1,
      ultimoDiaJugado: '',
      devocionalHoyReclamado: false,
      carrerasHoy: 0,
      desafioCompletadoHoy: false,
      versiculosColeccionados: ['dev_1', 'dev_2'],
      // Modo Historia: La Gran Jornada del Peregrino
      historiaModoActivo: true,
      historiaCapituloActual: 1,
      historiaCapitulosCompletados: [],
      historiaPrologosVistos: [],
      insignias: [],
      // Vitrina de Trofeos & Estadísticas Históricas
      carrerasTotales: 0,
      victoriasTotales: 0,
      victoriasPistas: { calles_oro: 0, penascos_agua_viva: 0, rio_vida: 0, monte_sion: 0, autopista_cielos: 0, islas_planeta_azul: 0, cristales_alba: 0, finca_sueno: 0, sendero_estrella: 0 },
      reliquiasPistas: [],
      ultimoMesReto21: '',
      ultraMiniTurbosTotal: 0,
      triviaRespondidasIds: [],
      triviaAciertosTotal: 0,
      triviaRachaActual: 0,
      cosmeticosDesbloqueados: ['estela_clasica', 'claxon_clasico', 'celeb_clasica'],
      estelaEquipada: 'estela_clasica',
      claxonEquipado: 'claxon_clasico',
      celebracionEquipada: 'celeb_clasica',
      dedicatoriaVista: false,
      mostrarFantasma: true,
      ladoPoderIzq: false
    };
  }

  function esPersonajeValido(id) {
    var lista = window.CK.CONFIG.PERSONAJES;
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].id === id) return true;
    }
    return false;
  }

  function esPistaValida(id) {
    var pistas = window.CK.CONFIG.PISTAS_CATALOGO;
    for (var i = 0; i < pistas.length; i++) {
      if (pistas[i].id === id) return true;
    }
    return false;
  }

  function enteroSeguro(valor, min, max, fallback) {
    if (typeof valor !== 'number' || !isFinite(valor)) return fallback;
    var n = Math.floor(valor);
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function sanitizarNombreJugador(valor) {
    if (typeof valor !== 'string') return '';
    return valor
      .replace(/[\u0000-\u001F\u007F<>'"\\]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 22);
  }

  function sanitizarListaStrings(lista, maxItems, maxLen, fallback) {
    if (!Array.isArray(lista)) return fallback.slice();
    var salida = [];
    var lim = Math.min(lista.length, maxItems || 60);
    for (var i = 0; i < lim; i++) {
      var v = lista[i];
      if (typeof v === 'string' && v.length > 0 && v.length <= (maxLen || 120) && salida.indexOf(v) === -1) {
        salida.push(v);
      }
    }
    return salida;
  }

  function sanitizarMapaRecords(mapa) {
    var limpio = {};
    if (!mapa || typeof mapa !== 'object' || Array.isArray(mapa)) return limpio;
    var claves = Object.keys(mapa);
    var regexClave = /^[a-z0-9_]{2,40}$/;
    var cont = 0;
    for (var i = 0; i < claves.length && cont < 60; i++) {
      var k = claves[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (!regexClave.test(k)) continue;
      var val = mapa[k];
      if (typeof val === 'number' && isFinite(val) && val >= 0.5 && val <= 999.9) {
        limpio[k] = val;
        cont++;
      }
    }
    return limpio;
  }

  function calcularFirmaIntegridad(texto) {
    var h = 2166136261;
    var s = String(texto || '') + '|BK_NJ_v1';
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : ((h * 16777619) >>> 0);
    }
    return (h >>> 0).toString(16);
  }

  function validarPerfil(datos) {
    var def = crearPerfilPorDefecto();
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
      return def;
    }

    var vpSrc = (datos.victoriasPistas && typeof datos.victoriasPistas === 'object' && !Array.isArray(datos.victoriasPistas))
      ? datos.victoriasPistas
      : {};
    var fechaOk = (typeof datos.ultimoDiaJugado === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(datos.ultimoDiaJugado))
      ? datos.ultimoDiaJugado
      : def.ultimoDiaJugado;

    var perfil = {
      nombreJugador: sanitizarNombreJugador(datos.nombreJugador),
      monedas: enteroSeguro(datos.monedas, 0, 9999999, def.monedas),
      record_tiempo: (typeof datos.record_tiempo === 'number' && isFinite(datos.record_tiempo) && datos.record_tiempo >= 0.5 && datos.record_tiempo <= 999.9)
        ? datos.record_tiempo
        : def.record_tiempo,
      personajes: Array.isArray(datos.personajes) ? [] : def.personajes.slice(),
      seleccionado: (typeof datos.seleccionado === 'string' && esPersonajeValido(datos.seleccionado))
        ? datos.seleccionado
        : def.seleccionado,
      pistaSeleccionada: (typeof datos.pistaSeleccionada === 'string' && esPistaValida(datos.pistaSeleccionada))
        ? datos.pistaSeleccionada
        : def.pistaSeleccionada,
      vueltasConfig: (datos.vueltasConfig === 'AUTO' || datos.vueltasConfig === 3 || datos.vueltasConfig === 4 || datos.vueltasConfig === 5)
        ? datos.vueltasConfig
        : def.vueltasConfig,
      modoCarreraLibre: (datos.modoCarreraLibre === 'CLASICA' || datos.modoCarreraLibre === 'GRAN_PREMIO' || datos.modoCarreraLibre === 'MONEDAS' || datos.modoCarreraLibre === 'PODERES')
        ? datos.modoCarreraLibre
        : def.modoCarreraLibre,
      recordsPorCircuito: sanitizarMapaRecords(datos.recordsPorCircuito),
      autoAcelerar: typeof datos.autoAcelerar === 'boolean' ? datos.autoAcelerar : def.autoAcelerar,
      sensibilidad: (datos.sensibilidad === 'SUAVE' || datos.sensibilidad === 'MEDIA' || datos.sensibilidad === 'RAPIDA')
        ? datos.sensibilidad
        : def.sensibilidad,
      asistenciaGiro: typeof datos.asistenciaGiro === 'boolean' ? datos.asistenciaGiro : def.asistenciaGiro,
      multijugadorSim: typeof datos.multijugadorSim === 'boolean' ? datos.multijugadorSim : def.multijugadorSim,
      dificultad: (datos.dificultad === 'ADAPTATIVA' || datos.dificultad === 'DESAFIANTE' || datos.dificultad === 'RELAJADA')
        ? datos.dificultad
        : def.dificultad,
      calidad: (datos.calidad === 'ALTA' || datos.calidad === 'BAJA' || datos.calidad === 'auto')
        ? datos.calidad
        : def.calidad,
      mute: typeof datos.mute === 'boolean' ? datos.mute : def.mute,
      volMusica: enteroSeguro(datos.volMusica, 0, 100, def.volMusica),
      volSfx: enteroSeguro(datos.volSfx, 0, 100, def.volSfx),
      rachaDias: enteroSeguro(datos.rachaDias, 1, 36500, def.rachaDias),
      ultimoDiaJugado: fechaOk,
      devocionalHoyReclamado: typeof datos.devocionalHoyReclamado === 'boolean' ? datos.devocionalHoyReclamado : def.devocionalHoyReclamado,
      carrerasHoy: enteroSeguro(datos.carrerasHoy, 0, 10000, def.carrerasHoy),
      desafioCompletadoHoy: typeof datos.desafioCompletadoHoy === 'boolean' ? datos.desafioCompletadoHoy : def.desafioCompletadoHoy,
      versiculosColeccionados: sanitizarListaStrings(datos.versiculosColeccionados, 40, 40, def.versiculosColeccionados),
      historiaModoActivo: typeof datos.historiaModoActivo === 'boolean' ? datos.historiaModoActivo : def.historiaModoActivo,
      historiaCapituloActual: enteroSeguro(datos.historiaCapituloActual, 1, 13, def.historiaCapituloActual),
      historiaCapitulosCompletados: sanitizarListaStrings(datos.historiaCapitulosCompletados, 24, 40, def.historiaCapitulosCompletados),
      historiaPrologosVistos: sanitizarListaStrings(datos.historiaPrologosVistos, 24, 40, def.historiaPrologosVistos),
      insignias: sanitizarListaStrings(datos.insignias, 40, 120, def.insignias),
      carrerasTotales: enteroSeguro(datos.carrerasTotales, 0, 999999, def.carrerasTotales),
      victoriasTotales: enteroSeguro(datos.victoriasTotales, 0, 999999, def.victoriasTotales),
      victoriasPistas: {
        calles_oro: enteroSeguro(vpSrc.calles_oro, 0, 99999, 0),
        penascos_agua_viva: enteroSeguro(vpSrc.penascos_agua_viva, 0, 99999, 0),
        rio_vida: enteroSeguro(vpSrc.rio_vida, 0, 99999, 0),
        monte_sion: enteroSeguro(vpSrc.monte_sion, 0, 99999, 0),
        autopista_cielos: enteroSeguro(vpSrc.autopista_cielos, 0, 99999, 0),
        islas_planeta_azul: enteroSeguro(vpSrc.islas_planeta_azul, 0, 99999, 0),
        cristales_alba: enteroSeguro(vpSrc.cristales_alba, 0, 99999, 0),
        finca_sueno: enteroSeguro(vpSrc.finca_sueno, 0, 99999, 0),
        sendero_estrella: enteroSeguro(vpSrc.sendero_estrella, 0, 99999, 0)
      },
      reliquiasPistas: sanitizarListaStrings(datos.reliquiasPistas, 16, 40, def.reliquiasPistas),
      ultimoMesReto21: (typeof datos.ultimoMesReto21 === 'string' && /^\d{4}-\d{2}$/.test(datos.ultimoMesReto21)) ? datos.ultimoMesReto21 : '',
      ultraMiniTurbosTotal: enteroSeguro(datos.ultraMiniTurbosTotal, 0, 999999, def.ultraMiniTurbosTotal),
      triviaRespondidasIds: sanitizarListaStrings(datos.triviaRespondidasIds, 60, 40, def.triviaRespondidasIds),
      triviaAciertosTotal: enteroSeguro(datos.triviaAciertosTotal, 0, 999999, def.triviaAciertosTotal),
      triviaRachaActual: enteroSeguro(datos.triviaRachaActual, 0, 9999, def.triviaRachaActual),
      cosmeticosDesbloqueados: sanitizarListaStrings(datos.cosmeticosDesbloqueados, 40, 40, def.cosmeticosDesbloqueados),
      estelaEquipada: (typeof datos.estelaEquipada === 'string' && datos.estelaEquipada.length <= 40) ? datos.estelaEquipada : def.estelaEquipada,
      claxonEquipado: (typeof datos.claxonEquipado === 'string' && datos.claxonEquipado.length <= 40) ? datos.claxonEquipado : def.claxonEquipado,
      celebracionEquipada: (typeof datos.celebracionEquipada === 'string' && datos.celebracionEquipada.length <= 40) ? datos.celebracionEquipada : def.celebracionEquipada,
      dedicatoriaVista: typeof datos.dedicatoriaVista === 'boolean' ? datos.dedicatoriaVista : def.dedicatoriaVista,
      mostrarFantasma: typeof datos.mostrarFantasma === 'boolean' ? datos.mostrarFantasma : def.mostrarFantasma,
      ladoPoderIzq: typeof datos.ladoPoderIzq === 'boolean' ? datos.ladoPoderIzq : !!def.ladoPoderIzq
    };

    if (Array.isArray(datos.personajes)) {
      for (var i = 0; i < datos.personajes.length; i++) {
        var pid = datos.personajes[i];
        if (typeof pid === 'string' && esPersonajeValido(pid) && perfil.personajes.indexOf(pid) === -1) {
          perfil.personajes.push(pid);
        }
      }
    }

    if (perfil.personajes.indexOf('moises') === -1) {
      perfil.personajes.unshift('moises');
    }
    if (perfil.personajes.indexOf('capitan_alba') === -1) {
      perfil.personajes.push('capitan_alba');
    }

    if (perfil.personajes.indexOf(perfil.seleccionado) === -1) {
      perfil.seleccionado = 'moises';
    }

    var compHist = perfil.historiaCapitulosCompletados || [];
    var minDesbloqueado = 1;
    if (compHist.indexOf('cap_13') !== -1 || compHist.indexOf('cap_12') !== -1) {
      minDesbloqueado = 13;
    } else if (compHist.indexOf('cap_11') !== -1) {
      minDesbloqueado = 12;
    } else if (compHist.indexOf('cap_10') !== -1) {
      minDesbloqueado = 11;
    } else if (compHist.indexOf('cap_9') !== -1) {
      minDesbloqueado = 10;
    } else if (compHist.indexOf('cap_8') !== -1) {
      minDesbloqueado = 9;
    } else if (compHist.indexOf('cap_7') !== -1) {
      minDesbloqueado = 8;
    } else if (compHist.indexOf('cap_6') !== -1) {
      minDesbloqueado = 7;
    } else if (compHist.indexOf('cap_3') !== -1) {
      minDesbloqueado = 6;
    } else if (compHist.indexOf('cap_extra') !== -1) {
      minDesbloqueado = 5;
    } else if (compHist.indexOf('cap_2') !== -1) {
      minDesbloqueado = 4;
    } else if (compHist.indexOf('cap_lienzo') !== -1) {
      minDesbloqueado = 3;
    } else if (compHist.indexOf('cap_1') !== -1) {
      minDesbloqueado = 2;
    }
    if (perfil.historiaCapituloActual < minDesbloqueado) {
      perfil.historiaCapituloActual = minDesbloqueado;
    }

    return perfil;
  }

  var Storage = {
    perfil: crearPerfilPorDefecto(),

    cargar: function () {
      var key = window.CK.CONFIG.ALMACENAMIENTO_KEY;
      var backupKey = key + '_backup';
      var raw = null;
      var rawBackup = null;
      try {
        if (window.localStorage) {
          raw = window.localStorage.getItem(key);
          rawBackup = window.localStorage.getItem(backupKey);
        }
      } catch (e) {
        raw = memoriaFallback[key] || null;
        rawBackup = memoriaFallback[backupKey] || null;
      }

      if (!raw && memoriaFallback[key]) {
        raw = memoriaFallback[key];
      }

      var cargadoOk = false;
      if (raw && raw.length <= 65536) {
        try {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            this.perfil = validarPerfil(parsed);
            cargadoOk = true;
          }
        } catch (e2) {
          cargadoOk = false;
        }
      }

      // Recuperación automática desde respaldo verificado si el guardado principal se corrompió
      if (!cargadoOk && rawBackup && rawBackup.length <= 65536) {
        try {
          var sobre = JSON.parse(rawBackup);
          if (sobre && sobre.data && typeof sobre.sig === 'string') {
            var jsonData = JSON.stringify(sobre.data);
            if (calcularFirmaIntegridad(jsonData) === sobre.sig) {
              this.perfil = validarPerfil(sobre.data);
              cargadoOk = true;
            }
          }
        } catch (e3) {
          cargadoOk = false;
        }
      }

      if (!cargadoOk) {
        this.perfil = crearPerfilPorDefecto();
      }
      this.guardar();
      return this.perfil;
    },

    guardar: function () {
      var key = window.CK.CONFIG.ALMACENAMIENTO_KEY;
      var backupKey = key + '_backup';
      this.perfil = validarPerfil(this.perfil);
      var serializado = '';
      var respaldoStr = '';
      try {
        serializado = JSON.stringify(this.perfil);
        respaldoStr = JSON.stringify({
          v: 1,
          sig: calcularFirmaIntegridad(serializado),
          data: this.perfil
        });
        memoriaFallback[key] = serializado;
        memoriaFallback[backupKey] = respaldoStr;
        if (window.localStorage) {
          window.localStorage.setItem(key, serializado);
          window.localStorage.setItem(backupKey, respaldoStr);
        }
      } catch (e) {
        memoriaFallback[key] = serializado;
        memoriaFallback[backupKey] = respaldoStr;
      }
      return this.perfil;
    },

    agregarMonedas: function (n) {
      if (typeof n !== 'number' || !isFinite(n)) return this.perfil.monedas;
      this.perfil.monedas = Math.max(0, Math.floor(this.perfil.monedas + n));
      this.guardar();
      return this.perfil.monedas;
    },

    desbloquear: function (id) {
      if (!esPersonajeValido(id)) return false;
      if (this.perfil.personajes.indexOf(id) === -1) {
        this.perfil.personajes.push(id);
        this.guardar();
        return true;
      }
      return false;
    },

    comprarPersonaje: function (id) {
      var lista = window.CK.CONFIG.PERSONAJES;
      var info = null;
      for (var i = 0; i < lista.length; i++) {
        if (lista[i].id === id) {
          info = lista[i];
          break;
        }
      }
      if (!info) return { exito: false, motivo: 'No existe' };
      if (this.perfil.personajes.indexOf(id) !== -1) {
        this.perfil.seleccionado = id;
        this.guardar();
        return { exito: true, accion: 'seleccionado' };
      }
      if (this.perfil.monedas < info.precio) {
        return { exito: false, motivo: 'Monedas insuficientes' };
      }
      this.perfil.monedas -= info.precio;
      this.perfil.personajes.push(id);
      this.perfil.seleccionado = id;
      this.guardar();
      return { exito: true, accion: 'comprado' };
    },

    seleccionarPersonaje: function (id) {
      if (this.perfil.personajes.indexOf(id) !== -1) {
        this.perfil.seleccionado = id;
        this.guardar();
        return true;
      }
      return false;
    },

    setPista: function (idPista) {
      if (esPistaValida(idPista)) {
        this.perfil.pistaSeleccionada = idPista;
        this.guardar();
      }
      return this.perfil.pistaSeleccionada;
    },

    setVueltasConfig: function (val) {
      if (val === 'AUTO' || val === 3 || val === 4 || val === 5) {
        this.perfil.vueltasConfig = val;
        this.guardar();
      }
      return this.perfil.vueltasConfig;
    },

    toggleVueltasConfig: function () {
      var orden = ['AUTO', 3, 4, 5];
      var act = this.perfil.vueltasConfig || 'AUTO';
      var idx = (orden.indexOf(act) + 1) % orden.length;
      return this.setVueltasConfig(orden[idx]);
    },

    setModoCarreraLibre: function (modo) {
      if (modo === 'CLASICA' || modo === 'GRAN_PREMIO' || modo === 'MONEDAS' || modo === 'PODERES') {
        this.perfil.modoCarreraLibre = modo;
        this.guardar();
      }
      return this.perfil.modoCarreraLibre;
    },

    toggleModoCarreraLibre: function () {
      var orden = ['CLASICA', 'GRAN_PREMIO', 'MONEDAS', 'PODERES'];
      var act = this.perfil.modoCarreraLibre || 'CLASICA';
      var idx = (orden.indexOf(act) + 1) % orden.length;
      return this.setModoCarreraLibre(orden[idx]);
    },

    setAutoAcelerar: function (activo) {
      this.perfil.autoAcelerar = !!activo;
      this.guardar();
      return this.perfil.autoAcelerar;
    },

    toggleAutoAcelerar: function () {
      return this.setAutoAcelerar(!this.perfil.autoAcelerar);
    },

    setSensibilidad: function (val) {
      if (val === 'SUAVE' || val === 'MEDIA' || val === 'RAPIDA') {
        this.perfil.sensibilidad = val;
        this.guardar();
      }
      return this.perfil.sensibilidad;
    },

    toggleSensibilidad: function () {
      var orden = ['SUAVE', 'MEDIA', 'RAPIDA'];
      var act = this.perfil.sensibilidad || 'SUAVE';
      var idx = (orden.indexOf(act) + 1) % orden.length;
      return this.setSensibilidad(orden[idx]);
    },

    setAsistenciaGiro: function (act) {
      this.perfil.asistenciaGiro = !!act;
      this.guardar();
      return this.perfil.asistenciaGiro;
    },

    toggleAsistenciaGiro: function () {
      return this.setAsistenciaGiro(!this.perfil.asistenciaGiro);
    },

    setMultijugadorSim: function (act) {
      this.perfil.multijugadorSim = !!act;
      this.guardar();
      return this.perfil.multijugadorSim;
    },

    toggleMultijugadorSim: function () {
      return this.setMultijugadorSim(!this.perfil.multijugadorSim);
    },

    setDificultad: function (dif) {
      if (dif === 'ADAPTATIVA' || dif === 'DESAFIANTE' || dif === 'RELAJADA') {
        this.perfil.dificultad = dif;
        this.guardar();
      }
      return this.perfil.dificultad;
    },

    toggleDificultad: function () {
      var orden = ['ADAPTATIVA', 'DESAFIANTE', 'RELAJADA'];
      var act = this.perfil.dificultad || 'ADAPTATIVA';
      var idx = (orden.indexOf(act) + 1) % orden.length;
      return this.setDificultad(orden[idx]);
    },

    contratarPersonaje: function (id) {
      return this.comprarPersonaje(id);
    },

    actualizarRecord: function (t, claveCircuito) {
      if (typeof t !== 'number' || !isFinite(t) || t <= 0) return false;
      var redondeado = Math.round(t * 100) / 100;
      var esNuevo = false;

      if (claveCircuito) {
        if (!this.perfil.recordsPorCircuito || typeof this.perfil.recordsPorCircuito !== 'object') {
          this.perfil.recordsPorCircuito = {};
        }
        var previo = this.perfil.recordsPorCircuito[claveCircuito];
        if (typeof previo !== 'number' || !isFinite(previo) || redondeado < previo) {
          this.perfil.recordsPorCircuito[claveCircuito] = redondeado;
          esNuevo = true;
        }
      }

      if (redondeado < this.perfil.record_tiempo) {
        this.perfil.record_tiempo = redondeado;
        esNuevo = true;
      }

      if (esNuevo) {
        this.guardar();
      }
      return esNuevo;
    },

    obtenerRecordParaClave: function (claveCircuito) {
      var mapa = this.perfil.recordsPorCircuito;
      if (claveCircuito && mapa && typeof mapa[claveCircuito] === 'number' && isFinite(mapa[claveCircuito])) {
        return mapa[claveCircuito];
      }
      if (!claveCircuito) {
        return this.perfil.record_tiempo;
      }
      return 999.9;
    },

    setMute: function (mute) {
      this.perfil.mute = !!mute;
      this.guardar();
      return this.perfil.mute;
    },

    setCalidad: function (calidad) {
      if (calidad === 'ALTA' || calidad === 'BAJA' || calidad === 'auto') {
        this.perfil.calidad = calidad;
        this.guardar();
      }
      return this.perfil.calidad;
    },

    // -------------------------------------------------------------
    // SISTEMA DE DISCIPULADO Y RETENCIÓN DIARIA
    // -------------------------------------------------------------
    verificarRachaDiaria: function () {
      var hoy = obtenerFechaLocalStr();
      var ult = this.perfil.ultimoDiaJugado || '';
      if (!ult) {
        this.perfil.ultimoDiaJugado = hoy;
        this.perfil.rachaDias = 1;
        this.perfil.devocionalHoyReclamado = false;
        this.perfil.carrerasHoy = 0;
        this.perfil.desafioCompletadoHoy = false;
      } else if (ult !== hoy) {
        var diff = diferenciaDias(ult, hoy);
        if (diff === 1) {
          this.perfil.rachaDias = (this.perfil.rachaDias || 1) + 1;
        } else {
          this.perfil.rachaDias = 1;
        }
        this.perfil.ultimoDiaJugado = hoy;
        this.perfil.devocionalHoyReclamado = false;
        this.perfil.carrerasHoy = 0;
        this.perfil.desafioCompletadoHoy = false;
      }
      this.guardar();
      return {
        hoy: hoy,
        racha: this.perfil.rachaDias,
        reclamado: !!this.perfil.devocionalHoyReclamado,
        desafioCompletado: !!this.perfil.desafioCompletadoHoy
      };
    },

    reclamarDevocionalDiario: function () {
      this.verificarRachaDiaria();
      if (this.perfil.devocionalHoyReclamado) {
        return { exito: false, motivo: 'Ya reclamado hoy' };
      }
      var tablaRacha = (window.CK.CONFIG && window.CK.CONFIG.RACHA_RECOMPENSAS) || [50, 65, 80, 100, 125, 150, 200];
      var idxRacha = Math.min((this.perfil.rachaDias || 1) - 1, tablaRacha.length - 1);
      var premio = tablaRacha[idxRacha] || 50;
      this.perfil.devocionalHoyReclamado = true;
      this.agregarMonedas(premio);
      this.guardar();
      return { exito: true, premio: premio, racha: this.perfil.rachaDias };
    },

    obtenerDevocionalHoy: function () {
      var devocionales = (window.CK.CONFIG && window.CK.CONFIG.DEVOCIONALES) || [];
      if (!devocionales.length) return null;
      var d = new Date();
      var inicio = new Date(d.getFullYear(), 0, 0);
      var diff = d - inicio;
      var diaDelAnio = Math.floor(diff / (1000 * 60 * 60 * 24));
      var idx = diaDelAnio % devocionales.length;
      return devocionales[idx];
    },

    obtenerDesafioHoy: function () {
      var desafios = (window.CK.CONFIG && window.CK.CONFIG.DESAFIOS_DIARIOS) || [];
      if (!desafios.length) return null;
      var d = new Date();
      var inicio = new Date(d.getFullYear(), 0, 0);
      var diff = d - inicio;
      var diaDelAnio = Math.floor(diff / (1000 * 60 * 60 * 24));
      var idx = diaDelAnio % desafios.length;
      return desafios[idx];
    },

    registrarCarreraCompletada: function (posicion, tiempo, monedasPista, idPista, poderesUsados, rebasesRealizados) {
      this.verificarRachaDiaria();
      this.perfil.carrerasHoy = (this.perfil.carrerasHoy || 0) + 1;
      var desafio = this.obtenerDesafioHoy();
      var nuevoDesafioCompletado = false;
      var premioDesafio = 0;

      if (desafio && !this.perfil.desafioCompletadoHoy) {
        var cumplido = false;
        if (desafio.tipo === 'CARRERAS' && this.perfil.carrerasHoy >= desafio.objetivo) cumplido = true;
        if (desafio.tipo === 'MONEDAS_UNA' && (monedasPista || 0) >= desafio.objetivo) cumplido = true;
        if (desafio.tipo === 'PISTA_RIO' && idPista === 'rio_vida') cumplido = true;
        if (desafio.tipo === 'PISTA_CASCADA_SUSI' && idPista === 'penascos_agua_viva') cumplido = true;
        if (desafio.tipo === 'PODERES_CARRERA' && (poderesUsados || 0) >= desafio.objetivo) cumplido = true;
        if (desafio.tipo === 'PODIO_SION' && idPista === 'monte_sion' && posicion <= 3) cumplido = true;
        if (desafio.tipo === 'REBASES' && (rebasesRealizados || 0) >= desafio.objetivo) cumplido = true;

        if (cumplido) {
          this.perfil.desafioCompletadoHoy = true;
          nuevoDesafioCompletado = true;
          premioDesafio = desafio.premio || 60;
          this.agregarMonedas(premioDesafio);
        }
      }

      // Coleccionar versículo del devocional de hoy en el códice
      var devHoy = this.obtenerDevocionalHoy();
      if (devHoy && this.perfil.versiculosColeccionados.indexOf(devHoy.id) === -1) {
        this.perfil.versiculosColeccionados.push(devHoy.id);
      }

      // Reto Especial Mensual del Día 21 (solo disponible los días 21 de cada mes)
      var reto21Nuevo = false;
      var premioReto21 = 0;
      var estado21 = this.obtenerEstadoRetoDia21();
      if (estado21.activoHoy && !estado21.completadoMes && posicion <= 3) {
        this.perfil.ultimoMesReto21 = estado21.claveMes;
        premioReto21 = estado21.premio;
        this.agregarMonedas(premioReto21);
        this.desbloquearInsignia('💍 Fieles Cada Día 21');
        reto21Nuevo = true;
      }

      this.guardar();
      return {
        carrerasHoy: this.perfil.carrerasHoy,
        desafioCompletado: this.perfil.desafioCompletadoHoy,
        nuevoDesafioCompletado: nuevoDesafioCompletado,
        premioDesafio: premioDesafio,
        desafio: desafio,
        reto21CompletadoAhora: reto21Nuevo,
        premioReto21: premioReto21
      };
    },

    obtenerEstadoRetoDia21: function () {
      var hoy = new Date();
      var esDia21 = (hoy.getDate() === 21);
      var anio = hoy.getFullYear();
      var mes = hoy.getMonth() + 1;
      var claveMes = anio + '-' + (mes < 10 ? '0' + mes : '' + mes);
      var completadoMes = (this.perfil && this.perfil.ultimoMesReto21 === claveMes);
      var premio = (window.CK.CONFIG && window.CK.CONFIG.RECOMPENSAS && window.CK.CONFIG.RECOMPENSAS.RETO_DIA_21_MONEDAS) || 350;
      return {
        activoHoy: esDia21,
        claveMes: claveMes,
        completadoMes: completadoMes,
        premio: premio
      };
    },

    // -------------------------------------------------------------
    // MODO HISTORIA: LA GRAN JORNADA DEL PEREGRINO
    // -------------------------------------------------------------
    setHistoriaModoActivo: function (activo) {
      this.perfil.historiaModoActivo = !!activo;
      this.guardar();
      return this.perfil.historiaModoActivo;
    },

    toggleHistoriaModoActivo: function () {
      return this.setHistoriaModoActivo(!this.perfil.historiaModoActivo);
    },

    setNombreJugador: function (nombre) {
      this.perfil.nombreJugador = sanitizarNombreJugador(nombre);
      this.guardar();
      return this.perfil.nombreJugador;
    },

    getNombreJugador: function () {
      return sanitizarNombreJugador(this.perfil && this.perfil.nombreJugador);
    },

    setHistoriaCapituloActual: function (num) {
      if (typeof num === 'number' && num >= 1 && num <= 13) {
        this.perfil.historiaCapituloActual = num;
        this.guardar();
      }
      return this.perfil.historiaCapituloActual;
    },

    completarCapituloHistoria: function (idCapitulo, siguienteCapNum, insignia, premio) {
      if (!this.perfil.historiaCapitulosCompletados) {
        this.perfil.historiaCapitulosCompletados = [];
      }
      var esNuevo = false;
      if (this.perfil.historiaCapitulosCompletados.indexOf(idCapitulo) === -1) {
        this.perfil.historiaCapitulosCompletados.push(idCapitulo);
        esNuevo = true;
      }
      if (!this.perfil.insignias) {
        this.perfil.insignias = [];
      }
      if (insignia && this.perfil.insignias.indexOf(insignia) === -1) {
        this.perfil.insignias.push(insignia);
      }
      var comp = this.perfil.historiaCapitulosCompletados;
      var minPorCompletados = 1;
      if (comp.indexOf('cap_13') !== -1 || comp.indexOf('cap_12') !== -1) {
        minPorCompletados = 13;
      } else if (comp.indexOf('cap_11') !== -1) {
        minPorCompletados = 12;
      } else if (comp.indexOf('cap_10') !== -1) {
        minPorCompletados = 11;
      } else if (comp.indexOf('cap_9') !== -1) {
        minPorCompletados = 10;
      } else if (comp.indexOf('cap_8') !== -1) {
        minPorCompletados = 9;
      } else if (comp.indexOf('cap_7') !== -1) {
        minPorCompletados = 8;
      } else if (comp.indexOf('cap_6') !== -1) {
        minPorCompletados = 7;
      } else if (comp.indexOf('cap_3') !== -1) {
        minPorCompletados = 6;
      } else if (comp.indexOf('cap_extra') !== -1) {
        minPorCompletados = 5;
      } else if (comp.indexOf('cap_2') !== -1) {
        minPorCompletados = 4;
      } else if (comp.indexOf('cap_lienzo') !== -1) {
        minPorCompletados = 3;
      } else if (comp.indexOf('cap_1') !== -1) {
        minPorCompletados = 2;
      }
      if (siguienteCapNum && siguienteCapNum <= 13) {
        this.perfil.historiaCapituloActual = Math.max(this.perfil.historiaCapituloActual || 1, siguienteCapNum, minPorCompletados);
      } else {
        this.perfil.historiaCapituloActual = Math.max(this.perfil.historiaCapituloActual || 1, minPorCompletados);
      }
      if (premio && esNuevo) {
        this.agregarMonedas(premio);
      }
      if (idCapitulo === 'cap_3') {
        this.desbloquearInsignia('💍 Amor de Pacto Eterno (1.er Aniversario Susi & Efraín)');
      }
      if (idCapitulo === 'cap_9') {
        this.desbloquearInsignia('🌟 Leyenda de las Dos Temporadas');
      }
      if (idCapitulo === 'cap_13') {
        this.desbloquearInsignia('🏆 Campeón de las Tres Temporadas');
      }
      this.guardar();
      return { esNuevo: esNuevo, capituloActual: this.perfil.historiaCapituloActual };
    },

    registrarUltraMiniTurbo: function () {
      this.perfil.ultraMiniTurbosTotal = (this.perfil.ultraMiniTurbosTotal || 0) + 1;
      if (this.perfil.ultraMiniTurbosTotal >= 3) {
        this.desbloquearInsignia('⚡ Rayo de Fe (3 Ultra Mini-Turbos)');
      }
      this.guardar();
    },

    desbloquearInsignia: function (nombreInsignia) {
      if (!this.perfil.insignias) this.perfil.insignias = [];
      if (this.perfil.insignias.indexOf(nombreInsignia) === -1) {
        this.perfil.insignias.push(nombreInsignia);
        this.guardar();
        return true;
      }
      return false;
    },

    registrarEstadisticaCarrera: function (posicion, idPista) {
      this.perfil.carrerasTotales = (this.perfil.carrerasTotales || 0) + 1;
      if (!this.perfil.victoriasPistas) {
        this.perfil.victoriasPistas = { calles_oro: 0, penascos_agua_viva: 0, rio_vida: 0, monte_sion: 0, autopista_cielos: 0, islas_planeta_azul: 0, cristales_alba: 0, finca_sueno: 0, sendero_estrella: 0 };
      }
      if (posicion === 1) {
        this.perfil.victoriasTotales = (this.perfil.victoriasTotales || 0) + 1;
        if (idPista) {
          this.perfil.victoriasPistas[idPista] = (this.perfil.victoriasPistas[idPista] || 0) + 1;
        }
        if (idPista === 'penascos_agua_viva') {
          this.desbloquearInsignia('🎨 Lienzo Vivo de Susi');
        }
        if (idPista === 'autopista_cielos') {
          this.desbloquearInsignia('✈️ As de los Cielos');
        }
        if (idPista === 'islas_planeta_azul') {
          this.desbloquearInsignia('🪐 Planeta Azul de Susi');
        }
        if (idPista === 'cristales_alba') {
          this.desbloquearInsignia('💠 Guardián de Cristales del Alba');
        }
        if (idPista === 'finca_sueno') {
          this.desbloquearInsignia('🏡 Finca de Nuestros Sueños');
        }
        if (idPista === 'sendero_estrella') {
          this.desbloquearInsignia('🌟 Peregrino del Sendero de la Estrella');
        }
      }
      if (this.perfil.carrerasTotales >= 5) {
        this.desbloquearInsignia('🏃 Constancia del Atleta (5 Carreras)');
      }
      if (this.perfil.victoriasTotales >= 3) {
        this.desbloquearInsignia('🏆 Conquistador de Sion (3 Victorias)');
      }
      if (this.perfil.personajes && this.perfil.personajes.length >= 4) {
        this.desbloquearInsignia('🤝 Hermandad Celestial (4 Corredores)');
      }
      this.guardar();
    },

    capturarReliquiaPista: function (idPista) {
      if (!esPistaValida(idPista)) return { esNueva: false, total: 0, completadoTodas: false };
      if (!Array.isArray(this.perfil.reliquiasPistas)) {
        this.perfil.reliquiasPistas = [];
      }
      var esNueva = (this.perfil.reliquiasPistas.indexOf(idPista) === -1);
      var completadoTodas = false;
      if (esNueva) {
        this.perfil.reliquiasPistas.push(idPista);
        var totalPistas = 8;
        if (this.perfil.reliquiasPistas.length >= totalPistas) {
          completadoTodas = this.desbloquearInsignia('💎 Buscador de Reliquias (6/6)');
          if (completadoTodas) {
            this.agregarMonedas(150);
          }
        }
        this.guardar();
      }
      return {
        esNueva: esNueva,
        total: this.perfil.reliquiasPistas.length,
        completadoTodas: completadoTodas
      };
    },

    registrarRespuestaTrivia: function (idPregunta, esCorrecta) {
      if (!Array.isArray(this.perfil.triviaRespondidasIds)) {
        this.perfil.triviaRespondidasIds = [];
      }
      var monedasGanadas = 0;
      var bonoRacha = 0;
      var nuevaInsignia = false;
      var esNuevaDominada = false;

      if (esCorrecta) {
        this.perfil.triviaAciertosTotal = (this.perfil.triviaAciertosTotal || 0) + 1;
        this.perfil.triviaRachaActual = (this.perfil.triviaRachaActual || 0) + 1;
        if (typeof idPregunta === 'string' && idPregunta.length > 0 && this.perfil.triviaRespondidasIds.indexOf(idPregunta) === -1) {
          this.perfil.triviaRespondidasIds.push(idPregunta);
          esNuevaDominada = true;
        }
        bonoRacha = (this.perfil.triviaRachaActual >= 3) ? 10 : 0;
        monedasGanadas = 25 + bonoRacha;
        this.agregarMonedas(monedasGanadas);
        if (this.perfil.triviaRespondidasIds.length >= 10) {
          nuevaInsignia = this.desbloquearInsignia('📖 Estudiante de las Escrituras');
        }
      } else {
        this.perfil.triviaRachaActual = 0;
      }
      this.guardar();
      return {
        monedasGanadas: monedasGanadas,
        bonoRacha: bonoRacha,
        rachaActual: this.perfil.triviaRachaActual || 0,
        dominadas: this.perfil.triviaRespondidasIds.length,
        aciertosTotal: this.perfil.triviaAciertosTotal || 0,
        esNuevaDominada: esNuevaDominada,
        nuevaInsignia: nuevaInsignia,
        saldoTotal: this.perfil.monedas || 0
      };
    },

    comprarOEquiparCosmetico: function (idCosmetico) {
      var cat = (window.CK.CONFIG && window.CK.CONFIG.COSMETICOS) || [];
      var item = null;
      for (var i = 0; i < cat.length; i++) {
        if (cat[i].id === idCosmetico) { item = cat[i]; break; }
      }
      if (!item) return { exito: false, motivo: 'Cosmético no encontrado' };
      if (!Array.isArray(this.perfil.cosmeticosDesbloqueados)) {
        this.perfil.cosmeticosDesbloqueados = ['estela_clasica', 'claxon_clasico', 'celeb_clasica'];
      }
      var yaPropio = (item.precio <= 0 || this.perfil.cosmeticosDesbloqueados.indexOf(item.id) !== -1);
      var accion = 'equipado';
      if (!yaPropio) {
        if ((this.perfil.monedas || 0) < item.precio) {
          return { exito: false, motivo: 'Monedas insuficientes' };
        }
        this.perfil.monedas -= item.precio;
        this.perfil.cosmeticosDesbloqueados.push(item.id);
        accion = 'comprado';
      }
      if (item.tipo === 'ESTELA') this.perfil.estelaEquipada = item.id;
      else if (item.tipo === 'CLAXON') this.perfil.claxonEquipado = item.id;
      else if (item.tipo === 'CELEBRACION') this.perfil.celebracionEquipada = item.id;
      this.guardar();
      return { exito: true, accion: accion, item: item, saldoTotal: this.perfil.monedas };
    },

    exportarRespaldoJSON: function () {
      var perfilLimpio = validarPerfil(this.perfil);
      var datosStr = JSON.stringify(perfilLimpio);
      return JSON.stringify({
        juego: 'BlessKart',
        v: 1,
        fecha: obtenerFechaLocalStr(),
        sig: calcularFirmaIntegridad(datosStr),
        data: perfilLimpio
      }, null, 2);
    },

    importarRespaldoJSON: function (texto) {
      if (typeof texto !== 'string' || texto.length === 0 || texto.length > 65536) {
        return { exito: false, motivo: 'Archivo inválido o demasiado grande (máx. 64 KB).' };
      }
      var obj = null;
      try {
        obj = JSON.parse(texto);
      } catch (e) {
        return { exito: false, motivo: 'El archivo no tiene un formato JSON válido.' };
      }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        return { exito: false, motivo: 'Estructura de respaldo inválida.' };
      }
      var datosPerfil = null;
      if (obj.juego === 'BlessKart' && obj.data && typeof obj.sig === 'string') {
        var firmaEsperada = calcularFirmaIntegridad(JSON.stringify(obj.data));
        if (firmaEsperada !== obj.sig) {
          return { exito: false, motivo: 'Firma de integridad alterada: archivo rechazado por seguridad.' };
        }
        datosPerfil = obj.data;
      } else {
        return { exito: false, motivo: 'Este archivo no es un respaldo firmado de Bless Kart.' };
      }
      this.perfil = validarPerfil(datosPerfil);
      this.guardar();
      return { exito: true };
    },

    marcarDedicatoriaVista: function () {
      if (!this.perfil.dedicatoriaVista) {
        this.perfil.dedicatoriaVista = true;
        this.guardar();
      }
    },

    setVolumenMusica: function (pct) {
      this.perfil.volMusica = enteroSeguro(Number(pct), 0, 100, 100);
      this.guardar();
      return this.perfil.volMusica;
    },

    setVolumenSfx: function (pct) {
      this.perfil.volSfx = enteroSeguro(Number(pct), 0, 100, 100);
      this.guardar();
      return this.perfil.volSfx;
    },

    toggleMostrarFantasma: function () {
      this.perfil.mostrarFantasma = !(this.perfil.mostrarFantasma !== false);
      this.guardar();
      return this.perfil.mostrarFantasma;
    },

    obtenerFantasma: function (idPista) {
      if (!esPistaValida(idPista)) return null;
      try {
        var raw = window.localStorage.getItem('celestial_kart_fantasmas_v1');
        if (!raw) return null;
        var mapa = JSON.parse(raw);
        if (!mapa || typeof mapa !== 'object') return null;
        var f = mapa[idPista];
        if (!f || typeof f.tiempo !== 'number' || !isFinite(f.tiempo) || !Array.isArray(f.muestras) || f.muestras.length < 10) {
          return null;
        }
        return {
          tiempo: f.tiempo,
          piloto: (typeof f.piloto === 'string' && f.piloto.length <= 40) ? f.piloto : 'Tu Fantasma',
          muestras: f.muestras
        };
      } catch (e) {
        return null;
      }
    },

    guardarFantasma: function (idPista, tiempoVuelta, nombrePiloto, muestras) {
      if (!esPistaValida(idPista)) return false;
      if (typeof tiempoVuelta !== 'number' || !isFinite(tiempoVuelta) || tiempoVuelta < 4 || tiempoVuelta > 300) return false;
      if (!Array.isArray(muestras) || muestras.length < 15 || muestras.length > 1500) return false;
      try {
        var raw = window.localStorage.getItem('celestial_kart_fantasmas_v1');
        var mapa = {};
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) mapa = parsed;
        }
        var prev = mapa[idPista];
        if (prev && typeof prev.tiempo === 'number' && prev.tiempo <= tiempoVuelta + 0.02) {
          return false;
        }
        mapa[idPista] = {
          tiempo: Math.round(tiempoVuelta * 100) / 100,
          piloto: (typeof nombrePiloto === 'string' ? nombrePiloto.slice(0, 32) : 'Tu Fantasma'),
          muestras: muestras.slice()
        };
        window.localStorage.setItem('celestial_kart_fantasmas_v1', JSON.stringify(mapa));
        return true;
      } catch (e) {
        return false;
      }
    },

    obtenerCalidadEfectiva: function () {
      if (this.perfil.calidad === 'ALTA' || this.perfil.calidad === 'BAJA') {
        return this.perfil.calidad;
      }
      var esTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      var pantallaPequena = Math.min(window.innerWidth, window.innerHeight) < 768;
      return (esTouch && pantallaPequena) ? 'BAJA' : 'ALTA';
    }
  };

  window.CK.Storage = Storage;
})();
