/**
 * @fileoverview BLESS KART — Generador Procedural de 6 Circuitos 3D y Streaming por Chunks (window.CK.Track)
 * @module CK.Track
 *
 * Orden de carga en index.html: #5.
 * Requiere: THREE, CK.CONFIG, CK.Storage.
 * Consumido por: Game, Player, AIRivals, Items y HUD.
 *
 * Circuitos / Temas soportados:
 *   - `CIUDAD` (4 biomas: Metrópoli de Oro, Bosque de Vida, Pradera Abierta, Portal de Vuelo)
 *   - `CASCADA_SUSI` (2. Peñascos de Agua Viva — 1.ª pintura de Susi)
 *   - `BOSQUE_RIO` (3. Río de Agua de Vida)
 *   - `MONTE_SION` (4. Cumbres del Monte Sión)
 *   - `CIELOS_COMBATE` (5. Autopista de los Cielos — 3 rampas largas y 12 anillos aéreos)
 *   - `PLANETA_SUSI` (6. Islas del Planeta Azul — 2.ª pintura de Susi: viaducto rojo/blanco,
 *     mar de nubes azules, puente aéreo elevado, montaña de 2 niveles con túnel y 2 variantes de islas)
 *
 * Invariantes críticos para mantenimiento:
 *   1. Toda geometría, material o textura en `compartidos` DEBE tener `userData = { shared: true }`.
 *   2. Convención lateral: `_tmpVecC = (-tan.z, 0, tan.x)` apunta a la DERECHA de la pista.
 *      En grupos con `rotation.y = Math.atan2(tan.x, tan.z)`, local `+X` apunta a `-_tmpVecC` (izquierda)
 *      y local `-X` apunta a `+_tmpVecC` (derecha).
 *   3. Usa `tipo: 'isla'` (sin rotación) para islas flotantes animadas; `'cristal'` rota en Y.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var _tmpVecA = new THREE.Vector3();
  var _tmpVecB = new THREE.Vector3();
  var _tmpVecC = new THREE.Vector3();
  var _tmpVecD = new THREE.Vector3();
  var _tmpNormalSup = new THREE.Vector3();
  var _anisotropiaActual = 4;

  function configurarTexturaHD(tex, repeatX, repeatY) {
    if (!tex) return tex;
    tex.anisotropy = _anisotropiaActual;
    if (THREE.sRGBEncoding !== undefined && tex.encoding !== THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    if (repeatX !== undefined && repeatY !== undefined) {
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
  }

  var compartidos = {
    inicializado: false,
    pincelBumpTex: null,
    roadTexCiudad: null,
    roadTexRio: null,
    roadTexSion: null,
    roadTexCascada: null,
    grassTexCiudad: null,
    grassTexRio: null,
    grassTexSion: null,
    grassTexCascada: null,
    riverTex: null,
    cliffTexSusi: null,
    waterfallTexSusi: null,
    roadTex: null,
    grassTex: null,
    finishTex: null,
    boostTex: null,
    roadMat: null,
    shoulderMat: null,
    riverMat: null,
    railMat: null,
    pillarGeo: null,
    pillarMat: null,
    archGeo: null,
    archMat: null,
    finishBannerGeo: null,
    finishBannerMat: null,
    finishBannerMats: {},
    obstacleGeo: null,
    obstacleMat: null,
    troncoGeo: null,
    troncoMat: null,
    copaGeo: null,
    copaVerdeMat: null,
    copaDoradaMat: null,
    copaRosaMat: null,
    edificioGeo: null,
    edificioMat: null,
    alabastroMat: null,
    cupulaEdificioGeo: null,
    perlaGeo: null,
    perlaMat: null,
    perlaOrbeGeo: null,
    antorchaPosteGeo: null,
    antorchaLlamaGeo: null,
    antorchaLlamaMat: null,
    nubeBordeGeo: null,
    nubeBordeMat: null,
    riscoGeo: null,
    cliffMatSusi: null,
    hierbaCimaGeo: null,
    hierbaSusiMat: null,
    rocaBaseGeo: null,
    rocaBaseMatSusi: null,
    cascadaMuroGeo: null,
    waterfallMatSusi: null,
    boostPadChicoGeo: null,
    boostPadGrandeGeo: null,
    boostPadMat: null,
    rampaVueloGeo: null,
    rampaVueloMat: null,
    anilloVueloGeo: null,
    anilloVueloMat: null,
    cristalGeo: null,
    cristalMat: null
  };

  function pintarPinceladas(ctx, w, h, paletas, cantidad, rxMin, rxMax, ryMin, ryMax, alfa) {
    ctx.save();
    for (var i = 0; i < cantidad; i++) {
      var x = ((i * 73 + (i % 7) * 19) % w);
      var y = ((i * 137 + (i % 5) * 31) % h);
      var rx = rxMin + ((i * 29) % Math.max(1, Math.round(rxMax - rxMin)));
      var ry = ryMin + ((i * 43) % Math.max(1, Math.round(ryMax - ryMin)));
      var ang = ((i * 53) % 100) * 0.0314 - 1.57;
      ctx.globalAlpha = alfa * (0.6 + ((i % 5) * 0.1));
      ctx.fillStyle = paletas[i % paletas.length];
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function crearTexturaLienzoPinceladas() {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, 512, 512);
    pintarPinceladas(ctx, 512, 512, ['#ffffff', '#bcbcbc', '#f3f3f3', '#c8c8c8', '#a8a8a8'], 420, 12, 42, 4, 14, 0.36);
    // Micro-relieve de losas y veta fina para reflejos solares reales
    ctx.strokeStyle = 'rgba(90, 90, 90, 0.22)';
    ctx.lineWidth = 2;
    for (var row = 0; row < 8; row++) {
      var yL = row * 64;
      ctx.beginPath();
      ctx.moveTo(0, yL);
      ctx.lineTo(512, yL);
      ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = _anisotropiaActual;
    tex.userData = { shared: true };
    return tex;
  }

  function crearTexturaCalzadaPorTema(tema) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 512, 0);

    if (tema === 'BOSQUE_RIO') {
      // Calzada de piedra dorada cálida + río turquesa vivo central con detalle HD
      grad.addColorStop(0.0, '#92400e');
      grad.addColorStop(0.09, '#f59e0b');
      grad.addColorStop(0.33, '#fef3c7');
      grad.addColorStop(0.42, '#0891b2');
      grad.addColorStop(0.50, '#a5f3fc');
      grad.addColorStop(0.58, '#0891b2');
      grad.addColorStop(0.67, '#fef3c7');
      grad.addColorStop(0.91, '#f59e0b');
      grad.addColorStop(1.0, '#92400e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      pintarPinceladas(ctx, 512, 512, ['#fffbeb', '#fde68a', '#67e8f9', '#fef08a', '#d97706'], 240, 10, 32, 16, 48, 0.22);
      // Juntas sutiles de piedra tallada
      ctx.strokeStyle = 'rgba(146, 64, 14, 0.16)';
      ctx.lineWidth = 2;
      for (var jr = 0; jr < 8; jr++) {
        ctx.beginPath();
        ctx.moveTo(42, jr * 64);
        ctx.lineTo(204, jr * 64);
        ctx.moveTo(308, jr * 64 + 32);
        ctx.lineTo(470, jr * 64 + 32);
        ctx.stroke();
      }
    } else if (tema === 'MONTE_SION') {
      // Alabastro rosado, mármol amatista y río de oro celestial con vetas finas
      grad.addColorStop(0.0, '#831843');
      grad.addColorStop(0.10, '#f472b6');
      grad.addColorStop(0.34, '#fdf2f8');
      grad.addColorStop(0.42, '#a855f7');
      grad.addColorStop(0.50, '#fef08a');
      grad.addColorStop(0.58, '#a855f7');
      grad.addColorStop(0.66, '#fdf2f8');
      grad.addColorStop(0.90, '#f472b6');
      grad.addColorStop(1.0, '#831843');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      pintarPinceladas(ctx, 512, 512, ['#ffffff', '#fbcfe8', '#e9d5ff', '#fef9c3', '#c084fc'], 240, 12, 36, 12, 42, 0.24);
      ctx.strokeStyle = 'rgba(131, 24, 67, 0.15)';
      ctx.lineWidth = 2;
      for (var ms = 0; ms < 8; ms++) {
        ctx.beginPath();
        ctx.moveTo(40, ms * 64);
        ctx.lineTo(472, ms * 64);
        ctx.stroke();
      }
    } else if (tema === 'PLANETA_SUSI') {
      // Asfalto carbón-cacao pintado a mano HD + grano realista + líneas blancas + bordillos rojo-coral y blanco
      grad.addColorStop(0.0, '#1f181a');
      grad.addColorStop(0.15, '#33292d');
      grad.addColorStop(0.36, '#403439');
      grad.addColorStop(0.50, '#4a3c42');
      grad.addColorStop(0.64, '#403439');
      grad.addColorStop(0.85, '#33292d');
      grad.addColorStop(1.0, '#1f181a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      pintarPinceladas(ctx, 512, 512, ['#1b1517', '#584a50', '#2d2428', '#6b5b62'], 280, 10, 38, 16, 52, 0.28);
      // Huellas sutiles de rodadura de competición
      ctx.fillStyle = 'rgba(15, 11, 13, 0.20)';
      ctx.fillRect(118, 0, 54, 512);
      ctx.fillRect(340, 0, 54, 512);

      // Líneas centrales blancas discontinuas gruesas estilo circuito pintado a mano
      ctx.fillStyle = '#ffffff';
      for (var dl = 0; dl < 4; dl++) {
        ctx.fillRect(234, dl * 128 + 20, 44, 84);
      }

      // Pianos / bordillos anchos rojo-coral y blanco a ambos lados con bisel sombreado
      var numFranjasP = 8;
      var altoFranjaP = 512 / numFranjasP;
      for (var fp = 0; fp < numFranjasP; fp++) {
        if (fp % 2 === 0) {
          ctx.fillStyle = (fp % 4 === 0) ? '#ef4444' : '#f95b3c';
        } else {
          ctx.fillStyle = '#ffffff';
        }
        ctx.fillRect(0, fp * altoFranjaP, 62, altoFranjaP);
        ctx.fillRect(450, fp * altoFranjaP, 62, altoFranjaP);
      }
      // Sombra de profundidad junto a los bordillos
      var shL = ctx.createLinearGradient(62, 0, 86, 0);
      shL.addColorStop(0, 'rgba(0,0,0,0.42)');
      shL.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shL;
      ctx.fillRect(62, 0, 24, 512);
      var shR = ctx.createLinearGradient(450, 0, 426, 0);
      shR.addColorStop(0, 'rgba(0,0,0,0.42)');
      shR.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shR;
      ctx.fillRect(426, 0, 24, 512);

      ctx.strokeStyle = '#181214';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(3, 0); ctx.lineTo(3, 512);
      ctx.moveTo(62, 0); ctx.lineTo(62, 512);
      ctx.moveTo(450, 0); ctx.lineTo(450, 512);
      ctx.moveTo(509, 0); ctx.lineTo(509, 512);
      ctx.stroke();

      var texPlaneta = new THREE.CanvasTexture(canvas);
      texPlaneta.wrapS = THREE.RepeatWrapping;
      texPlaneta.wrapT = THREE.RepeatWrapping;
      texPlaneta.userData = { shared: true };
      return configurarTexturaHD(texPlaneta, 1, 22);
    } else if (tema === 'CASCADA_SUSI') {
      // Piedra ocre-dorada pintada a mano HD + corriente central azul cerúleo (Lienzo de Susi)
      grad.addColorStop(0.0, '#78350f');
      grad.addColorStop(0.10, '#c27a34');
      grad.addColorStop(0.33, '#fde68a');
      grad.addColorStop(0.41, '#0284c7');
      grad.addColorStop(0.50, '#7dd3fc');
      grad.addColorStop(0.59, '#0284c7');
      grad.addColorStop(0.67, '#fde68a');
      grad.addColorStop(0.90, '#c27a34');
      grad.addColorStop(1.0, '#78350f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      pintarPinceladas(ctx, 512, 512, ['#fffbeb', '#d97706', '#38bdf8', '#92400e', '#bae6fd'], 260, 10, 34, 16, 48, 0.25);
    } else {
      // Calles de Oro bruñido HD con losas reales + franja central Mar de Cristal zafiro
      grad.addColorStop(0.0, '#92400e');
      grad.addColorStop(0.09, '#facc15');
      grad.addColorStop(0.32, '#fef08a');
      grad.addColorStop(0.41, '#0284c7');
      grad.addColorStop(0.50, '#bae6fd');
      grad.addColorStop(0.59, '#0284c7');
      grad.addColorStop(0.68, '#fef08a');
      grad.addColorStop(0.91, '#facc15');
      grad.addColorStop(1.0, '#92400e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      pintarPinceladas(ctx, 512, 512, ['#ffffff', '#fef08a', '#f59e0b', '#7dd3fc', '#d97706'], 240, 10, 34, 14, 46, 0.21);
      // Losas doradas reales sutiles que aportan escala y sensación de velocidad
      ctx.strokeStyle = 'rgba(146, 64, 14, 0.19)';
      ctx.lineWidth = 2.5;
      for (var ly = 0; ly < 8; ly++) {
        var yOro = ly * 64;
        ctx.beginPath();
        ctx.moveTo(40, yOro);
        ctx.lineTo(198, yOro);
        ctx.moveTo(314, yOro);
        ctx.lineTo(472, yOro);
        ctx.stroke();
        var offX = (ly % 2 === 0) ? 118 : 154;
        ctx.beginPath();
        ctx.moveTo(offX, yOro);
        ctx.lineTo(offX, yOro + 64);
        ctx.moveTo(512 - offX, yOro);
        ctx.lineTo(512 - offX, yOro + 64);
        ctx.stroke();
      }
    }

    // Sombra de bisel interior a lo largo de ambos bordillos para dar volumen real a la pista
    var biselIzq = ctx.createLinearGradient(32, 0, 68, 0);
    biselIzq.addColorStop(0, 'rgba(15, 10, 28, 0.34)');
    biselIzq.addColorStop(1, 'rgba(15, 10, 28, 0)');
    ctx.fillStyle = biselIzq;
    ctx.fillRect(32, 0, 36, 512);
    var biselDer = ctx.createLinearGradient(480, 0, 444, 0);
    biselDer.addColorStop(0, 'rgba(15, 10, 28, 0.34)');
    biselDer.addColorStop(1, 'rgba(15, 10, 28, 0)');
    ctx.fillStyle = biselDer;
    ctx.fillRect(444, 0, 36, 512);

    // Reflejos de diamante perlado en la franja central
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    for (var d = 0; d < 4; d++) {
      var cy = d * 128 + 64;
      ctx.beginPath();
      ctx.moveTo(256, cy - 30);
      ctx.lineTo(284, cy);
      ctx.lineTo(256, cy + 30);
      ctx.lineTo(228, cy);
      ctx.closePath();
      ctx.fill();
    }

    var numFranjas = 8;
    var altoFranja = 512 / numFranjas;
    var colorBordeA = (tema === 'BOSQUE_RIO')
      ? '#059669'
      : ((tema === 'MONTE_SION') ? '#9333ea' : ((tema === 'CASCADA_SUSI') ? '#16a34a' : '#dc2626'));
    var colorBordeB = (tema === 'MONTE_SION' || tema === 'CASCADA_SUSI') ? '#fef9c3' : '#ffffff';
    for (var i = 0; i < numFranjas; i++) {
      ctx.fillStyle = (i % 2 === 0) ? colorBordeA : colorBordeB;
      ctx.fillRect(0, i * altoFranja, 32, altoFranja);
      ctx.fillRect(480, i * altoFranja, 32, altoFranja);
      // Línea divisoria entre bloques del piano
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(0, i * altoFranja, 32, 2);
      ctx.fillRect(480, i * altoFranja, 32, 2);
    }

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(38, 0);
    ctx.lineTo(38, 512);
    ctx.moveTo(474, 0);
    ctx.lineTo(474, 512);
    ctx.stroke();

    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(200, 0);
    ctx.lineTo(200, 512);
    ctx.moveTo(312, 0);
    ctx.lineTo(312, 512);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(256, 40);
    ctx.lineTo(256, 216);
    ctx.moveTo(256, 296);
    ctx.lineTo(256, 472);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData = { shared: true };
    return configurarTexturaHD(tex);
  }

  function crearTexturaJardinPorTema(tema) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, 512, 512);
    if (tema === 'MONTE_SION') {
      grad.addColorStop(0, '#4c1d95');
      grad.addColorStop(0.5, '#6d28d9');
      grad.addColorStop(1, '#3b0764');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
      pintarPinceladas(ctx, 512, 512, ['#a855f7', '#f472b6', '#fbcfe8', '#fde047', '#3b0764'], 340, 12, 42, 6, 20, 0.34);
    } else if (tema === 'BOSQUE_RIO') {
      grad.addColorStop(0, '#065f46');
      grad.addColorStop(0.5, '#10b981');
      grad.addColorStop(1, '#047857');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
      pintarPinceladas(ctx, 512, 512, ['#34d399', '#6ee7b7', '#064e3b', '#f472b6', '#fde047'], 380, 10, 38, 6, 18, 0.36);
    } else if (tema === 'CASCADA_SUSI') {
      grad.addColorStop(0, '#15803d');
      grad.addColorStop(0.5, '#22c55e');
      grad.addColorStop(1, '#166534');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
      pintarPinceladas(ctx, 512, 512, ['#4ade80', '#16a34a', '#86efac', '#14532d', '#a16207'], 380, 8, 32, 6, 18, 0.40);
      // Trazos de briznas de hierba fresca y florecillas campestres
      ctx.strokeStyle = 'rgba(20, 83, 45, 0.52)';
      ctx.lineWidth = 3;
      for (var g = 0; g < 110; g++) {
        var gx = ((g * 83 + 23) % 490) + 10;
        var gy = ((g * 131 + 37) % 476) + 22;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + ((g % 3) - 1) * 9, gy - 22);
        ctx.stroke();
      }
      for (var fl = 0; fl < 32; fl++) {
        ctx.fillStyle = (fl % 2 === 0) ? 'rgba(254, 240, 138, 0.82)' : 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.arc(((fl * 97 + 41) % 480) + 16, ((fl * 157 + 19) % 480) + 16, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      grad.addColorStop(0, '#0f3f5c');
      grad.addColorStop(0.5, '#0e7490');
      grad.addColorStop(1, '#065f46');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
      pintarPinceladas(ctx, 512, 512, ['#38bdf8', '#34d399', '#fef08a', '#0c4a6e'], 320, 12, 42, 6, 20, 0.30);
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData = { shared: true };
    return configurarTexturaHD(tex);
  }

  function crearTexturaRioAnimado() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.35, '#06b6d4');
    grad.addColorStop(0.5, '#67e8f9');
    grad.addColorStop(0.65, '#06b6d4');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    pintarPinceladas(ctx, 256, 256, ['#ffffff', '#a5f3fc', '#38bdf8', '#0e7490'], 110, 4, 10, 14, 40, 0.32);

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData = { shared: true };
    return tex;
  }

  function crearTexturaAcantiladoSusi() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    // De marrón siena cálido en lo alto hacia ocre y reflejo dorado-ámbar en la parte baja
    var grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#5c3118');
    grad.addColorStop(0.28, '#8c542b');
    grad.addColorStop(0.62, '#a77438');
    grad.addColorStop(0.84, '#c49a3a');
    grad.addColorStop(1.0, '#966b28');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    pintarPinceladas(ctx, 256, 256, ['#783f1d', '#9f6334', '#be8b3c', '#d8b454', '#522911'], 170, 6, 14, 16, 46, 0.34);

    // Grietas y líneas de contorno pictóricas verticales en marrón oscuro como en el lienzo
    ctx.strokeStyle = 'rgba(63, 28, 10, 0.62)';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    for (var c = 0; c < 11; c++) {
      var bx = 18 + c * 22;
      ctx.beginPath();
      ctx.moveTo(bx, (c % 3) * 14);
      ctx.quadraticCurveTo(bx + ((c % 2 === 0) ? 9 : -9), 115, bx + ((c % 3) - 1) * 8, 224 - (c % 2) * 28);
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.userData = { shared: true };
    return tex;
  }

  function crearTexturaCascadaSusi() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0.0, '#0284c7');
    grad.addColorStop(0.22, '#0ea5e9');
    grad.addColorStop(0.50, '#38bdf8');
    grad.addColorStop(0.78, '#0ea5e9');
    grad.addColorStop(1.0, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    pintarPinceladas(ctx, 256, 256, ['#0284c7', '#38bdf8', '#7dd3fc', '#bae6fd', '#0369a1'], 130, 5, 11, 20, 52, 0.36);

    // Vetas verticales luminosas de espuma viva cayendo sin fin
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.58)';
    ctx.lineWidth = 3.2;
    for (var f = 0; f < 14; f++) {
      var fx = 12 + f * 18;
      var fy = (f * 37) % 256;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy + 58);
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData = { shared: true };
    return tex;
  }

  function crearTexturaBoostPad() {
    var canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');

    var grad = ctx.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.5, '#38bdf8');
    grad.addColorStop(1, '#fef08a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Flechas luminosas de impulso hacia adelante
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    for (var y = 28; y <= 104; y += 36) {
      ctx.beginPath();
      ctx.moveTo(22, y + 18);
      ctx.lineTo(64, y - 12);
      ctx.lineTo(106, y + 18);
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData = { shared: true };
    return tex;
  }

  /**
   * Textura HD luminosa de pista de despegue con flechas chevron doradas/blancas
   * orientadas hacia adelante (+Z en BoxGeometry, y = height en Canvas).
   */
  function crearTexturaRampaVuelo() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0.0, '#075985');
    grad.addColorStop(0.14, '#0284c7');
    grad.addColorStop(0.50, '#0ea5e9');
    grad.addColorStop(0.86, '#0284c7');
    grad.addColorStop(1.0, '#075985');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    // Cuadrícula sutil de energía celeste
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.lineWidth = 2;
    for (var gx = 32; gx < 256; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, 512);
      ctx.stroke();
    }
    for (var gy = 0; gy < 512; gy += 64) {
      ctx.beginPath();
      ctx.moveTo(22, gy);
      ctx.lineTo(234, gy);
      ctx.stroke();
    }

    // Rieles luminosos amarillo oro en ambos bordes laterales
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 0, 18, 512);
    ctx.fillRect(238, 0, 18, 512);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(18, 0, 6, 512);
    ctx.fillRect(232, 0, 6, 512);

    // 4 enormes flechas chevron luminosas apuntando al frente (+Z = abajo en canvas)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var cy = 64; cy <= 448; cy += 128) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(42, cy - 26);
      ctx.lineTo(128, cy + 32);
      ctx.lineTo(214, cy - 26);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(42, cy - 26);
      ctx.lineTo(128, cy + 32);
      ctx.lineTo(214, cy - 26);
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData = { shared: true };
    return configurarTexturaHD(tex);
  }

  /**
   * Cartel superior luminoso del portal de despegue de la Rampa de Vuelo.
   */
  function crearTexturaCartelRampa() {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, '#0f172a');
    grad.addColorStop(0.5, '#0369a1');
    grad.addColorStop(1.0, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 116);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 484, 100);

    // Flechas laterales apuntando hacia arriba (despegue al cielo)
    ctx.fillStyle = '#fde047';
    var xFlechas = [52, 86, 426, 460];
    for (var i = 0; i < xFlechas.length; i++) {
      var fx = xFlechas[i];
      ctx.beginPath();
      ctx.moveTo(fx, 26);
      ctx.lineTo(fx + 18, 58);
      ctx.lineTo(fx + 7, 58);
      ctx.lineTo(fx + 7, 98);
      ctx.lineTo(fx - 7, 98);
      ctx.lineTo(fx - 7, 58);
      ctx.lineTo(fx - 18, 58);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAMPA DE VUELO', 256, 48);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 21px Arial, sans-serif';
    ctx.fillText('IMPULSO HACIA LOS AROS', 256, 88);

    var tex = new THREE.CanvasTexture(canvas);
    tex.userData = { shared: true };
    return configurarTexturaHD(tex);
  }

  /**
   * Textura luminosa de flecha guía sobre el asfalto (apunta hacia +Z / abajo en canvas para BoxGeometry).
   */
  function crearTexturaGuiaCalzada() {
    var canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var ys = [36, 92];
    for (var i = 0; i < ys.length; i++) {
      var cy = ys[i];
      ctx.strokeStyle = 'rgba(20, 184, 166, 0.58)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(22, cy - 16);
      ctx.lineTo(64, cy + 16);
      ctx.lineTo(106, cy - 16);
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(22, cy - 16);
      ctx.lineTo(64, cy + 16);
      ctx.lineTo(106, cy - 16);
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData = { shared: true };
    return configurarTexturaHD(tex);
  }

  /**
   * Señal vial lateral 3D indicando dirección (IZQ/DER) y qué tanto cerrar el giro (1=SUAVE, 2=MEDIA, 3=CERRADA).
   */
  function crearTexturaCartelCurva(dir, nivel) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');

    var estilos = {
      1: { bg: '#064e3b', border: '#34d399', fill: '#a7f3d0', etiqueta: 'SUAVE' },
      2: { bg: '#1e3a8a', border: '#facc15', fill: '#fef08a', etiqueta: 'MEDIA' },
      3: { bg: '#450a0a', border: '#fb923c', fill: '#fde047', etiqueta: 'CERRADA' }
    };
    var est = estilos[nivel] || estilos[1];

    ctx.fillStyle = est.bg;
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = est.border;
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 246, 118);

    var esIzq = (dir === 'IZQ');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var numChev = Math.max(1, Math.min(3, nivel || 1));
    var paso = 44;
    var cxCentro = 128;
    var inicioX = cxCentro - ((numChev - 1) * paso) * 0.5;
    for (var i = 0; i < numChev; i++) {
      var xBase = inicioX + i * paso;
      ctx.strokeStyle = est.fill;
      ctx.lineWidth = 12;
      ctx.beginPath();
      if (esIzq) {
        ctx.moveTo(xBase + 16, 24);
        ctx.lineTo(xBase - 14, 52);
        ctx.lineTo(xBase + 16, 80);
      } else {
        ctx.moveTo(xBase - 16, 24);
        ctx.lineTo(xBase + 14, 52);
        ctx.lineTo(xBase - 16, 80);
      }
      ctx.stroke();
    }

    for (var b = 0; b < 3; b++) {
      ctx.fillStyle = (b < numChev) ? est.border : 'rgba(255,255,255,0.22)';
      ctx.fillRect(30 + b * 32, 95, 26, 14);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(est.etiqueta, 232, 102);

    var tex = new THREE.CanvasTexture(canvas);
    tex.userData = { shared: true };
    return configurarTexturaHD(tex);
  }

  function crearTexturaMeta() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    var ctx = canvas.getContext('2d');
    var cols = 16;
    var rows = 4;
    var w = canvas.width / cols;
    var h = canvas.height / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        ctx.fillStyle = ((r + c) % 2 === 0) ? '#fff9db' : '#581c87';
        ctx.fillRect(c * w, r * h, w, h);
      }
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.userData = { shared: true };
    return tex;
  }

  function asegurarCompartidos() {
    if (compartidos.inicializado) return;

    compartidos.pincelBumpTex = crearTexturaLienzoPinceladas();
    compartidos.roadTexCiudad = crearTexturaCalzadaPorTema('CIUDAD');
    compartidos.roadTexRio = crearTexturaCalzadaPorTema('BOSQUE_RIO');
    compartidos.roadTexSion = crearTexturaCalzadaPorTema('MONTE_SION');
    compartidos.roadTexCascada = crearTexturaCalzadaPorTema('CASCADA_SUSI');
    compartidos.roadTexPlanetaSusi = crearTexturaCalzadaPorTema('PLANETA_SUSI');
    compartidos.grassTexCiudad = crearTexturaJardinPorTema('CIUDAD');
    compartidos.grassTexRio = crearTexturaJardinPorTema('BOSQUE_RIO');
    compartidos.grassTexSion = crearTexturaJardinPorTema('MONTE_SION');
    compartidos.grassTexCascada = crearTexturaJardinPorTema('CASCADA_SUSI');
    compartidos.riverTex = crearTexturaRioAnimado();
    compartidos.cliffTexSusi = crearTexturaAcantiladoSusi();
    compartidos.waterfallTexSusi = crearTexturaCascadaSusi();

    compartidos.roadTex = compartidos.roadTexCiudad;
    compartidos.grassTex = compartidos.grassTexCiudad;
    compartidos.finishTex = crearTexturaMeta();
    compartidos.boostTex = crearTexturaBoostPad();
    compartidos.rampaVueloTex = crearTexturaRampaVuelo();
    compartidos.rampaCartelTex = crearTexturaCartelRampa();
    compartidos.guiaCalzadaTex = crearTexturaGuiaCalzada();
    compartidos.curvaCartelTexs = {
      IZQ_1: crearTexturaCartelCurva('IZQ', 1),
      IZQ_2: crearTexturaCartelCurva('IZQ', 2),
      IZQ_3: crearTexturaCartelCurva('IZQ', 3),
      DER_1: crearTexturaCartelCurva('DER', 1),
      DER_2: crearTexturaCartelCurva('DER', 2),
      DER_3: crearTexturaCartelCurva('DER', 3)
    };

    compartidos.roadMat = new THREE.MeshStandardMaterial({
      map: compartidos.roadTexCiudad,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.085,
      roughness: 0.28,
      metalness: 0.36,
      emissive: 0x854d0e,
      emissiveIntensity: 0.16
    });
    compartidos.roadMat.userData = { shared: true };

    compartidos.shoulderMat = new THREE.MeshStandardMaterial({
      map: compartidos.grassTexCiudad,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.11,
      roughness: 0.82,
      metalness: 0.05,
      emissive: 0x022c22,
      emissiveIntensity: 0.11
    });
    compartidos.shoulderMat.userData = { shared: true };

    compartidos.riverMat = new THREE.MeshStandardMaterial({
      map: compartidos.riverTex,
      color: 0xffffff,
      emissive: 0x0891b2,
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.22,
      transparent: true,
      opacity: 0.92
    });
    compartidos.riverMat.userData = { shared: true };

    compartidos.railMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.28,
      metalness: 0.58,
      emissive: 0x0284c7,
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.72
    });
    compartidos.railMat.userData = { shared: true };

    compartidos.pillarGeo = new THREE.CylinderGeometry(0.44, 0.56, 2.5, 8);
    compartidos.pillarGeo.userData = { shared: true };

    compartidos.pillarMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.04,
      roughness: 0.34,
      metalness: 0.55,
      emissive: 0xb45309,
      emissiveIntensity: 0.24
    });
    compartidos.pillarMat.userData = { shared: true };

    var anchoTotalMeta = window.CK.CONFIG.PISTA.ANCHO + 4;
    compartidos.archGeo = new THREE.CylinderGeometry(0.9, 1.1, 14, 10);
    compartidos.archGeo.userData = { shared: true };

    compartidos.archMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.25,
      metalness: 0.65,
      emissive: 0xca8a04,
      emissiveIntensity: 0.4
    });
    compartidos.archMat.userData = { shared: true };

    compartidos.finishBannerGeo = new THREE.BoxGeometry(anchoTotalMeta, 2.4, 0.6);
    compartidos.finishBannerGeo.userData = { shared: true };

    compartidos.finishBannerMat = new THREE.MeshStandardMaterial({
      map: compartidos.finishTex,
      emissive: 0xffffff,
      emissiveMap: compartidos.finishTex,
      emissiveIntensity: 0.35
    });
    compartidos.finishBannerMat.userData = { shared: true };

    // Generador cacheado de carteles de META temáticos por circuito (512x128, 100% shared: true)
    compartidos.obtenerBannerMetaTematico = function (tema) {
      var clave = tema || 'CIUDAD';
      if (compartidos.finishBannerMats[clave]) {
        return compartidos.finishBannerMats[clave];
      }
      var estilos = {
        CIUDAD: { fondo1: '#1e1b4b', fondo2: '#713f12', borde: '#fde047', damero1: '#fef08a', damero2: '#1e1b4b', titulo: '✦ META · CALLES DE ORO ✦', texto: '#fffbeb' },
        CASCADA_SUSI: { fondo1: '#0c4a6e', fondo2: '#0284c7', borde: '#fbbf24', damero1: '#fef9c3', damero2: '#0369a1', titulo: 'META · PEÑASCOS DE AGUA VIVA', texto: '#ffffff' },
        BOSQUE_RIO: { fondo1: '#064e3b', fondo2: '#047857', borde: '#6ee7b7', damero1: '#ecfdf5', damero2: '#065f46', titulo: '✦ META · RÍO DE AGUA DE VIDA ✦', texto: '#f0fdf4' },
        MONTE_SION: { fondo1: '#3b0764', fondo2: '#7e22ce', borde: '#facc15', damero1: '#fef08a', damero2: '#4c1d95', titulo: '✦ META · MONTE SIÓN ✦', texto: '#fef9c3' },
        CIELOS_COMBATE: { fondo1: '#0f172a', fondo2: '#1d4ed8', borde: '#38bdf8', damero1: '#e0f2fe', damero2: '#1e3a8a', titulo: '★ META · AUTOPISTA DE LOS CIELOS ★', texto: '#f0f9ff' },
        PLANETA_SUSI: { fondo1: '#1e3a8a', fondo2: '#0284c7', borde: '#f97316', damero1: '#ffffff', damero2: '#dc2626', titulo: '★ META · PLANETA AZUL ★', texto: '#ffffff' },
        CRISTALES_ALBA: { fondo1: '#1e1b4b', fondo2: '#581c87', borde: '#c084fc', damero1: '#f3e8ff', damero2: '#312e81', titulo: '◆ META · CRISTALES DEL ALBA ◆', texto: '#faf5ff' },
        FINCA_GRANJA: { fondo1: '#14532d', fondo2: '#15803d', borde: '#fbbf24', damero1: '#fef08a', damero2: '#b91c1c', titulo: '♥ META · FINCA DEL AMOR ♥', texto: '#fffbeb' },
        SENDERO_ESTRELLA: { fondo1: '#991b1b', fondo2: '#15803d', borde: '#facc15', damero1: '#fef08a', damero2: '#dc2626', titulo: '★ META · SENDERO DE LA ESTRELLA ★', texto: '#ffffff' }
      };
      var est = estilos[clave] || estilos.CIUDAD;
      var cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 128;
      var ctx = cv.getContext('2d');

      var g = ctx.createLinearGradient(0, 0, 512, 128);
      g.addColorStop(0, est.fondo1);
      g.addColorStop(0.5, est.fondo2);
      g.addColorStop(1, est.fondo1);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 128);

      // Franjas de cuadros de carrera superior e inferior
      var tamC = 16;
      for (var x = 0; x < 512; x += tamC) {
        var par = ((x / tamC) % 2 === 0);
        ctx.fillStyle = par ? est.damero1 : est.damero2;
        ctx.fillRect(x, 0, tamC, 18);
        ctx.fillStyle = par ? est.damero2 : est.damero1;
        ctx.fillRect(x, 110, tamC, 18);
      }

      // Líneas doradas/temáticas de encuadre
      ctx.fillStyle = est.borde;
      ctx.fillRect(0, 18, 512, 4);
      ctx.fillRect(0, 106, 512, 4);

      ctx.font = '900 28px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillText(est.titulo, 258, 66);
      ctx.fillStyle = est.texto;
      ctx.fillText(est.titulo, 256, 64);

      var tex = new THREE.CanvasTexture(cv);
      tex.userData = { shared: true };
      var mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.38,
        roughness: 0.35
      });
      mat.userData = { shared: true };
      compartidos.finishBannerMats[clave] = mat;
      return mat;
    };

    compartidos.obstacleGeo = new THREE.CylinderGeometry(1.0, 1.25, 3.2, 10);
    compartidos.obstacleGeo.userData = { shared: true };

    compartidos.obstacleMat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      roughness: 0.3,
      metalness: 0.65,
      emissive: 0x9d174d,
      emissiveIntensity: 0.45
    });
    compartidos.obstacleMat.userData = { shared: true };

    compartidos.troncoGeo = new THREE.CylinderGeometry(0.45, 0.7, 3.6, 7);
    compartidos.troncoGeo.userData = { shared: true };

    compartidos.troncoMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.65,
      metalness: 0.2,
      emissive: 0x451a03,
      emissiveIntensity: 0.2
    });
    compartidos.troncoMat.userData = { shared: true };

    compartidos.copaGeo = new THREE.SphereGeometry(2.3, 10, 8);
    compartidos.copaGeo.userData = { shared: true };

    compartidos.copaVerdeMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.05,
      emissive: 0x047857,
      emissiveIntensity: 0.34,
      roughness: 0.42
    });
    compartidos.copaVerdeMat.userData = { shared: true };

    compartidos.copaDoradaMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.05,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
      roughness: 0.35
    });
    compartidos.copaDoradaMat.userData = { shared: true };

    compartidos.copaRosaMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.05,
      emissive: 0xdb2777,
      emissiveIntensity: 0.42,
      roughness: 0.35
    });
    compartidos.copaRosaMat.userData = { shared: true };

    compartidos.edificioGeo = new THREE.BoxGeometry(5.5, 16, 5.5);
    compartidos.edificioGeo.userData = { shared: true };

    compartidos.edificioMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.05,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.36,
      roughness: 0.28,
      metalness: 0.65
    });
    compartidos.edificioMat.userData = { shared: true };

    compartidos.alabastroMat = new THREE.MeshStandardMaterial({
      color: 0xfdf2f8,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.04,
      emissive: 0xa855f7,
      emissiveIntensity: 0.25,
      roughness: 0.24,
      metalness: 0.35
    });
    compartidos.alabastroMat.userData = { shared: true };

    compartidos.cupulaEdificioGeo = new THREE.SphereGeometry(3.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    compartidos.cupulaEdificioGeo.userData = { shared: true };

    compartidos.perlaGeo = new THREE.TorusGeometry(14, 1.3, 8, 22, Math.PI);
    compartidos.perlaGeo.userData = { shared: true };

    compartidos.perlaMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.55,
      roughness: 0.1,
      metalness: 0.3
    });
    compartidos.perlaMat.userData = { shared: true };

    compartidos.perlaOrbeGeo = new THREE.SphereGeometry(1.5, 12, 10);
    compartidos.perlaOrbeGeo.userData = { shared: true };

    compartidos.antorchaPosteGeo = new THREE.CylinderGeometry(0.45, 0.65, 5.2, 8);
    compartidos.antorchaPosteGeo.userData = { shared: true };
    compartidos.antorchaLlamaGeo = new THREE.OctahedronGeometry(1.05, 1);
    compartidos.antorchaLlamaGeo.scale(0.85, 1.45, 0.85);
    compartidos.antorchaLlamaGeo.userData = { shared: true };
    compartidos.antorchaLlamaMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92
    });
    compartidos.antorchaLlamaMat.userData = { shared: true };

    compartidos.nubeBordeGeo = new THREE.SphereGeometry(2.8, 10, 8);
    compartidos.nubeBordeGeo.scale(1.6, 0.65, 1.2);
    compartidos.nubeBordeGeo.userData = { shared: true };
    compartidos.nubeBordeMat = new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      emissive: 0xe9d5ff,
      emissiveIntensity: 0.35,
      roughness: 0.75
    });
    compartidos.nubeBordeMat.userData = { shared: true };

    // Peñascos, Hierba de cima, Rocas basales y Cascada Cerúleo (Lienzo de Susi)
    compartidos.riscoGeo = new THREE.BoxGeometry(11, 22, 11);
    compartidos.riscoGeo.userData = { shared: true };
    compartidos.cliffMatSusi = new THREE.MeshStandardMaterial({
      map: compartidos.cliffTexSusi,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.08,
      roughness: 0.74,
      metalness: 0.06,
      emissive: 0x3b1d0a,
      emissiveIntensity: 0.16
    });
    compartidos.cliffMatSusi.userData = { shared: true };

    compartidos.hierbaCimaGeo = new THREE.BoxGeometry(11.6, 2.2, 11.6);
    compartidos.hierbaCimaGeo.userData = { shared: true };
    compartidos.hierbaSusiMat = new THREE.MeshStandardMaterial({
      map: compartidos.grassTexCascada,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.05,
      color: 0x4ade80,
      emissive: 0x15803d,
      emissiveIntensity: 0.28,
      roughness: 0.65
    });
    compartidos.hierbaSusiMat.userData = { shared: true };

    compartidos.rocaBaseGeo = new THREE.DodecahedronGeometry(3.2, 0);
    compartidos.rocaBaseGeo.userData = { shared: true };
    compartidos.rocaBaseMatSusi = new THREE.MeshStandardMaterial({
      color: 0x7c4a26,
      bumpMap: compartidos.pincelBumpTex,
      bumpScale: 0.07,
      emissive: 0x3f200e,
      emissiveIntensity: 0.14,
      roughness: 0.78
    });
    compartidos.rocaBaseMatSusi.userData = { shared: true };

    compartidos.cascadaMuroGeo = new THREE.BoxGeometry(2.2, 24.5, 11.2);
    compartidos.cascadaMuroGeo.userData = { shared: true };
    compartidos.waterfallMatSusi = new THREE.MeshStandardMaterial({
      map: compartidos.waterfallTexSusi,
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveMap: compartidos.waterfallTexSusi,
      emissiveIntensity: 0.56,
      roughness: 0.16,
      transparent: true,
      opacity: 0.94
    });
    compartidos.waterfallMatSusi.userData = { shared: true };

    // Plataformas Aceleradoras sobre la pista (Chicas y Grandes)
    compartidos.boostPadChicoGeo = new THREE.BoxGeometry(3.6, 0.35, 6.2);
    compartidos.boostPadChicoGeo.rotateX(-0.08);
    compartidos.boostPadChicoGeo.userData = { shared: true };

    compartidos.boostPadGrandeGeo = new THREE.BoxGeometry(7.8, 0.45, 9.5);
    compartidos.boostPadGrandeGeo.rotateX(-0.10);
    compartidos.boostPadGrandeGeo.userData = { shared: true };

    compartidos.boostPadMat = new THREE.MeshStandardMaterial({
      map: compartidos.boostTex,
      emissive: 0x38bdf8,
      emissiveMap: compartidos.boostTex,
      emissiveIntensity: 0.85,
      roughness: 0.15
    });
    compartidos.boostPadMat.userData = { shared: true };

    // Gran Rampa de Vuelo Jet ampliada (21m ancho x 24m largo), guías luminosas y portal aéreo
    compartidos.rampaVueloGeo = new THREE.BoxGeometry(21.0, 1.6, 24.0);
    compartidos.rampaVueloGeo.rotateX(-0.24);
    compartidos.rampaVueloGeo.userData = { shared: true };

    compartidos.rampaVueloMat = new THREE.MeshStandardMaterial({
      map: compartidos.rampaVueloTex,
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveMap: compartidos.rampaVueloTex,
      emissiveIntensity: 1.05,
      roughness: 0.18,
      metalness: 0.35
    });
    compartidos.rampaVueloMat.userData = { shared: true };

    compartidos.rampaGuiaGeo = new THREE.BoxGeometry(16.5, 0.18, 4.8);
    compartidos.rampaGuiaGeo.userData = { shared: true };

    compartidos.rampaPosteGeo = new THREE.CylinderGeometry(0.45, 0.62, 10.6, 8);
    compartidos.rampaPosteGeo.userData = { shared: true };

    compartidos.rampaSenalPosteGeo = new THREE.CylinderGeometry(0.28, 0.38, 3.8, 8);
    compartidos.rampaSenalPosteGeo.userData = { shared: true };

    compartidos.rampaPosteMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.72,
      roughness: 0.25,
      metalness: 0.65
    });
    compartidos.rampaPosteMat.userData = { shared: true };

    compartidos.rampaBalizaGeo = new THREE.SphereGeometry(1.12, 10, 8);
    compartidos.rampaBalizaGeo.userData = { shared: true };

    compartidos.rampaBalizaMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.45,
      roughness: 0.14,
      metalness: 0.2
    });
    compartidos.rampaBalizaMat.userData = { shared: true };

    compartidos.rampaBarraArcoGeo = new THREE.BoxGeometry(24.0, 0.85, 0.72);
    compartidos.rampaBarraArcoGeo.userData = { shared: true };

    compartidos.rampaCartelFondoGeo = new THREE.BoxGeometry(19.6, 3.6, 0.42);
    compartidos.rampaCartelFondoGeo.userData = { shared: true };

    compartidos.rampaCartelFrenteGeo = new THREE.PlaneGeometry(19.2, 3.3);
    compartidos.rampaCartelFrenteGeo.userData = { shared: true };

    compartidos.rampaCartelMat = new THREE.MeshStandardMaterial({
      map: compartidos.rampaCartelTex,
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveMap: compartidos.rampaCartelTex,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.2
    });
    compartidos.rampaCartelMat.userData = { shared: true };

    compartidos.anilloVueloGeo = new THREE.TorusGeometry(9.5, 0.85, 10, 28);
    compartidos.anilloVueloGeo.userData = { shared: true };

    compartidos.anilloVueloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.8
    });
    compartidos.anilloVueloMat.userData = { shared: true };

    compartidos.cristalGeo = new THREE.OctahedronGeometry(2.8, 0);
    compartidos.cristalGeo.userData = { shared: true };

    compartidos.cristalMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.7,
      roughness: 0.1,
      metalness: 0.5
    });
    compartidos.cristalMat.userData = { shared: true };

    // Recursos compartidos para "6. Islas del Planeta Azul (Pista de Susi)"
    compartidos.esferaNaranjaGeo = new THREE.SphereGeometry(1.18, 12, 10);
    compartidos.esferaNaranjaGeo.userData = { shared: true };
    compartidos.esferaNaranjaMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 0.68,
      roughness: 0.24,
      metalness: 0.16
    });
    compartidos.esferaNaranjaMat.userData = { shared: true };

    compartidos.pilarViaductoGeo = new THREE.BoxGeometry(1.65, 26, 1.65);
    compartidos.pilarViaductoGeo.userData = { shared: true };
    compartidos.pilarRojoMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.32,
      roughness: 0.38
    });
    compartidos.pilarRojoMat.userData = { shared: true };
    compartidos.pilarBlancoMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.24,
      roughness: 0.32
    });
    compartidos.pilarBlancoMat.userData = { shared: true };

    // Textura y material pictórico de Mar de Nubes Azules para el arcén y nubes bajo el viaducto
    var nubeCanvas = document.createElement('canvas');
    nubeCanvas.width = 256;
    nubeCanvas.height = 256;
    var nCtx = nubeCanvas.getContext('2d');
    var nGrad = nCtx.createLinearGradient(0, 0, 256, 256);
    nGrad.addColorStop(0.0, '#0284c7');
    nGrad.addColorStop(0.5, '#0ea5e9');
    nGrad.addColorStop(1.0, '#38bdf8');
    nCtx.fillStyle = nGrad;
    nCtx.fillRect(0, 0, 256, 256);
    pintarPinceladas(nCtx, 256, 256, ['#0369a1', '#38bdf8', '#7dd3fc', '#bae6fd', '#0284c7'], 155, 10, 34, 8, 22, 0.38);
    compartidos.nubeMarTexSusi = new THREE.CanvasTexture(nubeCanvas);
    compartidos.nubeMarTexSusi.wrapS = THREE.RepeatWrapping;
    compartidos.nubeMarTexSusi.wrapT = THREE.RepeatWrapping;
    compartidos.nubeMarTexSusi.repeat.set(2, 16);
    compartidos.nubeMarTexSusi.userData = { shared: true };

    compartidos.nubeMarMatSusi = new THREE.MeshStandardMaterial({
      map: compartidos.nubeMarTexSusi,
      color: 0xffffff,
      emissive: 0x0284c7,
      emissiveIntensity: 0.32,
      roughness: 0.42
    });
    compartidos.nubeMarMatSusi.userData = { shared: true };

    compartidos.nubeBaseViaductoGeo = new THREE.SphereGeometry(4.4, 10, 8);
    compartidos.nubeBaseViaductoGeo.userData = { shared: true };
    compartidos.nubeBaseViaductoMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.36,
      roughness: 0.52,
      transparent: true,
      opacity: 0.90
    });
    compartidos.nubeBaseViaductoMat.userData = { shared: true };

    compartidos.islaFlotanteGeo = new THREE.ConeGeometry(7.6, 14.5, 7);
    compartidos.islaFlotanteGeo.rotateX(Math.PI);
    compartidos.islaFlotanteGeo.userData = { shared: true };
    compartidos.islaCimaVerdeGeo = new THREE.CylinderGeometry(7.7, 6.8, 2.3, 8);
    compartidos.islaCimaVerdeGeo.userData = { shared: true };
    compartidos.islaLomaVerdeGeo = new THREE.SphereGeometry(4.4, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
    compartidos.islaLomaVerdeGeo.userData = { shared: true };

    compartidos.palmaTroncoGeo = new THREE.CylinderGeometry(0.42, 0.76, 6.8, 7);
    compartidos.palmaTroncoGeo.userData = { shared: true };
    compartidos.palmaHojaGeo = new THREE.BoxGeometry(4.8, 0.22, 1.2);
    compartidos.palmaHojaGeo.userData = { shared: true };
    compartidos.palmaHojaPuntaGeo = new THREE.BoxGeometry(2.8, 0.18, 0.85);
    compartidos.palmaHojaPuntaGeo.userData = { shared: true };
    compartidos.cocoGeo = new THREE.SphereGeometry(0.48, 8, 8);
    compartidos.cocoGeo.userData = { shared: true };
    compartidos.cocoMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.72
    });
    compartidos.cocoMat.userData = { shared: true };

    compartidos.cascadaIslaGeo = new THREE.BoxGeometry(2.8, 26, 0.9);
    compartidos.cascadaIslaGeo.userData = { shared: true };
    compartidos.arcoTunelRocaGeo = new THREE.TorusGeometry(4.5, 1.85, 8, 16, Math.PI);
    compartidos.arcoTunelRocaGeo.userData = { shared: true };
    compartidos.arcoHuecoGeo = new THREE.CircleGeometry(3.4, 14, 0, Math.PI);
    compartidos.arcoHuecoGeo.userData = { shared: true };
    compartidos.arcoHuecoMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      side: THREE.DoubleSide
    });
    compartidos.arcoHuecoMat.userData = { shared: true };

    // Recursos para el Puente Elevado de Susi (viaducto cruzando por encima con barandal rojo y esferas naranjas)
    compartidos.puenteSusiTableroGeo = new THREE.BoxGeometry(40, 1.4, 5.4);
    compartidos.puenteSusiTableroGeo.userData = { shared: true };
    compartidos.puenteSusiTableroMat = new THREE.MeshStandardMaterial({
      color: 0x3b2f33,
      emissive: 0x1c1618,
      emissiveIntensity: 0.25,
      roughness: 0.65
    });
    compartidos.puenteSusiTableroMat.userData = { shared: true };
    compartidos.puenteSusiRayaGeo = new THREE.BoxGeometry(3.2, 0.16, 0.9);
    compartidos.puenteSusiRayaGeo.userData = { shared: true };
    compartidos.puenteSusiBarandalGeo = new THREE.BoxGeometry(40, 0.38, 0.35);
    compartidos.puenteSusiBarandalGeo.userData = { shared: true };
    compartidos.puenteSusiPosteGeo = new THREE.BoxGeometry(0.45, 2.0, 0.45);
    compartidos.puenteSusiPosteGeo.userData = { shared: true };

    // Recursos compartidos de flechas guía sobre pista y carteles de dirección/intensidad de curva
    compartidos.guiaCalzadaGeo = new THREE.BoxGeometry(5.6, 0.06, 4.6);
    compartidos.guiaCalzadaGeo.userData = { shared: true };
    compartidos.guiaCalzadaMat = new THREE.MeshBasicMaterial({
      map: compartidos.guiaCalzadaTex,
      transparent: true,
      opacity: 0.90,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    compartidos.guiaCalzadaMat.userData = { shared: true };

    compartidos.curvaPosteGeo = new THREE.CylinderGeometry(0.18, 0.24, 4.4, 7);
    compartidos.curvaPosteGeo.userData = { shared: true };
    compartidos.curvaTableroGeo = new THREE.BoxGeometry(5.6, 2.8, 0.22);
    compartidos.curvaTableroGeo.userData = { shared: true };
    compartidos.curvaFrenteGeo = new THREE.PlaneGeometry(5.4, 2.62);
    compartidos.curvaFrenteGeo.userData = { shared: true };
    compartidos.curvaPosteMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x0f172a,
      emissiveIntensity: 0.25,
      roughness: 0.55
    });
    compartidos.curvaPosteMat.userData = { shared: true };
    compartidos.curvaCartelMats = {};
    var clavesCurva = ['IZQ_1', 'IZQ_2', 'IZQ_3', 'DER_1', 'DER_2', 'DER_3'];
    for (var cc = 0; cc < clavesCurva.length; cc++) {
      var ck = clavesCurva[cc];
      var texCk = compartidos.curvaCartelTexs[ck];
      var matCk = new THREE.MeshStandardMaterial({
        map: texCk,
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveMap: texCk,
        emissiveIntensity: 0.55,
        roughness: 0.25
      });
      matCk.userData = { shared: true };
      compartidos.curvaCartelMats[ck] = matCk;
    }

    // Señales viales de curva tipo Chevron (amarillo y negro) para pistas pintadas por Susi
    var cvCh = document.createElement('canvas');
    cvCh.width = 128;
    cvCh.height = 128;
    var ctxCh = cvCh.getContext('2d');
    ctxCh.fillStyle = '#facc15';
    ctxCh.fillRect(0, 0, 128, 128);
    ctxCh.strokeStyle = '#111827';
    ctxCh.lineWidth = 10;
    ctxCh.strokeRect(5, 5, 118, 118);
    ctxCh.fillStyle = '#111827';
    ctxCh.beginPath();
    ctxCh.moveTo(32, 22);
    ctxCh.lineTo(66, 22);
    ctxCh.lineTo(100, 64);
    ctxCh.lineTo(66, 106);
    ctxCh.lineTo(32, 106);
    ctxCh.lineTo(64, 64);
    ctxCh.closePath();
    ctxCh.fill();
    var chevronTex = new THREE.CanvasTexture(cvCh);
    chevronTex.userData = { shared: true };
    compartidos.chevronTex = chevronTex;
    compartidos.chevronPlacaGeo = new THREE.BoxGeometry(2.1, 2.1, 0.16);
    compartidos.chevronPlacaGeo.userData = { shared: true };
    compartidos.chevronPosteGeo = new THREE.CylinderGeometry(0.14, 0.16, 2.6, 6);
    compartidos.chevronPosteGeo.userData = { shared: true };
    compartidos.chevronMat = new THREE.MeshStandardMaterial({
      map: chevronTex,
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
      roughness: 0.42
    });
    compartidos.chevronMat.userData = { shared: true };
    compartidos.chevronPosteMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.5,
      metalness: 0.65
    });
    compartidos.chevronPosteMat.userData = { shared: true };

    // Cañones gemelos de confeti y chispas flanqueando el Arco de Meta
    compartidos.canonTuboGeo = new THREE.CylinderGeometry(0.68, 0.92, 4.2, 12);
    compartidos.canonTuboGeo.userData = { shared: true };
    compartidos.canonBaseGeo = new THREE.BoxGeometry(2.0, 0.9, 2.2);
    compartidos.canonBaseGeo.userData = { shared: true };
    compartidos.canonAroGeo = new THREE.TorusGeometry(0.76, 0.12, 8, 16);
    compartidos.canonAroGeo.rotateX(Math.PI / 2);
    compartidos.canonAroGeo.userData = { shared: true };
    compartidos.canonMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.32,
      metalness: 0.78
    });
    compartidos.canonMat.userData = { shared: true };
    compartidos.canonAroMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.85
    });
    compartidos.canonAroMat.userData = { shared: true };

    // =========================================================================
    // RECURSOS COMPARTIDOS DE PISTA 7: CRISTALES DEL ALBA (Trillion Moments · Susi)
    // =========================================================================
    // 1) Calzada de tablones de madera estelar HD (512x512) con vetas, clavos, bordes dorados-rosados y losas luminosas
    var cvAlbaRoad = document.createElement('canvas');
    cvAlbaRoad.width = 512;
    cvAlbaRoad.height = 512;
    var ctxAR = cvAlbaRoad.getContext('2d');
    ctxAR.fillStyle = '#54382c';
    ctxAR.fillRect(0, 0, 512, 512);
    for (var pl = 0; pl < 8; pl++) {
      var xPl = pl * 64;
      ctxAR.fillStyle = (pl % 2 === 0) ? '#6c4b3a' : '#583b2c';
      ctxAR.fillRect(xPl + 3, 0, 58, 512);
      ctxAR.fillStyle = 'rgba(18, 10, 6, 0.42)';
      ctxAR.fillRect(xPl, 0, 3, 512);
      ctxAR.fillStyle = 'rgba(255, 240, 200, 0.08)';
      ctxAR.fillRect(xPl + 4, 0, 5, 512);
    }
    pintarPinceladas(ctxAR, 512, 512, ['#7c5842', '#472e21', '#8b624b'], 180, 5, 14, 24, 68, 0.18);
    // Juntas transversales de tablones
    ctxAR.strokeStyle = 'rgba(24, 12, 8, 0.34)';
    ctxAR.lineWidth = 3;
    for (var jt = 0; jt < 4; jt++) {
      ctxAR.beginPath();
      ctxAR.moveTo(28, jt * 128 + 16);
      ctxAR.lineTo(484, jt * 128 + 16);
      ctxAR.stroke();
    }
    for (var st = 0; st < 4; st++) {
      ctxAR.fillStyle = 'rgba(254, 240, 138, 0.38)';
      ctxAR.fillRect(216, st * 128 + 24, 80, 68);
      ctxAR.strokeStyle = 'rgba(244, 114, 182, 0.65)';
      ctxAR.lineWidth = 4;
      ctxAR.strokeRect(216, st * 128 + 24, 80, 68);
    }
    ctxAR.fillStyle = '#f472b6';
    ctxAR.fillRect(0, 0, 24, 512);
    ctxAR.fillRect(488, 0, 24, 512);
    ctxAR.fillStyle = '#fef08a';
    ctxAR.fillRect(24, 0, 8, 512);
    ctxAR.fillRect(480, 0, 8, 512);
    var roadTexAlba = new THREE.CanvasTexture(cvAlbaRoad);
    roadTexAlba.wrapS = THREE.RepeatWrapping;
    roadTexAlba.wrapT = THREE.RepeatWrapping;
    roadTexAlba.userData = { shared: true };
    compartidos.roadTexCristalesAlba = configurarTexturaHD(roadTexAlba);

    // 2) Puerta ornamentada tallada (Dibujo #1: Puerta abierta entre nubes y estrellas)
    var cvDoor = document.createElement('canvas');
    cvDoor.width = 128;
    cvDoor.height = 256;
    var ctxD = cvDoor.getContext('2d');
    ctxD.fillStyle = '#7c4a26';
    ctxD.fillRect(0, 0, 128, 256);
    ctxD.strokeStyle = '#fde047';
    ctxD.lineWidth = 5;
    ctxD.strokeRect(8, 8, 112, 240);
    ctxD.strokeRect(20, 24, 88, 92);
    ctxD.strokeRect(20, 134, 88, 96);
    ctxD.fillStyle = '#fef08a';
    ctxD.beginPath();
    ctxD.arc(100, 128, 7, 0, Math.PI * 2);
    ctxD.fill();
    var puertaAlbaTex = new THREE.CanvasTexture(cvDoor);
    puertaAlbaTex.userData = { shared: true };
    compartidos.puertaAlbaTex = puertaAlbaTex;

    // 3) Puerta redonda con ventana en cruz de la Casa-Árbol (Dibujo #3)
    var cvHob = document.createElement('canvas');
    cvHob.width = 128;
    cvHob.height = 128;
    var ctxH = cvHob.getContext('2d');
    ctxH.fillStyle = '#854d0e';
    ctxH.beginPath();
    ctxH.arc(64, 64, 60, 0, Math.PI * 2);
    ctxH.fill();
    ctxH.strokeStyle = '#451a03';
    ctxH.lineWidth = 4;
    for (var lH = 24; lH <= 104; lH += 20) {
      ctxH.beginPath();
      ctxH.moveTo(lH, 6);
      ctxH.lineTo(lH, 122);
      ctxH.stroke();
    }
    ctxH.strokeStyle = '#d97706';
    ctxH.lineWidth = 7;
    ctxH.beginPath();
    ctxH.arc(64, 64, 58, 0, Math.PI * 2);
    ctxH.stroke();
    ctxH.fillStyle = '#fef08a';
    ctxH.beginPath();
    ctxH.arc(64, 38, 13, 0, Math.PI * 2);
    ctxH.fill();
    ctxH.strokeStyle = '#451a03';
    ctxH.lineWidth = 3;
    ctxH.beginPath();
    ctxH.moveTo(64, 25); ctxH.lineTo(64, 51);
    ctxH.moveTo(51, 38); ctxH.lineTo(77, 38);
    ctxH.stroke();
    var casaArbolPuertaTex = new THREE.CanvasTexture(cvHob);
    casaArbolPuertaTex.userData = { shared: true };
    compartidos.casaArbolPuertaTex = casaArbolPuertaTex;

    // 4) Letreros de madera del Poste de Caminos: BURIS LAO / NOREWES / BISMEN (Dibujo #6)
    function crearTexCartelAlba(texto, flecha) {
      var cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 64;
      var c2 = cv.getContext('2d');
      c2.fillStyle = '#b08968';
      c2.fillRect(0, 0, 256, 64);
      c2.strokeStyle = '#451a03';
      c2.lineWidth = 6;
      c2.strokeRect(3, 3, 250, 58);
      c2.fillStyle = '#1e1b4b';
      c2.font = 'bold 30px system-ui, sans-serif';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.fillText((flecha === 'IZQ' ? '◀ ' : '') + texto + (flecha === 'DER' ? ' ▶' : ''), 128, 34);
      var tx = new THREE.CanvasTexture(cv);
      tx.userData = { shared: true };
      return tx;
    }
    compartidos.cartelBurisMat = new THREE.MeshStandardMaterial({ map: crearTexCartelAlba('BURIS LAO', 'DER'), roughness: 0.72 });
    compartidos.cartelBurisMat.userData = { shared: true };
    compartidos.cartelNorewesMat = new THREE.MeshStandardMaterial({ map: crearTexCartelAlba('NOREWES', 'IZQ'), roughness: 0.72 });
    compartidos.cartelNorewesMat.userData = { shared: true };
    compartidos.cartelBismenMat = new THREE.MeshStandardMaterial({ map: crearTexCartelAlba('BISMEN', ''), roughness: 0.72 });
    compartidos.cartelBismenMat.userData = { shared: true };

    compartidos.albaMaderaMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.78 });
    compartidos.albaMaderaMat.userData = { shared: true };
    compartidos.albaPuertaMat = new THREE.MeshStandardMaterial({ map: puertaAlbaTex, roughness: 0.55 });
    compartidos.albaPuertaMat.userData = { shared: true };
    compartidos.albaPortalLuzMat = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    compartidos.albaPortalLuzMat.userData = { shared: true };
    compartidos.albaCasaPuertaMat = new THREE.MeshStandardMaterial({ map: casaArbolPuertaTex, roughness: 0.62 });
    compartidos.albaCasaPuertaMat.userData = { shared: true };
    compartidos.albaPiedraMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 });
    compartidos.albaPiedraMat.userData = { shared: true };
    compartidos.albaTechoCastMat = new THREE.MeshStandardMaterial({ color: 0x4338ca, emissive: 0x312e81, emissiveIntensity: 0.25, roughness: 0.45 });
    compartidos.albaTechoCastMat.userData = { shared: true };
    compartidos.albaVentanaLuzMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    compartidos.albaVentanaLuzMat.userData = { shared: true };
    compartidos.albaVelaMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.24, roughness: 0.58, side: THREE.DoubleSide });
    compartidos.albaVelaMat.userData = { shared: true };
    compartidos.albaMontanaMat = new THREE.MeshStandardMaterial({ color: 0x475569, emissive: 0x312e81, emissiveIntensity: 0.18, roughness: 0.85 });
    compartidos.albaMontanaMat.userData = { shared: true };
    compartidos.albaPinoMat = new THREE.MeshStandardMaterial({ color: 0x166534, emissive: 0x064e3b, emissiveIntensity: 0.22, roughness: 0.72 });
    compartidos.albaPinoMat.userData = { shared: true };

    compartidos.albaMarcoPilarGeo = new THREE.BoxGeometry(1.4, 15.0, 1.4);
    compartidos.albaMarcoPilarGeo.userData = { shared: true };
    compartidos.albaMarcoDintelGeo = new THREE.BoxGeometry(27.0, 2.2, 1.8);
    compartidos.albaMarcoDintelGeo.userData = { shared: true };
    compartidos.albaHojaPuertaGeo = new THREE.BoxGeometry(7.2, 13.8, 0.75);
    compartidos.albaHojaPuertaGeo.userData = { shared: true };
    compartidos.albaPortalVeloGeo = new THREE.PlaneGeometry(24.0, 13.8);
    compartidos.albaPortalVeloGeo.userData = { shared: true };
    compartidos.albaCruzVertGeo = new THREE.BoxGeometry(1.15, 11.5, 1.15);
    compartidos.albaCruzVertGeo.userData = { shared: true };
    compartidos.albaCruzHorizGeo = new THREE.BoxGeometry(6.8, 1.15, 1.15);
    compartidos.albaCruzHorizGeo.userData = { shared: true };
    compartidos.albaMontanaGeo = new THREE.ConeGeometry(22, 46, 5);
    compartidos.albaMontanaGeo.userData = { shared: true };
    compartidos.albaPinoGeo = new THREE.ConeGeometry(3.2, 10.5, 7);
    compartidos.albaPinoGeo.userData = { shared: true };
    compartidos.albaTroncoCasaGeo = new THREE.CylinderGeometry(4.4, 6.2, 12.5, 9);
    compartidos.albaTroncoCasaGeo.userData = { shared: true };
    compartidos.albaRamaCasaGeo = new THREE.CylinderGeometry(1.3, 2.2, 7.5, 7);
    compartidos.albaRamaCasaGeo.userData = { shared: true };
    compartidos.albaTechoCasaGeo = new THREE.ConeGeometry(4.2, 4.2, 4);
    compartidos.albaTechoCasaGeo.rotateY(Math.PI / 4);
    compartidos.albaTechoCasaGeo.userData = { shared: true };
    compartidos.albaPuertaRedondaGeo = new THREE.CylinderGeometry(2.3, 2.3, 0.45, 18);
    compartidos.albaPuertaRedondaGeo.rotateX(Math.PI / 2);
    compartidos.albaPuertaRedondaGeo.userData = { shared: true };
    compartidos.albaCastTorreGeo = new THREE.CylinderGeometry(2.6, 3.0, 13.0, 8);
    compartidos.albaCastTorreGeo.userData = { shared: true };
    compartidos.albaCastAgujaGeo = new THREE.ConeGeometry(3.3, 8.0, 8);
    compartidos.albaCastAgujaGeo.userData = { shared: true };
    compartidos.albaCastCuerpoGeo = new THREE.BoxGeometry(11.0, 11.0, 8.5);
    compartidos.albaCastCuerpoGeo.userData = { shared: true };
    compartidos.albaGaleonCascoGeo = new THREE.BoxGeometry(7.2, 4.2, 18.5);
    compartidos.albaGaleonCascoGeo.userData = { shared: true };
    compartidos.albaGaleonMastilGeo = new THREE.CylinderGeometry(0.45, 0.65, 17.5, 8);
    compartidos.albaGaleonMastilGeo.userData = { shared: true };
    compartidos.albaGaleonVelaGeo = new THREE.BoxGeometry(10.5, 8.5, 0.35);
    compartidos.albaGaleonVelaGeo.userData = { shared: true };
    compartidos.albaCartelTablaGeo = new THREE.BoxGeometry(5.8, 1.35, 0.28);
    compartidos.albaCartelTablaGeo.userData = { shared: true };
    compartidos.albaCartelPosteGeo = new THREE.CylinderGeometry(0.42, 0.48, 9.2, 8);
    compartidos.albaCartelPosteGeo.userData = { shared: true };
    compartidos.albaCabanaGeo = new THREE.BoxGeometry(7.5, 5.0, 6.5);
    compartidos.albaCabanaGeo.userData = { shared: true };
    compartidos.albaCabanaTechoGeo = new THREE.ConeGeometry(6.2, 4.2, 4);
    compartidos.albaCabanaTechoGeo.rotateY(Math.PI / 4);
    compartidos.albaCabanaTechoGeo.userData = { shared: true };

    // === RECURSOS COMPARTIDOS PISTA 8 BONUS: FINCA DEL AMOR · MI ESPECIAL TESORO ===
    // 1) Calzada campestre empedrada cálida HD (512x512) con piedras esculpidas, bordes verde esmeralda y crema
    var cvFincaRoad = document.createElement('canvas');
    cvFincaRoad.width = 512;
    cvFincaRoad.height = 512;
    var ctxFR = cvFincaRoad.getContext('2d');
    var gradFR = ctxFR.createLinearGradient(0, 0, 512, 0);
    gradFR.addColorStop(0.0, '#a68255');
    gradFR.addColorStop(0.18, '#cfa97a');
    gradFR.addColorStop(0.50, '#d8b588');
    gradFR.addColorStop(0.82, '#cfa97a');
    gradFR.addColorStop(1.0, '#a68255');
    ctxFR.fillStyle = gradFR;
    ctxFR.fillRect(0, 0, 512, 512);
    for (var fp = 0; fp < 180; fp++) {
      var fx = (fp * 89) % 428 + 42;
      var fy = (fp * 139) % 490 + 11;
      var rxF = 14 + (fp % 5) * 4;
      var ryF = 8 + (fp % 3) * 3;
      ctxFR.fillStyle = (fp % 3 === 0) ? 'rgba(138, 92, 48, 0.28)' : ((fp % 3 === 1) ? 'rgba(254, 243, 199, 0.28)' : 'rgba(180, 134, 82, 0.24)');
      ctxFR.beginPath();
      ctxFR.ellipse(fx, fy, rxF, ryF, ((fp % 7) - 3) * 0.12, 0, Math.PI * 2);
      ctxFR.fill();
      ctxFR.strokeStyle = 'rgba(104, 66, 32, 0.16)';
      ctxFR.lineWidth = 1.5;
      ctxFR.stroke();
    }
    for (var fd = 0; fd < 4; fd++) {
      ctxFR.fillStyle = 'rgba(254, 249, 195, 0.90)';
      ctxFR.fillRect(244, fd * 128 + 20, 24, 68);
    }
    // Borde empedrado verde esmeralda + línea crema + sombra suave de volumen
    ctxFR.fillStyle = '#16a34a';
    ctxFR.fillRect(0, 0, 28, 512);
    ctxFR.fillRect(484, 0, 28, 512);
    ctxFR.fillStyle = '#fef9c3';
    ctxFR.fillRect(28, 0, 10, 512);
    ctxFR.fillRect(474, 0, 10, 512);
    ctxFR.fillStyle = 'rgba(60, 36, 12, 0.22)';
    ctxFR.fillRect(38, 0, 12, 512);
    ctxFR.fillRect(462, 0, 12, 512);
    var roadTexFinca = new THREE.CanvasTexture(cvFincaRoad);
    roadTexFinca.wrapS = THREE.RepeatWrapping;
    roadTexFinca.wrapT = THREE.RepeatWrapping;
    roadTexFinca.userData = { shared: true };
    compartidos.roadTexFinca = configurarTexturaHD(roadTexFinca);

    // 2) Textura de Sandía Rayada (fiel a la tarjeta de aniversario de Susi)
    var cvSandia = document.createElement('canvas');
    cvSandia.width = 128;
    cvSandia.height = 128;
    var ctxS = cvSandia.getContext('2d');
    ctxS.fillStyle = '#4ade80';
    ctxS.fillRect(0, 0, 128, 128);
    ctxS.fillStyle = '#14532d';
    for (var sr = 0; sr < 8; sr++) {
      var bx = sr * 16;
      ctxS.beginPath();
      ctxS.moveTo(bx, 0);
      for (var sy = 0; sy <= 128; sy += 16) {
        ctxS.lineTo(bx + 3 + Math.sin(sy * 0.14 + sr) * 2.4, sy);
      }
      for (var sy2 = 128; sy2 >= 0; sy2 -= 16) {
        ctxS.lineTo(bx + 10 + Math.sin(sy2 * 0.14 + sr) * 2.4, sy2);
      }
      ctxS.closePath();
      ctxS.fill();
    }
    var sandiaTex = new THREE.CanvasTexture(cvSandia);
    sandiaTex.userData = { shared: true };
    compartidos.fincaSandiaTex = sandiaTex;
    compartidos.fincaSandiaMat = new THREE.MeshStandardMaterial({ map: sandiaTex, roughness: 0.42 });
    compartidos.fincaSandiaMat.userData = { shared: true };

    // 3) Letrero de la Casa Soñada: "Mi Especial Tesoro · SER ❤️"
    var cvLetreroFinca = document.createElement('canvas');
    cvLetreroFinca.width = 512;
    cvLetreroFinca.height = 224;
    var ctxLF = cvLetreroFinca.getContext('2d');
    ctxLF.fillStyle = '#fefce8';
    ctxLF.fillRect(0, 0, 512, 224);
    ctxLF.strokeStyle = '#92400e';
    ctxLF.lineWidth = 14;
    ctxLF.strokeRect(7, 7, 498, 210);
    ctxLF.strokeStyle = '#22c55e';
    ctxLF.lineWidth = 4;
    ctxLF.strokeRect(18, 18, 476, 188);
    ctxLF.fillStyle = '#dc2626';
    ctxLF.font = 'bold 44px Georgia, serif';
    ctxLF.textAlign = 'center';
    ctxLF.textBaseline = 'middle';
    ctxLF.fillText('Mi especial tesoro', 256, 78);
    ctxLF.fillStyle = '#b91c1c';
    ctxLF.font = 'bold 36px system-ui, sans-serif';
    ctxLF.fillText('Te amo · SER  ♥', 256, 134);
    ctxLF.fillStyle = '#15803d';
    ctxLF.font = 'bold 22px system-ui, sans-serif';
    ctxLF.fillText('First year, amadísimo · Nuestra Finca Soñada', 256, 180);
    var letreroFincaTex = new THREE.CanvasTexture(cvLetreroFinca);
    letreroFincaTex.userData = { shared: true };
    compartidos.fincaLetreroTesoroMat = new THREE.MeshStandardMaterial({ map: letreroFincaTex, roughness: 0.55 });
    compartidos.fincaLetreroTesoroMat.userData = { shared: true };

    // 4) Estandarte del Arco Romántico sobre la pista: "First year, amadísimo · Te amo · SER ❤️"
    var cvArcoFinca = document.createElement('canvas');
    cvArcoFinca.width = 1024;
    cvArcoFinca.height = 192;
    var ctxAF = cvArcoFinca.getContext('2d');
    var gradAF = ctxAF.createLinearGradient(0, 0, 1024, 0);
    gradAF.addColorStop(0, '#fefce8');
    gradAF.addColorStop(0.5, '#fffbeb');
    gradAF.addColorStop(1, '#fefce8');
    ctxAF.fillStyle = gradAF;
    ctxAF.fillRect(0, 0, 1024, 192);
    ctxAF.strokeStyle = '#16a34a';
    ctxAF.lineWidth = 12;
    ctxAF.strokeRect(6, 6, 1012, 180);
    ctxAF.strokeStyle = '#dc2626';
    ctxAF.lineWidth = 4;
    ctxAF.strokeRect(18, 18, 988, 156);
    ctxAF.fillStyle = '#dc2626';
    ctxAF.font = 'bold 50px Georgia, serif';
    ctxAF.textAlign = 'center';
    ctxAF.textBaseline = 'middle';
    ctxAF.fillText('First year, amadísimo  ♥  Mi especial tesoro', 512, 68);
    ctxAF.fillStyle = '#15803d';
    ctxAF.font = 'bold 42px system-ui, sans-serif';
    ctxAF.fillText('Te amo  ·  SER  ·  Finca de Nuestros Sueños', 512, 134);
    var arcoFincaTex = new THREE.CanvasTexture(cvArcoFinca);
    arcoFincaTex.userData = { shared: true };
    compartidos.fincaArcoBannerMat = new THREE.MeshStandardMaterial({ map: arcoFincaTex, emissive: 0xfef3c7, emissiveIntensity: 0.14, roughness: 0.45 });
    compartidos.fincaArcoBannerMat.userData = { shared: true };

    // 5) Materiales compartidos de la Finca
    compartidos.fincaCremaMat = new THREE.MeshStandardMaterial({ color: 0xfef9ee, roughness: 0.65 });
    compartidos.fincaCremaMat.userData = { shared: true };
    compartidos.fincaTechoRojoMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.14, roughness: 0.52 });
    compartidos.fincaTechoRojoMat.userData = { shared: true };
    compartidos.fincaGraneroRojoMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x450a0a, emissiveIntensity: 0.12, roughness: 0.6 });
    compartidos.fincaGraneroRojoMat.userData = { shared: true };
    compartidos.fincaBlancoMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    compartidos.fincaBlancoMat.userData = { shared: true };
    compartidos.fincaPajaMat = new THREE.MeshStandardMaterial({ color: 0xd9a83e, emissive: 0x713f12, emissiveIntensity: 0.15, roughness: 0.85 });
    compartidos.fincaPajaMat.userData = { shared: true };
    compartidos.fincaCasitaAzulMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.68 });
    compartidos.fincaCasitaAzulMat.userData = { shared: true };
    compartidos.fincaAspaAzulMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.22, roughness: 0.45 });
    compartidos.fincaAspaAzulMat.userData = { shared: true };
    compartidos.fincaTierraMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
    compartidos.fincaTierraMat.userData = { shared: true };
    compartidos.fincaGirasolMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.28, roughness: 0.45 });
    compartidos.fincaGirasolMat.userData = { shared: true };
    compartidos.fincaGirasolCentroMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
    compartidos.fincaGirasolCentroMat.userData = { shared: true };
    compartidos.fincaSandiaPulpaMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.2, roughness: 0.45 });
    compartidos.fincaSandiaPulpaMat.userData = { shared: true };
    compartidos.fincaSiloMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.72 });
    compartidos.fincaSiloMat.userData = { shared: true };
    compartidos.fincaNaranjaMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.18, roughness: 0.55 });
    compartidos.fincaNaranjaMat.userData = { shared: true };
    compartidos.fincaVerdeClaroMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x14532d, emissiveIntensity: 0.22, roughness: 0.62 });
    compartidos.fincaVerdeClaroMat.userData = { shared: true };
    compartidos.fincaFlorRosaMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xbe185d, emissiveIntensity: 0.24, roughness: 0.45 });
    compartidos.fincaFlorRosaMat.userData = { shared: true };
    compartidos.fincaPielMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.58 });
    compartidos.fincaPielMat.userData = { shared: true };

    // 6) Geometrías compartidas de la Finca
    compartidos.fincaSandiaGeo = new THREE.SphereGeometry(1.15, 14, 10);
    compartidos.fincaSandiaGeo.scale(1.18, 0.92, 0.95);
    compartidos.fincaSandiaGeo.userData = { shared: true };
    compartidos.fincaSandiaRebanadaGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.22, 10, 1, false, 0, Math.PI);
    compartidos.fincaSandiaRebanadaGeo.userData = { shared: true };
    compartidos.fincaVallaPosteGeo = new THREE.BoxGeometry(0.32, 1.85, 0.32);
    compartidos.fincaVallaPosteGeo.userData = { shared: true };
    compartidos.fincaVallaTablaGeo = new THREE.BoxGeometry(0.14, 0.24, 5.4);
    compartidos.fincaVallaTablaGeo.userData = { shared: true };
    compartidos.fincaTalloGeo = new THREE.CylinderGeometry(0.1, 0.14, 2.6, 6);
    compartidos.fincaTalloGeo.userData = { shared: true };
    compartidos.fincaGirasolDiscoGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.18, 12);
    compartidos.fincaGirasolDiscoGeo.rotateX(Math.PI / 2);
    compartidos.fincaGirasolDiscoGeo.userData = { shared: true };
    compartidos.fincaGirasolCentroGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.24, 10);
    compartidos.fincaGirasolCentroGeo.rotateX(Math.PI / 2);
    compartidos.fincaGirasolCentroGeo.userData = { shared: true };
    compartidos.fincaLollipopCopaGeo = new THREE.SphereGeometry(2.4, 12, 10);
    compartidos.fincaLollipopCopaGeo.userData = { shared: true };
    compartidos.fincaLollipopTroncoGeo = new THREE.CylinderGeometry(0.34, 0.52, 4.0, 7);
    compartidos.fincaLollipopTroncoGeo.userData = { shared: true };
    compartidos.fincaFrutaGeo = new THREE.SphereGeometry(0.36, 8, 6);
    compartidos.fincaFrutaGeo.userData = { shared: true };
    compartidos.fincaCasaCuerpoGeo = new THREE.BoxGeometry(13.5, 8.2, 10.2);
    compartidos.fincaCasaCuerpoGeo.userData = { shared: true };
    compartidos.fincaCasaTechoGeo = new THREE.ConeGeometry(10.6, 5.2, 4);
    compartidos.fincaCasaTechoGeo.rotateY(Math.PI / 4);
    compartidos.fincaCasaTechoGeo.userData = { shared: true };
    compartidos.fincaPorcheTechoGeo = new THREE.BoxGeometry(13.2, 0.55, 3.6);
    compartidos.fincaPorcheTechoGeo.userData = { shared: true };
    compartidos.fincaPilarPorcheGeo = new THREE.CylinderGeometry(0.26, 0.3, 4.4, 8);
    compartidos.fincaPilarPorcheGeo.userData = { shared: true };
    compartidos.fincaLetreroPlacaGeo = new THREE.BoxGeometry(7.2, 3.2, 0.36);
    compartidos.fincaLetreroPlacaGeo.userData = { shared: true };
    compartidos.fincaPalapaPlataformaGeo = new THREE.BoxGeometry(7.8, 0.5, 6.2);
    compartidos.fincaPalapaPlataformaGeo.userData = { shared: true };
    compartidos.fincaPalapaPilarGeo = new THREE.CylinderGeometry(0.28, 0.34, 8.6, 8);
    compartidos.fincaPalapaPilarGeo.userData = { shared: true };
    compartidos.fincaPalapaTechoGeo = new THREE.ConeGeometry(6.4, 3.8, 12);
    compartidos.fincaPalapaTechoGeo.userData = { shared: true };
    compartidos.fincaEscaleraPelGeo = new THREE.BoxGeometry(1.3, 0.16, 0.22);
    compartidos.fincaEscaleraPelGeo.userData = { shared: true };
    compartidos.fincaMolinoTorreGeo = new THREE.CylinderGeometry(1.35, 2.75, 14.5, 10);
    compartidos.fincaMolinoTorreGeo.userData = { shared: true };
    compartidos.fincaMolinoAspaGeo = new THREE.BoxGeometry(1.15, 5.8, 0.18);
    compartidos.fincaMolinoAspaGeo.userData = { shared: true };
    compartidos.fincaCasitaCuerpoGeo = new THREE.BoxGeometry(5.6, 4.4, 5.2);
    compartidos.fincaCasitaCuerpoGeo.userData = { shared: true };
    compartidos.fincaCasitaTechoGeo = new THREE.ConeGeometry(4.6, 3.2, 4);
    compartidos.fincaCasitaTechoGeo.rotateY(Math.PI / 4);
    compartidos.fincaCasitaTechoGeo.userData = { shared: true };
    compartidos.fincaSurcoGeo = new THREE.BoxGeometry(11.5, 0.55, 2.2);
    compartidos.fincaSurcoGeo.userData = { shared: true };
    compartidos.fincaGraneroCuerpoGeo = new THREE.BoxGeometry(14.0, 9.5, 12.0);
    compartidos.fincaGraneroCuerpoGeo.userData = { shared: true };
    compartidos.fincaGraneroTechoGeo = new THREE.ConeGeometry(11.4, 5.6, 4);

    // Primitivas compartidas de fauna pacífica (gaviotas/palomas y luciérnagas luminosas)
    compartidos.aveAlaGeo = new THREE.BoxGeometry(1.55, 0.1, 0.56);
    compartidos.aveAlaGeo.userData = { shared: true };
    compartidos.aveCuerpoGeo = new THREE.ConeGeometry(0.28, 1.15, 6);
    compartidos.aveCuerpoGeo.rotateX(Math.PI / 2);
    compartidos.aveCuerpoGeo.userData = { shared: true };
    compartidos.luciernagaGeo = new THREE.SphereGeometry(0.24, 6, 6);
    compartidos.luciernagaGeo.userData = { shared: true };
    compartidos.luciernagaOroMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    compartidos.luciernagaOroMat.userData = { shared: true };
    compartidos.luciernagaVioletaMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
    compartidos.luciernagaVioletaMat.userData = { shared: true };

    // Primitivas compartidas para Atajos 3D de Riesgo/Recompensa en arcenes interiores
    compartidos.atajoPadMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.92,
      roughness: 0.22,
      metalness: 0.35
    });
    compartidos.atajoPadMat.userData = { shared: true };
    compartidos.atajoPosteGeo = new THREE.CylinderGeometry(0.18, 0.22, 3.2, 7);
    compartidos.atajoPosteGeo.userData = { shared: true };
    compartidos.atajoBalizaMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });
    compartidos.atajoBalizaMat.userData = { shared: true };
    compartidos.fincaGraneroTechoGeo.rotateY(Math.PI / 4);
    compartidos.fincaGraneroTechoGeo.userData = { shared: true };
    compartidos.fincaSiloGeo = new THREE.CylinderGeometry(3.2, 3.2, 15.0, 14);
    compartidos.fincaSiloGeo.userData = { shared: true };
    compartidos.fincaSiloCupulaGeo = new THREE.SphereGeometry(3.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    compartidos.fincaSiloCupulaGeo.userData = { shared: true };
    compartidos.fincaHenoGeo = new THREE.CylinderGeometry(1.4, 1.4, 2.4, 12);
    compartidos.fincaHenoGeo.rotateZ(Math.PI / 2);
    compartidos.fincaHenoGeo.userData = { shared: true };
    compartidos.fincaArcoPilarGeo = new THREE.CylinderGeometry(0.65, 0.85, 14.0, 10);
    compartidos.fincaArcoPilarGeo.userData = { shared: true };
    compartidos.fincaArcoBannerGeo = new THREE.BoxGeometry(28.0, 3.4, 0.65);
    compartidos.fincaArcoBannerGeo.userData = { shared: true };
    compartidos.fincaChibiCabezaGeo = new THREE.SphereGeometry(0.62, 10, 8);
    compartidos.fincaChibiCabezaGeo.userData = { shared: true };
    compartidos.fincaChibiCuerpoGeo = new THREE.CylinderGeometry(0.45, 0.62, 1.25, 8);
    compartidos.fincaChibiCuerpoGeo.userData = { shared: true };
    compartidos.fincaSombreroGeo = new THREE.CylinderGeometry(0.55, 1.25, 0.45, 10);
    compartidos.fincaSombreroGeo.userData = { shared: true };

    compartidos.inicializado = true;
  }

  function disposeMaterial(mat) {
    if (!mat || (mat.userData && mat.userData.shared)) return;
    if (mat.map && (!mat.map.userData || !mat.map.userData.shared)) {
      mat.map.dispose();
    }
    if (mat.emissiveMap && (!mat.emissiveMap.userData || !mat.emissiveMap.userData.shared)) {
      mat.emissiveMap.dispose();
    }
    mat.dispose();
  }

  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse(function (node) {
      if (node.geometry && (!node.geometry.userData || !node.geometry.userData.shared)) {
        node.geometry.dispose();
      }
      if (node.material) {
        if (Array.isArray(node.material)) {
          for (var i = 0; i < node.material.length; i++) {
            disposeMaterial(node.material[i]);
          }
        } else {
          disposeMaterial(node.material);
        }
      }
    });
  }

  function crearRNG(semilla) {
    var s = semilla || 777;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function obtenerConfigPista(idPista) {
    var catalogo = window.CK.CONFIG.PISTAS_CATALOGO || [];
    for (var i = 0; i < catalogo.length; i++) {
      if (catalogo[i].id === idPista) return catalogo[i];
    }
    return catalogo[0] || {
      id: 'calles_oro',
      nombre: 'Calles de Oro',
      semilla: 1207,
      radioX: 275,
      radioZ: 215,
      ondulacionY: 3.5,
      tema: 'CIUDAD'
    };
  }

  var Track = {
    curva: null,
    pistaCfg: null,
    longitudTotal: 0,
    totalChunks: 0,
    waypoints: [],
    chunksActivos: {},
    obstaculos: [],
    boostPads: [],
    rampaVuelo: null,
    rampasVuelo: [],
    senalesRampa: [],
    senalesCurva: [],
    guiasPista: [],
    anillosAereos: [],
    scene: null,
    escenaCentralBioma: null,
    modoCalidad: 'ALTA',
    tiempoAnim: 0,

    disposeObject: disposeObject,

    obtenerAnchoCalzada: function () {
      if (this.pistaCfg && typeof this.pistaCfg.anchoCalzada === 'number' && this.pistaCfg.anchoCalzada > 10) {
        return this.pistaCfg.anchoCalzada;
      }
      return (window.CK && window.CK.CONFIG && window.CK.CONFIG.PISTA && window.CK.CONFIG.PISTA.ANCHO) || 24;
    },

    aplicarAnisotropia: function (maxAniso) {
      var val = Math.max(1, Math.min(8, Math.floor(maxAniso || 4)));
      _anisotropiaActual = val;
      if (!compartidos.inicializado) return;
      var clavesTex = [
        'pincelBumpTex', 'roadTexCiudad', 'roadTexRio', 'roadTexSion', 'roadTexCascada',
        'roadTexPlanetaSusi', 'roadTexCristalesAlba', 'roadTexFinca',
        'grassTexCiudad', 'grassTexRio', 'grassTexSion', 'grassTexCascada',
        'riverTex', 'cliffTexSusi', 'waterfallTexSusi', 'finishTex', 'boostTex', 'rampaVueloTex', 'rampaCartelTex', 'guiaCalzadaTex', 'nubeMarTexSusi'
      ];
      for (var i = 0; i < clavesTex.length; i++) {
        var tx = compartidos[clavesTex[i]];
        if (tx) {
          tx.anisotropy = val;
          tx.needsUpdate = true;
        }
      }
      if (compartidos.curvaCartelTexs) {
        var cKeys = Object.keys(compartidos.curvaCartelTexs);
        for (var c = 0; c < cKeys.length; c++) {
          var tc = compartidos.curvaCartelTexs[cKeys[c]];
          if (tc) {
            tc.anisotropy = val;
            tc.needsUpdate = true;
          }
        }
      }
    },

    /**
     * Determina el bioma según la pista elegida y el progreso t para que cada circuito tenga identidad propia.
     */
    obtenerBiomaEnT: function (t) {
      var tn = ((t % 1) + 1) % 1;
      var tema = (this.pistaCfg && this.pistaCfg.tema) || 'CIUDAD';
      if (tema === 'BOSQUE_RIO') {
        if (tn < 0.46) return 'BOSQUE_VIDA';
        if (tn < 0.75) return 'PRADERA_ABIERTA';
        return 'PORTAL_VUELO';
      }
      if (tema === 'MONTE_SION') {
        if (tn < 0.30) return 'CUMBRE_ALABASTRO';
        if (tn < 0.53) return 'JARDIN_COLGANTE';
        if (tn < 0.74) return 'PRADERA_ABIERTA';
        return 'PORTAL_VUELO';
      }
      if (tema === 'CASCADA_SUSI') {
        if (tn < 0.44) return 'CANON_RISCOS';
        if (tn < 0.74) return 'PRADERA_ABIERTA';
        return 'PORTAL_VUELO';
      }
      if (tema === 'PLANETA_SUSI') {
        return 'ISLAS_PLANETA_SUSI';
      }
      if (tema === 'CRISTALES_ALBA') {
        return 'CRISTALES_ALBA';
      }
      if (tema === 'FINCA_GRANJA') {
        return 'FINCA_GRANJA';
      }
      if (tema === 'SENDERO_ESTRELLA') {
        return 'SENDERO_ESTRELLA';
      }
      if (tema === 'CIELOS_COMBATE') {
        if ((tn >= 0.10 && tn < 0.34) || (tn >= 0.42 && tn < 0.66) || tn >= 0.74) {
          return 'PORTAL_VUELO';
        }
        return 'CUMBRE_ALABASTRO';
      }
      // 1. Calles de Oro (CIUDAD)
      if (tn < 0.42) return 'METROPOLI_ORO';
      if (tn < 0.62) return 'BOSQUE_VIDA';
      if (tn < 0.76) return 'PRADERA_ABIERTA';
      return 'PORTAL_VUELO';
    },

    /**
     * Ancho del campo explorable: en Pradera Abierta se expande enormemente (más amplio aún en Río de Vida y Peñascos).
     */
    obtenerAnchoArcenEnT: function (t) {
      var base = window.CK.CONFIG.PISTA.ANCHO_ARCEN || 8.5;
      var tn = ((t % 1) + 1) % 1;
      var tema = (this.pistaCfg && this.pistaCfg.tema) || 'CIUDAD';
      if (tema === 'CIELOS_COMBATE') {
        return base + 14.0;
      }
      if (tema === 'PLANETA_SUSI') {
        return Math.max(5.5, base * 0.65);
      }
      if (tema === 'CRISTALES_ALBA' || tema === 'FINCA_GRANJA') {
        return base + 4.5;
      }
      if (tema === 'SENDERO_ESTRELLA') {
        return base + 3.0;
      }
      var inicioPrad = (tema === 'BOSQUE_RIO' || tema === 'CASCADA_SUSI') ? 0.44 : 0.50;
      var finPrad = 0.74;
      var baseVis = (tema === 'BOSQUE_RIO') ? (base + 24.0) : base;
      if (tn >= inicioPrad && tn <= finPrad) {
        var centro = (inicioPrad + finPrad) * 0.5;
        var semi = Math.max(0.05, (finPrad - inicioPrad) * 0.5);
        var norm = 1.0 - Math.min(1, Math.abs(tn - centro) / semi);
        var extra = (tema === 'BOSQUE_RIO') ? 44.0 : ((tema === 'CASCADA_SUSI') ? 48.0 : 44.0);
        return baseVis + norm * extra;
      }
      return baseVis;
    },

    inicializar: function (scene, modoCalidad, idOPistaSemilla) {
      asegurarCompartidos();
      this.limpiar();

      this.scene = scene;
      this.modoCalidad = modoCalidad || 'ALTA';
      this.tiempoAnim = 0;

      var idPista = (typeof idOPistaSemilla === 'string')
        ? idOPistaSemilla
        : (window.CK.Storage && window.CK.Storage.perfil ? window.CK.Storage.perfil.pistaSeleccionada : 'calles_oro');

      this.pistaCfg = obtenerConfigPista(idPista);
      asegurarCompartidos();

      if (this.pistaCfg && compartidos.roadMat && compartidos.shoulderMat && compartidos.railMat) {
        if (this.pistaCfg.tema === 'BOSQUE_RIO') {
          compartidos.roadMat.map = compartidos.roadTexRio;
          compartidos.roadMat.color.setHex(0xffffff);
          compartidos.roadMat.emissive.setHex(0x064e3b);
          compartidos.shoulderMat.map = compartidos.grassTexRio;
          compartidos.shoulderMat.color.setHex(0xffffff);
          compartidos.shoulderMat.emissive.setHex(0x022c22);
          compartidos.railMat.color.setHex(0x34d399);
          compartidos.railMat.emissive.setHex(0x059669);
          compartidos.cristalMat.color.setHex(0x34d399);
          compartidos.cristalMat.emissive.setHex(0x0d9488);
        } else if (this.pistaCfg.tema === 'MONTE_SION') {
          compartidos.roadMat.map = compartidos.roadTexSion;
          compartidos.roadMat.color.setHex(0xffffff);
          compartidos.roadMat.emissive.setHex(0x6b21a8);
          compartidos.shoulderMat.map = compartidos.grassTexSion;
          compartidos.shoulderMat.color.setHex(0xffffff);
          compartidos.shoulderMat.emissive.setHex(0x3b0764);
          compartidos.railMat.color.setHex(0xfde047);
          compartidos.railMat.emissive.setHex(0xa855f7);
          compartidos.cristalMat.color.setHex(0xf0abfc);
          compartidos.cristalMat.emissive.setHex(0xc026d3);
        } else if (this.pistaCfg.tema === 'CASCADA_SUSI') {
          compartidos.roadMat.map = compartidos.roadTexCascada;
          compartidos.roadMat.color.setHex(0xffffff);
          compartidos.roadMat.emissive.setHex(0x78350f);
          compartidos.shoulderMat.map = compartidos.grassTexCascada;
          compartidos.shoulderMat.color.setHex(0xffffff);
          compartidos.shoulderMat.emissive.setHex(0x14532d);
          compartidos.railMat.color.setHex(0x38bdf8);
          compartidos.railMat.emissive.setHex(0x0284c7);
          compartidos.cristalMat.color.setHex(0x7dd3fc);
          compartidos.cristalMat.emissive.setHex(0x0ea5e9);
        } else if (this.pistaCfg.tema === 'PLANETA_SUSI') {
          compartidos.roadMat.map = compartidos.roadTexPlanetaSusi;
          compartidos.roadMat.color.setHex(0xffffff);
          compartidos.roadMat.emissive.setHex(0x1f191c);
          compartidos.shoulderMat.map = compartidos.grassTexCascada;
          compartidos.shoulderMat.color.setHex(0x38bdf8);
          compartidos.shoulderMat.emissive.setHex(0x0284c7);
          compartidos.railMat.color.setHex(0xfb923c);
          compartidos.railMat.emissive.setHex(0xea580c);
          compartidos.cristalMat.color.setHex(0xfb923c);
          compartidos.cristalMat.emissive.setHex(0xef4444);
        } else if (this.pistaCfg.tema === 'CIELOS_COMBATE') {
          compartidos.roadMat.map = compartidos.roadTexCiudad;
          compartidos.roadMat.color.setHex(0xe0f2fe);
          compartidos.roadMat.emissive.setHex(0x1d4ed8);
          compartidos.shoulderMat.map = compartidos.grassTexCiudad;
          compartidos.shoulderMat.color.setHex(0xbae6fd);
          compartidos.shoulderMat.emissive.setHex(0x0369a1);
          compartidos.railMat.color.setHex(0xfde047);
          compartidos.railMat.emissive.setHex(0x0284c7);
          compartidos.cristalMat.color.setHex(0x38bdf8);
          compartidos.cristalMat.emissive.setHex(0xf59e0b);
        } else if (this.pistaCfg.tema === 'CRISTALES_ALBA') {
          compartidos.roadMat.map = compartidos.roadTexCristalesAlba;
          compartidos.roadMat.color.setHex(0xffffff);
          compartidos.roadMat.emissive.setHex(0x2e1065);
          compartidos.shoulderMat.map = compartidos.grassTexSion;
          compartidos.shoulderMat.color.setHex(0xc4b5fd);
          compartidos.shoulderMat.emissive.setHex(0x1e1b4b);
          compartidos.railMat.color.setHex(0xf472b6);
          compartidos.railMat.emissive.setHex(0x7c3aed);
          compartidos.cristalMat.color.setHex(0xf0abfc);
          compartidos.cristalMat.emissive.setHex(0x38bdf8);
        } else if (this.pistaCfg.tema === 'FINCA_GRANJA') {
          compartidos.roadMat.map = compartidos.roadTexFinca;
          compartidos.roadMat.color.setHex(0xffffff);
          compartidos.roadMat.emissive.setHex(0x3f2a14);
          compartidos.shoulderMat.map = compartidos.grassTexCascada;
          compartidos.shoulderMat.color.setHex(0x86efac);
          compartidos.shoulderMat.emissive.setHex(0x14532d);
          compartidos.railMat.color.setHex(0xfef9c3);
          compartidos.railMat.emissive.setHex(0x854d0e);
          compartidos.cristalMat.color.setHex(0x4ade80);
          compartidos.cristalMat.emissive.setHex(0x16a34a);
        } else if (this.pistaCfg.tema === 'SENDERO_ESTRELLA') {
          var texEst = (window.CK.TrackBiomes && window.CK.TrackBiomes.SENDERO_ESTRELLA && window.CK.TrackBiomes.SENDERO_ESTRELLA.obtenerTexturas)
            ? window.CK.TrackBiomes.SENDERO_ESTRELLA.obtenerTexturas()
            : null;
          compartidos.roadMat.map = (texEst && texEst.roadTex) || compartidos.roadTexFinca;
          compartidos.roadMat.color.setHex(0xffffff);
          compartidos.roadMat.emissive.setHex(0x5c2d0c);
          compartidos.shoulderMat.map = (texEst && texEst.grassTex) || compartidos.grassTexCascada;
          compartidos.shoulderMat.color.setHex(0xffffff);
          compartidos.shoulderMat.emissive.setHex(0x14532d);
          compartidos.railMat.color.setHex(0xfde047);
          compartidos.railMat.emissive.setHex(0xb45309);
          compartidos.cristalMat.color.setHex(0xfacc15);
          compartidos.cristalMat.emissive.setHex(0xf59e0b);
        } else {
          compartidos.roadMat.map = compartidos.roadTexCiudad;
          compartidos.roadMat.color.setHex(0xffffff);
          compartidos.roadMat.emissive.setHex(0x854d0e);
          compartidos.shoulderMat.map = compartidos.grassTexCiudad;
          compartidos.shoulderMat.color.setHex(0xffffff);
          compartidos.shoulderMat.emissive.setHex(0x0c4a6e);
          compartidos.railMat.color.setHex(0xfbbf24);
          compartidos.railMat.emissive.setHex(0x0284c7);
          compartidos.cristalMat.color.setHex(0x67e8f9);
          compartidos.cristalMat.emissive.setHex(0x06b6d4);
        }
        compartidos.railMat.opacity = (this.pistaCfg.tema === 'BOSQUE_RIO') ? 0.36 : 0.72;
        compartidos.railMat.needsUpdate = true;
        compartidos.roadMat.needsUpdate = true;
        compartidos.shoulderMat.needsUpdate = true;
      }

      var rng = crearRNG(this.pistaCfg.semilla || 1207);
      var numPuntos = 36;
      var radioX = this.pistaCfg.radioX || 295;
      var radioZ = this.pistaCfg.radioZ || 205;
      var ondulacionY = this.pistaCfg.ondulacionY || 3.0;
      var puntosControl = [];

      if (this.pistaCfg && this.pistaCfg.tema === 'SENDERO_ESTRELLA') {
        // Trazado 3D cinematográfico a medida con 3 mundos y verdadera Espiral 360° ascendente alrededor del Gran Árbol en (-55, -35)
        var ptsEstrella = [
          [-20, 0.0, -235], [35, 0.0, -235], [90, 0.5, -232], [142, 1.2, -220],
          [190, 2.2, -196], [230, 3.0, -160], [258, 3.5, -114], [274, 3.8, -62],
          [278, 3.6, -8], [270, 3.4, 46], [250, 3.8, 98], [218, 4.8, 144], [176, 6.2, 182],
          [126, 7.8, 212], [70, 9.2, 232], [10, 10.2, 240], [-50, 10.4, 238],
          [-108, 9.8, 224], [-162, 8.8, 198], [-208, 7.5, 160], [-244, 6.0, 112],
          [-266, 4.8, 58], [-272, 3.8, 0], [-260, 3.2, -56], [-232, 3.2, -106],
          [-190, 3.8, -142], [-140, 5.0, -158], [-86, 6.8, -156], [-34, 9.2, -138],
          [8, 12.0, -104], [32, 15.2, -58], [34, 18.4, -6], [14, 21.4, 40],
          [-24, 24.0, 68], [-72, 26.0, 72], [-116, 27.4, 50], [-142, 28.0, 10],
          [-146, 27.2, -38], [-134, 25.0, -88], [-114, 21.2, -138],
          [-90, 15.0, -184], [-62, 7.5, -218], [-38, 2.0, -232]
        ];
        for (var pe = 0; pe < ptsEstrella.length; pe++) {
          puntosControl.push(new THREE.Vector3(ptsEstrella[pe][0], ptsEstrella[pe][1], ptsEstrella[pe][2]));
        }
      } else {
        for (var i = 0; i < numPuntos; i++) {
          var ang = (i / numPuntos) * Math.PI * 2;
          var ondaPista = 0;
          var ondaZ = Math.cos(ang * 2) * 20;
          if (this.pistaCfg.tema === 'BOSQUE_RIO') {
            ondaPista = Math.sin(ang * 2) * 32 + Math.cos(ang * 3) * 16;
            ondaZ = Math.sin(ang * 2) * 26 + Math.cos(ang * 3) * 14;
          } else if (this.pistaCfg.tema === 'MONTE_SION') {
            ondaPista = Math.sin(ang * 3) * 38 + Math.cos(ang * 5) * 14;
            ondaZ = Math.sin(ang * 3) * 28;
          } else if (this.pistaCfg.tema === 'CASCADA_SUSI') {
            ondaPista = Math.sin(ang * 3) * 28 + Math.cos(ang * 2) * 16;
            ondaZ = Math.sin(ang * 4) * 22;
          } else if (this.pistaCfg.tema === 'PLANETA_SUSI') {
            ondaPista = Math.sin(ang * 3) * 34 + Math.cos(ang * 2) * 20;
            ondaZ = Math.cos(ang * 3) * 26;
          } else if (this.pistaCfg.tema === 'CIELOS_COMBATE') {
            ondaPista = Math.sin(ang * 3) * 24 + Math.cos(ang * 2) * 14;
            ondaZ = Math.sin(ang * 2) * 26;
          } else if (this.pistaCfg.tema === 'CRISTALES_ALBA') {
            ondaPista = Math.sin(ang * 3) * 36 + Math.cos(ang * 4) * 18;
            ondaZ = Math.sin(ang * 2) * 30 + Math.cos(ang * 3) * 16;
          } else if (this.pistaCfg.tema === 'FINCA_GRANJA') {
            ondaPista = Math.sin(ang * 3) * 30 + Math.cos(ang * 2) * 20;
            ondaZ = Math.sin(ang * 2) * 26 + Math.cos(ang * 4) * 14;
          } else {
            ondaPista = Math.sin(ang * 2) * 14 + (rng() - 0.5) * 10;
            ondaZ = Math.cos(ang * 2) * 26;
          }

          var rx = radioX + ondaPista;
          var rz = radioZ + ondaZ;
          var x = Math.cos(ang) * rx;
          var z = Math.sin(ang) * rz;
          var y = Math.sin(ang * 2) * ondulacionY + Math.cos(ang * 3) * (ondulacionY * 0.55);
          puntosControl.push(new THREE.Vector3(x, y, z));
        }

        var maxRad = (window.CK.CONFIG.PISTA.MAX_DESVIO_GRADOS * Math.PI) / 180;
        for (var iter = 0; iter < 5; iter++) {
          for (var j = 0; j < numPuntos; j++) {
            var prev = puntosControl[(j - 1 + numPuntos) % numPuntos];
            var curr = puntosControl[j];
            var next = puntosControl[(j + 1) % numPuntos];

            _tmpVecA.subVectors(curr, prev).normalize();
            _tmpVecB.subVectors(next, curr).normalize();
            var dot = Math.max(-1, Math.min(1, _tmpVecA.dot(_tmpVecB)));
            var angulo = Math.acos(dot);

            if (angulo > maxRad * 0.90) {
              curr.x = (prev.x + curr.x * 2 + next.x) * 0.25;
              curr.y = (prev.y + curr.y * 2 + next.y) * 0.25;
              curr.z = (prev.z + curr.z * 2 + next.z) * 0.25;
            }
          }
        }

        puntosControl[0].y = 0;
        puntosControl[1].y *= 0.4;
        puntosControl[numPuntos - 1].y *= 0.4;
      }

      this.curva = new THREE.CatmullRomCurve3(puntosControl, true, 'centripetal', 0.5);
      this.longitudTotal = this.curva.getLength();
      this.totalChunks = Math.max(16, Math.round(this.longitudTotal / window.CK.CONFIG.PISTA.LARGO_CHUNK));

      this.waypoints = [];
      var numMuestras = this.totalChunks * 8;
      for (var k = 0; k < numMuestras; k++) {
        var t = k / numMuestras;
        var pt = this.curva.getPointAt(t);
        var tan = this.curva.getTangentAt(t).normalize();
        var normalLat = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
        this.waypoints.push({
          t: t,
          punto: pt,
          tangente: tan,
          lateral: normalLat
        });
      }

      // 1. Generar Plataformas Aceleradoras (Boost Pads)
      var esPlanetaSusiInit = (this.pistaCfg && this.pistaCfg.tema === 'PLANETA_SUSI');
      var esSenderoEstrellaInit = (this.pistaCfg && this.pistaCfg.tema === 'SENDERO_ESTRELLA');
      var esBosqueRioInit = (this.pistaCfg && this.pistaCfg.tema === 'BOSQUE_RIO');
      var esContemplativaInit = !!(this.pistaCfg && this.pistaCfg.enfoqueContemplativo);
      var escalaAnchoPad = Math.max(1.0, this.obtenerAnchoCalzada() / 24);
      this.boostPads = [];
      if (esSenderoEstrellaInit) {
        // En Sendero de la Estrella: colocar los paneles de impulso de Estrella con flechas animadas EXCLUSIVAMENTE en la subida en espiral del Tramo 3
        var tEstrellasEspiral = [0.63, 0.69, 0.75, 0.81, 0.87];
        for (var se = 0; se < tEstrellasEspiral.length; se++) {
          var tSE = tEstrellasEspiral[se];
          var posSE = new THREE.Vector3();
          var latSE = (se % 2 === 0) ? 0 : ((se % 4 === 1) ? -3.4 : 3.4);
          this.obtenerPosicionEnPista(tSE, latSE, posSE);
          var tanSE = this.getTangente(tSE);
          this.boostPads.push({
            chunkIndex: Math.floor(tSE * this.totalChunks) % this.totalChunks,
            t: tSE,
            esGrande: true,
            posicion: posSE,
            yaw: Math.atan2(tanSE.x, tanSE.z),
            radioSq: 28.0,
            impulsoSeg: 2.0
          });
        }
      } else {
        for (var b = 1; b < this.totalChunks - 1; b += 2) {
          var tBoost = (b + 0.35) / this.totalChunks;
          if (tBoost > 0.74 && tBoost < 0.88) continue;
          if (esPlanetaSusiInit && tBoost > 0.24 && tBoost < 0.38) continue;
          var esGrande = (b % 4 === 1);
          var offsetB = esGrande ? 0 : (((b % 3) - 1) * 5.2 * escalaAnchoPad);
          var posB = new THREE.Vector3();
          this.obtenerPosicionEnPista(tBoost, offsetB, posB);
          var tanB = this.getTangente(tBoost);
          this.boostPads.push({
            chunkIndex: b,
            t: tBoost,
            esGrande: esGrande,
            posicion: posB,
            yaw: Math.atan2(tanB.x, tanB.z),
            radioSq: esGrande ? 22.0 : 11.0,
            impulsoSeg: esGrande ? 1.8 : 1.1
          });
        }

        // Añadir 3 Boost Pads extra en la Pradera Abierta (en Planeta Azul se colocan sobre trazada rápida del viaducto)
        var tPradera = [0.54, 0.60, 0.66];
        var ladosPradera = esPlanetaSusiInit ? [-5.5, 5.5, 0] : [-22, 24, -26];
        for (var bp = 0; bp < tPradera.length; bp++) {
          var posP = new THREE.Vector3();
          this.obtenerPosicionEnPista(tPradera[bp], ladosPradera[bp], posP);
          var tanP = this.getTangente(tPradera[bp]);
          var cIdxP = Math.floor(tPradera[bp] * this.totalChunks) % this.totalChunks;
          this.boostPads.push({
            chunkIndex: cIdxP,
            t: tPradera[bp],
            esGrande: true,
            posicion: posP,
            yaw: Math.atan2(tanP.x, tanP.z),
            radioSq: 25.0,
            impulsoSeg: 2.2
          });
        }
      }

      // 1b. Atajos 3D de Riesgo/Recompensa en arcenes (premian turbo guardado, derrape o habilidad de Moisés)
      var mapaAtajos = window.CK.CONFIG && window.CK.CONFIG.ATAJOS_PISTAS;
      var listaAtajos = (mapaAtajos && mapaAtajos[this.idPistaActual]) ? mapaAtajos[this.idPistaActual] : [];
      for (var ai = 0; ai < listaAtajos.length; ai++) {
        var cfgAt = listaAtajos[ai];
        var posAt = new THREE.Vector3();
        this.obtenerPosicionEnPista(cfgAt.t, cfgAt.lateral, posAt);
        var tanAt = this.getTangente(cfgAt.t);
        var cIdxAt = Math.floor(cfgAt.t * this.totalChunks) % this.totalChunks;
        this.boostPads.push({
          chunkIndex: cIdxAt,
          t: cfgAt.t,
          esGrande: true,
          esAtajo: true,
          nombreAtajo: cfgAt.nombre || 'Atajo Secreto',
          posicion: posAt,
          yaw: Math.atan2(tanAt.x, tanAt.z),
          radioSq: 28.0,
          impulsoSeg: 2.6
        });
      }

      // 2. Generar Rampas de Vuelo Jet y Anillos Gigantes en el Aire
      var esCielosCombate = (this.pistaCfg && this.pistaCfg.tema === 'CIELOS_COMBATE');
      var esPlanetaSusi = (this.pistaCfg && this.pistaCfg.tema === 'PLANETA_SUSI');
      var esMonteSion = (this.pistaCfg && this.pistaCfg.tema === 'MONTE_SION');
      this.rampasVuelo = [];
      this.senalesRampa = [];
      this.anillosAereos = [];

      var selfTrack = this;
      function agregarSenalesYPreBoostRampa(tRampaBase) {
        // Boost Pad grande justo antes de la rampa para despegar a máxima velocidad
        var tPreBoost = (tRampaBase - 0.036 + 1) % 1;
        var posPre = new THREE.Vector3();
        selfTrack.obtenerPosicionEnPista(tPreBoost, 0, posPre);
        var tanPre = selfTrack.getTangente(tPreBoost);
        selfTrack.boostPads.push({
          chunkIndex: Math.floor(tPreBoost * selfTrack.totalChunks) % selfTrack.totalChunks,
          t: tPreBoost,
          esGrande: true,
          posicion: posPre,
          yaw: Math.atan2(tanPre.x, tanPre.z),
          radioSq: 30.0,
          impulsoSeg: 2.1
        });

        // Dos tiras luminosas de flechas + balizas de pista anticipando la rampa
        var offsSenal = [0.024, 0.012];
        for (var sIdx = 0; sIdx < offsSenal.length; sIdx++) {
          var tSen = (tRampaBase - offsSenal[sIdx] + 1) % 1;
          var posSen = new THREE.Vector3();
          selfTrack.obtenerPosicionEnPista(tSen, 0, posSen);
          var tanSen = selfTrack.getTangente(tSen);
          selfTrack.senalesRampa.push({
            chunkIndex: Math.floor(tSen * selfTrack.totalChunks) % selfTrack.totalChunks,
            t: tSen,
            posicion: posSen,
            yaw: Math.atan2(tanSen.x, tanSen.z)
          });
        }
      }

      if (esCielosCombate || esPlanetaSusi) {
        // 3 rampas largas en Autopista de los Cielos; 2 vuelos escénicos entre islas flotantes en Planeta Azul de Susi
        var tRampasCielo = esCielosCombate ? [0.12, 0.44, 0.76] : [0.28, 0.76];
        var offsAnillos = esCielosCombate ? [0.04, 0.08, 0.125, 0.17] : [0.035, 0.075, 0.115];
        var altsAnillosCielo = esCielosCombate ? [11.5, 19.0, 21.2, 15.5] : [12.5, 19.5, 14.5];
        var durVueloCfg = esCielosCombate ? 5.5 : 4.9;
        var altVueloCfg = esCielosCombate ? 21.5 : 20.0;

        for (var rIdx = 0; rIdx < tRampasCielo.length; rIdx++) {
          var tR = tRampasCielo[rIdx];
          var posR = new THREE.Vector3();
          this.obtenerPosicionEnPista(tR, 0, posR);
          var tanR = this.getTangente(tR);
          this.rampasVuelo.push({
            chunkIndex: Math.floor(tR * this.totalChunks) % this.totalChunks,
            t: tR,
            posicion: posR,
            yaw: Math.atan2(tanR.x, tanR.z),
            radioSq: 138.0,
            duracionVuelo: durVueloCfg,
            alturaMax: altVueloCfg
          });

          agregarSenalesYPreBoostRampa(tR);

          for (var aC = 0; aC < offsAnillos.length; aC++) {
            var tAn = (tR + offsAnillos[aC]) % 1;
            var posAn = new THREE.Vector3();
            this.obtenerPosicionEnPista(tAn, 0, posAn);
            posAn.y += altsAnillosCielo[aC];
            var tanAn = this.getTangente(tAn);
            this.anillosAereos.push({
              chunkIndex: Math.floor(tAn * this.totalChunks) % this.totalChunks,
              t: tAn,
              posicion: posAn,
              yaw: Math.atan2(tanAn.x, tanAn.z),
              radioSq: 120.0
            });
          }
        }
        this.rampaVuelo = this.rampasVuelo[0] || null;
      } else if (esSenderoEstrellaInit) {
        // En Sendero de la Estrella la subida y descenso en espiral se recorren sobre su viaducto continuo sin saltos bruscos
        this.rampaVuelo = null;
      } else {
        var tRampa = 0.76;
        var posRampa = new THREE.Vector3();
        this.obtenerPosicionEnPista(tRampa, 0, posRampa);
        var tanRampa = this.getTangente(tRampa);
        this.rampaVuelo = {
          chunkIndex: Math.floor(tRampa * this.totalChunks) % this.totalChunks,
          t: tRampa,
          posicion: posRampa,
          yaw: Math.atan2(tanRampa.x, tanRampa.z),
          radioSq: 138.0,
          duracionVuelo: 4.6,
          alturaMax: 19.5
        };
        this.rampasVuelo.push(this.rampaVuelo);
        agregarSenalesYPreBoostRampa(tRampa);

        var tAnillos = esMonteSion ? [0.785, 0.815, 0.845, 0.875] : [0.79, 0.825, 0.86];
        var alturasAnillos = esMonteSion ? [12.5, 18.0, 18.5, 12.0] : [14.5, 19.5, 14.0];
        for (var a = 0; a < tAnillos.length; a++) {
          var posAnillo = new THREE.Vector3();
          this.obtenerPosicionEnPista(tAnillos[a], 0, posAnillo);
          posAnillo.y += alturasAnillos[a];
          var tanAnillo = this.getTangente(tAnillos[a]);
          this.anillosAereos.push({
            chunkIndex: Math.floor(tAnillos[a] * this.totalChunks) % this.totalChunks,
            t: tAnillos[a],
            posicion: posAnillo,
            yaw: Math.atan2(tanAnillo.x, tanAnillo.z),
            radioSq: 110.0
          });
        }
      }

      // 3. Obstáculos sólidos en arcenes exteriores (despejados en Autopista de los Cielos, Sendero de la Estrella y pistas contemplativas como Río de Vida)
      this.obstaculos = [];
      if (!esCielosCombate && !esSenderoEstrellaInit && !esBosqueRioInit && !esContemplativaInit) {
        for (var c = 3; c < this.totalChunks - 2; c++) {
          if (c % 5 === 0) {
            var tObs = (c + 0.5) / this.totalChunks;
            if (tObs > 0.74 && tObs < 0.89) continue;
            var lado = ((c % 2 === 0) ? 1 : -1) * (this.obtenerAnchoCalzada() * 0.5 + 2.4);
            var posObs = new THREE.Vector3();
            this.obtenerPosicionEnPista(tObs, lado, posObs);
            this.obstaculos.push({
              chunkIndex: c,
              t: tObs,
              offsetLateral: lado,
              posicion: posObs,
              radio: 1.2
            });
          }
        }
      }

      // 4. Flechas guía sobre la calzada (en pistas contemplativas) y señales 3D de dirección e intensidad de curva
      this.guiasPista = [];
      this.senalesCurva = [];
      var anchoMitadCurva = this.obtenerAnchoCalzada() * 0.5;
      var selfG = this;
      function cercaDeRampa(tCheck) {
        if (!selfG.rampasVuelo) return false;
        for (var rr = 0; rr < selfG.rampasVuelo.length; rr++) {
          var dR = Math.abs(selfG.rampasVuelo[rr].t - tCheck);
          if (dR > 0.5) dR = 1.0 - dR;
          if (dR < 0.03) return true;
        }
        return false;
      }

      if (esContemplativaInit) {
        for (var gc = 0; gc < this.totalChunks; gc++) {
          var fracsG = [0.25, 0.75];
          for (var gf = 0; gf < fracsG.length; gf++) {
            var tG = (gc + fracsG[gf]) / this.totalChunks;
            if (tG < 0.025 || tG > 0.975 || cercaDeRampa(tG)) continue;
            var tanG0 = this.getTangente(tG);
            var tanG1 = this.getTangente((tG + 0.034) % 1);
            var yawG0 = Math.atan2(tanG0.x, tanG0.z);
            var yawG1 = Math.atan2(tanG1.x, tanG1.z);
            var dG = yawG1 - yawG0;
            while (dG > Math.PI) dG -= Math.PI * 2;
            while (dG < -Math.PI) dG += Math.PI * 2;
            var latApex = (Math.abs(dG) > 0.07)
              ? (-Math.sign(dG) * Math.min(anchoMitadCurva * 0.42, Math.abs(dG) * 16))
              : 0;
            var posG = new THREE.Vector3();
            this.obtenerPosicionEnPista(tG, latApex, posG);
            this.guiasPista.push({
              chunkIndex: gc,
              t: tG,
              posicion: posG,
              yaw: yawG0
            });
          }
        }
      }

      // Señales 3D laterales de curva (todas en enfoqueContemplativo; curvas medias/cerradas en el resto)
      var umbralSenalCurva = esContemplativaInit ? 0.10 : 0.22;
      for (var sc = 1; sc < this.totalChunks - 1; sc++) {
        var tS = (sc + 0.2) / this.totalChunks;
        if (esSenderoEstrellaInit && tS < 0.31) continue; // Respetar paredes del puente cubierto en Tramo 1
        if (cercaDeRampa(tS)) continue;
        var tanS0 = this.getTangente(tS);
        var tanS1 = this.getTangente((tS + 0.044) % 1);
        var yawS0 = Math.atan2(tanS0.x, tanS0.z);
        var yawS1 = Math.atan2(tanS1.x, tanS1.z);
        var dS = yawS1 - yawS0;
        while (dS > Math.PI) dS -= Math.PI * 2;
        while (dS < -Math.PI) dS += Math.PI * 2;
        var absDS = Math.abs(dS);
        if (absDS < umbralSenalCurva) continue;

        var dirS = (dS > 0) ? 'IZQ' : 'DER';
        var nivelS = (absDS >= 0.38) ? 3 : ((absDS >= 0.22) ? 2 : 1);
        var ladoSigno = (dirS === 'IZQ') ? 1 : -1;
        var offsetBordeS = ladoSigno * (anchoMitadCurva + 1.4);
        var posS = new THREE.Vector3();
        this.obtenerPosicionEnPista(tS, offsetBordeS, posS);
        this.senalesCurva.push({
          chunkIndex: sc,
          t: tS,
          claveMat: dirS + '_' + nivelS,
          ladoSigno: ladoSigno,
          posicion: posS,
          yaw: yawS0
        });
      }

      if (esSenderoEstrellaInit && window.CK.TrackBiomes && window.CK.TrackBiomes.SENDERO_ESTRELLA && window.CK.TrackBiomes.SENDERO_ESTRELLA.construirEscenaCentral) {
        this.escenaCentralBioma = window.CK.TrackBiomes.SENDERO_ESTRELLA.construirEscenaCentral(this.scene, this, this.modoCalidad);
      }

      this.actualizarStreaming(0);
    },

    getPuntoEn: function (t, target) {
      var tNorm = ((t % 1) + 1) % 1;
      if (target) return this.curva.getPointAt(tNorm, target);
      return this.curva.getPointAt(tNorm);
    },

    getTangente: function (t, target) {
      var tNorm = ((t % 1) + 1) % 1;
      if (target) return this.curva.getTangentAt(tNorm, target).normalize();
      return this.curva.getTangentAt(tNorm).normalize();
    },

    /**
     * Calcula la curvatura próxima del circuito, desvío de carril y proximidad de la Rampa de Vuelo
     * para el copiloto virtual (Ángel). Cero asignaciones por frame si se pasa out.
     */
    analizarProximoTramo: function (tActual, out, velocidadActual, lateralActual) {
      var res = out || {};
      res.angulo = 0;
      res.direccion = 'RECTA';
      res.severidad = 'RECTA';
      res.intensidad = 0;
      res.desvioOrilla = 0;
      res.esContemplativa = !!(this.pistaCfg && this.pistaCfg.enfoqueContemplativo);
      res.rampaCerca = false;
      if (!this.curva) return res;

      var tNorm = ((tActual % 1) + 1) % 1;
      var vel = Math.max(28, Math.abs(velocidadActual || 42));
      var longPista = this.longitudTotal || 1700;
      // Anticipación dinámica ~1.4s y ~2.5s según la velocidad real del kart
      var dtNear = Math.min(0.068, Math.max(0.028, (vel * 1.4) / longPista));
      var dtFar = Math.min(0.115, dtNear * 1.85);

      this.getTangente(tNorm, _tmpVecA);
      this.getTangente((tNorm + dtNear) % 1, _tmpVecB);
      this.getTangente((tNorm + dtFar) % 1, _tmpVecC);

      var yaw0 = Math.atan2(_tmpVecA.x, _tmpVecA.z);
      var yawNear = Math.atan2(_tmpVecB.x, _tmpVecB.z);
      var yawFar = Math.atan2(_tmpVecC.x, _tmpVecC.z);

      var dNear = yawNear - yaw0;
      while (dNear > Math.PI) dNear -= Math.PI * 2;
      while (dNear < -Math.PI) dNear += Math.PI * 2;

      var dFar = yawFar - yawNear;
      while (dFar > Math.PI) dFar -= Math.PI * 2;
      while (dFar < -Math.PI) dFar += Math.PI * 2;

      var dEfectivo = Math.abs(dNear) >= 0.10 ? dNear : (Math.abs(dFar) >= 0.18 ? dFar * 0.85 : 0);
      res.angulo = dEfectivo;
      var absAng = Math.abs(dEfectivo);
      res.intensidad = Math.min(1, absAng / 0.55);
      if (absAng >= 0.38) {
        res.severidad = 'CERRADA';
        res.direccion = (dEfectivo > 0) ? 'IZQ' : 'DER';
      } else if (absAng >= 0.22) {
        res.severidad = 'MEDIA';
        res.direccion = (dEfectivo > 0) ? 'IZQ' : 'DER';
      } else if (absAng >= 0.10) {
        res.severidad = 'SUAVE';
        res.direccion = (dEfectivo > 0) ? 'IZQ' : 'DER';
      }

      if (typeof lateralActual === 'number' && isFinite(lateralActual)) {
        var anchoMitadTrack = this.obtenerAnchoCalzada() * 0.5;
        if (Math.abs(lateralActual) > anchoMitadTrack * 0.76) {
          res.desvioOrilla = (lateralActual < 0) ? -1 : 1;
        }
      }

      var listaRampas = (this.rampasVuelo && this.rampasVuelo.length) ? this.rampasVuelo : (this.rampaVuelo ? [this.rampaVuelo] : []);
      var margenRampa = Math.max(0.068, dtNear * 1.85);
      for (var rC = 0; rC < listaRampas.length; rC++) {
        var diffRampa = (listaRampas[rC].t - tNorm + 1) % 1;
        if (diffRampa > 0.002 && diffRampa < margenRampa) {
          res.rampaCerca = true;
          break;
        }
      }
      return res;
    },

    obtenerPosicionEnPista: function (t, offsetLateral, target) {
      var out = target || new THREE.Vector3();
      this.getPuntoEn(t, out);
      this.getTangente(t, _tmpVecA);
      _tmpVecB.set(-_tmpVecA.z, 0, _tmpVecA.x).normalize();
      out.addScaledVector(_tmpVecB, offsetLateral || 0);
      return out;
    },

    getProgreso: function (posicion, resultadoOut, hintT) {
      var total = this.waypoints.length;
      var mejorIdx = 0;
      var mejorDistSq = Infinity;

      if (typeof hintT === 'number' && isFinite(hintT)) {
        var centroIdx = Math.floor((((hintT % 1) + 1) % 1) * total);
        var ventana = Math.max(12, Math.floor(total * 0.08));
        for (var d = -ventana; d <= ventana; d++) {
          var idx = (centroIdx + d + total) % total;
          var wp = this.waypoints[idx];
          var dx = posicion.x - wp.punto.x;
          var dz = posicion.z - wp.punto.z;
          var distSq = dx * dx + dz * dz;
          if (distSq < mejorDistSq) {
            mejorDistSq = distSq;
            mejorIdx = idx;
          }
        }
      }

      if (mejorDistSq > 3600) {
        mejorDistSq = Infinity;
        var usarPesoAltura = !!(this.pistaCfg && this.pistaCfg.tema === 'SENDERO_ESTRELLA');
        for (var i = 0; i < total; i++) {
          var wpAll = this.waypoints[i];
          var dxAll = posicion.x - wpAll.punto.x;
          var dzAll = posicion.z - wpAll.punto.z;
          var dyAll = usarPesoAltura ? (posicion.y - wpAll.punto.y) : 0;
          var distSqAll = dxAll * dxAll + dzAll * dzAll + dyAll * dyAll * 4.0;
          if (distSqAll < mejorDistSq) {
            mejorDistSq = distSqAll;
            mejorIdx = i;
          }
        }
      }

      var baseWp = this.waypoints[mejorIdx];
      var nextWp = this.waypoints[(mejorIdx + 1) % total];

      _tmpVecA.subVectors(nextWp.punto, baseWp.punto);
      var segLenSq = Math.max(0.0001, _tmpVecA.lengthSq());
      _tmpVecB.subVectors(posicion, baseWp.punto);
      var frac = Math.max(0, Math.min(1, _tmpVecB.dot(_tmpVecA) / segLenSq));

      var tExacto = (mejorIdx + frac) / total;
      if (tExacto >= 1) tExacto -= 1;

      var lat = _tmpVecB.x * baseWp.lateral.x + _tmpVecB.z * baseWp.lateral.z;
      var alturaPista = baseWp.punto.y + (nextWp.punto.y - baseWp.punto.y) * frac;

      var out = resultadoOut || {};
      out.t = tExacto;
      out.lateral = lat;
      out.altura = alturaPista;
      out.chunkIndex = Math.floor(tExacto * this.totalChunks) % this.totalChunks;
      out.tangente = baseWp.tangente;
      out.normalLateral = baseWp.lateral;
      out.puntoCentro = baseWp.punto;
      out.anchoArcen = this.obtenerAnchoArcenEnT(tExacto);
      out.bioma = this.obtenerBiomaEnT(tExacto);
      return out;
    },

    getWaypoints: function () {
      return this.waypoints;
    },

    actualizarStreaming: function (tJugador) {
      if (!this.curva || !this.scene) return;
      var cfgCal = window.CK.CONFIG.CALIDAD[this.modoCalidad] || window.CK.CONFIG.CALIDAD.ALTA;
      var adelante = cfgCal.chunksAdelante || window.CK.CONFIG.PISTA.SEGMENTOS_VISIBLES;
      var atras = cfgCal.chunksAtras || 3;

      var chunkActual = Math.floor((((tJugador % 1) + 1) % 1) * this.totalChunks) % this.totalChunks;
      var necesarios = {};

      for (var offset = -atras; offset <= adelante; offset++) {
        var idx = (chunkActual + offset + this.totalChunks) % this.totalChunks;
        necesarios[idx] = true;
        if (!this.chunksActivos[idx]) {
          this.chunksActivos[idx] = this.construirChunk(idx);
          this.scene.add(this.chunksActivos[idx]);
        }
      }

      var indicesActivos = Object.keys(this.chunksActivos);
      for (var i = 0; i < indicesActivos.length; i++) {
        var k = indicesActivos[i];
        if (!necesarios[k]) {
          var grupo = this.chunksActivos[k];
          this.scene.remove(grupo);
          disposeObject(grupo);
          delete this.chunksActivos[k];
        }
      }
    },

    crearArbolDeLaVida: function (tipoColor, frondoso) {
      var arbol = new THREE.Group();
      var tronco = new THREE.Mesh(compartidos.troncoGeo, compartidos.troncoMat);
      tronco.position.y = 1.8;
      arbol.add(tronco);

      var matCopa = compartidos.copaVerdeMat;
      if (tipoColor === 1) matCopa = compartidos.copaDoradaMat;
      else if (tipoColor === 2) matCopa = compartidos.copaRosaMat;

      var copaPrincipal = new THREE.Mesh(compartidos.copaGeo, matCopa);
      copaPrincipal.position.y = 4.3;
      arbol.add(copaPrincipal);

      if (frondoso) {
        var copaBroteA = new THREE.Mesh(compartidos.copaGeo, (tipoColor === 2) ? compartidos.copaDoradaMat : compartidos.copaRosaMat);
        copaBroteA.scale.setScalar(0.62);
        copaBroteA.position.set(1.2, 5.2, 0.6);
        arbol.add(copaBroteA);

        var copaBroteB = new THREE.Mesh(compartidos.copaGeo, (tipoColor === 0) ? compartidos.copaDoradaMat : compartidos.copaVerdeMat);
        copaBroteB.scale.setScalar(0.56);
        copaBroteB.position.set(-1.1, 4.9, -0.5);
        arbol.add(copaBroteB);
      }

      return arbol;
    },

    actualizar: function (delta) {
      if (!compartidos.inicializado) return;
      this.tiempoAnim += delta;

      if (compartidos.riverTex) {
        compartidos.riverTex.offset.y = (compartidos.riverTex.offset.y - delta * 0.48) % 1;
      }
      if (compartidos.waterfallTexSusi) {
        compartidos.waterfallTexSusi.offset.y = (compartidos.waterfallTexSusi.offset.y + delta * 0.95) % 1;
      }
      if (compartidos.boostTex) {
        compartidos.boostTex.offset.y = (compartidos.boostTex.offset.y - delta * 1.45) % 1;
      }
      if (compartidos.rampaVueloTex) {
        compartidos.rampaVueloTex.offset.y = (compartidos.rampaVueloTex.offset.y + delta * 1.85) % 1;
      }
      if (compartidos.guiaCalzadaTex) {
        compartidos.guiaCalzadaTex.offset.y = (compartidos.guiaCalzadaTex.offset.y + delta * 1.15) % 1;
      }

      var keys = Object.keys(this.chunksActivos);
      for (var i = 0; i < keys.length; i++) {
        var chunk = this.chunksActivos[keys[i]];
        var anims = chunk && chunk.userData && chunk.userData.animables;
        if (!anims || !anims.length) continue;
        for (var j = 0; j < anims.length; j++) {
          var item = anims[j];
          var fase = item.fase || 0;
          if (item.tipo === 'cristal') {
            item.mesh.rotation.y += delta * 1.4;
            item.mesh.position.y = item.baseY + Math.sin(this.tiempoAnim * 2.3 + fase) * 0.65;
          } else if (item.tipo === 'llama') {
            var s = 0.88 + Math.sin(this.tiempoAnim * 9.5 + fase) * 0.16;
            item.mesh.scale.set(s, 0.95 + Math.cos(this.tiempoAnim * 11 + fase) * 0.18, s);
            item.mesh.rotation.y += delta * 2.2;
          } else if (item.tipo === 'anillo') {
            item.mesh.rotation.z += delta * 0.65;
          } else if (item.tipo === 'perla') {
            item.mesh.position.y = item.baseY + Math.sin(this.tiempoAnim * 1.8 + fase) * 0.25;
          } else if (item.tipo === 'isla') {
            item.mesh.position.y = item.baseY + Math.sin(this.tiempoAnim * 1.15 + fase) * 0.75;
          } else if (item.tipo === 'orbeSusi') {
            var pul = 1.0 + Math.sin(this.tiempoAnim * 3.1 + fase) * 0.11;
            item.mesh.scale.set(pul, pul, pul);
          } else if (item.tipo === 'balizaRampa') {
            var escBase = item.baseScale || 1.0;
            var pulR = escBase * (1.0 + Math.sin(this.tiempoAnim * 5.6 + fase) * 0.26);
            item.mesh.scale.set(pulR, pulR, pulR);
          } else if (item.tipo === 'molino') {
            item.mesh.rotation.z -= delta * 1.55;
          } else if (item.tipo === 'mariposa') {
            var angM = this.tiempoAnim * 1.9 + fase;
            item.mesh.position.x = item.baseX + Math.sin(angM) * 2.2;
            item.mesh.position.y = item.baseY + Math.sin(angM * 2.3) * 0.75;
            item.mesh.position.z = item.baseZ + Math.cos(angM) * 2.2;
            item.mesh.rotation.y = -angM;
            var flapM = Math.sin(this.tiempoAnim * 16.0 + fase) * 0.58;
            if (item.alaIzq) item.alaIzq.rotation.z = flapM;
            if (item.alaDer) item.alaDer.rotation.z = -flapM;
          } else if (item.tipo === 'ave') {
            var angAv = this.tiempoAnim * 0.55 + fase;
            var radAv = item.radio || 15;
            item.mesh.position.x = item.baseX + Math.cos(angAv) * radAv;
            item.mesh.position.y = item.baseY + Math.sin(angAv * 2.0) * 1.25;
            item.mesh.position.z = item.baseZ + Math.sin(angAv) * radAv;
            item.mesh.rotation.y = -angAv;
            var flapAv = Math.sin(this.tiempoAnim * 7.2 + fase) * 0.42;
            if (item.alaIzq) item.alaIzq.rotation.z = flapAv;
            if (item.alaDer) item.alaDer.rotation.z = -flapAv;
          } else if (item.tipo === 'luciernaga') {
            var angL = this.tiempoAnim * 1.45 + fase;
            item.mesh.position.x = item.baseX + Math.sin(angL) * 2.8;
            item.mesh.position.y = item.baseY + Math.sin(angL * 1.7) * 1.05;
            item.mesh.position.z = item.baseZ + Math.cos(angL * 0.85) * 2.4;
            var pulL = 0.78 + Math.sin(this.tiempoAnim * 5.2 + fase) * 0.34;
            item.mesh.scale.setScalar(pulL);
          }
        }
      }
    },

    construirChunk: function (chunkIndex) {
      var grupo = new THREE.Group();
      grupo.name = 'chunk_' + chunkIndex;
      grupo.userData.animables = [];

      var subdivs = 10;
      var anchoMitad = this.obtenerAnchoCalzada() * 0.5;
      var altoValla = (this.pistaCfg && this.pistaCfg.tema === 'SENDERO_ESTRELLA')
        ? (window.CK.CONFIG.PISTA.ALTO_VALLA * 1.45)
        : window.CK.CONFIG.PISTA.ALTO_VALLA;

      var tInicio = chunkIndex / this.totalChunks;
      var tFin = (chunkIndex + 1) / this.totalChunks;
      var biomaChunk = this.obtenerBiomaEnT((tInicio + tFin) * 0.5);

      var numVertices = (subdivs + 1) * 2;
      var roadPositions = new Float32Array(numVertices * 3);
      var roadNormals = new Float32Array(numVertices * 3);
      var roadUvs = new Float32Array(numVertices * 2);
      var roadIndices = [];

      var leftShoulderPositions = new Float32Array(numVertices * 3);
      var rightShoulderPositions = new Float32Array(numVertices * 3);
      var shoulderNormals = new Float32Array(numVertices * 3);
      var shoulderUvs = new Float32Array(numVertices * 2);

      var leftRailPositions = new Float32Array(numVertices * 3);
      var rightRailPositions = new Float32Array(numVertices * 3);
      var railNormals = new Float32Array(numVertices * 3);
      var railIndices = [];

      for (var s = 0; s <= subdivs; s++) {
        var frac = s / subdivs;
        var t = (tInicio + (tFin - tInicio) * frac) % 1;
        var anchoArcenLocal = this.obtenerAnchoArcenEnT(t);
        var anchoTotalMitad = anchoMitad + anchoArcenLocal;

        this.getPuntoEn(t, _tmpVecA);
        this.getTangente(t, _tmpVecB);
        _tmpVecC.set(-_tmpVecB.z, 0, _tmpVecB.x).normalize();

        var vIdx = s * 2;
        var pIdx = vIdx * 3;
        var uvIdx = vIdx * 2;

        var lx = _tmpVecA.x - _tmpVecC.x * anchoMitad;
        var ly = _tmpVecA.y;
        var lz = _tmpVecA.z - _tmpVecC.z * anchoMitad;

        var rx = _tmpVecA.x + _tmpVecC.x * anchoMitad;
        var ry = _tmpVecA.y;
        var rz = _tmpVecA.z + _tmpVecC.z * anchoMitad;

        var olx = _tmpVecA.x - _tmpVecC.x * anchoTotalMitad;
        var oly = _tmpVecA.y - 0.18;
        var olz = _tmpVecA.z - _tmpVecC.z * anchoTotalMitad;

        var orx = _tmpVecA.x + _tmpVecC.x * anchoTotalMitad;
        var ory = _tmpVecA.y - 0.18;
        var orz = _tmpVecA.z + _tmpVecC.z * anchoTotalMitad;

        roadPositions[pIdx] = lx;
        roadPositions[pIdx + 1] = ly;
        roadPositions[pIdx + 2] = lz;
        roadPositions[pIdx + 3] = rx;
        roadPositions[pIdx + 4] = ry;
        roadPositions[pIdx + 5] = rz;

        // Normal real perpendicular a la pendiente del tramo para iluminación 3D fiel en colinas y bajadas
        _tmpNormalSup.crossVectors(_tmpVecC, _tmpVecB).normalize();
        if (_tmpNormalSup.y < 0) _tmpNormalSup.negate();

        roadNormals[pIdx] = _tmpNormalSup.x;
        roadNormals[pIdx + 1] = _tmpNormalSup.y;
        roadNormals[pIdx + 2] = _tmpNormalSup.z;
        roadNormals[pIdx + 3] = _tmpNormalSup.x;
        roadNormals[pIdx + 4] = _tmpNormalSup.y;
        roadNormals[pIdx + 5] = _tmpNormalSup.z;

        roadUvs[uvIdx] = 0;
        roadUvs[uvIdx + 1] = frac * 2;
        roadUvs[uvIdx + 2] = 1;
        roadUvs[uvIdx + 3] = frac * 2;

        leftShoulderPositions[pIdx] = olx;
        leftShoulderPositions[pIdx + 1] = oly - 0.14;
        leftShoulderPositions[pIdx + 2] = olz;
        leftShoulderPositions[pIdx + 3] = lx;
        leftShoulderPositions[pIdx + 4] = ly - 0.14;
        leftShoulderPositions[pIdx + 5] = lz;

        rightShoulderPositions[pIdx] = rx;
        rightShoulderPositions[pIdx + 1] = ry - 0.14;
        rightShoulderPositions[pIdx + 2] = rz;
        rightShoulderPositions[pIdx + 3] = orx;
        rightShoulderPositions[pIdx + 4] = ory - 0.14;
        rightShoulderPositions[pIdx + 5] = orz;

        shoulderNormals[pIdx] = _tmpNormalSup.x;
        shoulderNormals[pIdx + 1] = _tmpNormalSup.y;
        shoulderNormals[pIdx + 2] = _tmpNormalSup.z;
        shoulderNormals[pIdx + 3] = _tmpNormalSup.x;
        shoulderNormals[pIdx + 4] = _tmpNormalSup.y;
        shoulderNormals[pIdx + 5] = _tmpNormalSup.z;

        shoulderUvs[uvIdx] = 0;
        shoulderUvs[uvIdx + 1] = frac * 3;
        shoulderUvs[uvIdx + 2] = 1;
        shoulderUvs[uvIdx + 3] = frac * 3;

        leftRailPositions[pIdx] = olx;
        leftRailPositions[pIdx + 1] = oly;
        leftRailPositions[pIdx + 2] = olz;
        leftRailPositions[pIdx + 3] = olx;
        leftRailPositions[pIdx + 4] = oly + altoValla * 0.75;
        leftRailPositions[pIdx + 5] = olz;

        rightRailPositions[pIdx] = orx;
        rightRailPositions[pIdx + 1] = ory;
        rightRailPositions[pIdx + 2] = orz;
        rightRailPositions[pIdx + 3] = orx;
        rightRailPositions[pIdx + 4] = ory + altoValla * 0.75;
        rightRailPositions[pIdx + 5] = orz;

        railNormals[pIdx] = 0;
        railNormals[pIdx + 1] = 1;
        railNormals[pIdx + 2] = 0;
        railNormals[pIdx + 3] = 0;
        railNormals[pIdx + 4] = 1;
        railNormals[pIdx + 5] = 0;

        if (s < subdivs) {
          var a = vIdx;
          var b = vIdx + 1;
          var c = vIdx + 2;
          var d = vIdx + 3;
          roadIndices.push(a, c, b, b, c, d);
          railIndices.push(a, b, c, b, d, c, c, b, a, c, d, b);
        }

        // DECORACIÓN DIFERENCIADA POR BIOMA PARA QUE CADA PISTA Y TRAMO SE SIENTA ÚNICO
        if (s === 2 || s === 6) {
          if (biomaChunk === 'METROPOLI_ORO') {
            // Pista 1: Palacios de Oro, Columnas Imperiales con Perla y Cúpulas
            var distCol = anchoMitad + 5.5;
            var pIzq = new THREE.Mesh(compartidos.pillarGeo, compartidos.pillarMat);
            pIzq.position.set(_tmpVecA.x - _tmpVecC.x * distCol, ly + 1.25, _tmpVecA.z - _tmpVecC.z * distCol);
            grupo.add(pIzq);

            var perlaI = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.perlaMat);
            perlaI.scale.setScalar(0.55);
            perlaI.position.set(pIzq.position.x, ly + 2.85, pIzq.position.z);
            grupo.add(perlaI);
            grupo.userData.animables.push({ tipo: 'perla', mesh: perlaI, baseY: perlaI.position.y, fase: chunkIndex + s });

            var pDer = new THREE.Mesh(compartidos.pillarGeo, compartidos.pillarMat);
            pDer.position.set(_tmpVecA.x + _tmpVecC.x * distCol, ry + 1.25, _tmpVecA.z + _tmpVecC.z * distCol);
            grupo.add(pDer);

            var perlaD = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.perlaMat);
            perlaD.scale.setScalar(0.55);
            perlaD.position.set(pDer.position.x, ry + 2.85, pDer.position.z);
            grupo.add(perlaD);
            grupo.userData.animables.push({ tipo: 'perla', mesh: perlaD, baseY: perlaD.position.y, fase: chunkIndex + s + 1.5 });

            if (s === 2) {
              var distEd = anchoTotalMitad + 6.0;
              var edIzq = new THREE.Mesh(compartidos.edificioGeo, compartidos.edificioMat);
              edIzq.position.set(_tmpVecA.x - _tmpVecC.x * distEd, ly + 7, _tmpVecA.z - _tmpVecC.z * distEd);
              var cupI = new THREE.Mesh(compartidos.cupulaEdificioGeo, compartidos.perlaMat);
              cupI.position.y = 8;
              edIzq.add(cupI);
              grupo.add(edIzq);

              var edDer = new THREE.Mesh(compartidos.edificioGeo, compartidos.edificioMat);
              edDer.position.set(_tmpVecA.x + _tmpVecC.x * distEd, ry + 7, _tmpVecA.z + _tmpVecC.z * distEd);
              var cupD = new THREE.Mesh(compartidos.cupulaEdificioGeo, compartidos.perlaMat);
              cupD.position.y = 8;
              edDer.add(cupD);
              grupo.add(edDer);
            }
          } else if (biomaChunk === 'BOSQUE_VIDA') {
            var esPistaRioContemp = !!(this.pistaCfg && this.pistaCfg.tema === 'BOSQUE_RIO');
            if (esPistaRioContemp) {
              // En Río de Agua de Vida: dejar despejado el lado del río para contemplar el paisaje y distanciar arboledas
              if (s === 2) {
                var distArbDer = anchoMitad + 16.5 + (chunkIndex % 4) * 5.0;
                var arbDCont = this.crearArbolDeLaVida((chunkIndex % 3 === 0) ? 2 : 1, true);
                arbDCont.position.set(_tmpVecA.x + _tmpVecC.x * distArbDer, ry - 0.12, _tmpVecA.z + _tmpVecC.z * distArbDer);
                grupo.add(arbDCont);

                if (chunkIndex % 3 === 0) {
                  var distArbLejos = anchoMitad + 36.0;
                  var arbILejos = this.crearArbolDeLaVida(0, true);
                  arbILejos.position.set(_tmpVecA.x - _tmpVecC.x * distArbLejos, ly - 0.12, _tmpVecA.z - _tmpVecC.z * distArbLejos);
                  grupo.add(arbILejos);
                }

                if (chunkIndex % 2 === 0) {
                  var palRioGrp = new THREE.Group();
                  var pyPalRio = Math.max(ly, ry) + 14.0;
                  palRioGrp.position.set(_tmpVecA.x, pyPalRio, _tmpVecA.z);
                  palRioGrp.add(new THREE.Mesh(compartidos.aveCuerpoGeo, compartidos.fincaBlancoMat));
                  var pRioI = new THREE.Mesh(compartidos.aveAlaGeo, compartidos.fincaBlancoMat);
                  pRioI.position.set(-0.74, 0, 0);
                  palRioGrp.add(pRioI);
                  var pRioD = new THREE.Mesh(compartidos.aveAlaGeo, compartidos.fincaBlancoMat);
                  pRioD.position.set(0.74, 0, 0);
                  palRioGrp.add(pRioD);
                  grupo.add(palRioGrp);
                  grupo.userData.animables.push({
                    tipo: 'ave',
                    mesh: palRioGrp,
                    alaIzq: pRioI,
                    alaDer: pRioD,
                    baseX: _tmpVecA.x,
                    baseY: pyPalRio,
                    baseZ: _tmpVecA.z,
                    radio: 16.0,
                    fase: chunkIndex * 0.9
                  });
                }
              }
            } else {
              // Pista 2 y bosques: Arboledas frondosas del Árbol de la Vida + Cristales de rocío
              var distArb = anchoMitad + 5.8;
              var arbI = this.crearArbolDeLaVida((chunkIndex + s) % 3 === 0 ? 2 : 0, false);
              arbI.position.set(_tmpVecA.x - _tmpVecC.x * distArb, ly - 0.12, _tmpVecA.z - _tmpVecC.z * distArb);
              grupo.add(arbI);

              var arbD = this.crearArbolDeLaVida(1, false);
              arbD.position.set(_tmpVecA.x + _tmpVecC.x * distArb, ry - 0.12, _tmpVecA.z + _tmpVecC.z * distArb);
              grupo.add(arbD);
            }
          } else if (biomaChunk === 'CUMBRE_ALABASTRO') {
            // Pista 3 (Monte Sión): Columnas de Alabastro Blanco con Antorchas de Fuego Sagrado Vivas
            var distAnt = anchoMitad + 5.6;
            for (var ladoA = -1; ladoA <= 1; ladoA += 2) {
              var px = _tmpVecA.x + _tmpVecC.x * distAnt * ladoA;
              var pz = _tmpVecA.z + _tmpVecC.z * distAnt * ladoA;
              var py = (ladoA < 0 ? ly : ry);
              var poste = new THREE.Mesh(compartidos.antorchaPosteGeo, compartidos.alabastroMat);
              poste.position.set(px, py + 2.5, pz);
              grupo.add(poste);

              var llama = new THREE.Mesh(compartidos.antorchaLlamaGeo, compartidos.antorchaLlamaMat);
              llama.position.set(px, py + 6.1, pz);
              grupo.add(llama);
              grupo.userData.animables.push({ tipo: 'llama', mesh: llama, baseY: py + 6.1, fase: chunkIndex * 0.7 + ladoA });
            }
            if (s === 2) {
              var distTem = anchoTotalMitad + 7.5;
              var temIzq = new THREE.Mesh(compartidos.edificioGeo, compartidos.alabastroMat);
              temIzq.scale.set(0.95, 1.25, 0.95);
              temIzq.position.set(_tmpVecA.x - _tmpVecC.x * distTem, ly + 8.5, _tmpVecA.z - _tmpVecC.z * distTem);
              grupo.add(temIzq);
            }
          } else if (biomaChunk === 'JARDIN_COLGANTE') {
            // Pista 3 (Monte Sión): Nubes esponjosas rosadas + Árboles dorados/rosas + Cristales Amatista
            var distJard = anchoMitad + 6.4;
            var arbSion = this.crearArbolDeLaVida(s === 2 ? 2 : 1, true);
            arbSion.position.set(_tmpVecA.x - _tmpVecC.x * distJard, ly - 0.1, _tmpVecA.z - _tmpVecC.z * distJard);
            grupo.add(arbSion);

            var nubeB = new THREE.Mesh(compartidos.nubeBordeGeo, compartidos.nubeBordeMat);
            nubeB.position.set(_tmpVecA.x + _tmpVecC.x * (distJard + 1.5), ry + 0.6, _tmpVecA.z + _tmpVecC.z * (distJard + 1.5));
            grupo.add(nubeB);
          } else if (biomaChunk === 'CANON_RISCOS') {
            // Pista 2 (Peñascos de Agua Viva · Lienzo de Susi): Riscos tierra/oro, hierba verde en cima y rocas basales
            var esCascadaChunk = (chunkIndex === 0 || chunkIndex % 3 === 1);
            var ladoCascada = (chunkIndex % 2 === 0) ? 1 : -1;
            var yawTramo = Math.atan2(_tmpVecB.x, _tmpVecB.z);
            var distRisco = anchoTotalMitad + 10.5;
            var distRocaBasal = anchoTotalMitad + 4.2;

            for (var ladoR = -1; ladoR <= 1; ladoR += 2) {
              if (esCascadaChunk && ladoR === ladoCascada) continue;
              var pyR = (ladoR < 0 ? ly : ry);
              var escalaYR = 0.96 + ((chunkIndex + (ladoR < 0 ? 1 : 2) + s) % 3) * 0.22;
              var riscoMesh = new THREE.Mesh(compartidos.riscoGeo, compartidos.cliffMatSusi);
              riscoMesh.scale.set(1.0, escalaYR, 1.0);
              riscoMesh.position.set(
                _tmpVecA.x + _tmpVecC.x * distRisco * ladoR,
                pyR - 1.5 + 11 * escalaYR,
                _tmpVecA.z + _tmpVecC.z * distRisco * ladoR
              );
              riscoMesh.rotation.y = yawTramo;
              grupo.add(riscoMesh);

              var hierbaTop = new THREE.Mesh(compartidos.hierbaCimaGeo, compartidos.hierbaSusiMat);
              hierbaTop.position.set(
                riscoMesh.position.x,
                pyR - 1.5 + 22 * escalaYR + 0.4,
                riscoMesh.position.z
              );
              hierbaTop.rotation.y = yawTramo;
              grupo.add(hierbaTop);

              if (s === 2 || (chunkIndex + s) % 4 === 0) {
                var rocaB = new THREE.Mesh(compartidos.rocaBaseGeo, compartidos.rocaBaseMatSusi);
                rocaB.scale.set(1.15, 0.72, 1.15);
                rocaB.position.set(
                  _tmpVecA.x + _tmpVecC.x * distRocaBasal * ladoR,
                  pyR + 0.45,
                  _tmpVecA.z + _tmpVecC.z * distRocaBasal * ladoR
                );
                rocaB.rotation.y = (chunkIndex * 0.8 + s + ladoR);
                grupo.add(rocaB);
              }
            }
          } else if (biomaChunk === 'PRADERA_ABIERTA') {
            // Campo Abierto con arboledas floridas y cristales de gloria
            var distCampo1 = anchoMitad + 16 + (chunkIndex % 3) * 6;
            var distCampo2 = anchoMitad + 30;
            var arbCampoI = this.crearArbolDeLaVida(2, true);
            arbCampoI.position.set(_tmpVecA.x - _tmpVecC.x * distCampo1, ly - 0.15, _tmpVecA.z - _tmpVecC.z * distCampo1);
            grupo.add(arbCampoI);

            var arbCampoD = this.crearArbolDeLaVida(1, true);
            arbCampoD.position.set(_tmpVecA.x + _tmpVecC.x * distCampo2, ry - 0.15, _tmpVecA.z + _tmpVecC.z * distCampo2);
            grupo.add(arbCampoD);

            if (s === 2 && (chunkIndex % 3 === 0)) {
              var palGrp = new THREE.Group();
              var pyPal = Math.max(ly, ry) + 15.0;
              palGrp.position.set(_tmpVecA.x, pyPal, _tmpVecA.z);
              palGrp.add(new THREE.Mesh(compartidos.aveCuerpoGeo, compartidos.fincaBlancoMat));
              var palI = new THREE.Mesh(compartidos.aveAlaGeo, compartidos.fincaBlancoMat);
              palI.position.set(-0.74, 0, 0);
              palGrp.add(palI);
              var palD = new THREE.Mesh(compartidos.aveAlaGeo, compartidos.fincaBlancoMat);
              palD.position.set(0.74, 0, 0);
              palGrp.add(palD);
              grupo.add(palGrp);
              grupo.userData.animables.push({
                tipo: 'ave',
                mesh: palGrp,
                alaIzq: palI,
                alaDer: palD,
                baseX: _tmpVecA.x,
                baseY: pyPal,
                baseZ: _tmpVecA.z,
                radio: 13.5,
                fase: chunkIndex * 1.1
              });
            }
          } else if (window.CK.TrackBiomes && window.CK.TrackBiomes[biomaChunk] && window.CK.TrackBiomes[biomaChunk].decorarSegmento) {
            window.CK.TrackBiomes[biomaChunk].decorarSegmento({
              track: this, grupo: grupo, compartidos: compartidos, chunkIndex: chunkIndex, s: s, t: t,
              anchoMitad: anchoMitad, anchoTotalMitad: anchoTotalMitad, ly: ly, ry: ry,
              _tmpVecA: _tmpVecA, _tmpVecB: _tmpVecB, _tmpVecC: _tmpVecC, _tmpVecD: _tmpVecD
            });
          } else if (biomaChunk === 'PORTAL_VUELO') {
            // Cristales de Luz Flotantes animados escoltando el tramo de vuelo
            var distCris = anchoMitad + 6.5;
            var crisI = new THREE.Mesh(compartidos.cristalGeo, compartidos.cristalMat);
            crisI.position.set(_tmpVecA.x - _tmpVecC.x * distCris, ly + 5.5, _tmpVecA.z - _tmpVecC.z * distCris);
            grupo.add(crisI);
            grupo.userData.animables.push({ tipo: 'cristal', mesh: crisI, baseY: ly + 5.5, fase: chunkIndex + s });

            var crisD = new THREE.Mesh(compartidos.cristalGeo, compartidos.cristalMat);
            crisD.position.set(_tmpVecA.x + _tmpVecC.x * distCris, ry + 5.5, _tmpVecA.z + _tmpVecC.z * distCris);
            grupo.add(crisD);
            grupo.userData.animables.push({ tipo: 'cristal', mesh: crisD, baseY: ry + 5.5, fase: chunkIndex + s + 1.2 });
          }
        }

        // MONUMENTOS Y ESCENAS PRINCIPALES EN EL CENTRO DE CADA CHUNK (s === 5)
        if (s === 5) {
          if (window.CK.TrackBiomes && window.CK.TrackBiomes[biomaChunk] && window.CK.TrackBiomes[biomaChunk].construirHito) {
            window.CK.TrackBiomes[biomaChunk].construirHito({
              track: this, grupo: grupo, compartidos: compartidos, chunkIndex: chunkIndex, s: s, t: t,
              anchoMitad: anchoMitad, anchoTotalMitad: anchoTotalMitad, ly: ly, ry: ry,
              _tmpVecA: _tmpVecA, _tmpVecB: _tmpVecB, _tmpVecC: _tmpVecC, _tmpVecD: _tmpVecD
            });
          }
        }

        // Retablo gemelo de Riscos + Gran Cascada Cerúleo + Espuma + Rocas basales (Lienzo de Susi)
        if (s === 5 && biomaChunk === 'CANON_RISCOS' && (chunkIndex === 0 || chunkIndex % 3 === 1)) {
          var ladoC = (chunkIndex % 2 === 0) ? 1 : -1;
          var pyC = (ladoC < 0 ? ly : ry);
          var distCasc = anchoTotalMitad + 10.5;
          var cascadaGroup = new THREE.Group();
          cascadaGroup.position.set(
            _tmpVecA.x + _tmpVecC.x * distCasc * ladoC,
            pyC - 1.5,
            _tmpVecA.z + _tmpVecC.z * distCasc * ladoC
          );
          cascadaGroup.rotation.y = Math.atan2(_tmpVecB.x, _tmpVecB.z);

          var riscoA = new THREE.Mesh(compartidos.riscoGeo, compartidos.cliffMatSusi);
          riscoA.scale.set(1.0, 1.05, 1.0);
          riscoA.position.set(0, 11.55, -11.2);
          cascadaGroup.add(riscoA);

          var hierbaA = new THREE.Mesh(compartidos.hierbaCimaGeo, compartidos.hierbaSusiMat);
          hierbaA.position.set(0, 23.5, -11.2);
          cascadaGroup.add(hierbaA);

          var riscoB = new THREE.Mesh(compartidos.riscoGeo, compartidos.cliffMatSusi);
          riscoB.scale.set(1.0, 1.25, 1.0);
          riscoB.position.set(0, 13.75, 11.2);
          cascadaGroup.add(riscoB);

          var hierbaB = new THREE.Mesh(compartidos.hierbaCimaGeo, compartidos.hierbaSusiMat);
          hierbaB.position.set(0, 27.9, 11.2);
          cascadaGroup.add(hierbaB);

          var muroAgua = new THREE.Mesh(compartidos.cascadaMuroGeo, compartidos.waterfallMatSusi);
          muroAgua.position.set(0, 12.2, 0);
          cascadaGroup.add(muroAgua);

          // Rocas basales en ambas esquinas e hileras de espuma en el estanque azul
          var dirHaciaPistaX = ladoC * 4.2;
          var rocaEsqA = new THREE.Mesh(compartidos.rocaBaseGeo, compartidos.rocaBaseMatSusi);
          rocaEsqA.scale.set(1.2, 0.85, 1.3);
          rocaEsqA.position.set(dirHaciaPistaX, 1.9, -6.2);
          cascadaGroup.add(rocaEsqA);

          var rocaEsqB = new THREE.Mesh(compartidos.rocaBaseGeo, compartidos.rocaBaseMatSusi);
          rocaEsqB.scale.set(1.15, 0.78, 1.2);
          rocaEsqB.position.set(dirHaciaPistaX, 1.8, 6.2);
          cascadaGroup.add(rocaEsqB);

          for (var sp = -1; sp <= 1; sp++) {
            var espuma = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.perlaMat);
            espuma.scale.set(1.05, 0.48, 1.35);
            espuma.position.set(ladoC * 1.4, 2.0, sp * 3.1);
            cascadaGroup.add(espuma);
            grupo.userData.animables.push({ tipo: 'perla', mesh: espuma, baseY: 2.0, fase: chunkIndex + sp * 0.9 });
          }

          grupo.add(cascadaGroup);
        }

        if (s === 5 && (biomaChunk === 'METROPOLI_ORO' || biomaChunk === 'CUMBRE_ALABASTRO') && chunkIndex % 3 === 0 && chunkIndex !== 0) {
          var matArco = (biomaChunk === 'CUMBRE_ALABASTRO') ? compartidos.archMat : compartidos.perlaMat;
          var arcoPerla = new THREE.Mesh(compartidos.perlaGeo, matArco);
          arcoPerla.position.copy(_tmpVecA);
          arcoPerla.rotation.y = Math.atan2(_tmpVecB.x, _tmpVecB.z);
          grupo.add(arcoPerla);
        }
      }

      var roadGeo = new THREE.BufferGeometry();
      roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPositions, 3));
      roadGeo.setAttribute('normal', new THREE.BufferAttribute(roadNormals, 3));
      roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUvs, 2));
      roadGeo.setIndex(roadIndices);

      var matsTramoEstrella = (biomaChunk === 'SENDERO_ESTRELLA' && window.CK.TrackBiomes && window.CK.TrackBiomes.SENDERO_ESTRELLA && window.CK.TrackBiomes.SENDERO_ESTRELLA.obtenerMaterialesTramo)
        ? window.CK.TrackBiomes.SENDERO_ESTRELLA.obtenerMaterialesTramo((tInicio + tFin) * 0.5)
        : null;

      var roadMesh = new THREE.Mesh(roadGeo, (matsTramoEstrella && matsTramoEstrella.roadMat) || compartidos.roadMat);
      roadMesh.receiveShadow = true;
      grupo.add(roadMesh);

      var esRioContinuo = (this.pistaCfg && this.pistaCfg.tema === 'BOSQUE_RIO' && biomaChunk === 'BOSQUE_VIDA');
      var esEstanqueSusi = (biomaChunk === 'CANON_RISCOS');
      var esPlanetaSusiChunk = (biomaChunk === 'ISLAS_PLANETA_SUSI');
      var matArcenIzq = matsTramoEstrella
        ? matsTramoEstrella.shoulderMat
        : (esPlanetaSusiChunk
          ? compartidos.nubeMarMatSusi
          : ((esRioContinuo || esEstanqueSusi || (biomaChunk === 'BOSQUE_VIDA' && chunkIndex % 2 === 0))
            ? compartidos.riverMat
            : compartidos.shoulderMat));
      var matArcenDer = matsTramoEstrella
        ? matsTramoEstrella.shoulderMat
        : (esPlanetaSusiChunk
          ? compartidos.nubeMarMatSusi
          : ((esEstanqueSusi || (biomaChunk === 'BOSQUE_VIDA' && chunkIndex % 2 === 0))
            ? compartidos.riverMat
            : compartidos.shoulderMat));
      var matRailChunk = (matsTramoEstrella && matsTramoEstrella.railMat) || compartidos.railMat;

      var leftShGeo = new THREE.BufferGeometry();
      leftShGeo.setAttribute('position', new THREE.BufferAttribute(leftShoulderPositions, 3));
      leftShGeo.setAttribute('normal', new THREE.BufferAttribute(shoulderNormals, 3));
      leftShGeo.setAttribute('uv', new THREE.BufferAttribute(shoulderUvs, 2));
      leftShGeo.setIndex(roadIndices);
      grupo.add(new THREE.Mesh(leftShGeo, matArcenIzq));

      var rightShGeo = new THREE.BufferGeometry();
      rightShGeo.setAttribute('position', new THREE.BufferAttribute(rightShoulderPositions, 3));
      rightShGeo.setAttribute('normal', new THREE.BufferAttribute(shoulderNormals, 3));
      rightShGeo.setAttribute('uv', new THREE.BufferAttribute(shoulderUvs, 2));
      rightShGeo.setIndex(roadIndices);
      grupo.add(new THREE.Mesh(rightShGeo, matArcenDer));

      var leftRailGeo = new THREE.BufferGeometry();
      leftRailGeo.setAttribute('position', new THREE.BufferAttribute(leftRailPositions, 3));
      leftRailGeo.setAttribute('normal', new THREE.BufferAttribute(railNormals, 3));
      leftRailGeo.setIndex(railIndices);
      grupo.add(new THREE.Mesh(leftRailGeo, matRailChunk));

      var rightRailGeo = new THREE.BufferGeometry();
      rightRailGeo.setAttribute('position', new THREE.BufferAttribute(rightRailPositions, 3));
      rightRailGeo.setAttribute('normal', new THREE.BufferAttribute(railNormals, 3));
      rightRailGeo.setIndex(railIndices);
      grupo.add(new THREE.Mesh(rightRailGeo, matRailChunk));

      // Arco de Meta en el chunk 0
      if (chunkIndex === 0) {
        this.getPuntoEn(0, _tmpVecA);
        this.getTangente(0, _tmpVecB);

        var arcoGroup = new THREE.Group();
        arcoGroup.position.copy(_tmpVecA);
        arcoGroup.rotation.y = Math.atan2(_tmpVecB.x, _tmpVecB.z);

        // Pilares, cartel y remates del Arco de Meta adaptados a la identidad visual de los 8 circuitos
        var temaMeta = (this.pistaCfg && this.pistaCfg.tema) || 'CIUDAD';
        var matPilarMeta = compartidos.archMat;
        if (temaMeta === 'FINCA_GRANJA' || temaMeta === 'CRISTALES_ALBA') {
          matPilarMeta = compartidos.albaMaderaMat;
        } else if (temaMeta === 'BOSQUE_RIO') {
          matPilarMeta = compartidos.troncoMat;
        } else if (temaMeta === 'MONTE_SION') {
          matPilarMeta = compartidos.alabastroMat;
        } else if (temaMeta === 'CASCADA_SUSI') {
          matPilarMeta = compartidos.cliffMatSusi;
        } else if (temaMeta === 'PLANETA_SUSI') {
          matPilarMeta = compartidos.pilarRojoMat;
        }

        var colIzq = new THREE.Mesh(compartidos.archGeo, matPilarMeta);
        colIzq.position.set(-anchoMitad - 1, 7, 0);
        arcoGroup.add(colIzq);

        var colDer = new THREE.Mesh(compartidos.archGeo, matPilarMeta);
        colDer.position.set(anchoMitad + 1, 7, 0);
        arcoGroup.add(colDer);

        var matBannerMeta = compartidos.obtenerBannerMetaTematico
          ? compartidos.obtenerBannerMetaTematico(temaMeta)
          : compartidos.finishBannerMat;
        var banner = new THREE.Mesh(compartidos.finishBannerGeo, matBannerMeta);
        banner.scale.x = Math.max(1.0, (anchoMitad * 2 + 4) / (window.CK.CONFIG.PISTA.ANCHO + 4));
        banner.position.set(0, 12.5, 0);
        arcoGroup.add(banner);

        if (temaMeta === 'PLANETA_SUSI') {
          for (var sPl = -1; sPl <= 1; sPl += 2) {
            var bandaBlancaP = new THREE.Mesh(compartidos.archGeo, compartidos.pilarBlancoMat);
            bandaBlancaP.scale.set(1.06, 0.22, 1.06);
            bandaBlancaP.position.set(sPl * (anchoMitad + 1), 6.5, 0);
            arcoGroup.add(bandaBlancaP);
            var orbeMetaPl = new THREE.Mesh(compartidos.esferaNaranjaGeo, compartidos.esferaNaranjaMat);
            orbeMetaPl.scale.set(1.6, 1.6, 1.6);
            orbeMetaPl.position.set(sPl * (anchoMitad + 1), 15.0, 0);
            arcoGroup.add(orbeMetaPl);
          }
        } else if (temaMeta === 'FINCA_GRANJA') {
          for (var sFm = -1; sFm <= 1; sFm += 2) {
            var copaMetaF = new THREE.Mesh(compartidos.fincaLollipopCopaGeo, compartidos.fincaVerdeClaroMat);
            copaMetaF.scale.setScalar(0.62);
            copaMetaF.position.set(sFm * (anchoMitad + 1), 14.5, 0);
            arcoGroup.add(copaMetaF);
            var girMetaF = new THREE.Mesh(compartidos.fincaGirasolDiscoGeo, compartidos.fincaGirasolMat);
            girMetaF.rotation.x = Math.PI / 2;
            girMetaF.scale.setScalar(1.35);
            girMetaF.position.set(sFm * (anchoMitad + 1), 14.4, 1.9);
            arcoGroup.add(girMetaF);
            var girCenF = new THREE.Mesh(compartidos.fincaGirasolCentroGeo, compartidos.fincaGirasolCentroMat);
            girCenF.rotation.x = Math.PI / 2;
            girCenF.scale.setScalar(1.35);
            girCenF.position.set(sFm * (anchoMitad + 1), 14.4, 2.02);
            arcoGroup.add(girCenF);
            var sanMetaF = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
            sanMetaF.scale.setScalar(1.25);
            sanMetaF.position.set(sFm * (anchoMitad + 4.8), 1.15, 0);
            arcoGroup.add(sanMetaF);
          }
        } else if (temaMeta === 'CRISTALES_ALBA') {
          for (var sAm = -1; sAm <= 1; sAm += 2) {
            var crisMetaA = new THREE.Mesh(compartidos.cristalGeo, compartidos.cristalMat);
            crisMetaA.scale.setScalar(1.35);
            crisMetaA.position.set(sAm * (anchoMitad + 1), 15.2, 0);
            arcoGroup.add(crisMetaA);
            var crisSecA = new THREE.Mesh(compartidos.cristalGeo, compartidos.cristalMat);
            crisSecA.scale.setScalar(0.65);
            crisSecA.rotation.z = sAm * 0.48;
            crisSecA.position.set(sAm * (anchoMitad + 2.3), 13.9, 0.4);
            arcoGroup.add(crisSecA);
          }
          var farolAlba = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.albaVentanaLuzMat);
          farolAlba.scale.setScalar(0.85);
          farolAlba.position.set(0, 14.9, 0);
          arcoGroup.add(farolAlba);
        } else if (temaMeta === 'MONTE_SION') {
          for (var sSm = -1; sSm <= 1; sSm += 2) {
            var llamaMetaS = new THREE.Mesh(compartidos.antorchaLlamaGeo, compartidos.antorchaLlamaMat);
            llamaMetaS.position.set(sSm * (anchoMitad + 1), 15.0, 0);
            arcoGroup.add(llamaMetaS);
            grupo.userData.animables.push({ tipo: 'llama', mesh: llamaMetaS, baseY: 15.0, fase: sSm * 1.4 });
          }
          var coronaSion = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.archMat);
          coronaSion.scale.set(1.25, 0.85, 1.25);
          coronaSion.position.set(0, 14.9, 0);
          arcoGroup.add(coronaSion);
        } else if (temaMeta === 'CIELOS_COMBATE') {
          for (var sCm = -1; sCm <= 1; sCm += 2) {
            var aroCieloM = new THREE.Mesh(compartidos.anilloVueloGeo, compartidos.anilloVueloMat);
            aroCieloM.scale.setScalar(0.24);
            aroCieloM.position.set(sCm * (anchoMitad + 1), 15.6, 0);
            arcoGroup.add(aroCieloM);
            grupo.userData.animables.push({ tipo: 'anillo', mesh: aroCieloM, fase: sCm * 0.9 });
          }
          var balizaCen = new THREE.Mesh(compartidos.cristalGeo, compartidos.anilloVueloMat);
          balizaCen.scale.set(0.62, 0.9, 0.62);
          balizaCen.position.set(0, 15.2, 0);
          arcoGroup.add(balizaCen);
        } else if (temaMeta === 'BOSQUE_RIO') {
          for (var sBm = -1; sBm <= 1; sBm += 2) {
            var copaBosqM = new THREE.Mesh(compartidos.copaGeo, compartidos.copaVerdeMat);
            copaBosqM.scale.set(1.15, 0.95, 1.15);
            copaBosqM.position.set(sBm * (anchoMitad + 1), 14.8, 0);
            arcoGroup.add(copaBosqM);
            var rocioM = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.perlaMat);
            rocioM.scale.setScalar(0.72);
            rocioM.position.set(sBm * (anchoMitad + 1), 17.4, 0);
            arcoGroup.add(rocioM);
          }
        } else if (temaMeta === 'CASCADA_SUSI') {
          for (var sCs = -1; sCs <= 1; sCs += 2) {
            var hierbaCs = new THREE.Mesh(compartidos.copaGeo, compartidos.hierbaSusiMat);
            hierbaCs.scale.set(1.05, 0.52, 1.05);
            hierbaCs.position.set(sCs * (anchoMitad + 1), 14.2, 0);
            arcoGroup.add(hierbaCs);
            var gotaCs = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.riverMat);
            gotaCs.scale.setScalar(1.08);
            gotaCs.position.set(sCs * (anchoMitad + 1), 16.0, 0);
            arcoGroup.add(gotaCs);
          }
        } else if (temaMeta === 'SENDERO_ESTRELLA' && window.CK.TrackBiomes && window.CK.TrackBiomes.SENDERO_ESTRELLA && window.CK.TrackBiomes.SENDERO_ESTRELLA.decorarArcoMeta) {
          window.CK.TrackBiomes.SENDERO_ESTRELLA.decorarArcoMeta({
            arcoGroup: arcoGroup,
            grupo: grupo,
            compartidos: compartidos,
            anchoMitad: anchoMitad
          });
        } else {
          // CIUDAD — Calles de Oro: arco de perlas nacaradas y corona real central
          for (var sPm = -1; sPm <= 1; sPm += 2) {
            var perlaMeta = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.perlaMat);
            perlaMeta.scale.setScalar(1.25);
            perlaMeta.position.set(sPm * (anchoMitad + 1), 14.8, 0);
            arcoGroup.add(perlaMeta);
          }
          var arcoPerlaSup = new THREE.Mesh(compartidos.perlaGeo, compartidos.perlaMat);
          arcoPerlaSup.scale.set(0.85, 0.36, 0.55);
          arcoPerlaSup.position.set(0, 13.7, 0);
          arcoGroup.add(arcoPerlaSup);
        }

        // Cañones gemelos de celebración flanqueando el Arco de Meta (disparan chispas festivas al cruzar la meta)
        this.canonesMetaPos = [];
        _tmpVecC.set(-_tmpVecB.z, 0, _tmpVecB.x).normalize();
        for (var cSide = -1; cSide <= 1; cSide += 2) {
          var canonGrp = new THREE.Group();
          var xCanon = cSide * (anchoMitad + 2.8);
          canonGrp.position.set(xCanon, 0.45, 0.4);

          var baseC = new THREE.Mesh(compartidos.canonBaseGeo, compartidos.canonMat);
          baseC.position.y = 0.45;
          canonGrp.add(baseC);

          var tuboGrp = new THREE.Group();
          tuboGrp.position.set(0, 1.35, 0);
          tuboGrp.rotation.z = cSide * 0.58; // Apuntando hacia arriba y hacia el centro del arco META
          var tuboC = new THREE.Mesh(compartidos.canonTuboGeo, compartidos.canonMat);
          tuboC.position.y = 1.65;
          tuboGrp.add(tuboC);
          var aroC1 = new THREE.Mesh(compartidos.canonAroGeo, compartidos.canonAroMat);
          aroC1.position.y = 3.55;
          tuboGrp.add(aroC1);
          var aroC2 = new THREE.Mesh(compartidos.canonAroGeo, compartidos.canonAroMat);
          aroC2.position.y = 1.15;
          tuboGrp.add(aroC2);
          canonGrp.add(tuboGrp);

          arcoGroup.add(canonGrp);

          // Calcular boca del cañón en coordenadas de mundo para las descargas de confeti al ganar
          var bocaMundo = new THREE.Vector3(
            _tmpVecA.x - _tmpVecC.x * (cSide * (anchoMitad + 0.9)),
            _tmpVecA.y + 4.9,
            _tmpVecA.z - _tmpVecC.z * (cSide * (anchoMitad + 0.9))
          );
          this.canonesMetaPos.push(bocaMundo);
        }

        grupo.add(arcoGroup);
      }

      // Plataformas Aceleradoras (Boost Pads) y Atajos Secretos de este chunk
      var esPadEstrella = (this.pistaCfg && this.pistaCfg.tema === 'SENDERO_ESTRELLA' && window.CK.TrackBiomes && window.CK.TrackBiomes.SENDERO_ESTRELLA && window.CK.TrackBiomes.SENDERO_ESTRELLA.crearBoostEstrella);
      for (var bp = 0; bp < this.boostPads.length; bp++) {
        var pad = this.boostPads[bp];
        if (pad.chunkIndex === chunkIndex) {
          var meshPad = null;
          if (esPadEstrella && !pad.esAtajo) {
            meshPad = window.CK.TrackBiomes.SENDERO_ESTRELLA.crearBoostEstrella(pad.esGrande, compartidos.boostPadMat);
          } else {
            var geoPad = pad.esGrande ? compartidos.boostPadGrandeGeo : compartidos.boostPadChicoGeo;
            var matPad = (pad.esAtajo && compartidos.atajoPadMat) ? compartidos.atajoPadMat : compartidos.boostPadMat;
            meshPad = new THREE.Mesh(geoPad, matPad);
          }
          meshPad.position.set(pad.posicion.x, pad.posicion.y + 0.22, pad.posicion.z);
          meshPad.rotation.y = pad.yaw;
          grupo.add(meshPad);
          if (pad.esAtajo && compartidos.atajoPosteGeo && compartidos.atajoBalizaMat) {
            var atGrp = new THREE.Group();
            atGrp.position.set(pad.posicion.x, pad.posicion.y, pad.posicion.z);
            atGrp.rotation.y = pad.yaw;
            for (var sAt = -1; sAt <= 1; sAt += 2) {
              var pAt = new THREE.Mesh(compartidos.atajoPosteGeo, compartidos.archMat);
              pAt.position.set(sAt * 3.4, 1.6, -2.2);
              atGrp.add(pAt);
              var bAt = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.atajoBalizaMat);
              bAt.scale.setScalar(0.36);
              bAt.position.set(sAt * 3.4, 3.45, -2.2);
              atGrp.add(bAt);
            }
            grupo.add(atGrp);
          }
        }
      }

      // Señales luminosas de aproximación a la Rampa de Vuelo (tiras con flechas y balizas en ambos bordes)
      var anchoMitadRampa = this.obtenerAnchoCalzada() * 0.5;
      if (this.senalesRampa && compartidos.rampaGuiaGeo) {
        for (var sr = 0; sr < this.senalesRampa.length; sr++) {
          var senal = this.senalesRampa[sr];
          if (senal && senal.chunkIndex === chunkIndex) {
            var senGrp = new THREE.Group();
            senGrp.position.set(senal.posicion.x, senal.posicion.y, senal.posicion.z);
            senGrp.rotation.y = senal.yaw;

            var guiaMesh = new THREE.Mesh(compartidos.rampaGuiaGeo, compartidos.rampaVueloMat);
            guiaMesh.position.set(0, 0.16, 0);
            senGrp.add(guiaMesh);

            for (var sL = -1; sL <= 1; sL += 2) {
              var pSen = new THREE.Mesh(compartidos.rampaSenalPosteGeo, compartidos.rampaPosteMat);
              pSen.position.set(sL * (anchoMitadRampa + 0.7), 1.9, 0);
              senGrp.add(pSen);

              var bSen = new THREE.Mesh(compartidos.rampaBalizaGeo, compartidos.rampaBalizaMat);
              bSen.scale.setScalar(0.62);
              bSen.position.set(sL * (anchoMitadRampa + 0.7), 4.1, 0);
              senGrp.add(bSen);
              grupo.userData.animables.push({
                tipo: 'balizaRampa',
                mesh: bSen,
                baseScale: 0.62,
                fase: sr * 1.4 + (sL > 0 ? 0.5 : 0)
              });
            }
            grupo.add(senGrp);
          }
        }
      }

      // Grandes Rampas de Vuelo Jet en este chunk (plataforma amplia con flechas, torres con balizas y portal aéreo)
      var rampasChunk = (this.rampasVuelo && this.rampasVuelo.length) ? this.rampasVuelo : (this.rampaVuelo ? [this.rampaVuelo] : []);
      for (var rv = 0; rv < rampasChunk.length; rv++) {
        var rampa = rampasChunk[rv];
        if (rampa && rampa.chunkIndex === chunkIndex) {
          var rampaGrp = new THREE.Group();
          rampaGrp.position.set(rampa.posicion.x, rampa.posicion.y, rampa.posicion.z);
          rampaGrp.rotation.y = rampa.yaw;

          var meshRampa = new THREE.Mesh(compartidos.rampaVueloGeo, compartidos.rampaVueloMat);
          meshRampa.position.set(0, 2.35, 0);
          rampaGrp.add(meshRampa);

          var offsetTorreX = Math.max(11.4, anchoMitadRampa + 0.4);
          var zPortal = -4.5;
          for (var sR = -1; sR <= 1; sR += 2) {
            var torreR = new THREE.Mesh(compartidos.rampaPosteGeo, compartidos.rampaPosteMat);
            torreR.position.set(sR * offsetTorreX, 5.3, zPortal);
            rampaGrp.add(torreR);

            var balizaTop = new THREE.Mesh(compartidos.rampaBalizaGeo, compartidos.rampaBalizaMat);
            balizaTop.position.set(sR * offsetTorreX, 11.1, zPortal);
            rampaGrp.add(balizaTop);
            grupo.userData.animables.push({
              tipo: 'balizaRampa',
              mesh: balizaTop,
              baseScale: 1.0,
              fase: rv * 1.7 + (sR > 0 ? 0.6 : 0)
            });

            var balizaEntrada = new THREE.Mesh(compartidos.rampaBalizaGeo, compartidos.rampaBalizaMat);
            balizaEntrada.scale.setScalar(0.75);
            balizaEntrada.position.set(sR * 10.6, 1.35, -10.8);
            rampaGrp.add(balizaEntrada);
            grupo.userData.animables.push({
              tipo: 'balizaRampa',
              mesh: balizaEntrada,
              baseScale: 0.75,
              fase: rv * 1.7 + 1.1
            });
          }

          var barraArco = new THREE.Mesh(compartidos.rampaBarraArcoGeo, compartidos.rampaPosteMat);
          barraArco.scale.x = Math.max(1.0, (offsetTorreX * 2) / 23.2);
          barraArco.position.set(0, 10.6, zPortal);
          rampaGrp.add(barraArco);

          var fondoCartel = new THREE.Mesh(compartidos.rampaCartelFondoGeo, compartidos.rampaPosteMat);
          fondoCartel.position.set(0, 9.6, zPortal);
          rampaGrp.add(fondoCartel);

          var frenteCartel = new THREE.Mesh(compartidos.rampaCartelFrenteGeo, compartidos.rampaCartelMat);
          frenteCartel.position.set(0, 9.6, zPortal - 0.24);
          frenteCartel.rotation.y = Math.PI;
          rampaGrp.add(frenteCartel);

          grupo.add(rampaGrp);
        }
      }

      // Anillos Gigantes en el Aire para la sección de Vuelo Jet
      for (var an = 0; an < this.anillosAereos.length; an++) {
        var anillo = this.anillosAereos[an];
        if (anillo.chunkIndex === chunkIndex) {
          var meshAnillo = new THREE.Mesh(compartidos.anilloVueloGeo, compartidos.anilloVueloMat);
          meshAnillo.position.copy(anillo.posicion);
          meshAnillo.rotation.y = anillo.yaw;
          grupo.add(meshAnillo);
          grupo.userData.animables.push({ tipo: 'anillo', mesh: meshAnillo, baseY: anillo.posicion.y, fase: an });
        }
      }

      // Obstáculos de este chunk
      for (var o = 0; o < this.obstaculos.length; o++) {
        var obs = this.obstaculos[o];
        if (obs.chunkIndex === chunkIndex) {
          var obsMesh = new THREE.Mesh(compartidos.obstacleGeo, compartidos.obstacleMat);
          obsMesh.position.set(obs.posicion.x, obs.posicion.y + 1.6, obs.posicion.z);
          grupo.add(obsMesh);
        }
      }

      // Flechas guía luminosas sobre la calzada (trazado suave en pistas contemplativas)
      if (this.guiasPista && compartidos.guiaCalzadaGeo) {
        for (var gp = 0; gp < this.guiasPista.length; gp++) {
          var guiaP = this.guiasPista[gp];
          if (guiaP && guiaP.chunkIndex === chunkIndex) {
            var meshGuia = new THREE.Mesh(compartidos.guiaCalzadaGeo, compartidos.guiaCalzadaMat);
            meshGuia.position.set(guiaP.posicion.x, guiaP.posicion.y + 0.08, guiaP.posicion.z);
            meshGuia.rotation.y = guiaP.yaw;
            grupo.add(meshGuia);
          }
        }
      }

      // Señales 3D laterales indicando dirección (IZQ/DER) y qué tanto cerrar la curva
      if (this.senalesCurva && compartidos.curvaTableroGeo && compartidos.curvaCartelMats) {
        for (var sc = 0; sc < this.senalesCurva.length; sc++) {
          var senC = this.senalesCurva[sc];
          if (senC && senC.chunkIndex === chunkIndex) {
            var matFrenteC = compartidos.curvaCartelMats[senC.claveMat];
            if (!matFrenteC) continue;
            var senCGrp = new THREE.Group();
            senCGrp.position.set(senC.posicion.x, senC.posicion.y, senC.posicion.z);
            senCGrp.rotation.y = senC.yaw - senC.ladoSigno * 0.22;

            var pCurva = new THREE.Mesh(compartidos.curvaPosteGeo, compartidos.curvaPosteMat);
            pCurva.position.set(0, 2.2, 0);
            senCGrp.add(pCurva);

            var tCurva = new THREE.Mesh(compartidos.curvaTableroGeo, compartidos.curvaPosteMat);
            tCurva.position.set(0, 4.1, 0);
            senCGrp.add(tCurva);

            var fCurva = new THREE.Mesh(compartidos.curvaFrenteGeo, matFrenteC);
            fCurva.position.set(0, 4.1, -0.14);
            fCurva.rotation.y = Math.PI;
            senCGrp.add(fCurva);

            grupo.add(senCGrp);
          }
        }
      }

      return grupo;
    },

    limpiar: function () {
      if (this.scene) {
        var keys = Object.keys(this.chunksActivos);
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          var grp = this.chunksActivos[k];
          this.scene.remove(grp);
          disposeObject(grp);
        }
        if (this.escenaCentralBioma) {
          this.scene.remove(this.escenaCentralBioma);
          disposeObject(this.escenaCentralBioma);
        }
      }
      this.escenaCentralBioma = null;
      this.chunksActivos = {};
      this.obstaculos = [];
      this.boostPads = [];
      this.rampaVuelo = null;
      this.rampasVuelo = [];
      this.senalesRampa = [];
      this.senalesCurva = [];
      this.guiasPista = [];
      this.anillosAereos = [];
      this.waypoints = [];
      this.curva = null;
    }
  };

  window.CK.Track = Track;
})();