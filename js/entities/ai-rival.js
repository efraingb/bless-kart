/**
 * @fileoverview BLESS KART — Inteligencia Artificial de Rivales y Dificultad Adaptativa (window.CK.AIRivals)
 * @module CK.AIRivals
 *
 * Orden de carga en index.html: #8.
 * Requiere: THREE, CK.CONFIG, CK.Storage, CK.Player, CK.Track, CK.Items.
 * Consumido por: Game.
 *
 * Responsabilidades:
 *   - Genera 7 rivales 3D usando la fábrica compartida de `CK.Player`, incluyendo el
 *     Interceptor de Faraón (carro cazador que intenta cerrarte el paso).
 *   - Conducción sobre la spline de `CK.Track` con trazadas laterales variadas y esquive.
 *   - Dificultad Dinámica Adaptativa (DDA): suaviza el ritmo y abre carril si el jugador
 *     va atrasado en dificultad Adaptativa; presiona con rebufo si el jugador escapa solo en 1.º.
 *   - Uso contextual de ítems evitando hostilidad injusta cuando el jugador viene en apuros.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var _tmpObjetivo = new THREE.Vector3();

  function normalizarAngulo(ang) {
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;
    return ang;
  }

  var AIRivals = {
    rivales: [],
    tiempo: 0,
    onRivalUsaItemCallback: null,

    inicializar: function (scene, track, idPersonajeJugador, conSombras, onRivalUsaItem, idsRivalesFijos, opciones) {
      this.limpiar(scene);
      this.tiempo = 0;
      this.onRivalUsaItemCallback = onRivalUsaItem || null;
      this.modoTranquilo = !!(opciones && opciones.modoTranquilo);
      this.modoCopaNavidad = !!(opciones && opciones.modoCopaNavidad);
      var sinCazador = !!(opciones && (opciones.sinCazador || opciones.modoTranquilo || opciones.modoCopaNavidad));

      var cantidad = window.CK.CONFIG.RIVALES.CANTIDAD || 5;
      var catalogo = window.CK.CONFIG.PERSONAJES.slice();
      var candidatos = [];

      if (Array.isArray(idsRivalesFijos) && idsRivalesFijos.length > 0) {
        for (var f = 0; f < idsRivalesFijos.length; f++) {
          var idFijo = idsRivalesFijos[f];
          if (idFijo === idPersonajeJugador) continue;
          for (var fc = 0; fc < catalogo.length; fc++) {
            if (catalogo[fc].id === idFijo) {
              candidatos.push(catalogo[fc]);
              break;
            }
          }
        }
      }

      if (candidatos.length < cantidad - 1) {
        for (var c = 0; c < catalogo.length; c++) {
          if (catalogo[c].id !== idPersonajeJugador && candidatos.indexOf(catalogo[c]) === -1) {
            candidatos.push(catalogo[c]);
          }
        }
        if (!Array.isArray(idsRivalesFijos) || idsRivalesFijos.length === 0) {
          for (var s = candidatos.length - 1; s > 0; s--) {
            var rIdx = Math.floor(Math.random() * (s + 1));
            var temp = candidatos[s];
            candidatos[s] = candidatos[rIdx];
            candidatos[rIdx] = temp;
          }
        }
      }

      for (var i = 0; i < cantidad; i++) {
        var esCazador = (!sinCazador && i === cantidad - 1); // En carreras clásicas el último rival actúa como Carro Cazador Interceptor
        var cfgPers = esCazador
          ? {
              id: 'cazador_faraon',
              nombre: 'Carro Cazador',
              titulo: 'Interceptor Implacable',
              color: 0x991b1b,
              emissive: 0xef4444,
              stats: { aceleracion: 1.20, velocidad: 1.12, giro: 1.18 }
            }
          : candidatos[i % candidatos.length];

        var corredor = window.CK.Player.crearCorredorBase(cfgPers, false, conSombras);
        corredor.esCazador = esCazador;
        corredor.nombreDisplay = cfgPers.nombre;

        var fila = Math.floor((i + 1) / 2);
        var lado = ((i % 2) === 0) ? 3.2 : -3.2;
        var tSalida = (0.992 - fila * 0.0085 + 1) % 1;

        var posInicial = new THREE.Vector3();
        track.obtenerPosicionEnPista(tSalida, lado, posInicial);
        var tanInicial = track.getTangente(tSalida);

        corredor.posicion.copy(posInicial);
        corredor.rotacion = Math.atan2(tanInicial.x, tanInicial.z);
        corredor.mesh.rotation.y = corredor.rotacion;
        corredor.progresoT = tSalida;
        corredor.vuelta = 0;
        corredor.checkpointsMask = 7;

        corredor.estadoIA = 'SEGUIR';
        corredor.faseOscilacion = i * 1.35;
        corredor.frecuenciaOscilacion = 0.85 + (i % 3) * 0.22;
        corredor.velocidadBaseIA = 0.92 + (i / Math.max(1, cantidad - 1)) * 0.09;
        corredor.factorVelocidadIA = corredor.velocidadBaseIA;
        corredor.carrilRebase = lado;
        corredor.itemDelayTimer = 1.6 + (i * 0.35);
        corredor.bendicionTimer = 7.0 + i * 2.2;
        corredor.inputIA = { acelerar: true, frenar: false, izq: false, der: false, giroContinuo: 0 };

        scene.add(corredor.mesh);
        this.rivales.push(corredor);
      }

      return this.rivales;
    },

    actualizar: function (delta, track, jugador, todosCompetidores, itemsSystem) {
      this.tiempo += delta;
      var ampOscilacion = window.CK.CONFIG.RIVALES.OSCILACION || 3.2;
      var anchoPistaIA = (track && track.obtenerAnchoCalzada) ? track.obtenerAnchoCalzada() : window.CK.CONFIG.PISTA.ANCHO;
      var limiteRecuperar = anchoPistaIA * 0.42;

      for (var i = 0; i < this.rivales.length; i++) {
        var rival = this.rivales[i];

        if (rival.aturdidoTimer > 0) {
          rival.estadoIA = 'AFECTADO';
        } else if (Math.abs(rival.distanciaLateral) > limiteRecuperar) {
          rival.estadoIA = 'RECUPERAR';
        } else if (rival.esCazador && jugador && Math.abs(jugador.progresoT - rival.progresoT) < 0.045) {
          // El Carro Cazador intenta interceptar el carril del jugador cuando están cerca
          rival.estadoIA = 'CAZAR';
        } else {
          var bloqueadoPor = null;
          var minDistSq = 120;
          for (var j = 0; j < todosCompetidores.length; j++) {
            var otro = todosCompetidores[j];
            if (otro === rival) continue;
            var diffT = (otro.progresoT - rival.progresoT + 1) % 1;
            if (diffT > 0 && diffT < 0.03) {
              var dx = otro.posicion.x - rival.posicion.x;
              var dz = otro.posicion.z - rival.posicion.z;
              var dSq = dx * dx + dz * dz;
              if (dSq < minDistSq && Math.abs(otro.distanciaLateral - rival.distanciaLateral) < 3.4) {
                bloqueadoPor = otro;
                minDistSq = dSq;
              }
            }
          }

          if (bloqueadoPor) {
            rival.estadoIA = 'REBASAR';
            rival.carrilRebase = (bloqueadoPor.distanciaLateral >= 0) ? -5.5 : 5.5;
          } else {
            rival.estadoIA = 'SEGUIR';
          }
        }

        var offsetDeseado = 0;
        if (rival.estadoIA === 'CAZAR' && jugador) {
          // Apunta hacia el carril donde conduce el jugador para presionarlo
          offsetDeseado = Math.max(-10, Math.min(10, jugador.distanciaLateral));
        } else if (rival.estadoIA === 'SEGUIR') {
          var multCajas = !rival.itemActual ? 1.85 : 1.0;
          offsetDeseado = Math.sin(this.tiempo * rival.frecuenciaOscilacion + rival.faseOscilacion) * ampOscilacion * multCajas;
        } else if (rival.estadoIA === 'REBASAR') {
          offsetDeseado = rival.carrilRebase;
        } else if (rival.estadoIA === 'RECUPERAR') {
          offsetDeseado = 0;
        }

        // ESTRATEGIA DE DIFICULTAD ADAPTATIVA DINÁMICA (DDA)
        var perfilCfg = (window.CK.Storage && window.CK.Storage.perfil) || {};
        var modoDificultad = perfilCfg.dificultad || 'ADAPTATIVA';

        if (jugador) {
          var diffProgreso = jugador.progresoTotal - rival.progresoTotal;
          var puestoJugador = (window.CK.Game && window.CK.Game.ultimoPuestoJugador) ? window.CK.Game.ultimoPuestoJugador : 1;
          var jugadorEnApuros = (puestoJugador >= 5 || diffProgreso < -0.04 || jugador.enArcen || jugador.danoAutoReparaTimer > 0 || jugador.aturdidoTimer > 0);
          var jugadorEscapado = (puestoJugador === 1 && diffProgreso > 0.035);

          if (this.modoCopaNavidad) {
            // Copa Navidad en Familia: rubber-banding familiar amigable para que niños y adultos mayores luchen emocionados por el Top 3
            if (puestoJugador >= 4 || diffProgreso < -0.015) {
              var ayudaFam = Math.max(-0.24, diffProgreso * 0.92);
              rival.factorVelocidadIA = Math.max(0.70, (rival.velocidadBaseIA * 0.87) + ayudaFam);
              if (diffProgreso > -0.04 && Math.abs(offsetDeseado) < 3.0) {
                offsetDeseado = (rival.distanciaLateral >= 0) ? 7.0 : -7.0;
              }
            } else if (puestoJugador === 1 && diffProgreso > 0.05) {
              rival.factorVelocidadIA = (rival.velocidadBaseIA * 0.91) + Math.min(0.08, (diffProgreso - 0.05) * 0.45);
            } else {
              rival.factorVelocidadIA = (rival.velocidadBaseIA * 0.88) + Math.max(-0.06, Math.min(0.05, diffProgreso * 0.25));
            }
          } else if (this.modoTranquilo) {
            // Travesía Contemplativa (Temporada 3): pelotón amigable y ritmo panorámico sin presión agresiva
            var ajustePaseo = Math.max(-0.08, Math.min(0.06, diffProgreso * 0.28));
            rival.factorVelocidadIA = (rival.velocidadBaseIA * 0.90) + ajustePaseo;
          } else if (modoDificultad === 'RELAJADA') {
            // Modo paseo celestial: rivales tranquilos, sin apretar
            rival.factorVelocidadIA = (rival.velocidadBaseIA * 0.88) + Math.min(0.04, diffProgreso * 0.25);
          } else if (modoDificultad === 'DESAFIANTE') {
            // Modo competición pura: rivales a fondo sin compasión
            var boostCompetitivo = (diffProgreso > 0) ? Math.min(0.18, diffProgreso * 0.5) : 0;
            rival.factorVelocidadIA = (rival.velocidadBaseIA * 1.04) + boostCompetitivo;
          } else {
            // MODO ADAPTATIVA INTELIGENTE (Anti-Frustración y Anti-Aburrimiento):
            if (jugadorEnApuros) {
              // 1. Anti-Frustración: Si el jugador se atrasa o choca, los rivales ceden paso y regulan velocidad
              if (diffProgreso < 0) {
                // Rival va delante del jugador en apuros: reduce suavemente su ritmo para mantener la carrera alcanzable
                var frenoAyuda = Math.max(-0.22, diffProgreso * 0.85);
                rival.factorVelocidadIA = Math.max(0.72, rival.velocidadBaseIA + frenoAyuda);
                // Si el rival va justo delante, abre carril hacia el borde para permitir que el jugador lo rebase limpiamente
                if (diffProgreso > -0.035 && Math.abs(offsetDeseado) < 2.5) {
                  offsetDeseado = (rival.distanciaLateral >= 0) ? 6.5 : -6.5;
                }
              } else {
                // Rival va detrás del jugador en apuros: no lo presiona con agresividad
                rival.factorVelocidadIA = Math.min(rival.velocidadBaseIA, 0.90);
              }
            } else if (jugadorEscapado) {
              // 2. Anti-Aburrimiento: Si el jugador va muy holgado en 1er lugar, los rivales cercanos aprovechan el rebufo celestial
              var bonoRebufo = Math.min(0.14, (diffProgreso - 0.035) * 0.65);
              rival.factorVelocidadIA = rival.velocidadBaseIA + bonoRebufo;
            } else {
              // 3. Pelotón equilibrado: carreras cuerpo a cuerpo apasionantes
              var ajusteSuave = Math.max(-0.08, Math.min(0.10, diffProgreso * 0.38));
              rival.factorVelocidadIA = rival.velocidadBaseIA + ajusteSuave;
            }
          }
        }

        var tMirar = (rival.progresoT + 0.022) % 1;
        track.obtenerPosicionEnPista(tMirar, offsetDeseado, _tmpObjetivo);

        var haciaX = _tmpObjetivo.x - rival.posicion.x;
        var haciaZ = _tmpObjetivo.z - rival.posicion.z;
        var yawDeseado = Math.atan2(haciaX, haciaZ);
        var errorYaw = normalizarAngulo(yawDeseado - rival.rotacion);

        rival.inputIA.acelerar = (rival.estadoIA !== 'AFECTADO');
        rival.inputIA.frenar = false;
        rival.inputIA.izq = false;
        rival.inputIA.der = false;
        rival.inputIA.giroContinuo = Math.max(-1, Math.min(1, errorYaw * 2.2));

        var esCielos = !!(track && track.pistaCfg && track.pistaCfg.tema === 'CIELOS_COMBATE');
        if (!rival.itemActual && rival.estadoIA !== 'AFECTADO') {
          rival.bendicionTimer -= delta;
          if (rival.bendicionTimer <= 0 && itemsSystem) {
            var itemBendicion = itemsSystem.sortearItemDiverso(rival, todosCompetidores);
            rival.setItemEquipado(itemBendicion);
            rival.itemDelayTimer = esCielos ? (1.4 + Math.random() * 1.1) : (2.2 + Math.random() * 1.6);
            rival.bendicionTimer = esCielos ? (6.6 + Math.random() * 3.4) : (10.5 + Math.random() * 5.5);
          }
        }

        if (rival.itemActual && rival.estadoIA !== 'AFECTADO') {
          rival.itemDelayTimer -= delta;
          if (rival.itemDelayTimer <= 0 && itemsSystem) {
            var bloquearAtaqueHostil = false;
            var esPoderHostil = (rival.itemActual === 'COLUMNA_NUBE' || rival.itemActual === 'ZARZA_ARDIENTE' || rival.itemActual === 'HONDA_DAVID' || rival.itemActual === 'TRUMPET_ONDA' || rival.itemActual === 'CARRO_FUEGO');
            if (this.modoTranquilo && esPoderHostil) {
              bloquearAtaqueHostil = true;
            } else if (jugador && esPoderHostil) {
              var jugProtegido = ((jugador.postImpactoTimer || 0) > 0 || (jugador.aturdidoTimer || 0) > 0);
              var pJug = (window.CK.Game && window.CK.Game.ultimoPuestoJugador) || 1;
              if (jugProtegido && rival.itemActual !== 'CARRO_FUEGO') {
                // Evitar disparar o soltar ataques justo cuando el jugador ya recibió impacto y tiene protección
                var diffJugT = ((jugador.progresoT || 0) - (rival.progresoT || 0) + 1) % 1;
                if (rival.itemActual === 'HONDA_DAVID' && diffJugT > 0 && diffJugT < 0.14) {
                  bloquearAtaqueHostil = true;
                } else {
                  var dPrx = jugador.posicion.x - rival.posicion.x;
                  var dPrz = jugador.posicion.z - rival.posicion.z;
                  if (dPrx * dPrx + dPrz * dPrz < 420) {
                    bloquearAtaqueHostil = true;
                  }
                }
              } else if (modoDificultad === 'ADAPTATIVA' || modoDificultad === 'RELAJADA') {
                if (pJug >= 5 || jugador.danoAutoReparaTimer > 0) {
                  var dJdx = jugador.posicion.x - rival.posicion.x;
                  var dJdz = jugador.posicion.z - rival.posicion.z;
                  if (dJdx * dJdx + dJdz * dJdz < 160 && rival.itemActual !== 'CARRO_FUEGO') {
                    bloquearAtaqueHostil = true;
                  }
                }
              }
            }

            var usar = false;
            var it = rival.itemActual;
            if (!bloquearAtaqueHostil) {
              if (it === 'TURBO' || it === 'HONDA_DAVID' || it === 'ZARZA_ARDIENTE' || it === 'ALAS_AGUILA' || it === 'CARRO_FUEGO' || it === 'PILOTO_AUTO' || it === 'ESCUDO' || it === 'COLUMNA_NUBE') {
                usar = true;
              } else if (it === 'TRUMPET_ONDA') {
                var rSq = Math.pow(window.CK.CONFIG.ITEMS.TROMPETA_RADIO, 2);
                for (var k = 0; k < todosCompetidores.length; k++) {
                  var op = todosCompetidores[k];
                  if (op === rival) continue;
                  var odx = op.posicion.x - rival.posicion.x;
                  var odz = op.posicion.z - rival.posicion.z;
                  if (odx * odx + odz * odz < rSq) {
                    usar = true;
                    break;
                  }
                }
                if (!usar && rival.itemDelayTimer < -3.0) {
                  usar = true;
                }
              }
            }

            if (usar) {
              itemsSystem.usarItem(rival, todosCompetidores);
              rival.itemDelayTimer = esCielos ? (1.4 + Math.random() * 1.1) : (2.2 + Math.random() * 1.6);
              rival.bendicionTimer = esCielos ? (6.4 + Math.random() * 3.4) : (10.2 + Math.random() * 5.2);
            }
          }
        }

        window.CK.Player.actualizarFisicaKart(rival, rival.inputIA, delta, track);
      }

      this.resolverColisionesEntreVehiculos(todosCompetidores);
    },

    resolverColisionesEntreVehiculos: function (todos) {
      var radioMin = 2.25;
      var radioMinSq = radioMin * radioMin;

      for (var i = 0; i < todos.length; i++) {
        for (var j = i + 1; j < todos.length; j++) {
          var a = todos[i];
          var b = todos[j];
          var dx = b.posicion.x - a.posicion.x;
          var dy = b.posicion.y - a.posicion.y;
          var dz = b.posicion.z - a.posicion.z;
          var distSq = dx * dx + dz * dz;

          if (distSq < radioMinSq && Math.abs(dy) < 2.5 && distSq > 0.0001) {
            var dist = Math.sqrt(distSq);
            var solapamiento = (radioMin - dist) * 0.52;
            var nx = dx / dist;
            var nz = dz / dist;

            a.posicion.x -= nx * solapamiento;
            a.posicion.z -= nz * solapamiento;
            b.posicion.x += nx * solapamiento;
            b.posicion.z += nz * solapamiento;

            if (a.carroFuegoTimer > 0 && b.carroFuegoTimer <= 0) {
              if (b.vallaCooldown <= 0 && !b.consumirEscudo()) {
                b.velocidad *= 0.45;
                b.aplicarDanoYAutoReparacion();
                b.vallaCooldown = 0.55;
                if (a.esJugador && window.CK.Items && window.CK.Items.notificarAciertoJugador) {
                  window.CK.Items.notificarAciertoJugador(a, '🔥 ¡EMBESTIDA DE FUEGO! +3 🪙', 3);
                }
              }
            } else if (b.carroFuegoTimer > 0 && a.carroFuegoTimer <= 0) {
              if (a.vallaCooldown <= 0 && !a.consumirEscudo()) {
                a.velocidad *= 0.45;
                a.aplicarDanoYAutoReparacion();
                a.vallaCooldown = 0.55;
                if (b.esJugador && window.CK.Items && window.CK.Items.notificarAciertoJugador) {
                  window.CK.Items.notificarAciertoJugador(b, '🔥 ¡EMBESTIDA DE FUEGO! +3 🪙', 3);
                }
              }
            } else if ((a.esCazador || b.esCazador) && (a.esJugador || b.esJugador)) {
              // Embiste del Carro Cazador al jugador a alta velocidad
              var jug = a.esJugador ? a : b;
              if (Math.abs(jug.velocidad) > 25 && jug.vallaCooldown <= 0) {
                if (!jug.consumirEscudo()) {
                  jug.velocidad *= 0.68;
                  jug.aplicarDanoYAutoReparacion();
                }
              }
            } else {
              a.velocidad *= 0.94;
              b.velocidad *= 0.94;
              // Empuje lateral físico breve al rozar rueda con rueda
              var empujeLat = (a.distanciaLateral < b.distanciaLateral) ? -2.4 : 2.4;
              a.velLateral = (a.velLateral || 0) + empujeLat;
              b.velLateral = (b.velLateral || 0) - empujeLat;
            }

            if ((a.esJugador || b.esJugador) && a.vallaCooldown <= 0 && b.vallaCooldown <= 0) {
              a.vallaCooldown = 0.35;
              b.vallaCooldown = 0.35;
              if (window.CK.Audio) window.CK.Audio.sfxChoque();
              if (window.CK.Items) {
                var refChispa = a.esJugador ? a.posicion : b.posicion;
                window.CK.Items.emitirChispas(refChispa, 5, 0xfef08a);
              }
              if (window.CK.Game && window.CK.Game.sacudirCamara) {
                window.CK.Game.sacudirCamara(0.15, 0.12);
              }
            }
          }
        }
      }
    },

    limpiar: function (scene) {
      for (var i = 0; i < this.rivales.length; i++) {
        this.rivales[i].destruir(scene);
      }
      this.rivales = [];
    }
  };

  window.CK.AIRivals = AIRivals;
})();
