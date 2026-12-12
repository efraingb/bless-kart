/**
 * @fileoverview BLESS KART — Sistema de Poderes, Proyectiles, Lock-On 3D y Object Pooling (window.CK.Items)
 * @module CK.Items
 *
 * Orden de carga en index.html: #6.
 * Requiere: THREE, CK.CONFIG, CK.Track, CK.Audio, CK.HUD, CK.Game.
 * Consumido por: Player, AIRivals, HUD y Game.
 *
 * Catálogo de los 9 poderes (`sortearItemDiverso` ponderado por puesto y categoría de caja):
 *   1. TURBO (Rayo Celestial)            4. ESCUDO (Escudo de Fe)           7. HONDA_DAVID (Disparo frontal + x2)
 *   2. ALAS_AGUILA (Planeo rápido)       5. TRUMPET_ONDA (Shofar + desvío)  8. ZARZA_ARDIENTE (Trampa trasera)
 *   3. CARRO_FUEGO (Ígneo + empuje)      6. COLUMNA_NUBE (Nube trasera)     9. PILOTO_AUTO (Ángel Guía)
 *
 * Características de combate:
 *   - Object pools pre-asignados (`ondasPool`, `nubesPool`, `proyectilesPool`, `zarzasPool`, `chispasPool`).
 *   - `lanzarOndaImpacto()` reutiliza `ondasPool` para Shofar, fogonazo de disparo, impacto 3D y rebases.
 *   - Proyectiles con cola de cometa 3D, soft-homing, confirmación de Escudo Roto, rachas de puntería
 *     y micro-turbo "Adrenalina de Acierto".
 *   - Mira 3D de Lock-On (`reticleGroup`) + estado `blancoLockInfo` consumido por `CK.HUD`.
 *
 * Invariante: todos los recursos en `compartidos` deben marcar `userData = { shared: true }`.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var _tmpTanProy = new THREE.Vector3();

  var compartidos = {
    inicializado: false,
    boxGeo: null,
    boxMat: null,
    boxMatVelocidad: null,
    boxMatTactico: null,
    ringGeo: null,
    ringMat: null,
    ringMatVelocidad: null,
    ringMatTactico: null,
    coinGeo: null,
    coinMat: null,
    waveGeo: null,
    waveMat: null,
    waveRingGeo: null,
    waveRingMat: null,
    sparkGeo: null,
    sparkMat: null,
    shieldGeo: null,
    shieldMat: null,
    cloudGeo: null,
    cloudCapGeo: null,
    cloudRingGeo: null,
    cloudMat: null,
    cloudRingMat: null,
    stoneGeo: null,
    stoneMat: null,
    stoneRingGeo: null,
    stoneRingMat: null,
    brambleCoreGeo: null,
    brambleCoreMat: null,
    brambleRingGeo: null,
    brambleRingMat: null,
    reticleRingGeo: null,
    reticleInnerGeo: null,
    reticleMat: null,
    reticleInnerMat: null
  };

  function asegurarCompartidos() {
    if (compartidos.inicializado) return;

    compartidos.boxGeo = new THREE.BoxGeometry(1.95, 1.95, 1.95);
    compartidos.boxGeo.userData = { shared: true };

    // Textura iridiscente de Cubo Misterioso (?) estilo arcade (sorpresa real hasta romper el cubo)
    var cvBox = document.createElement('canvas');
    cvBox.width = 256;
    cvBox.height = 256;
    var ctxB = cvBox.getContext('2d');
    var gBox = ctxB.createLinearGradient(0, 0, 256, 256);
    gBox.addColorStop(0.0, '#38bdf8');
    gBox.addColorStop(0.34, '#a855f7');
    gBox.addColorStop(0.68, '#ec4899');
    gBox.addColorStop(1.0, '#facc15');
    ctxB.fillStyle = gBox;
    ctxB.fillRect(0, 0, 256, 256);

    ctxB.strokeStyle = '#fef08a';
    ctxB.lineWidth = 14;
    ctxB.strokeRect(12, 12, 232, 232);

    ctxB.textAlign = 'center';
    ctxB.textBaseline = 'middle';
    ctxB.font = '900 156px system-ui, -apple-system, Segoe UI, sans-serif';
    ctxB.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctxB.fillText('?', 134, 140);
    ctxB.fillStyle = '#ffffff';
    ctxB.fillText('?', 128, 134);

    var boxMysteryTex = new THREE.CanvasTexture(cvBox);
    if (THREE.sRGBEncoding !== undefined) boxMysteryTex.encoding = THREE.sRGBEncoding;
    boxMysteryTex.userData = { shared: true };
    compartidos.boxMysteryTex = boxMysteryTex;

    compartidos.boxMat = new THREE.MeshStandardMaterial({
      map: boxMysteryTex,
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveMap: boxMysteryTex,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.25
    });
    compartidos.boxMat.userData = { shared: true };

    compartidos.boxMatVelocidad = compartidos.boxMat;
    compartidos.boxMatTactico = compartidos.boxMat;

    compartidos.ringGeo = new THREE.TorusGeometry(1.3, 0.12, 8, 20);
    compartidos.ringGeo.userData = { shared: true };

    compartidos.ringMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.8
    });
    compartidos.ringMat.userData = { shared: true };

    compartidos.ringMatVelocidad = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xf97316,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.85
    });
    compartidos.ringMatVelocidad.userData = { shared: true };

    compartidos.ringMatTactico = new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.85
    });
    compartidos.ringMatTactico.userData = { shared: true };

    compartidos.coinGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.26, 16);
    compartidos.coinGeo.rotateX(Math.PI / 2);
    compartidos.coinGeo.userData = { shared: true };

    compartidos.coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.85
    });
    compartidos.coinMat.userData = { shared: true };

    compartidos.waveGeo = new THREE.SphereGeometry(1, 20, 16);
    compartidos.waveGeo.userData = { shared: true };

    compartidos.waveMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    compartidos.waveMat.userData = { shared: true };

    compartidos.waveRingGeo = new THREE.TorusGeometry(1.0, 0.09, 8, 28);
    compartidos.waveRingGeo.rotateX(Math.PI / 2);
    compartidos.waveRingGeo.userData = { shared: true };

    compartidos.waveRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    });
    compartidos.waveRingMat.userData = { shared: true };

    compartidos.sparkGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    compartidos.sparkGeo.userData = { shared: true };

    compartidos.sparkMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a
    });
    compartidos.sparkMat.userData = { shared: true };

    compartidos.shieldGeo = new THREE.IcosahedronGeometry(2.55, 2);
    compartidos.shieldGeo.userData = { shared: true };

    compartidos.shieldMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.92,
      transparent: true,
      opacity: 0.46,
      roughness: 0.10,
      metalness: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    compartidos.shieldMat.userData = { shared: true };

    compartidos.shieldWireMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      wireframe: true,
      transparent: true,
      opacity: 0.68,
      depthWrite: false
    });
    compartidos.shieldWireMat.userData = { shared: true };

    // Nube de Tormenta para object pooling
    compartidos.cloudGeo = new THREE.CylinderGeometry(3.0, 3.6, 7.2, 14);
    compartidos.cloudGeo.userData = { shared: true };

    compartidos.cloudCapGeo = new THREE.SphereGeometry(3.8, 12, 10);
    compartidos.cloudCapGeo.scale(1.05, 0.72, 1.05);
    compartidos.cloudCapGeo.userData = { shared: true };

    compartidos.cloudRingGeo = new THREE.TorusGeometry(4.0, 0.16, 8, 22);
    compartidos.cloudRingGeo.rotateX(Math.PI / 2);
    compartidos.cloudRingGeo.userData = { shared: true };

    compartidos.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.72,
      roughness: 0.55,
      depthWrite: false
    });
    compartidos.cloudMat.userData = { shared: true };

    compartidos.cloudRingMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.78
    });
    compartidos.cloudRingMat.userData = { shared: true };

    // Proyectil Bola/Cometa de Fuego Celeste (Disparo directo hacia el rival de adelante)
    compartidos.stoneGeo = new THREE.SphereGeometry(1.08, 14, 12);
    compartidos.stoneGeo.userData = { shared: true };
    compartidos.stoneMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.15,
      roughness: 0.12,
      metalness: 0.35
    });
    compartidos.stoneMat.userData = { shared: true };

    compartidos.stoneRingGeo = new THREE.TorusGeometry(1.48, 0.18, 8, 18);
    compartidos.stoneRingGeo.rotateX(Math.PI / 2);
    compartidos.stoneRingGeo.userData = { shared: true };
    compartidos.stoneRingMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c
    });
    compartidos.stoneRingMat.userData = { shared: true };

    // Cola de cometa ígnea 3D para que la bola de fuego se vea grande y clara surcando la pista
    compartidos.stoneTrailGeo = new THREE.ConeGeometry(0.92, 5.6, 8);
    compartidos.stoneTrailGeo.rotateX(-Math.PI / 2);
    compartidos.stoneTrailGeo.userData = { shared: true };
    compartidos.stoneTrailMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    compartidos.stoneTrailMat.userData = { shared: true };

    // Trampa Zarzal de Espinos (Peligro dejado atrás en la pista)
    compartidos.brambleCoreGeo = new THREE.DodecahedronGeometry(1.25, 0);
    compartidos.brambleCoreGeo.userData = { shared: true };
    compartidos.brambleCoreMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.5
    });
    compartidos.brambleCoreMat.userData = { shared: true };

    compartidos.brambleRingGeo = new THREE.TorusGeometry(1.75, 0.18, 8, 16);
    compartidos.brambleRingGeo.rotateX(Math.PI / 2);
    compartidos.brambleRingGeo.userData = { shared: true };
    compartidos.brambleRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15
    });
    compartidos.brambleRingMat.userData = { shared: true };

    // Mira 3D de Blanco Fijado (Lock-On para Honda de David)
    compartidos.reticleRingGeo = new THREE.TorusGeometry(1.75, 0.12, 8, 24);
    compartidos.reticleRingGeo.userData = { shared: true };
    compartidos.reticleInnerGeo = new THREE.OctahedronGeometry(0.45, 0);
    compartidos.reticleInnerGeo.userData = { shared: true };
    compartidos.reticleMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92
    });
    compartidos.reticleMat.userData = { shared: true };
    compartidos.reticleInnerMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.95
    });
    compartidos.reticleInnerMat.userData = { shared: true };

    // Reliquia Celestial coleccionable (1 objeto esculpido único por circuito)
    compartidos.relicGemGeo = new THREE.OctahedronGeometry(1.38, 0);
    compartidos.relicGemGeo.userData = { shared: true };
    compartidos.relicEsferaGeo = new THREE.SphereGeometry(1.18, 16, 12);
    compartidos.relicEsferaGeo.userData = { shared: true };
    compartidos.relicCilGeo = new THREE.CylinderGeometry(0.28, 0.22, 2.35, 10);
    compartidos.relicCilGeo.userData = { shared: true };
    compartidos.relicConoGeo = new THREE.ConeGeometry(0.75, 1.45, 10);
    compartidos.relicConoGeo.userData = { shared: true };
    compartidos.relicPlanetaAroGeo = new THREE.TorusGeometry(1.65, 0.22, 8, 24);
    compartidos.relicPlanetaAroGeo.userData = { shared: true };
    compartidos.relicRingGeo = new THREE.TorusGeometry(1.95, 0.14, 8, 22);
    compartidos.relicRingGeo.userData = { shared: true };
    compartidos.relicBeamGeo = new THREE.CylinderGeometry(0.42, 1.35, 18.0, 10, 1, true);
    compartidos.relicBeamGeo.userData = { shared: true };
    compartidos.relicMatNueva = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xe879f9,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.72
    });
    compartidos.relicMatNueva.userData = { shared: true };
    compartidos.relicMatPerla = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfde047, emissiveIntensity: 0.55, roughness: 0.12, metalness: 0.45 });
    compartidos.relicMatPerla.userData = { shared: true };
    compartidos.relicMatOro = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.65, roughness: 0.2, metalness: 0.85 });
    compartidos.relicMatOro.userData = { shared: true };
    compartidos.relicMatVerde = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.68, roughness: 0.22, metalness: 0.4 });
    compartidos.relicMatVerde.userData = { shared: true };
    compartidos.relicMatAzul = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.72, roughness: 0.2, metalness: 0.5 });
    compartidos.relicMatAzul.userData = { shared: true };
    compartidos.relicMatFuego = new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 0.9, roughness: 0.18, metalness: 0.35 });
    compartidos.relicMatFuego.userData = { shared: true };
    compartidos.relicMatExtra = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.15,
      metalness: 0.6,
      transparent: true,
      opacity: 0.72
    });
    compartidos.relicMatExtra.userData = { shared: true };
    compartidos.relicRingMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92
    });
    compartidos.relicRingMat.userData = { shared: true };
    compartidos.relicBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    compartidos.relicBeamMat.userData = { shared: true };

    compartidos.inicializado = true;
  }

  var Items = {
    scene: null,
    trackRef: null,
    cajas: [],
    monedas: [],
    ondasPool: [],
    nubesPool: [],
    proyectilesPool: [],
    zarzasPool: [],
    chispasPool: [],
    reticleGroup: null,
    reticleAro: null,
    reticleCentro: null,
    blancoLockInfo: { activo: false, nombre: '', cerca: false },
    ultimoBlancoLockRef: null,
    ultimoLockCerca: false,
    lockSfxCooldown: 0,
    tiempo: 0,
    modoCarrera: 'CLASICA',

    obtenerGeometriaEscudo: function () {
      asegurarCompartidos();
      return compartidos.shieldGeo;
    },

    obtenerMaterialEscudo: function () {
      asegurarCompartidos();
      return compartidos.shieldMat;
    },

    obtenerMaterialEscudoRed: function () {
      asegurarCompartidos();
      return compartidos.shieldWireMat;
    },

    inicializar: function (scene, track, modoCalidad, modoCarrera, opciones) {
      asegurarCompartidos();
      this.limpiar();
      this.scene = scene;
      this.trackRef = track;
      this.tiempo = 0;
      this.modoCarrera = modoCarrera || 'CLASICA';
      this.modoTranquilo = !!(opciones && opciones.modoTranquilo);

      var cfgCal = window.CK.CONFIG.CALIDAD[modoCalidad] || window.CK.CONFIG.CALIDAD.ALTA;
      var anchoPista = (track && track.obtenerAnchoCalzada) ? track.obtenerAnchoCalzada() : window.CK.CONFIG.PISTA.ANCHO;
      var esCielosCombate = !this.modoTranquilo && !!(track && track.pistaCfg && track.pistaCfg.tema === 'CIELOS_COMBATE');
      var esSenderoEstrella = !!(track && track.pistaCfg && track.pistaCfg.tema === 'SENDERO_ESTRELLA');
      this.esCielosCombate = esCielosCombate;
      // Cubos misteriosos unificados (?) para que el poder siempre sea sorpresa hasta tomarlo
      var categoriasFila = ['SORPRESA', 'SORPRESA', 'SORPRESA'];

      // 1. Generar hileras de Cajas de Ítems (16 hileras sobrecargadas en Autopista de los Cielos, 10 en el resto)
      var numFilasCajas = esCielosCombate ? 16 : 10;
      for (var i = 0; i < numFilasCajas; i++) {
        var tFila = (i + 0.55) / numFilasCajas;
        var offsets = [-anchoPista * 0.28, 0, anchoPista * 0.28];
        for (var j = 0; j < offsets.length; j++) {
          var pos = new THREE.Vector3();
          track.obtenerPosicionEnPista(tFila, offsets[j], pos);
          pos.y += 1.65;

          var cat = categoriasFila[(i + j) % 3];
          var matCubo = (cat === 'VELOCIDAD')
            ? compartidos.boxMatVelocidad
            : ((cat === 'TACTICO') ? compartidos.boxMatTactico : compartidos.boxMat);
          var matAro = (cat === 'VELOCIDAD')
            ? compartidos.ringMatVelocidad
            : ((cat === 'TACTICO') ? compartidos.ringMatTactico : compartidos.ringMat);

          var grupoCaja = new THREE.Group();
          grupoCaja.position.copy(pos);

          var cubo = new THREE.Mesh(compartidos.boxGeo, matCubo);
          var aro = new THREE.Mesh(compartidos.ringGeo, matAro);
          grupoCaja.add(cubo);
          grupoCaja.add(aro);
          scene.add(grupoCaja);

          this.cajas.push({
            grupo: grupoCaja,
            cubo: cubo,
            aro: aro,
            categoria: cat,
            posicionBaseY: pos.y,
            posicion: pos,
            activa: true,
            respawnTimer: 0
          });
        }
      }

      // 1b. Cajas de Poder extra (en Autopista de los Cielos, dentro de TODOS los 12 anillos aéreos + extras de combate)
      var cajasEspeciales;
      if (esCielosCombate && track.anillosAereos && track.anillosAereos.length) {
        cajasEspeciales = [];
        for (var ca = 0; ca < track.anillosAereos.length; ca++) {
          var anRef = track.anillosAereos[ca];
          cajasEspeciales.push({
            posDirecta: anRef.posicion.clone(),
            cat: 'SORPRESA',
            esAerea: true
          });
        }
      } else if (esSenderoEstrella) {
        cajasEspeciales = [];
      } else {
        cajasEspeciales = [
          { t: 0.53, offset: -20, alt: 1.65, cat: 'SORPRESA' },
          { t: 0.57, offset: 22, alt: 1.65, cat: 'TACTICO' },
          { t: 0.62, offset: -26, alt: 1.65, cat: 'SORPRESA' },
          { t: 0.67, offset: 24, alt: 1.65, cat: 'VELOCIDAD' },
          { t: 0.79, offset: 0, alt: 14.5, cat: 'VELOCIDAD', esAerea: true },  // En el centro del 1er Anillo Gigante de Vuelo
          { t: 0.825, offset: 0, alt: 19.5, cat: 'VELOCIDAD', esAerea: true }, // En el centro del 2do Anillo Gigante de Vuelo
          { t: 0.86, offset: 0, alt: 14.0, cat: 'SORPRESA', esAerea: true }    // En el centro del 3er Anillo Gigante de Vuelo
        ];
      }

      for (var ce = 0; ce < cajasEspeciales.length; ce++) {
        var cfgEsp = cajasEspeciales[ce];
        var posEsp = new THREE.Vector3();
        if (cfgEsp.posDirecta) {
          posEsp.copy(cfgEsp.posDirecta);
        } else {
          track.obtenerPosicionEnPista(cfgEsp.t, cfgEsp.offset, posEsp);
          posEsp.y += cfgEsp.alt;
        }

        var matCuboEsp = (cfgEsp.cat === 'VELOCIDAD')
          ? compartidos.boxMatVelocidad
          : ((cfgEsp.cat === 'TACTICO') ? compartidos.boxMatTactico : compartidos.boxMat);
        var matAroEsp = (cfgEsp.cat === 'VELOCIDAD')
          ? compartidos.ringMatVelocidad
          : ((cfgEsp.cat === 'TACTICO') ? compartidos.ringMatTactico : compartidos.ringMat);

        var grpEsp = new THREE.Group();
        grpEsp.position.copy(posEsp);
        var cuboEsp = new THREE.Mesh(compartidos.boxGeo, matCuboEsp);
        var aroEsp = new THREE.Mesh(compartidos.ringGeo, matAroEsp);
        grpEsp.add(cuboEsp);
        grpEsp.add(aroEsp);
        scene.add(grpEsp);

        this.cajas.push({
          grupo: grpEsp,
          cubo: cuboEsp,
          aro: aroEsp,
          categoria: cfgEsp.cat,
          esAerea: !!cfgEsp.esAerea,
          posicionBaseY: posEsp.y,
          posicion: posEsp,
          activa: true,
          respawnTimer: 0
        });
      }

      // 2. Generar Monedas doradas repartidas en arcos y rectas (más abundantes en desafíos de monedas y travesías contemplativas)
      var esModoMonedas = (this.modoCarrera === 'MONEDAS' || this.modoCarrera === 'MONEDAS_PODERES');
      var numGruposMonedas = esModoMonedas ? 22 : (this.modoTranquilo ? 20 : 15);
      for (var m = 0; m < numGruposMonedas; m++) {
        var tBase = (m + 0.25) / numGruposMonedas;
        var carril = ((m % 3) - 1) * (anchoPista * 0.24);
        for (var k = 0; k < 4; k++) {
          var tMoneda = (tBase + k * 0.008) % 1;
          var posM = new THREE.Vector3();
          track.obtenerPosicionEnPista(tMoneda, carril, posM);
          posM.y += 1.3;

          var meshMoneda = new THREE.Mesh(compartidos.coinGeo, compartidos.coinMat);
          meshMoneda.position.copy(posM);
          scene.add(meshMoneda);

          this.monedas.push({
            mesh: meshMoneda,
            posicion: posM,
            activa: true,
            respawnTimer: 0
          });
        }
      }

      // 3. Object Pool de Ondas (Shofar, fogonazo de disparo y explosiones 3D de impacto)
      for (var w = 0; w < 10; w++) {
        var matOnda = compartidos.waveMat.clone();
        matOnda.userData = { shared: false };
        var matOndaAro = compartidos.waveRingMat.clone();
        matOndaAro.userData = { shared: false };
        var grpOnda = new THREE.Group();
        var meshEsferaOnda = new THREE.Mesh(compartidos.waveGeo, matOnda);
        meshEsferaOnda.position.y = 0.85;
        var meshAroOnda = new THREE.Mesh(compartidos.waveRingGeo, matOndaAro);
        meshAroOnda.position.y = 0.0;
        grpOnda.add(meshEsferaOnda);
        grpOnda.add(meshAroOnda);
        grpOnda.visible = false;
        scene.add(grpOnda);
        this.ondasPool.push({
          mesh: grpOnda,
          esfera: meshEsferaOnda,
          aro: meshAroOnda,
          matOnda: matOnda,
          matAro: matOndaAro,
          activa: false,
          tiempo: 0,
          duracion: 0.72,
          radioObjetivo: window.CK.CONFIG.ITEMS.TROMPETA_RADIO || 17,
          origen: new THREE.Vector3()
        });
      }

      // 4. Object Pool de Columnas de Nube (Éxodo) con remate de nube y aro en pista
      for (var n = 0; n < 8; n++) {
        var grpNube = new THREE.Group();
        var colNube = new THREE.Mesh(compartidos.cloudGeo, compartidos.cloudMat);
        var copoTop = new THREE.Mesh(compartidos.cloudCapGeo, compartidos.cloudMat);
        copoTop.position.y = 3.2;
        var aroNube = new THREE.Mesh(compartidos.cloudRingGeo, compartidos.cloudRingMat);
        aroNube.position.y = -3.1;
        grpNube.add(colNube);
        grpNube.add(copoTop);
        grpNube.add(aroNube);
        grpNube.visible = false;
        scene.add(grpNube);
        this.nubesPool.push({
          mesh: grpNube,
          activa: false,
          vida: 0,
          maxVida: window.CK.CONFIG.ITEMS.NUBE_VIDA_SEG || 18,
          emisor: null,
          graciaTimer: 0,
          posicion: new THREE.Vector3()
        });
      }

      // 4b. Object Pool de Proyectiles Hacia Adelante (Honda de David — ampliado a 20 en Autopista de los Cielos)
      var totalProyectiles = esCielosCombate ? 20 : 10;
      for (var p = 0; p < totalProyectiles; p++) {
        var grpProy = new THREE.Group();
        var nucleoProy = new THREE.Mesh(compartidos.stoneGeo, compartidos.stoneMat);
        var aroProy = new THREE.Mesh(compartidos.stoneRingGeo, compartidos.stoneRingMat);
        var colaProy = new THREE.Mesh(compartidos.stoneTrailGeo, compartidos.stoneTrailMat);
        colaProy.position.z = -2.45;
        grpProy.add(nucleoProy);
        grpProy.add(aroProy);
        grpProy.add(colaProy);
        grpProy.visible = false;
        scene.add(grpProy);
        this.proyectilesPool.push({
          grupo: grpProy,
          nucleo: nucleoProy,
          aro: aroProy,
          cola: colaProy,
          activa: false,
          vida: 0,
          maxVida: window.CK.CONFIG.ITEMS.PROYECTIL_VIDA_SEG || 6.5,
          emisor: null,
          graciaTimer: 0,
          progresoT: 0,
          lateral: 0,
          alturaOffset: 1.15,
          velocidad: 68,
          posicion: new THREE.Vector3()
        });
      }

      // 4c. Object Pool de Trampas Traseras (Zarzal de Espinos)
      var totalZarzas = esCielosCombate ? 16 : 12;
      for (var z = 0; z < totalZarzas; z++) {
        var grpZarza = new THREE.Group();
        var nucleoZarza = new THREE.Mesh(compartidos.brambleCoreGeo, compartidos.brambleCoreMat);
        nucleoZarza.position.y = 0.95;
        var aroZarza = new THREE.Mesh(compartidos.brambleRingGeo, compartidos.brambleRingMat);
        aroZarza.position.y = 0.25;
        grpZarza.add(nucleoZarza);
        grpZarza.add(aroZarza);
        grpZarza.visible = false;
        scene.add(grpZarza);
        this.zarzasPool.push({
          grupo: grpZarza,
          nucleo: nucleoZarza,
          aro: aroZarza,
          activa: false,
          vida: 0,
          maxVida: window.CK.CONFIG.ITEMS.ZARZA_VIDA_SEG || 22,
          emisor: null,
          graciaTimer: 0,
          posicion: new THREE.Vector3()
        });
      }

      // 5. Object Pool de Chispas / Destellos
      var totalChispas = cfgCal.maxParticulasPool || 45;
      for (var s = 0; s < totalChispas; s++) {
        var matChispa = compartidos.sparkMat.clone();
        var meshChispa = new THREE.Mesh(compartidos.sparkGeo, matChispa);
        meshChispa.visible = false;
        scene.add(meshChispa);
        this.chispasPool.push({
          mesh: meshChispa,
          material: matChispa,
          activa: false,
          vida: 0,
          maxVida: 0.4,
          velocidad: new THREE.Vector3()
        });
      }

      // 6. Mira 3D de Blanco Fijado (visible sobre el rival objetivo cuando el jugador lleva Honda de David)
      var grpRet = new THREE.Group();
      var aroRet = new THREE.Mesh(compartidos.reticleRingGeo, compartidos.reticleMat);
      var cenRet = new THREE.Mesh(compartidos.reticleInnerGeo, compartidos.reticleInnerMat);
      grpRet.add(aroRet);
      grpRet.add(cenRet);
      grpRet.visible = false;
      scene.add(grpRet);
      this.reticleGroup = grpRet;
      this.reticleAro = aroRet;
      this.reticleCentro = cenRet;

      // 7. Reliquia Celestial única de esta pista (objeto especial a capturar)
      this.reliquiaPista = null;
      var mapaRel = window.CK.CONFIG && window.CK.CONFIG.RELIQUIAS_PISTAS;
      var idPistaRel = (track && track.idPistaActual) || (window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.pistaSeleccionada);
      var cfgRel = (mapaRel && idPistaRel) ? mapaRel[idPistaRel] : null;
      if (cfgRel && track && track.obtenerPosicionEnPista) {
        var relLista = (window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.reliquiasPistas) || [];
        var yaTenida = (relLista.indexOf(cfgRel.id) !== -1);
        var posRel = track.obtenerPosicionEnPista(cfgRel.t, cfgRel.lateral);
        posRel.y += 1.85;

        var grpRel = new THREE.Group();
        grpRel.position.copy(posRel);

        // Escultura 3D única por pista (100% geometrías y materiales compartidos)
        var gemRel = new THREE.Group();
        var matAlt = yaTenida ? compartidos.relicMatExtra : null;
        if (cfgRel.id === 'calles_oro') {
          // Perla de las Doce Puertas (perla nacarada + doble aro dorado ortogonal)
          gemRel.add(new THREE.Mesh(compartidos.relicEsferaGeo, matAlt || compartidos.relicMatPerla));
          var aroPerla1 = new THREE.Mesh(compartidos.relicPlanetaAroGeo, compartidos.relicMatOro);
          aroPerla1.scale.setScalar(0.85);
          gemRel.add(aroPerla1);
          var aroPerla2 = new THREE.Mesh(compartidos.relicPlanetaAroGeo, compartidos.relicMatOro);
          aroPerla2.scale.setScalar(0.85);
          aroPerla2.rotation.y = Math.PI / 2;
          gemRel.add(aroPerla2);
        } else if (cfgRel.id === 'penascos_agua_viva') {
          // Pincel Dorado de Susi (mango + virola perla + cerdas turquesa)
          var mangoP = new THREE.Mesh(compartidos.relicCilGeo, matAlt || compartidos.relicMatOro);
          mangoP.rotation.z = -0.45;
          gemRel.add(mangoP);
          var virolaP = new THREE.Mesh(compartidos.relicCilGeo, compartidos.relicMatPerla);
          virolaP.scale.set(1.18, 0.24, 1.18);
          virolaP.position.set(0.38, 0.82, 0);
          virolaP.rotation.z = -0.45;
          gemRel.add(virolaP);
          var puntaP = new THREE.Mesh(compartidos.relicConoGeo, compartidos.relicMatAzul);
          puntaP.position.set(0.66, 1.38, 0);
          puntaP.rotation.z = -0.45;
          gemRel.add(puntaP);
        } else if (cfgRel.id === 'rio_vida') {
          // Hoja del Árbol de la Vida (hoja esmeralda + nervadura dorada + gota cristalina)
          var hojaR = new THREE.Mesh(compartidos.relicEsferaGeo, matAlt || compartidos.relicMatVerde);
          hojaR.scale.set(0.76, 1.42, 0.28);
          gemRel.add(hojaR);
          var nervioR = new THREE.Mesh(compartidos.relicCilGeo, compartidos.relicMatOro);
          nervioR.scale.set(0.3, 0.92, 0.3);
          gemRel.add(nervioR);
          var gotaR = new THREE.Mesh(compartidos.relicEsferaGeo, compartidos.relicMatAzul);
          gotaR.scale.setScalar(0.32);
          gotaR.position.set(0, 1.48, 0);
          gemRel.add(gotaR);
        } else if (cfgRel.id === 'monte_sion') {
          // Antorcha de Sión (empuñadura + cuenco dorado + llama viva de doble capa)
          var copaAnt = new THREE.Mesh(compartidos.relicCilGeo, matAlt || compartidos.relicMatOro);
          copaAnt.position.y = -0.4;
          gemRel.add(copaAnt);
          var cuencoAnt = new THREE.Mesh(compartidos.relicPlanetaAroGeo, compartidos.relicMatOro);
          cuencoAnt.scale.setScalar(0.45);
          cuencoAnt.rotation.x = Math.PI / 2;
          cuencoAnt.position.y = 0.55;
          gemRel.add(cuencoAnt);
          var llamaAnt = new THREE.Mesh(compartidos.relicConoGeo, compartidos.relicMatFuego);
          llamaAnt.position.y = 1.15;
          gemRel.add(llamaAnt);
          var nucleoAnt = new THREE.Mesh(compartidos.relicEsferaGeo, compartidos.relicMatPerla);
          nucleoAnt.scale.setScalar(0.35);
          nucleoAnt.position.y = 0.9;
          gemRel.add(nucleoAnt);
        } else if (cfgRel.id === 'autopista_cielos') {
          // Estrella del Alba (estrella 3D de 6 puntas en ejes X, Y y Z)
          var estV = new THREE.Mesh(compartidos.relicGemGeo, matAlt || compartidos.relicMatOro);
          estV.scale.set(0.44, 1.48, 0.44);
          gemRel.add(estV);
          var estH = new THREE.Mesh(compartidos.relicGemGeo, matAlt || compartidos.relicMatPerla);
          estH.scale.set(1.48, 0.44, 0.44);
          gemRel.add(estH);
          var estZ = new THREE.Mesh(compartidos.relicGemGeo, compartidos.relicMatAzul);
          estZ.scale.set(0.44, 0.44, 1.48);
          gemRel.add(estZ);
        } else if (cfgRel.id === 'islas_planeta_azul') {
          // Anillo del Planeta Azul (planeta + anillo orbital + luna perla)
          var planR = new THREE.Mesh(compartidos.relicEsferaGeo, matAlt || compartidos.relicMatAzul);
          planR.scale.setScalar(0.86);
          gemRel.add(planR);
          var anPlan = new THREE.Mesh(compartidos.relicPlanetaAroGeo, compartidos.relicMatOro);
          anPlan.rotation.x = 1.18;
          anPlan.rotation.y = 0.32;
          gemRel.add(anPlan);
          var lunaPlan = new THREE.Mesh(compartidos.relicEsferaGeo, compartidos.relicMatPerla);
          lunaPlan.scale.setScalar(0.28);
          lunaPlan.position.set(1.55, 0.55, 0.25);
          gemRel.add(lunaPlan);
        } else if (cfgRel.id === 'cristales_alba') {
          // Cristal del Alba (racimo triple amatista, oro y perla)
          var crisA = new THREE.Mesh(compartidos.relicGemGeo, matAlt || compartidos.relicMatNueva);
          crisA.scale.set(0.78, 1.48, 0.78);
          gemRel.add(crisA);
          var crisB = new THREE.Mesh(compartidos.relicGemGeo, compartidos.relicMatOro);
          crisB.scale.set(0.55, 0.96, 0.55);
          crisB.rotation.z = 0.55;
          crisB.position.set(0.65, -0.25, 0);
          gemRel.add(crisB);
          var crisC = new THREE.Mesh(compartidos.relicGemGeo, compartidos.relicMatPerla);
          crisC.scale.set(0.46, 0.84, 0.46);
          crisC.rotation.z = -0.52;
          crisC.position.set(-0.62, -0.22, 0.22);
          gemRel.add(crisC);
        } else if (cfgRel.id === 'finca_sueno') {
          // Sandía Dorada del Tesoro (sandía esmeralda + banda dorada + corona real + hojita)
          var sanRel = new THREE.Mesh(compartidos.relicEsferaGeo, matAlt || compartidos.relicMatVerde);
          sanRel.scale.set(1.24, 0.96, 0.98);
          gemRel.add(sanRel);
          var bandaSan = new THREE.Mesh(compartidos.relicPlanetaAroGeo, compartidos.relicMatOro);
          bandaSan.scale.set(0.78, 0.62, 0.62);
          gemRel.add(bandaSan);
          var coronaSan = new THREE.Mesh(compartidos.relicPlanetaAroGeo, compartidos.relicMatOro);
          coronaSan.scale.setScalar(0.62);
          coronaSan.rotation.x = Math.PI / 2;
          coronaSan.position.y = 1.04;
          gemRel.add(coronaSan);
          var hojaSan = new THREE.Mesh(compartidos.relicConoGeo, compartidos.relicMatVerde);
          hojaSan.scale.set(0.45, 0.55, 0.25);
          hojaSan.rotation.z = 0.75;
          hojaSan.position.set(0.55, 1.18, 0);
          gemRel.add(hojaSan);
        } else if (cfgRel.id === 'sendero_estrella') {
          // Estrella Dorada de Belén (estrella doble radiante con núcleo de luz cálida)
          var estRelA = new THREE.Mesh(compartidos.relicGemGeo, compartidos.relicMatOro);
          estRelA.scale.set(0.85, 1.55, 0.85);
          gemRel.add(estRelA);
          var estRelB = new THREE.Mesh(compartidos.relicGemGeo, compartidos.relicMatOro);
          estRelB.scale.set(1.55, 0.85, 0.85);
          gemRel.add(estRelB);
          var nucRel = new THREE.Mesh(compartidos.relicEsferaGeo, compartidos.relicMatPerla);
          nucRel.scale.setScalar(0.62);
          gemRel.add(nucRel);
        } else {
          gemRel.add(new THREE.Mesh(compartidos.relicGemGeo, matAlt || compartidos.relicMatNueva));
        }
        grpRel.add(gemRel);

        var aroRel = new THREE.Mesh(compartidos.relicRingGeo, compartidos.relicRingMat);
        aroRel.rotation.x = Math.PI * 0.35;
        grpRel.add(aroRel);

        var hazRel = new THREE.Mesh(compartidos.relicBeamGeo, compartidos.relicBeamMat);
        hazRel.position.y = 8.0;
        grpRel.add(hazRel);

        scene.add(grpRel);
        this.reliquiaPista = {
          id: cfgRel.id,
          icono: cfgRel.icono || '💎',
          nombre: cfgRel.nombre || 'Reliquia Celestial',
          color: cfgRel.color || 0xfde047,
          yaTenida: yaTenida,
          capturada: false,
          grupo: grpRel,
          gema: gemRel,
          aro: aroRel,
          haz: hazRel,
          baseY: posRel.y,
          posicion: posRel
        };
      }
    },

    actualizarChispasSolo: function (delta) {
      if (this.reticleGroup) this.reticleGroup.visible = false;
      for (var s = 0; s < this.chispasPool.length; s++) {
        var chispa = this.chispasPool[s];
        if (!chispa.activa) continue;
        chispa.vida += delta;
        if (chispa.vida >= chispa.maxVida) {
          chispa.activa = false;
          chispa.mesh.visible = false;
        } else {
          chispa.mesh.position.addScaledVector(chispa.velocidad, delta);
          chispa.velocidad.y -= 14 * delta;
          var esc = 1 - (chispa.vida / chispa.maxVida);
          chispa.mesh.scale.setScalar(Math.max(0.12, esc));
        }
      }
    },

    emitirChispas: function (posicion, cantidad, colorHex) {
      var emitidas = 0;
      var maxEmitir = cantidad || 6;
      for (var i = 0; i < this.chispasPool.length && emitidas < maxEmitir; i++) {
        var c = this.chispasPool[i];
        if (!c.activa) {
          c.activa = true;
          c.vida = 0;
          c.maxVida = 0.28 + Math.random() * 0.22;
          if (c.material && colorHex) {
            c.material.color.setHex(colorHex);
          } else if (c.material) {
            c.material.color.setHex(0xfde047);
          }
          c.mesh.position.set(
            posicion.x + (Math.random() - 0.5) * 1.2,
            posicion.y + 0.8 + Math.random() * 0.8,
            posicion.z + (Math.random() - 0.5) * 1.2
          );
          c.velocidad.set(
            (Math.random() - 0.5) * 14,
            3 + Math.random() * 8,
            (Math.random() - 0.5) * 14
          );
          c.mesh.scale.setScalar(1);
          c.mesh.visible = true;
          emitidas++;
        }
      }
    },

    lanzarOndaImpacto: function (posicion, colorHex, radioObj, durSeg) {
      if (!posicion) return;
      for (var i = 0; i < this.ondasPool.length; i++) {
        var onda = this.ondasPool[i];
        if (!onda.activa) {
          onda.activa = true;
          onda.tiempo = 0;
          onda.duracion = durSeg || 0.36;
          onda.radioObjetivo = radioObj || 8.0;
          onda.origen.copy(posicion);
          onda.mesh.position.set(posicion.x, posicion.y + 0.65, posicion.z);
          if (onda.esfera) onda.esfera.scale.setScalar(0.5);
          if (onda.aro) onda.aro.scale.set(0.5, 1, 0.5);
          if (onda.matOnda) {
            onda.matOnda.color.setHex(colorHex || 0x38bdf8);
            onda.matOnda.opacity = 0.62;
          }
          if (onda.matAro) {
            onda.matAro.color.setHex(colorHex || 0xfef08a);
            onda.matAro.opacity = 0.92;
          }
          onda.mesh.visible = true;
          break;
        }
      }
    },

    activarOndaTrompeta: function (emisor, todosCompetidores) {
      var multRadio = (emisor && emisor.personaje && emisor.personaje.donEspiritual && emisor.personaje.donEspiritual.efecto === 'SHOFAR_AMPLIO') ? 1.45 : 1.0;
      var radioMax = (window.CK.CONFIG.ITEMS.TROMPETA_RADIO || 17) * multRadio;
      var radioSq = radioMax * radioMax;
      var duracionEfecto = window.CK.CONFIG.ITEMS.TROMPETA_SEG;

      this.lanzarOndaImpacto(emisor.posicion, 0xfde047, radioMax, 0.72);

      var aciertosShofar = 0;
      for (var j = 0; j < todosCompetidores.length; j++) {
        var comp = todosCompetidores[j];
        if (comp === emisor) continue;
        var dx = comp.posicion.x - emisor.posicion.x;
        var dz = comp.posicion.z - emisor.posicion.z;
        if (dx * dx + dz * dz <= radioSq) {
          var golpeo = comp.recibirImpactoTrompeta(duracionEfecto);
          this.emitirChispas(comp.posicion, 8);
          if (golpeo) {
            aciertosShofar++;
            if (comp.esJugador && window.CK.Game && window.CK.Game.sacudirCamara) {
              window.CK.Game.sacudirCamara(0.36, 0.24);
            }
          }
        }
      }
      // Contragolpe táctico: la onda del Shofar también desintegra proyectiles enemigos y trampas cercanas
      var peligrosDesviados = 0;
      for (var pIdx = 0; pIdx < this.proyectilesPool.length; pIdx++) {
        var pr = this.proyectilesPool[pIdx];
        if (!pr.activa || pr.emisor === emisor) continue;
        var pdx = pr.posicion.x - emisor.posicion.x;
        var pdz = pr.posicion.z - emisor.posicion.z;
        if (pdx * pdx + pdz * pdz <= radioSq) {
          pr.activa = false;
          pr.grupo.visible = false;
          this.emitirChispas(pr.posicion, 10, 0x38bdf8);
          peligrosDesviados++;
        }
      }
      for (var zIdx = 0; zIdx < this.zarzasPool.length; zIdx++) {
        var zr = this.zarzasPool[zIdx];
        if (!zr.activa || zr.emisor === emisor) continue;
        var zdx = zr.posicion.x - emisor.posicion.x;
        var zdz = zr.posicion.z - emisor.posicion.z;
        if (zdx * zdx + zdz * zdz <= radioSq) {
          zr.activa = false;
          zr.grupo.visible = false;
          this.emitirChispas(zr.posicion, 8, 0xf97316);
          peligrosDesviados++;
        }
      }
      for (var nIdx = 0; nIdx < this.nubesPool.length; nIdx++) {
        var nb = this.nubesPool[nIdx];
        if (!nb.activa || nb.emisor === emisor) continue;
        var ndx = nb.posicion.x - emisor.posicion.x;
        var ndz = nb.posicion.z - emisor.posicion.z;
        if (ndx * ndx + ndz * ndz <= radioSq) {
          nb.activa = false;
          nb.mesh.visible = false;
          this.emitirChispas(nb.posicion, 8, 0xbae6fd);
          peligrosDesviados++;
        }
      }

      if (aciertosShofar > 0 && emisor && emisor.esJugador) {
        var bonoShofar = aciertosShofar * 3;
        this.notificarAciertoJugador(
          emisor,
          '📯 ¡ONDA CERTERA ×' + aciertosShofar + '! +' + bonoShofar + ' 🪙',
          bonoShofar
        );
      } else if (peligrosDesviados > 0 && emisor && emisor.esJugador) {
        var bonoDesvio = peligrosDesviados * 3;
        this.notificarAciertoJugador(
          emisor,
          '📯 ¡DESVÍO PERFECTO! +' + bonoDesvio + ' 🪙',
          bonoDesvio
        );
      }
    },

    notificarAciertoJugador: function (emisor, texto, bonoMonedas, racha, estiloHit) {
      if (!emisor || !emisor.esJugador) return;
      emisor.monedasCarrera = (emisor.monedasCarrera || 0) + (bonoMonedas || 3);
      emisor.aciertosCarrera = (emisor.aciertosCarrera || 0) + 1;
      if (window.CK.Audio && window.CK.Audio.sfxImpactoAcierto) {
        window.CK.Audio.sfxImpactoAcierto(racha || 1);
      }
      if (window.CK.Game && window.CK.Game.sacudirCamara) {
        window.CK.Game.sacudirCamara((racha && racha >= 2) ? 0.28 : 0.22, 0.17);
      }
      if (window.CK.Player && window.CK.Player.vibrar) {
        window.CK.Player.vibrar([20, 18, 28]);
      }
      if (window.CK.HUD) {
        if (window.CK.HUD.mostrarHitmarker) {
          window.CK.HUD.mostrarHitmarker(estiloHit || 'directo', racha || 1);
        }
        if (window.CK.HUD.mostrarFeedbackRapido) {
          window.CK.HUD.mostrarFeedbackRapido(texto || '🎯 ¡IMPACTO! +3 🪙', 'estilo-acierto');
        }
      }
    },

    desplegarColumnaNube: function (emisor) {
      for (var i = 0; i < this.nubesPool.length; i++) {
        var nube = this.nubesPool[i];
        if (!nube.activa) {
          nube.activa = true;
          nube.vida = 0;
          nube.emisor = emisor;
          nube.graciaTimer = 1.5;
          var sinYaw = Math.sin(emisor.rotacion);
          var cosYaw = Math.cos(emisor.rotacion);
          nube.posicion.set(
            emisor.posicion.x - sinYaw * 3.8,
            emisor.posicion.y + 3.4,
            emisor.posicion.z - cosYaw * 3.8
          );
          nube.mesh.position.copy(nube.posicion);
          nube.mesh.visible = true;
          break;
        }
      }
      emisor.activarTurbo(1.1);
    },

    dispararHondaDavid: function (emisor) {
      var esDoble = !!(emisor && emisor.disparoDobleListo);
      if (emisor) emisor.disparoDobleListo = false;
      var disparos = esDoble ? [-2.1, 2.1] : [0];
      var sinYaw = Math.sin(emisor.rotacion);
      var cosYaw = Math.cos(emisor.rotacion);

      for (var d = 0; d < disparos.length; d++) {
        var offLat = disparos[d];
        for (var i = 0; i < this.proyectilesPool.length; i++) {
          var proy = this.proyectilesPool[i];
          if (!proy.activa) {
            proy.activa = true;
            proy.vida = 0;
            proy.sparkTimer = 0;
            proy.emisor = emisor;
            proy.graciaTimer = 0.5;
            proy.progresoT = ((emisor.progresoT || 0) + 0.005 + d * 0.004) % 1;
            proy.lateral = (emisor.distanciaLateral || 0) + offLat;
            proy.alturaOffset = (emisor.alturaVueloActual || 0) + 1.15;
            var deltaVelProy = (emisor && emisor.esJugador) ? (window.CK.CONFIG.ITEMS.PROYECTIL_VEL || 64) : 34;
            proy.velocidad = Math.max(54, Math.abs(emisor.velocidad || 0) + deltaVelProy);
            proy.posicion.set(
              emisor.posicion.x + sinYaw * (3.2 + d * 1.4) + cosYaw * offLat * 0.45,
              emisor.posicion.y + 1.15,
              emisor.posicion.z + cosYaw * (3.2 + d * 1.4) - sinYaw * offLat * 0.45
            );
            proy.grupo.position.copy(proy.posicion);
            proy.grupo.scale.setScalar(1.18);
            proy.grupo.rotation.y = emisor.rotacion;
            proy.grupo.visible = true;
            this.emitirChispas(proy.posicion, 12, 0xf97316);
            if (d === 0) {
              this.lanzarOndaImpacto(proy.posicion, 0xfb923c, esDoble ? 6.0 : 4.8, 0.24);
            }
            break;
          }
        }
      }
      // Empuje inmediato al jugador al lanzar proyectil para atacar al corredor delantero y acelerar a la vez
      if (emisor && emisor.activarTurbo) {
        if (emisor.esJugador) {
          emisor.activarTurbo(1.05, true);
          var vBaseMax = (window.CK.CONFIG && window.CK.CONFIG.FISICAS && window.CK.CONFIG.FISICAS.VELOCIDAD_MAX) || 46;
          emisor.velocidad = Math.max(emisor.velocidad || 0, vBaseMax * 1.34);
        } else {
          emisor.activarTurbo(0.35, true);
        }
      }
      if (emisor && emisor.esJugador) {
        if (window.CK.Game && window.CK.Game.sacudirCamara) {
          window.CK.Game.sacudirCamara(esDoble ? 0.17 : 0.11, 0.10);
        }
        if (esDoble && window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
          window.CK.HUD.mostrarFeedbackRapido('🎯 ¡DISPARO DOBLE ×2!', 'estilo-acierto');
        }
      }
      return esDoble;
    },

    desplegarZarzaArdiente: function (emisor) {
      for (var i = 0; i < this.zarzasPool.length; i++) {
        var zarza = this.zarzasPool[i];
        if (!zarza.activa) {
          zarza.activa = true;
          zarza.vida = 0;
          zarza.emisor = emisor;
          zarza.graciaTimer = 1.2;
          var sinYaw = Math.sin(emisor.rotacion);
          var cosYaw = Math.cos(emisor.rotacion);
          zarza.posicion.set(
            emisor.posicion.x - sinYaw * 3.4,
            emisor.posicion.y,
            emisor.posicion.z - cosYaw * 3.4
          );
          zarza.grupo.position.copy(zarza.posicion);
          zarza.grupo.visible = true;
          this.emitirChispas(zarza.posicion, 6, 0xf97316);
          break;
        }
      }
      emisor.activarTurbo(0.8);
    },

    /**
     * Sorteo ponderado estilo Mario Kart con disparos hacia adelante (HONDA_DAVID),
     * trampas traseras peligrosas (ZARZA_ARDIENTE, COLUMNA_NUBE) y poderes de velocidad.
     */
    sortearItemDiverso: function (corredor, todosCompetidores, categoriaCaja) {
      var puesto = 1;
      if (todosCompetidores) {
        for (var i = 0; i < todosCompetidores.length; i++) {
          if (todosCompetidores[i] !== corredor && todosCompetidores[i].progresoTotal > corredor.progresoTotal) {
            puesto++;
          }
        }
      }

      var pesos;
      if (this.modoTranquilo) {
        // Travesía Contemplativa (Temporada 3): poderes pacíficos sin proyectiles ni trampas explosivas
        pesos = [
          { tipo: 'TURBO', peso: 40 },
          { tipo: 'ALAS_AGUILA', peso: 28 },
          { tipo: 'ESCUDO', peso: 20 },
          { tipo: 'PILOTO_AUTO', peso: 12 }
        ];
      } else if (this.esCielosCombate) {
        // Pista de Vuelo y Disparos: sobrecargada de proyectiles, ondas de impacto y poderes aéreos
        if (categoriaCaja === 'VELOCIDAD') {
          pesos = [
            { tipo: 'HONDA_DAVID', peso: 34 },
            { tipo: 'ALAS_AGUILA', peso: 28 },
            { tipo: 'CARRO_FUEGO', peso: 24 },
            { tipo: 'TURBO', peso: 14 }
          ];
        } else {
          pesos = [
            { tipo: 'HONDA_DAVID', peso: 52 },
            { tipo: 'TRUMPET_ONDA', peso: 18 },
            { tipo: 'ZARZA_ARDIENTE', peso: 12 },
            { tipo: 'CARRO_FUEGO', peso: 8 },
            { tipo: 'ESCUDO', peso: 6 },
            { tipo: 'COLUMNA_NUBE', peso: 4 }
          ];
        }
      } else if (categoriaCaja === 'VELOCIDAD') {
        if (puesto === 1) {
          pesos = [
            { tipo: 'TURBO', peso: 58 },
            { tipo: 'ALAS_AGUILA', peso: 22 },
            { tipo: 'CARRO_FUEGO', peso: 20 }
          ];
        } else {
          pesos = [
            { tipo: 'ALAS_AGUILA', peso: 38 },
            { tipo: 'CARRO_FUEGO', peso: 34 },
            { tipo: 'TURBO', peso: 28 }
          ];
        }
      } else if (categoriaCaja === 'TACTICO') {
        if (puesto === 1) {
          pesos = [
            { tipo: 'ESCUDO', peso: 34 },
            { tipo: 'ZARZA_ARDIENTE', peso: 30 },
            { tipo: 'COLUMNA_NUBE', peso: 22 },
            { tipo: 'TRUMPET_ONDA', peso: 14 }
          ];
        } else {
          pesos = [
            { tipo: 'HONDA_DAVID', peso: 38 },
            { tipo: 'TRUMPET_ONDA', peso: 24 },
            { tipo: 'ESCUDO', peso: 20 },
            { tipo: 'ZARZA_ARDIENTE', peso: 10 },
            { tipo: 'COLUMNA_NUBE', peso: 8 }
          ];
        }
      } else if (puesto === 1) {
        // Cubo Sorpresa en 1.er puesto: buena presencia de Escudo y trampas defensivas
        pesos = [
          { tipo: 'ESCUDO', peso: 28 },
          { tipo: 'ZARZA_ARDIENTE', peso: 26 },
          { tipo: 'TURBO', peso: 20 },
          { tipo: 'COLUMNA_NUBE', peso: 14 },
          { tipo: 'HONDA_DAVID', peso: 8 },
          { tipo: 'TRUMPET_ONDA', peso: 4 }
        ];
      } else if (puesto <= 3) {
        // Cubo Sorpresa en 2.º y 3.er puesto: proyectiles directos al líder + Escudo frecuente + aceleración
        pesos = [
          { tipo: 'HONDA_DAVID', peso: 30 },
          { tipo: 'ESCUDO', peso: 22 },
          { tipo: 'TURBO', peso: 16 },
          { tipo: 'ZARZA_ARDIENTE', peso: 11 },
          { tipo: 'ALAS_AGUILA', peso: 9 },
          { tipo: 'CARRO_FUEGO', peso: 7 },
          { tipo: 'TRUMPET_ONDA', peso: 5 }
        ];
      } else {
        // Cubo Sorpresa en puestos 4 a 8: proyectiles, Escudo protector y fuertes remontadas
        pesos = [
          { tipo: 'HONDA_DAVID', peso: 26 },
          { tipo: 'ALAS_AGUILA', peso: 20 },
          { tipo: 'ESCUDO', peso: 16 },
          { tipo: 'CARRO_FUEGO', peso: 16 },
          { tipo: 'PILOTO_AUTO', peso: 12 },
          { tipo: 'TURBO', peso: 10 }
        ];
      }

      var ultimo = corredor.ultimoItemRecogido || '';
      var tieneSuerte = (corredor.personaje && corredor.personaje.donEspiritual && corredor.personaje.donEspiritual.efecto === 'SUERTE_ITEMS');
      var ayudaAdaptativa = corredor.esJugador && (puesto >= 4) && (window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.dificultad !== 'DESAFIANTE');
      var sumaPesos = 0;
      for (var j = 0; j < pesos.length; j++) {
        if (pesos[j].tipo === ultimo) {
          pesos[j].pesoEfectivo = Math.max(2, Math.floor(pesos[j].peso * 0.15));
        } else {
          pesos[j].pesoEfectivo = pesos[j].peso;
        }
        if (tieneSuerte && (pesos[j].tipo === 'TURBO' || pesos[j].tipo === 'ALAS_AGUILA' || pesos[j].tipo === 'CARRO_FUEGO' || pesos[j].tipo === 'PILOTO_AUTO')) {
          pesos[j].pesoEfectivo = Math.round(pesos[j].pesoEfectivo * 1.55);
        }
        if (ayudaAdaptativa && (pesos[j].tipo === 'ALAS_AGUILA' || pesos[j].tipo === 'CARRO_FUEGO' || pesos[j].tipo === 'PILOTO_AUTO')) {
          pesos[j].pesoEfectivo = Math.round(pesos[j].pesoEfectivo * 1.75);
        }
        sumaPesos += pesos[j].pesoEfectivo;
      }

      var r = Math.random() * sumaPesos;
      var acum = 0;
      var elegido = pesos[0].tipo;
      for (var k = 0; k < pesos.length; k++) {
        acum += pesos[k].pesoEfectivo;
        if (r <= acum) {
          elegido = pesos[k].tipo;
          break;
        }
      }

      corredor.ultimoItemRecogido = elegido;
      return elegido;
    },

    usarItem: function (portador, todosCompetidores) {
      if (!portador.itemActual) return null;
      var tipo = portador.itemActual;
      portador.setItemEquipado(null);

      var cfgItems = window.CK.CONFIG.ITEMS;
      if (tipo === 'TURBO') {
        portador.activarTurbo(cfgItems.TURBO_SEG);
        if (window.CK.Audio) window.CK.Audio.sfxTurbo();
        this.emitirChispas(portador.posicion, 8);
      } else if (tipo === 'HONDA_DAVID') {
        var fueDoble = this.dispararHondaDavid(portador);
        if (window.CK.Audio) {
          if (window.CK.Audio.sfxDisparoHonda) {
            window.CK.Audio.sfxDisparoHonda(fueDoble);
          } else {
            window.CK.Audio.sfxShofar();
          }
        }
      } else if (tipo === 'ZARZA_ARDIENTE') {
        this.desplegarZarzaArdiente(portador);
        if (window.CK.Audio) window.CK.Audio.sfxCarroFuego();
      } else if (tipo === 'ALAS_AGUILA') {
        portador.activarAlasAguila(cfgItems.ALAS_SEG || 4.5);
        if (window.CK.Audio) window.CK.Audio.sfxAlasAguila();
        this.emitirChispas(portador.posicion, 10);
      } else if (tipo === 'CARRO_FUEGO') {
        portador.activarCarroFuego(cfgItems.FUEGO_SEG || 4.2);
        if (window.CK.Audio) window.CK.Audio.sfxCarroFuego();
        this.emitirChispas(portador.posicion, 12);
      } else if (tipo === 'PILOTO_AUTO') {
        portador.activarPilotoAuto(cfgItems.PILOTO_AUTO_SEG || 5.2);
        if (window.CK.Audio) window.CK.Audio.sfxPilotoAuto();
        this.emitirChispas(portador.posicion, 16);
      } else if (tipo === 'ESCUDO') {
        portador.activarEscudo(8.5);
        if (window.CK.Audio) window.CK.Audio.sfxEscudo();
      } else if (tipo === 'TRUMPET_ONDA') {
        this.activarOndaTrompeta(portador, todosCompetidores);
        if (window.CK.Audio) window.CK.Audio.sfxShofar();
      } else if (tipo === 'COLUMNA_NUBE') {
        this.desplegarColumnaNube(portador);
        if (window.CK.Audio) window.CK.Audio.sfxColumnaNube();
      }

      return tipo;
    },

    actualizar: function (delta, todosCompetidores, onJugadorRecogeItem, onJugadorRecogeMoneda) {
      this.tiempo += delta;
      var esModoPoderes = (this.modoCarrera === 'PODERES' || this.modoCarrera === 'MONEDAS_PODERES');
      var esModoMonedas = (this.modoCarrera === 'MONEDAS' || this.modoCarrera === 'MONEDAS_PODERES');
      var respawnCfg = this.esCielosCombate ? 1.7 : (esModoPoderes ? 2.1 : window.CK.CONFIG.ITEMS.RESPAWN_SEG);
      var respawnMonedaCfg = esModoMonedas ? 5.0 : 12;

      // 1. Actualizar Cajas de Ítems y colisiones
      for (var i = 0; i < this.cajas.length; i++) {
        var caja = this.cajas[i];
        if (!caja.activa) {
          caja.respawnTimer -= delta;
          if (caja.respawnTimer <= 0) {
            caja.activa = true;
            caja.grupo.visible = true;
          }
          continue;
        }

        caja.cubo.rotation.y += delta * 1.8;
        caja.cubo.rotation.x += delta * 1.1;
        caja.aro.rotation.z -= delta * 2.2;
        caja.grupo.position.y = caja.posicionBaseY + Math.sin(this.tiempo * 3 + i) * 0.32;

        var radioCajaSq = caja.esAerea ? 28.0 : 7.5;
        var tolYCaja = caja.esAerea ? 6.5 : 4.5;
        for (var c = 0; c < todosCompetidores.length; c++) {
          var comp = todosCompetidores[c];
          var dx = comp.posicion.x - caja.posicion.x;
          var dy = (comp.posicion.y + 1.2) - caja.posicion.y;
          var dz = comp.posicion.z - caja.posicion.z;
          if (dx * dx + dz * dz < radioCajaSq && Math.abs(dy) < tolYCaja) {
            caja.activa = false;
            caja.grupo.visible = false;
            caja.respawnTimer = respawnCfg;

            if (!comp.itemActual) {
              var nuevoItem = this.sortearItemDiverso(comp, todosCompetidores, caja.categoria);
              comp.setItemEquipado(nuevoItem);
              if (comp.esJugador) {
                if (window.CK.Audio) window.CK.Audio.sfxCajaItem();
                if (onJugadorRecogeItem) onJugadorRecogeItem(comp.itemActual);
              }
            } else if (comp.esJugador && comp.itemActual === 'HONDA_DAVID' && !comp.disparoDobleListo) {
              // Cargar Disparo Doble al romper otra caja mientras llevas Honda de David
              comp.disparoDobleListo = true;
              comp.sobrecargaCooldown = 1.1;
              comp.monedasCarrera = (comp.monedasCarrera || 0) + 2;
              if (window.CK.Audio) window.CK.Audio.sfxCajaItem();
              if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
                window.CK.HUD.mostrarFeedbackRapido('🎯 ¡DISPARO DOBLE LISTO! +2 🪙', 'estilo-acierto');
              }
            } else if (comp.esJugador && (comp.sobrecargaCooldown || 0) <= 0) {
              // Sobrecarga de Caja: romper otra caja con el espacio lleno otorga monedas + impulso breve
              comp.sobrecargaCooldown = 1.25;
              comp.monedasCarrera = (comp.monedasCarrera || 0) + 2;
              comp.activarTurbo(0.65);
              if (window.CK.Audio) window.CK.Audio.sfxMoneda();
              if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
                window.CK.HUD.mostrarFeedbackRapido('⚡ ¡SOBRECARGA! +2 🪙', 'estilo-turbo');
              }
            }
            var colorSparkCaja = (caja.categoria === 'VELOCIDAD') ? 0xfbbf24 : ((caja.categoria === 'TACTICO') ? 0x38bdf8 : 0xc084fc);
            this.emitirChispas(caja.posicion, 6, colorSparkCaja);
            break;
          }
        }
      }

      // 2. Actualizar Monedas y recolección
      for (var m = 0; m < this.monedas.length; m++) {
        var mon = this.monedas[m];
        if (!mon.activa) {
          mon.respawnTimer -= delta;
          if (mon.respawnTimer <= 0) {
            mon.activa = true;
            mon.mesh.visible = true;
          }
          continue;
        }

        mon.mesh.rotation.y += delta * 3.0;

        for (var k = 0; k < todosCompetidores.length; k++) {
          var corredor = todosCompetidores[k];
          var mdx = corredor.posicion.x - mon.posicion.x;
          var mdz = corredor.posicion.z - mon.posicion.z;
          var enImpulsoMon = (corredor.turboTimer > 0 || corredor.alasTimer > 0 || corredor.carroFuegoTimer > 0 || corredor.vueloJetTimer > 0);
          var esAlasAlbaMon = (corredor.personaje && corredor.personaje.donEspiritual && corredor.personaje.donEspiritual.efecto === 'ALAS_ALBA');
          var radioMonSq = (enImpulsoMon ? 7.5 : 4.8) * (esAlasAlbaMon ? 2.15 : 1.0);
          if (mdx * mdx + mdz * mdz < radioMonSq) {
            mon.activa = false;
            mon.mesh.visible = false;
            mon.respawnTimer = respawnMonedaCfg;
            var valorMoneda = (corredor.personaje && corredor.personaje.donEspiritual && corredor.personaje.donEspiritual.efecto === 'DOBLE_MONEDAS') ? 2 : 1;
            corredor.monedasCarrera = (corredor.monedasCarrera || 0) + valorMoneda;
            // Micro-impulso táctil estilo arcade al recoger cada moneda
            if (corredor.velocidad > 5) {
              corredor.velocidad += 1.6;
            }
            if (corredor.esJugador) {
              if (window.CK.Audio) window.CK.Audio.sfxMoneda();
              if (onJugadorRecogeMoneda) onJugadorRecogeMoneda(corredor.monedasCarrera);
            }
            break;
          }
        }
      }

      // 3. Actualizar Pool de Ondas (Shofar, Fogonazo de Disparo e Impactos 3D)
      var radioMaxDef = window.CK.CONFIG.ITEMS.TROMPETA_RADIO || 17;
      for (var w = 0; w < this.ondasPool.length; w++) {
        var onda = this.ondasPool[w];
        if (!onda.activa) continue;
        onda.tiempo += delta;
        var p = onda.tiempo / Math.max(0.08, onda.duracion || 0.5);
        if (p >= 1) {
          onda.activa = false;
          onda.mesh.visible = false;
        } else {
          var radObj = onda.radioObjetivo || radioMaxDef;
          var escala = 1 + p * (radObj - 1);
          if (onda.esfera) onda.esfera.scale.setScalar(escala);
          if (onda.aro) onda.aro.scale.set(escala, 1, escala);
          if (onda.matOnda) onda.matOnda.opacity = (1 - p) * 0.56;
          if (onda.matAro) onda.matAro.opacity = (1 - p) * 0.92;
        }
      }

      // 4. Actualizar Pool de Columnas de Nube en pista
      var radioNubeSq = Math.pow(window.CK.CONFIG.ITEMS.NUBE_RADIO || 4.2, 2);
      for (var n = 0; n < this.nubesPool.length; n++) {
        var nube = this.nubesPool[n];
        if (!nube.activa) continue;
        nube.vida += delta;
        if (nube.graciaTimer > 0) nube.graciaTimer -= delta;
        nube.mesh.rotation.y += delta * 1.6;
        if (nube.vida < 0.26) {
          nube.mesh.position.y = nube.posicion.y + Math.sin((nube.vida / 0.26) * Math.PI) * 1.15;
        } else {
          nube.mesh.position.y = nube.posicion.y;
        }

        if (nube.vida >= nube.maxVida) {
          nube.activa = false;
          nube.mesh.visible = false;
          continue;
        }

        for (var u = 0; u < todosCompetidores.length; u++) {
          var corred = todosCompetidores[u];
          if (corred === nube.emisor && nube.graciaTimer > 0) continue;
          if (corred.personaje && corred.personaje.donEspiritual && corred.personaje.donEspiritual.efecto === 'INMUNE_NUBE') continue;
          var ndx = corred.posicion.x - nube.posicion.x;
          var ndz = corred.posicion.z - nube.posicion.z;
          if (ndx * ndx + ndz * ndz < radioNubeSq) {
            if ((corred.postImpactoTimer || 0) > 0) continue;
            if (corred.alasTimer <= 0 && corred.recibirImpactoTrompeta(0.68)) {
              if (corred.esJugador) {
                if (window.CK.Audio) window.CK.Audio.sfxChoque();
                if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.24, 0.16);
              } else if (nube.emisor && nube.emisor.esJugador) {
                this.notificarAciertoJugador(nube.emisor, '☁️ ¡NUBE CERTERA! +3 🪙', 3);
              }
            }
            this.emitirChispas(corred.posicion, 8, 0xbae6fd);
            nube.activa = false;
            nube.mesh.visible = false;
            break;
          }
        }
      }

      // 4b. Actualizar Pool de Proyectiles Hacia Adelante (Honda de David)
      var track = this.trackRef || window.CK.Track;
      var longPista = (track && track.longitudTotal) ? track.longitudTotal : 1650;
      var radioProySq = Math.pow(window.CK.CONFIG.ITEMS.PROYECTIL_RADIO || 3.2, 2);

      for (var pr = 0; pr < this.proyectilesPool.length; pr++) {
        var proy = this.proyectilesPool[pr];
        if (!proy.activa) continue;
        proy.vida += delta;
        if (proy.graciaTimer > 0) proy.graciaTimer -= delta;

        if (proy.vida >= proy.maxVida) {
          proy.activa = false;
          proy.grupo.visible = false;
          continue;
        }

        // Guiado directo: preciso para disparos del jugador, moderado y esquivable cuando dispara la IA
        var esDeJugador = !!(proy.emisor && proy.emisor.esJugador);
        var permitirBlancoAereo = this.esCielosCombate || (proy.alturaOffset > 3.5);
        var mejorBlanco = null;
        var menorDiffT = esDeJugador ? (this.esCielosCombate ? 0.22 : 0.18) : (this.esCielosCombate ? 0.13 : 0.10);
        var maxDistLatAim = esDeJugador ? 30 : 8.5;
        var minDiffTLiberacion = esDeJugador ? 0 : 0.022;
        for (var tb = 0; tb < todosCompetidores.length; tb++) {
          var cand = todosCompetidores[tb];
          if (cand === proy.emisor) continue;
          if (!esDeJugador && cand.esJugador && (cand.postImpactoTimer || 0) > 0) continue;
          if (!permitirBlancoAereo && cand.vueloJetTimer > 0 && cand.alturaVueloActual > 4.5) continue;
          var diffT = (cand.progresoT - proy.progresoT + 1) % 1;
          var distLat = Math.abs((cand.distanciaLateral || 0) - proy.lateral);
          if (diffT > minDiffTLiberacion && diffT < menorDiffT && distLat < maxDistLatAim) {
            menorDiffT = diffT;
            mejorBlanco = cand;
          }
        }

        if (mejorBlanco) {
          var errorLat = (mejorBlanco.distanciaLateral || 0) - proy.lateral;
          var maxVelLatAim = esDeJugador ? 32 : 4.6;
          var gainLatAim = esDeJugador ? 7.5 : 1.55;
          proy.lateral += Math.max(-maxVelLatAim * delta, Math.min(maxVelLatAim * delta, errorLat * gainLatAim * delta));
          var altObj = (mejorBlanco.alturaVueloActual || 0) + 1.15;
          proy.alturaOffset += (altObj - (proy.alturaOffset || 1.15)) * Math.min(1, delta * (esDeJugador ? 5.5 : 3.4));
        } else {
          proy.alturaOffset += (1.15 - (proy.alturaOffset || 1.15)) * Math.min(1, delta * 2.2);
        }

        proy.progresoT = (proy.progresoT + (proy.velocidad * delta) / longPista) % 1;
        if (track && track.obtenerPosicionEnPista) {
          track.obtenerPosicionEnPista(proy.progresoT, proy.lateral, proy.posicion);
          proy.posicion.y += (proy.alturaOffset || 1.15);
          proy.grupo.position.copy(proy.posicion);
          if (track.getTangente) {
            track.getTangente(proy.progresoT, _tmpTanProy);
            proy.grupo.rotation.y = Math.atan2(_tmpTanProy.x, _tmpTanProy.z);
          }
        }

        proy.nucleo.rotation.y += delta * 12;
        proy.nucleo.rotation.x += delta * 8;
        proy.aro.rotation.z -= delta * 10;

        proy.sparkTimer = (proy.sparkTimer || 0) - delta;
        if (proy.sparkTimer <= 0) {
          proy.sparkTimer = 0.048;
          this.emitirChispas(proy.posicion, 1, 0xf97316);
          if (mejorBlanco) {
            this.emitirChispas(mejorBlanco.posicion, 1, 0xfef08a);
          }
        }

        for (var hc = 0; hc < todosCompetidores.length; hc++) {
          var vic = todosCompetidores[hc];
          if (vic === proy.emisor && proy.graciaTimer > 0) continue;
          if ((vic.postImpactoTimer || 0) > 0) continue;
          var pdx = vic.posicion.x - proy.posicion.x;
          var pdy = (vic.posicion.y + 1.0) - proy.posicion.y;
          var pdz = vic.posicion.z - proy.posicion.z;
          if (pdx * pdx + pdz * pdz < radioProySq && Math.abs(pdy) < 5.0) {
            var trampaTraseraBloqueo = false;
            if (!vic.escudoActivo && (vic.itemActual === 'ZARZA_ARDIENTE' || vic.itemActual === 'COLUMNA_NUBE')) {
              // Como en Mario Kart: llevar una trampa colgada detrás del carro bloquea 1 proyectil enemigo
              vic.setItemEquipado(null);
              trampaTraseraBloqueo = true;
              if (vic.esJugador) {
                if (window.CK.Audio && window.CK.Audio.sfxEscudo) window.CK.Audio.sfxEscudo();
                if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
                  window.CK.HUD.mostrarFeedbackRapido('🛡️ ¡ATAQUE DETENIDO CON TU TRAMPA!', 'estilo-anillo');
                }
              }
            }
            var escudoBloqueo = trampaTraseraBloqueo || vic.consumirEscudo();
            var nomVic = (vic.nombreDisplay || (vic.personaje && vic.personaje.nombre) || 'Rival').split(' ')[0].toUpperCase();
            if (escudoBloqueo) {
              this.lanzarOndaImpacto(vic.posicion, 0xfde047, 7.6, 0.34);
              this.emitirChispas(vic.posicion, 16, 0xfde047);
              if (proy.emisor && proy.emisor.esJugador) {
                proy.emisor.monedasCarrera = (proy.emisor.monedasCarrera || 0) + 1;
                if (window.CK.Audio && window.CK.Audio.sfxEscudoRoto) {
                  window.CK.Audio.sfxEscudoRoto();
                }
                if (window.CK.Game && window.CK.Game.sacudirCamara) {
                  window.CK.Game.sacudirCamara(0.16, 0.12);
                }
                if (window.CK.HUD) {
                  if (window.CK.HUD.mostrarHitmarker) window.CK.HUD.mostrarHitmarker('escudo', 1);
                  if (window.CK.HUD.mostrarFeedbackRapido) {
                    window.CK.HUD.mostrarFeedbackRapido('🛡️ ¡ESCUDO ROTO A ' + nomVic + '! +1 🪙', 'estilo-anillo');
                  }
                }
              }
            } else if (vic.carroFuegoTimer <= 0 && vic.alasTimer <= 0) {
              var fueAereo = (vic.vueloJetTimer > 0);
              var impactoValido = false;
              if (fueAereo) {
                // Impacto aéreo limpio: sacude y frena suavemente sin romper el arco y da protección post-golpe
                vic.velocidad = Math.max(22, vic.velocidad * 0.72);
                vic.postImpactoTimer = Math.max(vic.postImpactoTimer || 0, vic.esJugador ? 3.2 : 2.1);
                if (vic.aplicarDanoYAutoReparacion) vic.aplicarDanoYAutoReparacion();
                impactoValido = true;
              } else {
                impactoValido = vic.recibirImpactoTrompeta(0.80);
              }
              if (impactoValido) {
                this.lanzarOndaImpacto(vic.posicion, fueAereo ? 0xfde047 : 0x38bdf8, 8.8, 0.38);
                if (vic.esJugador) {
                  if (window.CK.Audio) window.CK.Audio.sfxChoque();
                  if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.28, 0.18);
                } else if (proy.emisor && proy.emisor.esJugador) {
                  var ahoraAcierto = this.tiempo;
                  if (ahoraAcierto - (proy.emisor.ultimoAciertoTiempo || -99) <= 15.0) {
                    proy.emisor.rachaAciertos = (proy.emisor.rachaAciertos || 0) + 1;
                  } else {
                    proy.emisor.rachaAciertos = 1;
                  }
                  proy.emisor.ultimoAciertoTiempo = ahoraAcierto;
                  var rachaAc = proy.emisor.rachaAciertos;
                  var bonoMon = (fueAereo ? 4 : 3) + Math.min(3, rachaAc - 1);
                  // Adrenalina de Acierto: breve impulso táctil para ayudarte a rematar el rebase
                  if (proy.emisor.activarTurbo && proy.emisor.turboTimer < 0.65) {
                    proy.emisor.activarTurbo(0.55);
                  }
                  var textoHit = fueAereo
                    ? ('✈️ ¡IMPACTO AÉREO A ' + nomVic + '! +' + bonoMon + ' 🪙')
                    : (rachaAc >= 3
                      ? ('⚡ ¡FRANCOTIRADOR ×' + rachaAc + ' A ' + nomVic + '! +' + bonoMon + ' 🪙')
                      : (rachaAc === 2
                        ? ('🔥 ¡RACHA ×2 A ' + nomVic + '! +' + bonoMon + ' 🪙')
                        : ('🎯 ¡IMPACTO A ' + nomVic + '! +' + bonoMon + ' 🪙')));
                  this.notificarAciertoJugador(
                    proy.emisor,
                    textoHit,
                    bonoMon,
                    rachaAc,
                    (fueAereo || rachaAc >= 2) ? 'racha' : 'directo'
                  );
                }
                this.emitirChispas(vic.posicion, 18, 0x38bdf8);
              }
            } else {
              this.emitirChispas(vic.posicion, 12, 0xf97316);
            }
            proy.activa = false;
            proy.grupo.visible = false;
            break;
          }
        }
      }

      // 4c. Actualizar Pool de Trampas Traseras (Zarzal de Espinos)
      var radioZarzaSq = Math.pow(window.CK.CONFIG.ITEMS.ZARZA_RADIO || 3.6, 2);
      for (var zr = 0; zr < this.zarzasPool.length; zr++) {
        var zarza = this.zarzasPool[zr];
        if (!zarza.activa) continue;
        zarza.vida += delta;
        if (zarza.graciaTimer > 0) zarza.graciaTimer -= delta;

        if (zarza.vida >= zarza.maxVida) {
          zarza.activa = false;
          zarza.grupo.visible = false;
          continue;
        }

        zarza.nucleo.rotation.y += delta * 3.5;
        zarza.aro.scale.setScalar(0.92 + Math.sin(this.tiempo * 7 + zr) * 0.12);
        if (zarza.vida < 0.24) {
          zarza.grupo.position.y = zarza.posicion.y + Math.sin((zarza.vida / 0.24) * Math.PI) * 1.15;
        } else {
          zarza.grupo.position.y = zarza.posicion.y;
        }

        for (var zc = 0; zc < todosCompetidores.length; zc++) {
          var pisador = todosCompetidores[zc];
          if (pisador === zarza.emisor && zarza.graciaTimer > 0) continue;
          var zdx = pisador.posicion.x - zarza.posicion.x;
          var zdz = pisador.posicion.z - zarza.posicion.z;
          if (zdx * zdx + zdz * zdz < radioZarzaSq) {
            if ((pisador.postImpactoTimer || 0) > 0) continue;
            if (pisador.alasTimer <= 0 && pisador.recibirImpactoTrompeta(0.76)) {
              if (pisador.esJugador) {
                if (window.CK.Audio) window.CK.Audio.sfxChoque();
                if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.26, 0.16);
              } else if (zarza.emisor && zarza.emisor.esJugador) {
                this.notificarAciertoJugador(zarza.emisor, '🌿 ¡TRAMPA CERTERA! +3 🪙', 3);
              }
            }
            this.emitirChispas(pisador.posicion, 12, 0xf97316);
            zarza.activa = false;
            zarza.grupo.visible = false;
            break;
          }
        }
      }

      // 5. Actualizar Pool de Chispas
      for (var s = 0; s < this.chispasPool.length; s++) {
        var chispa = this.chispasPool[s];
        if (!chispa.activa) continue;
        chispa.vida += delta;
        if (chispa.vida >= chispa.maxVida) {
          chispa.activa = false;
          chispa.mesh.visible = false;
        } else {
          chispa.mesh.position.addScaledVector(chispa.velocidad, delta);
          chispa.velocidad.y -= 18 * delta;
          var esc = 1 - (chispa.vida / chispa.maxVida);
          chispa.mesh.scale.setScalar(Math.max(0.1, esc));
        }
      }

      // 6. Actualizar Mira 3D de Blanco Fijado (Lock-On) cuando el jugador lleva Honda de David
      if (this.reticleGroup) {
        var jugRet = null;
        for (var rj = 0; rj < todosCompetidores.length; rj++) {
          if (todosCompetidores[rj].esJugador) {
            jugRet = todosCompetidores[rj];
            break;
          }
        }
        if (jugRet && jugRet.sobrecargaCooldown > 0) {
          jugRet.sobrecargaCooldown = Math.max(0, jugRet.sobrecargaCooldown - delta);
        }
        if (this.lockSfxCooldown > 0) {
          this.lockSfxCooldown = Math.max(0, this.lockSfxCooldown - delta);
        }
        var blancoRet = null;
        var diffBlancoElegido = 1.0;
        if (jugRet && jugRet.itemActual === 'HONDA_DAVID') {
          var permitirAereoRet = this.esCielosCombate || (jugRet.vueloJetTimer > 0);
          var mejorDiffRet = this.esCielosCombate ? 0.18 : 0.14;
          for (var rt = 0; rt < todosCompetidores.length; rt++) {
            var candRet = todosCompetidores[rt];
            if (candRet === jugRet) continue;
            if (!permitirAereoRet && candRet.vueloJetTimer > 0 && candRet.alturaVueloActual > 4.5) continue;
            var dTRet = (candRet.progresoT - jugRet.progresoT + 1) % 1;
            var dLatRet = Math.abs((candRet.distanciaLateral || 0) - (jugRet.distanciaLateral || 0));
            if (dTRet > 0.003 && dTRet < mejorDiffRet && dLatRet < 26) {
              mejorDiffRet = dTRet;
              diffBlancoElegido = dTRet;
              blancoRet = candRet;
            }
          }
        }
        if (blancoRet) {
          var esCercaRet = (diffBlancoElegido < 0.068);
          var nomLock = (blancoRet.nombreDisplay || (blancoRet.personaje && blancoRet.personaje.nombre) || 'Rival').split(' ')[0];
          this.blancoLockInfo.activo = true;
          this.blancoLockInfo.nombre = nomLock;
          this.blancoLockInfo.cerca = esCercaRet;

          this.reticleGroup.visible = true;
          this.reticleGroup.position.set(blancoRet.posicion.x, blancoRet.posicion.y + 2.6, blancoRet.posicion.z);
          this.reticleGroup.rotation.y += delta * (esCercaRet ? 7.2 : 4.2);
          if (compartidos.reticleMat) {
            compartidos.reticleMat.color.setHex(esCercaRet ? 0xfbbf24 : 0x38bdf8);
          }
          if (this.reticleAro) {
            var pulsoRet = (esCercaRet ? 1.12 : 1.0) + Math.sin(this.tiempo * (esCercaRet ? 18 : 13)) * 0.14;
            this.reticleAro.scale.setScalar(pulsoRet);
          }
          if (this.reticleCentro) {
            this.reticleCentro.rotation.y -= delta * (esCercaRet ? 10.5 : 7.0);
          }

          if ((blancoRet !== this.ultimoBlancoLockRef || (esCercaRet && !this.ultimoLockCerca)) && this.lockSfxCooldown <= 0) {
            if (window.CK.Audio && window.CK.Audio.sfxLockOn) {
              window.CK.Audio.sfxLockOn(esCercaRet);
            }
            this.lockSfxCooldown = 0.5;
          }
          this.ultimoBlancoLockRef = blancoRet;
          this.ultimoLockCerca = esCercaRet;
        } else {
          this.reticleGroup.visible = false;
          this.blancoLockInfo.activo = false;
          this.blancoLockInfo.nombre = '';
          this.blancoLockInfo.cerca = false;
          this.ultimoBlancoLockRef = null;
          this.ultimoLockCerca = false;
        }
      }

      // 8. Animación y captura de la Reliquia Celestial única de esta pista (solo jugador)
      if (this.reliquiaPista && !this.reliquiaPista.capturada) {
        var rel = this.reliquiaPista;
        rel.grupo.position.y = rel.baseY + Math.sin(this.tiempo * 3.4) * 0.42;
        if (rel.gema) {
          rel.gema.rotation.y += delta * 2.5;
          rel.gema.rotation.z = Math.sin(this.tiempo * 2.2) * 0.18;
        }
        if (rel.aro) {
          rel.aro.rotation.z -= delta * 3.1;
          rel.aro.rotation.y += delta * 1.4;
        }
        if (rel.haz) {
          var escHaz = 0.88 + Math.sin(this.tiempo * 4.2) * 0.16;
          rel.haz.scale.set(escHaz, 1, escHaz);
        }

        var jugRel = window.CK.Player && window.CK.Player.corredor;
        if (jugRel && jugRel.posicion) {
          var dxRel = jugRel.posicion.x - rel.posicion.x;
          var dyRel = (jugRel.posicion.y + 1.0) - rel.posicion.y;
          var dzRel = jugRel.posicion.z - rel.posicion.z;
          if (dxRel * dxRel + dzRel * dzRel < 22.0 && Math.abs(dyRel) < 5.5) {
            rel.capturada = true;
            rel.grupo.visible = false;
            jugRel.reliquiaCapturadaCarrera = rel.icono + ' ' + rel.nombre;
            if (jugRel.activarTurbo) jugRel.activarTurbo(1.35);

            var resRel = (window.CK.Storage && window.CK.Storage.capturarReliquiaPista)
              ? window.CK.Storage.capturarReliquiaPista(rel.id)
              : { esNueva: !rel.yaTenida, total: 1, completadoTodas: false };
            var bonoRel = resRel.esNueva ? 50 : 35;
            jugRel.monedasCarrera = (jugRel.monedasCarrera || 0) + bonoRel;

            this.emitirChispas(rel.posicion, 22, rel.color || 0xfde047);
            this.lanzarOndaImpacto(rel.posicion, 0xfde047, 7.5, 0.45);
            this.lanzarOndaImpacto(rel.posicion, 0xf472b6, 5.2, 0.34);
            if (window.CK.Audio && window.CK.Audio.sfxBendicion) window.CK.Audio.sfxBendicion();
            if (window.CK.Player && window.CK.Player.vibrar) window.CK.Player.vibrar([28, 16, 40]);
            if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.24, 0.18);
            if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              var totRelP = (window.CK.CONFIG && window.CK.CONFIG.PISTAS_CATALOGO && window.CK.CONFIG.PISTAS_CATALOGO.length) || 7;
              var msgRel = resRel.completadoTodas
                ? ('👑 ¡' + totRelP + '/' + totRelP + ' RELIQUIAS CAPTURADAS! +150 🪙')
                : (resRel.esNueva
                  ? (rel.icono + ' ¡RELIQUIA! ' + rel.nombre + ' (' + resRel.total + '/' + totRelP + ' · +50 🪙)')
                  : ('✨ ¡RELIQUIA EXTRA! +35 🪙'));
              window.CK.HUD.mostrarFeedbackRapido(msgRel, 'estilo-turbo');
            }
          }
        }
      }
    },

    /**
     * Detecta peligros activos en la pista cercanos frente al jugador (Zarzal de Espinos, Nube de Tormenta o Proyectil próximo)
     * para que el Ángel Copiloto emita una señal visual anticipada.
     */
    detectarPeligroAdelante: function (jugador) {
      if (!jugador || !jugador.posicion) return null;
      var fwdX = Math.sin(jugador.rotacion || 0);
      var fwdZ = Math.cos(jugador.rotacion || 0);
      var rightX = -fwdZ;
      var rightZ = fwdX;

      for (var zr = 0; zr < this.zarzasPool.length; zr++) {
        var z = this.zarzasPool[zr];
        if (!z.activa || (z.emisor === jugador && z.graciaTimer > 0)) continue;
        var dxz = z.posicion.x - jugador.posicion.x;
        var dzz = z.posicion.z - jugador.posicion.z;
        var dotFwdZ = dxz * fwdX + dzz * fwdZ;
        var dotLatZ = Math.abs(dxz * rightX + dzz * rightZ);
        if (dotFwdZ > 4 && dotFwdZ < 52 && dotLatZ < 5.5) {
          return { tipo: 'ZARZA', texto: '¡Zarzal de espinos adelante!' };
        }
      }

      for (var n = 0; n < this.nubesPool.length; n++) {
        var nb = this.nubesPool[n];
        if (!nb.activa || (nb.emisor === jugador && nb.graciaTimer > 0)) continue;
        var dxn = nb.posicion.x - jugador.posicion.x;
        var dzn = nb.posicion.z - jugador.posicion.z;
        var dotFwdN = dxn * fwdX + dzn * fwdZ;
        var dotLatN = Math.abs(dxn * rightX + dzn * rightZ);
        if (dotFwdN > 4 && dotFwdN < 55 && dotLatN < 6.2) {
          return { tipo: 'NUBE', texto: '¡Nube de tormenta adelante!' };
        }
      }

      var tJug = jugador.progresoT || 0;
      var latJug = jugador.distanciaLateral || 0;
      for (var p = 0; p < this.proyectilesPool.length; p++) {
        var pr = this.proyectilesPool[p];
        if (!pr.activa || pr.emisor === jugador) continue;
        // Solo avisar si el proyectil viene detrás acercándose y en un carril próximo
        var diffDetras = (tJug - (pr.progresoT || 0) + 1) % 1;
        var diffLatP = Math.abs(latJug - (pr.lateral || 0));
        if (diffDetras > 0.002 && diffDetras < 0.055 && diffLatP < 9.5) {
          return { tipo: 'PROYECTIL', texto: '¡Proyectil acercándose!' };
        }
      }
      return null;
    },

    limpiar: function () {
      if (this.scene) {
        for (var i = 0; i < this.cajas.length; i++) {
          this.scene.remove(this.cajas[i].grupo);
        }
        for (var m = 0; m < this.monedas.length; m++) {
          this.scene.remove(this.monedas[m].mesh);
        }
        for (var w = 0; w < this.ondasPool.length; w++) {
          this.scene.remove(this.ondasPool[w].mesh);
          if (this.ondasPool[w].matOnda) {
            this.ondasPool[w].matOnda.dispose();
          }
          if (this.ondasPool[w].matAro) {
            this.ondasPool[w].matAro.dispose();
          }
        }
        for (var n = 0; n < this.nubesPool.length; n++) {
          this.scene.remove(this.nubesPool[n].mesh);
        }
        for (var p = 0; p < this.proyectilesPool.length; p++) {
          this.scene.remove(this.proyectilesPool[p].grupo);
        }
        for (var z = 0; z < this.zarzasPool.length; z++) {
          this.scene.remove(this.zarzasPool[z].grupo);
        }
        for (var s = 0; s < this.chispasPool.length; s++) {
          this.scene.remove(this.chispasPool[s].mesh);
        }
        if (this.reticleGroup) {
          this.scene.remove(this.reticleGroup);
        }
        if (this.reliquiaPista && this.reliquiaPista.grupo) {
          this.scene.remove(this.reliquiaPista.grupo);
        }
      }
      this.cajas = [];
      this.monedas = [];
      this.ondasPool = [];
      this.nubesPool = [];
      this.proyectilesPool = [];
      this.zarzasPool = [];
      this.chispasPool = [];
      this.reticleGroup = null;
      this.reticleAro = null;
      this.reticleCentro = null;
      this.reliquiaPista = null;
      this.blancoLockInfo = { activo: false, nombre: '', cerca: false };
      this.ultimoBlancoLockRef = null;
      this.ultimoLockCerca = false;
      this.lockSfxCooldown = 0;
    }
  };

  window.CK.Items = Items;
})();
