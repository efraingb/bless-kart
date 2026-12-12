/**
 * @fileoverview BLESS KART — Bioma 9 Universal: Sendero de la Estrella
 * @module CK.TrackBiomes.SENDERO_ESTRELLA
 *
 * Circuito cinematográfico optimizado para celular con 3 mundos claramente diferenciados:
 *   - Tramo 1 (t < 0.31 · Edén Cálido): verdadero Puente Cubierto de Madera continuo con vigas,
 *     ventanales, guirnaldas de faroles cálidos y grandes ruedas giratorias con estrellas doradas,
 *     jardines floridos y los 3 letreros de madera junto a la pista ("Familia", "Amor", "Crecer Juntos").
 *   - Tramo 2 (0.31 <= t < 0.58 · Nubes Navideñas): calzada sobre bancos de nubes iluminadas
 *     (azul cielo, rosa pastel y dorado, cero césped verde), barandas de bastón de caramelo,
 *     regalos flotantes, muñecos de nieve y hombres de jengibre grandes junto al camino.
 *   - Tramo 3 (t >= 0.58 · Espiral de la Estrella): viaducto nevado en verdadera espiral 360°
 *     ascendiendo alrededor del colosal Árbol Navideño Celestial de 66 m en (-55, -35), con
 *     plataformas de impulso claramente señalizadas (>>> ★ TURBO ★ >>>), puente elevado y arco de
 *     meta con lazo rojo, estrella brillante y cartel elevado personalizable.
 *
 * Todos los recursos compartidos llevan `userData = { shared: true }` para respetar `disposeObject()`.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};
  window.CK.TrackBiomes = window.CK.TrackBiomes || {};

  var rec = {
    listo: false,
    ultimoTextoCartel: ''
  };

  function marcarShared(obj) {
    if (obj) obj.userData = { shared: true };
    return obj;
  }

  function crearGeometriaEstrella5Puntas(radioExt, radioInt, grosor) {
    var shape = new THREE.Shape();
    var puntas = 5;
    for (var i = 0; i < puntas * 2; i++) {
      var r = (i % 2 === 0) ? radioExt : radioInt;
      var ang = (i / (puntas * 2)) * Math.PI * 2 - Math.PI / 2;
      var x = Math.cos(ang) * r;
      var y = Math.sin(ang) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: grosor || 0.36,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.08,
      bevelThickness: 0.08
    });
    geo.center();
    return marcarShared(geo);
  }

  // 1. Texturas diferenciadas por tramo (Edén de Madera / Nubes Caramelo / Nieve Estelar)
  function crearTexturaCalzadaMaderaEden() {
    var cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    var ctx = cv.getContext('2d');

    var g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#78350f');
    g.addColorStop(0.06, '#facc15');
    g.addColorStop(0.10, '#b45309');
    g.addColorStop(0.50, '#d97706');
    g.addColorStop(0.90, '#b45309');
    g.addColorStop(0.94, '#facc15');
    g.addColorStop(1, '#78350f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Tablones horizontales cálidos de puente de madera
    for (var y = 0; y < 512; y += 32) {
      ctx.fillStyle = ((y / 32) % 2 === 0) ? 'rgba(254, 243, 199, 0.10)' : 'rgba(69, 26, 3, 0.14)';
      ctx.fillRect(36, y, 440, 30);
      ctx.strokeStyle = 'rgba(69, 26, 3, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(480, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(256, 30);
    ctx.lineTo(256, 220);
    ctx.moveTo(256, 292);
    ctx.lineTo(256, 482);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return marcarShared(tex);
  }

  function crearTexturaCalzadaNubesCaramelo() {
    var cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    var ctx = cv.getContext('2d');

    var g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#dc2626');
    g.addColorStop(0.08, '#dc2626');
    g.addColorStop(0.085, '#ffffff');
    g.addColorStop(0.22, '#e0f2fe');
    g.addColorStop(0.50, '#fce7f3');
    g.addColorStop(0.78, '#fef9c3');
    g.addColorStop(0.915, '#ffffff');
    g.addColorStop(0.92, '#dc2626');
    g.addColorStop(1, '#dc2626');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Bordillos bastón de caramelo rojo y blanco
    ctx.fillStyle = '#ffffff';
    for (var y = -64; y < 576; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(42, y + 26);
      ctx.lineTo(42, y + 54);
      ctx.lineTo(0, y + 28);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(470, y + 26);
      ctx.lineTo(512, y);
      ctx.lineTo(512, y + 28);
      ctx.lineTo(470, y + 54);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 36);
    ctx.lineTo(256, 220);
    ctx.moveTo(256, 292);
    ctx.lineTo(256, 476);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return marcarShared(tex);
  }

  function crearTexturaCalzadaEspiralEstrella() {
    var cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    var ctx = cv.getContext('2d');

    var g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#facc15');
    g.addColorStop(0.08, '#fef08a');
    g.addColorStop(0.20, '#dbeafe');
    g.addColorStop(0.50, '#f8fafc');
    g.addColorStop(0.80, '#dbeafe');
    g.addColorStop(0.92, '#fef08a');
    g.addColorStop(1, '#facc15');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(256, 24);
    ctx.lineTo(256, 224);
    ctx.moveTo(256, 288);
    ctx.lineTo(256, 488);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return marcarShared(tex);
  }

  function crearTexturaArcenEden() {
    var cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 256);
    var cols = ['#fef08a', '#f9a8d4', '#fffbeb', '#86efac'];
    for (var i = 0; i < 64; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc((i * 53) % 246 + 5, (i * 89) % 246 + 5, (i % 3) + 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return marcarShared(tex);
  }

  function crearTexturaArcenNubes() {
    var cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#bae6fd');
    g.addColorStop(0.5, '#fbcfe8');
    g.addColorStop(1, '#fef9c3');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (var i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc((i * 67) % 240 + 8, (i * 103) % 240 + 8, 22 + (i % 3) * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return marcarShared(tex);
  }

  function crearTexturaArcenNievePolar() {
    var cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#f8fafc');
    g.addColorStop(0.5, '#e0f2fe');
    g.addColorStop(1, '#fefce8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#fde047';
    for (var i = 0; i < 30; i++) {
      ctx.beginPath();
      ctx.arc((i * 73) % 244 + 6, (i * 41) % 244 + 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return marcarShared(tex);
  }

  function crearTexturaBastonCaramelo() {
    var cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 256;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#ef4444';
    for (var y = -128; y < 320; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y + 48);
      ctx.lineTo(128, y + 80);
      ctx.lineTo(0, y + 32);
      ctx.closePath();
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return marcarShared(tex);
  }

  function crearMaterialLetreroMadera(palabra, icono) {
    var cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    var ctx = cv.getContext('2d');

    var g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#78350f');
    g.addColorStop(0.5, '#92400e');
    g.addColorStop(1, '#5c280b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.6)';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, 452, 196);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var tam = palabra.length > 10 ? 58 : 74;
    ctx.font = '900 ' + tam + 'px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillStyle = 'rgba(20, 10, 4, 0.72)';
    ctx.fillText((icono ? icono + ' ' : '') + palabra, 259, 134);
    ctx.fillStyle = '#fffbeb';
    ctx.fillText((icono ? icono + ' ' : '') + palabra, 256, 130);

    var tex = new THREE.CanvasTexture(cv);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    marcarShared(tex);

    return marcarShared(new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.40,
      metalness: 0.12,
      emissive: 0x92400e,
      emissiveMap: tex,
      emissiveIntensity: 0.34
    }));
  }

  function obtenerTextoEventoActual() {
    if (window.CK && window.CK.CopaNavidad && typeof window.CK.CopaNavidad.obtenerTextoCartelPista === 'function') {
      var t = window.CK.CopaNavidad.obtenerTextoCartelPista();
      if (t && typeof t === 'string' && t.trim()) return t.trim().slice(0, 42);
    }
    try {
      var raw = localStorage.getItem('ck_copa_navidad_v1');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.textoEvento === 'string' && parsed.textoEvento.trim()) {
          return parsed.textoEvento.trim().slice(0, 42);
        }
      }
    } catch (e) {}
    return 'Navidad en Familia';
  }

  function pintarCanvasCartelEvento(cv, texto) {
    var ctx = cv.getContext('2d');
    var w = cv.width;
    var h = cv.height;

    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#991b1b');
    g.addColorStop(0.5, '#14532d');
    g.addColorStop(1, '#991b1b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '800 30px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('★ BIENVENIDOS AL SENDERO DE LA ESTRELLA ★', w / 2, 64);

    var limpio = (texto || 'Navidad en Familia').trim();
    var tam = limpio.length > 26 ? 54 : (limpio.length > 18 ? 66 : 78);
    ctx.font = '900 ' + tam + 'px system-ui, -apple-system, Segoe UI, sans-serif';

    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.fillText(limpio, w / 2 + 3, 158);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(limpio, w / 2, 154);
  }

  function asegurarRecursos() {
    if (rec.listo) return rec;
    rec.listo = true;

    rec.roadTexEden = crearTexturaCalzadaMaderaEden();
    rec.roadTexNubes = crearTexturaCalzadaNubesCaramelo();
    rec.roadTexEspiral = crearTexturaCalzadaEspiralEstrella();

    rec.grassTexEden = crearTexturaArcenEden();
    rec.arcenTexNubes = crearTexturaArcenNubes();
    rec.arcenTexNieve = crearTexturaArcenNievePolar();
    rec.bastonTex = crearTexturaBastonCaramelo();

    // Materiales de calzada, arcén y baranda por cada uno de los 3 tramos
    rec.roadMatEden = marcarShared(new THREE.MeshStandardMaterial({
      map: rec.roadTexEden, roughness: 0.52, metalness: 0.14, emissive: 0x78350f, emissiveIntensity: 0.18
    }));
    rec.roadMatNubes = marcarShared(new THREE.MeshStandardMaterial({
      map: rec.roadTexNubes, roughness: 0.34, metalness: 0.18, emissive: 0x831843, emissiveIntensity: 0.14
    }));
    rec.roadMatEspiral = marcarShared(new THREE.MeshStandardMaterial({
      map: rec.roadTexEspiral, roughness: 0.28, metalness: 0.32, emissive: 0x1e3a8a, emissiveIntensity: 0.16
    }));

    rec.shoulderMatEden = marcarShared(new THREE.MeshStandardMaterial({
      map: rec.grassTexEden, roughness: 0.72, metalness: 0.05, emissive: 0x14532d, emissiveIntensity: 0.15
    }));
    rec.shoulderMatNubes = marcarShared(new THREE.MeshStandardMaterial({
      map: rec.arcenTexNubes, roughness: 0.45, metalness: 0.06, emissive: 0x38bdf8, emissiveIntensity: 0.24
    }));
    rec.shoulderMatEspiral = marcarShared(new THREE.MeshStandardMaterial({
      map: rec.arcenTexNieve, roughness: 0.40, metalness: 0.14, emissive: 0x7dd3fc, emissiveIntensity: 0.22
    }));

    rec.maderaCalidaMat = marcarShared(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.70, metalness: 0.08 }));
    rec.techoMaderaMat = marcarShared(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.74, metalness: 0.08 }));
    rec.bastonMat = marcarShared(new THREE.MeshStandardMaterial({
      map: rec.bastonTex, roughness: 0.32, metalness: 0.15, emissive: 0x991b1b, emissiveIntensity: 0.22
    }));
    rec.oroBrillanteMat = marcarShared(new THREE.MeshStandardMaterial({
      color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.72, roughness: 0.22, metalness: 0.58
    }));
    rec.luzCalidaMat = marcarShared(new THREE.MeshBasicMaterial({ color: 0xfef08a }));

    rec.verdeEdenMat = marcarShared(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.62, metalness: 0.05 }));
    rec.pinoNavidadMat = marcarShared(new THREE.MeshStandardMaterial({
      color: 0x15803d, emissive: 0x052e16, emissiveIntensity: 0.36, roughness: 0.55, metalness: 0.08
    }));
    rec.florRosaMat = marcarShared(new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xf472b6, emissiveIntensity: 0.28, roughness: 0.5 }));
    rec.florBlancaMat = marcarShared(new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef3c7, emissiveIntensity: 0.28, roughness: 0.5 }));

    rec.nubeAzulMat = marcarShared(new THREE.MeshStandardMaterial({
      color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.36, roughness: 0.50
    }));
    rec.nubeRosaMat = marcarShared(new THREE.MeshStandardMaterial({
      color: 0xfbcfe8, emissive: 0xf472b6, emissiveIntensity: 0.34, roughness: 0.50
    }));
    rec.nubeDoradaMat = marcarShared(new THREE.MeshStandardMaterial({
      color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.38, roughness: 0.48
    }));
    rec.islaHorizonteMat = marcarShared(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, fog: false }));
    rec.islaCopaEdenMat = marcarShared(new THREE.MeshBasicMaterial({ color: 0x4ade80, fog: false }));
    rec.islaOroHorizonteMat = marcarShared(new THREE.MeshBasicMaterial({ color: 0xfde047, fog: false }));

    rec.rojoFestivoMat = marcarShared(new THREE.MeshStandardMaterial({
      color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.36, roughness: 0.32, metalness: 0.2
    }));
    rec.azulRegaloMat = marcarShared(new THREE.MeshStandardMaterial({
      color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.30, roughness: 0.34, metalness: 0.2
    }));
    rec.nieveMat = marcarShared(new THREE.MeshStandardMaterial({
      color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 0.26, roughness: 0.42
    }));
    rec.carbonMat = marcarShared(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    rec.zanahoriaMat = marcarShared(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.28, roughness: 0.5 }));
    rec.jengibreMat = marcarShared(new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0x78350f, emissiveIntensity: 0.24, roughness: 0.62 }));

    // Geometrías compartidas ligeras
    rec.estrellaGeo = crearGeometriaEstrella5Puntas(1.65, 0.72, 0.38);
    rec.estrellaMarcoPadGeo = crearGeometriaEstrella5Puntas(4.2, 2.05, 0.26);
    rec.padCentroFlechasGeo = marcarShared(new THREE.BoxGeometry(3.8, 0.14, 5.4));

    // Puente cubierto continuo de madera (cubre 42m completos de un chunk sin huecos)
    rec.pilarPuenteGeo = marcarShared(new THREE.BoxGeometry(1.15, 11.2, 1.15));
    rec.barandaPuenteGeo = marcarShared(new THREE.BoxGeometry(0.55, 1.4, 42.5));
    rec.vigaPuenteGeo = marcarShared(new THREE.BoxGeometry(31.6, 0.75, 0.95));
    rec.techoContinuoLadoGeo = marcarShared(new THREE.BoxGeometry(18.2, 0.55, 43.0));
    rec.caballeteTechoGeo = marcarShared(new THREE.BoxGeometry(1.4, 0.85, 43.2));
    rec.soporteInferiorGeo = marcarShared(new THREE.CylinderGeometry(1.2, 1.8, 18.0, 8));

    rec.farolGeo = marcarShared(new THREE.SphereGeometry(0.72, 8, 6));
    rec.ruedaAroGeo = marcarShared(new THREE.TorusGeometry(3.3, 0.34, 6, 16));
    rec.ruedaRayoGeo = marcarShared(new THREE.BoxGeometry(0.28, 6.4, 0.28));

    rec.letreroTablaGeo = marcarShared(new THREE.BoxGeometry(8.8, 4.4, 0.42));
    rec.letreroPosteGeo = marcarShared(new THREE.CylinderGeometry(0.34, 0.38, 6.0, 6));

    rec.bastonPosteGeo = marcarShared(new THREE.CylinderGeometry(0.42, 0.42, 5.2, 8));
    rec.bastonCurvaGeo = marcarShared(new THREE.TorusGeometry(0.95, 0.40, 6, 10, Math.PI));
    rec.arcoCarameloTorusGeo = marcarShared(new THREE.TorusGeometry(16.2, 0.65, 8, 22, Math.PI));

    rec.nubeBolaGeo = marcarShared(new THREE.SphereGeometry(3.4, 8, 6));
    rec.regaloCajaGeo = marcarShared(new THREE.BoxGeometry(2.8, 2.8, 2.8));
    rec.regaloCintaAGeo = marcarShared(new THREE.BoxGeometry(2.94, 2.94, 0.54));
    rec.regaloCintaBGeo = marcarShared(new THREE.BoxGeometry(0.54, 2.94, 2.94));

    rec.esferaBolaGeo = marcarShared(new THREE.SphereGeometry(1.0, 8, 6));
    rec.conoPinoGeo = marcarShared(new THREE.ConeGeometry(3.6, 7.6, 8));
    rec.troncoPinoGeo = marcarShared(new THREE.CylinderGeometry(0.72, 0.95, 2.8, 6));

    rec.jengibreTorsoGeo = marcarShared(new THREE.BoxGeometry(2.8, 3.5, 0.85));
    rec.jengibreExtremidadGeo = marcarShared(new THREE.BoxGeometry(0.96, 2.6, 0.72));
    rec.narizZanahoriaGeo = marcarShared(new THREE.ConeGeometry(0.32, 1.45, 6));
    rec.sombreroCopaGeo = marcarShared(new THREE.CylinderGeometry(1.1, 1.1, 1.65, 8));
    rec.sombreroAlaGeo = marcarShared(new THREE.CylinderGeometry(1.8, 1.8, 0.24, 8));

    rec.lazoLoopGeo = marcarShared(new THREE.TorusGeometry(2.15, 0.65, 6, 12));
    rec.lazoColaGeo = marcarShared(new THREE.BoxGeometry(1.2, 3.8, 0.38));
    rec.cartelEventoGeo = marcarShared(new THREE.BoxGeometry(21.5, 4.8, 0.6));
    rec.cartelPilarGeo = marcarShared(new THREE.CylinderGeometry(0.52, 0.62, 14.2, 8));

    rec.letreroFamiliaMat = crearMaterialLetreroMadera('Familia', '🏡');
    rec.letreroAmorMat = crearMaterialLetreroMadera('Amor', '❤️');
    rec.letreroCrecerMat = crearMaterialLetreroMadera('Crecer Juntos', '🌱');

    rec.cartelCanvas = document.createElement('canvas');
    rec.cartelCanvas.width = 1024;
    rec.cartelCanvas.height = 256;
    rec.ultimoTextoCartel = obtenerTextoEventoActual();
    pintarCanvasCartelEvento(rec.cartelCanvas, rec.ultimoTextoCartel);
    rec.cartelTex = new THREE.CanvasTexture(rec.cartelCanvas);
    if (THREE.sRGBEncoding !== undefined) rec.cartelTex.encoding = THREE.sRGBEncoding;
    marcarShared(rec.cartelTex);

    rec.cartelEventoMat = marcarShared(new THREE.MeshStandardMaterial({
      map: rec.cartelTex,
      emissive: 0xffffff,
      emissiveMap: rec.cartelTex,
      emissiveIntensity: 0.45,
      roughness: 0.34,
      metalness: 0.12
    }));

    return rec;
  }

  function actualizarTextoCartelSiCambio() {
    asegurarRecursos();
    var nuevo = obtenerTextoEventoActual();
    if (nuevo !== rec.ultimoTextoCartel && rec.cartelCanvas && rec.cartelTex) {
      rec.ultimoTextoCartel = nuevo;
      pintarCanvasCartelEvento(rec.cartelCanvas, nuevo);
      rec.cartelTex.needsUpdate = true;
    }
  }

  function crearRuedaEstrellaGiratoria() {
    var g = new THREE.Group();
    g.add(new THREE.Mesh(rec.ruedaAroGeo, rec.maderaCalidaMat));
    for (var r = 0; r < 4; r++) {
      var rayo = new THREE.Mesh(rec.ruedaRayoGeo, rec.maderaCalidaMat);
      rayo.rotation.z = (r * Math.PI) / 4;
      g.add(rayo);
    }
    var est = new THREE.Mesh(rec.estrellaGeo, rec.oroBrillanteMat);
    est.scale.setScalar(1.05);
    g.add(est);
    return g;
  }

  function crearRegalo3D(matCaja) {
    var g = new THREE.Group();
    g.add(new THREE.Mesh(rec.regaloCajaGeo, matCaja));
    g.add(new THREE.Mesh(rec.regaloCintaAGeo, rec.oroBrillanteMat));
    g.add(new THREE.Mesh(rec.regaloCintaBGeo, rec.oroBrillanteMat));
    var mo1 = new THREE.Mesh(rec.lazoLoopGeo, rec.oroBrillanteMat);
    mo1.scale.setScalar(0.28);
    mo1.position.set(-0.42, 1.58, 0);
    mo1.rotation.z = 0.45;
    g.add(mo1);
    var mo2 = new THREE.Mesh(rec.lazoLoopGeo, rec.oroBrillanteMat);
    mo2.scale.setScalar(0.28);
    mo2.position.set(0.42, 1.58, 0);
    mo2.rotation.z = -0.45;
    g.add(mo2);
    return g;
  }

  function crearNubeIluminada(matNube, escala) {
    var g = new THREE.Group();
    var bCentro = new THREE.Mesh(rec.nubeBolaGeo, matNube);
    bCentro.scale.set(1.45, 0.72, 1.15);
    g.add(bCentro);
    var bIzq = new THREE.Mesh(rec.nubeBolaGeo, matNube);
    bIzq.scale.set(1.05, 0.58, 0.92);
    bIzq.position.set(-2.9, -0.25, 0.25);
    g.add(bIzq);
    var bDer = new THREE.Mesh(rec.nubeBolaGeo, matNube);
    bDer.scale.set(1.08, 0.62, 0.95);
    bDer.position.set(2.9, -0.2, -0.2);
    g.add(bDer);
    if (escala) g.scale.setScalar(escala);
    return g;
  }

  function crearMunecoNieve() {
    var g = new THREE.Group();
    var baseNube = crearNubeIluminada(rec.nubeAzulMat, 1.05);
    baseNube.position.y = 0.4;
    g.add(baseNube);

    var bola1 = new THREE.Mesh(rec.esferaBolaGeo, rec.nieveMat);
    bola1.scale.setScalar(2.6);
    bola1.position.y = 3.1;
    g.add(bola1);

    var bola2 = new THREE.Mesh(rec.esferaBolaGeo, rec.nieveMat);
    bola2.scale.setScalar(1.92);
    bola2.position.y = 6.6;
    g.add(bola2);

    var cabeza = new THREE.Mesh(rec.esferaBolaGeo, rec.nieveMat);
    cabeza.scale.setScalar(1.42);
    cabeza.position.y = 9.35;
    g.add(cabeza);

    var bufanda = new THREE.Mesh(rec.ruedaAroGeo, rec.rojoFestivoMat);
    bufanda.scale.setScalar(0.45);
    bufanda.rotation.x = Math.PI / 2;
    bufanda.position.y = 8.1;
    g.add(bufanda);

    for (var sO = -1; sO <= 1; sO += 2) {
      var ojo = new THREE.Mesh(rec.esferaBolaGeo, rec.carbonMat);
      ojo.scale.setScalar(0.20);
      ojo.position.set(sO * 0.48, 9.6, 1.28);
      g.add(ojo);
    }
    var nariz = new THREE.Mesh(rec.narizZanahoriaGeo, rec.zanahoriaMat);
    nariz.rotation.x = Math.PI / 2;
    nariz.position.set(0, 9.3, 1.88);
    g.add(nariz);

    for (var b = 0; b < 3; b++) {
      var btn = new THREE.Mesh(rec.esferaBolaGeo, rec.carbonMat);
      btn.scale.setScalar(0.22);
      btn.position.set(0, 5.7 + b * 0.82, 1.82 - b * 0.08);
      g.add(btn);
    }

    var ala = new THREE.Mesh(rec.sombreroAlaGeo, rec.carbonMat);
    ala.position.y = 10.6;
    g.add(ala);
    var copa = new THREE.Mesh(rec.sombreroCopaGeo, rec.carbonMat);
    copa.position.y = 11.45;
    g.add(copa);
    return g;
  }

  function crearHombreJengibre() {
    var g = new THREE.Group();
    var baseNube = crearNubeIluminada(rec.nubeDoradaMat, 1.05);
    baseNube.position.y = 0.4;
    g.add(baseNube);

    var torso = new THREE.Mesh(rec.jengibreTorsoGeo, rec.jengibreMat);
    torso.position.y = 5.3;
    g.add(torso);

    var cabeza = new THREE.Mesh(rec.esferaBolaGeo, rec.jengibreMat);
    cabeza.scale.set(1.68, 1.68, 0.85);
    cabeza.position.y = 8.45;
    g.add(cabeza);

    for (var sL = -1; sL <= 1; sL += 2) {
      var brazo = new THREE.Mesh(rec.jengibreExtremidadGeo, rec.jengibreMat);
      brazo.position.set(sL * 2.1, 6.05, 0);
      brazo.rotation.z = sL * 0.85;
      g.add(brazo);

      var pierna = new THREE.Mesh(rec.jengibreExtremidadGeo, rec.jengibreMat);
      pierna.position.set(sL * 0.85, 2.5, 0);
      pierna.rotation.z = sL * 0.14;
      g.add(pierna);

      var ojoJ = new THREE.Mesh(rec.esferaBolaGeo, rec.nieveMat);
      ojoJ.scale.setScalar(0.22);
      ojoJ.position.set(sL * 0.52, 8.7, 0.82);
      g.add(ojoJ);
    }

    var moJ = new THREE.Mesh(rec.regaloCintaAGeo, rec.rojoFestivoMat);
    moJ.scale.set(0.45, 0.20, 0.95);
    moJ.position.set(0, 6.95, 0.52);
    g.add(moJ);

    var b1 = new THREE.Mesh(rec.esferaBolaGeo, rec.verdeEdenMat);
    b1.scale.setScalar(0.30);
    b1.position.set(0, 5.75, 0.50);
    g.add(b1);
    var b2 = new THREE.Mesh(rec.esferaBolaGeo, rec.rojoFestivoMat);
    b2.scale.setScalar(0.30);
    b2.position.set(0, 4.75, 0.50);
    g.add(b2);

    return g;
  }

  function crearLazoRojoMeta() {
    var g = new THREE.Group();
    var loopI = new THREE.Mesh(rec.lazoLoopGeo, rec.rojoFestivoMat);
    loopI.position.set(-2.05, 0.4, 0);
    loopI.rotation.z = 0.35;
    g.add(loopI);

    var loopD = new THREE.Mesh(rec.lazoLoopGeo, rec.rojoFestivoMat);
    loopD.position.set(2.05, 0.4, 0);
    loopD.rotation.z = -0.35;
    g.add(loopD);

    var nudo = new THREE.Mesh(rec.esferaBolaGeo, rec.oroBrillanteMat);
    nudo.scale.setScalar(1.1);
    nudo.position.set(0, 0.25, 0.3);
    g.add(nudo);

    var colaI = new THREE.Mesh(rec.lazoColaGeo, rec.rojoFestivoMat);
    colaI.position.set(-1.35, -2.1, -0.1);
    colaI.rotation.z = 0.32;
    g.add(colaI);

    var colaD = new THREE.Mesh(rec.lazoColaGeo, rec.rojoFestivoMat);
    colaD.position.set(1.35, -2.1, -0.1);
    colaD.rotation.z = -0.32;
    g.add(colaD);
    return g;
  }

  window.CK.TrackBiomes.SENDERO_ESTRELLA = {
    obtenerTexturas: function () {
      var r = asegurarRecursos();
      actualizarTextoCartelSiCambio();
      return { roadTex: r.roadTexEden, grassTex: r.arcenTexNubes };
    },

    /**
     * Devuelve materiales específicos de calzada, arcén y baranda según el tramo (1: Edén, 2: Nubes, 3: Espiral).
     */
    obtenerMaterialesTramo: function (tMedio) {
      var r = asegurarRecursos();
      var tn = ((tMedio % 1) + 1) % 1;
      if (tn < 0.31) {
        return { roadMat: r.roadMatEden, shoulderMat: r.shoulderMatEden, railMat: r.maderaCalidaMat };
      }
      if (tn < 0.58) {
        return { roadMat: r.roadMatNubes, shoulderMat: r.shoulderMatNubes, railMat: r.bastonMat };
      }
      return { roadMat: r.roadMatEspiral, shoulderMat: r.shoulderMatEspiral, railMat: r.oroBrillanteMat };
    },

    refrescarCartelEvento: function () {
      actualizarTextoCartelSiCambio();
    },

    /**
     * Panel de impulso (Boost Pad) en la Espiral de la Estrella:
     * Marco de Estrella Dorada + núcleo con flechas animadas de velocidad (>>>) para que su función sea evidente.
     */
    crearBoostEstrella: function (esGrande, matFlechasAnimadas) {
      var r = asegurarRecursos();
      var g = new THREE.Group();

      var marcoEstrella = new THREE.Mesh(r.estrellaMarcoPadGeo, r.oroBrillanteMat);
      marcoEstrella.rotation.x = -Math.PI / 2;
      g.add(marcoEstrella);

      if (matFlechasAnimadas) {
        var centroFlechas = new THREE.Mesh(r.padCentroFlechasGeo, matFlechasAnimadas);
        centroFlechas.position.y = 0.14;
        g.add(centroFlechas);
      }

      // Dos pequeñas balizas de luz dorada a los costados del panel de turbo
      for (var sB = -1; sB <= 1; sB += 2) {
        var miniEst = new THREE.Mesh(r.estrellaGeo, r.luzCalidaMat);
        miniEst.scale.setScalar(0.38);
        miniEst.position.set(sB * 3.8, 0.95, 0);
        g.add(miniEst);
      }

      var esc = esGrande ? 1.12 : 0.92;
      g.scale.set(esc, 1.0, esc);
      return g;
    },

    decorarArcoMeta: function (ctx) {
      var r = asegurarRecursos();
      actualizarTextoCartelSiCambio();
      var arcoGroup = ctx.arcoGroup;
      var anchoMitad = ctx.anchoMitad;

      for (var side = -1; side <= 1; side += 2) {
        var bastonM = new THREE.Mesh(r.bastonPosteGeo, r.bastonMat);
        bastonM.scale.set(1.45, 2.75, 1.45);
        bastonM.position.set(side * (anchoMitad + 1.0), 6.5, 0);
        arcoGroup.add(bastonM);

        var regaloBase = crearRegalo3D(side < 0 ? r.rojoFestivoMat : r.azulRegaloMat);
        regaloBase.scale.setScalar(1.35);
        regaloBase.position.set(side * (anchoMitad + 4.4), 1.5, 0);
        arcoGroup.add(regaloBase);
      }

      var lazo = crearLazoRojoMeta();
      lazo.position.set(0, 15.0, 0.7);
      arcoGroup.add(lazo);

      var estrellaCima = new THREE.Mesh(r.estrellaGeo, r.oroBrillanteMat);
      estrellaCima.scale.setScalar(2.15);
      estrellaCima.position.set(0, 18.2, 0.5);
      arcoGroup.add(estrellaCima);
      if (ctx.grupo && ctx.grupo.userData && ctx.grupo.userData.animables) {
        ctx.grupo.userData.animables.push({ tipo: 'cristal', mesh: estrellaCima, baseY: 18.2, fase: 0.5 });
      }

      // Cartel elevado personalizable delante de la salida/meta
      var cartelGrp = new THREE.Group();
      cartelGrp.position.set(0, 0, 28.0);
      for (var cp = -1; cp <= 1; cp += 2) {
        var pil = new THREE.Mesh(r.cartelPilarGeo, r.maderaCalidaMat);
        pil.position.set(cp * (anchoMitad + 1.8), 7.1, 0);
        cartelGrp.add(pil);

        var luzTop = new THREE.Mesh(r.farolGeo, r.luzCalidaMat);
        luzTop.scale.setScalar(1.2);
        luzTop.position.set(cp * (anchoMitad + 1.8), 14.5, 0);
        cartelGrp.add(luzTop);
      }
      var tablaEvento = new THREE.Mesh(r.cartelEventoGeo, r.cartelEventoMat);
      tablaEvento.position.set(0, 12.6, 0);
      cartelGrp.add(tablaEvento);
      arcoGroup.add(cartelGrp);
    },

    construirEscenaCentral: function (scene, track, modoCalidad) {
      if (!scene) return null;
      var r = asegurarRecursos();
      var esBaja = (modoCalidad === 'BAJA');

      var escenaGrupo = new THREE.Group();
      escenaGrupo.name = 'escena_central_sendero_estrella';

      // 1. GRAN ÁRBOL NAVIDEÑO CELESTIAL ILUMINADO EN (-55, -2, -35) — Centro exacto de la Espiral 360° del Tramo 3
      var arbolGigante = new THREE.Group();
      arbolGigante.position.set(-55, -2.0, -35);

      // Plaza-isla nevada en la base del Gran Árbol
      var islaBase = new THREE.Mesh(r.sombreroAlaGeo, r.nieveMat);
      islaBase.scale.set(22.0, 9.0, 22.0);
      islaBase.position.y = 0.0;
      arbolGigante.add(islaBase);

      var nubeSoporte = crearNubeIluminada(rec.nubeAzulMat, 8.5);
      nubeSoporte.position.y = -5.5;
      arbolGigante.add(nubeSoporte);

      var troncoG = new THREE.Mesh(r.troncoPinoGeo, r.maderaCalidaMat);
      troncoG.scale.set(7.5, 5.5, 7.5);
      troncoG.position.y = 7.2;
      arbolGigante.add(troncoG);

      // 6 pisos frondosos monumentales (hasta 66 m de alto, a la altura visual de la cima de la espiral!)
      var niveles = [
        { y: 16.5, escXZ: 8.2, escY: 2.35, radioOrn: 25.5 },
        { y: 26.8, escXZ: 6.8, escY: 2.15, radioOrn: 21.0 },
        { y: 36.2, escXZ: 5.4, escY: 1.95, radioOrn: 16.5 },
        { y: 44.6, escXZ: 4.1, escY: 1.75, radioOrn: 12.2 },
        { y: 52.0, escXZ: 2.9, escY: 1.55, radioOrn: 8.4 },
        { y: 58.2, escXZ: 1.8, escY: 1.35, radioOrn: 4.8 }
      ];
      var matsEsferas = [r.oroBrillanteMat, r.rojoFestivoMat, r.luzCalidaMat, r.azulRegaloMat, r.florRosaMat];
      var numPorNivel = esBaja ? 8 : 12;

      for (var n = 0; n < niveles.length; n++) {
        var nv = niveles[n];
        var cono = new THREE.Mesh(r.conoPinoGeo, r.pinoNavidadMat);
        cono.scale.set(nv.escXZ, nv.escY, nv.escXZ);
        cono.position.y = nv.y;
        arbolGigante.add(cono);

        for (var k = 0; k < numPorNivel; k++) {
          var angK = (k / numPorNivel) * Math.PI * 2 + n * 0.42;
          var esf = new THREE.Mesh(r.esferaBolaGeo, matsEsferas[(k + n) % matsEsferas.length]);
          esf.scale.setScalar(1.55 - n * 0.14);
          esf.position.set(
            Math.cos(angK) * nv.radioOrn,
            nv.y - 4.4 + (k % 2) * 1.8,
            Math.sin(angK) * nv.radioOrn
          );
          arbolGigante.add(esf);
        }
      }

      // Regalos gigantes y bastones de caramelo alrededor del pie del Gran Árbol
      var cantRegalos = esBaja ? 8 : 12;
      for (var rg = 0; rg < cantRegalos; rg++) {
        var angR = (rg / cantRegalos) * Math.PI * 2;
        var reg = crearRegalo3D((rg % 2 === 0) ? r.rojoFestivoMat : r.azulRegaloMat);
        reg.scale.setScalar(2.4);
        reg.position.set(Math.cos(angR) * 26.0, 3.6, Math.sin(angR) * 26.0);
        reg.rotation.y = -angR;
        arbolGigante.add(reg);
      }

      // Gran Estrella de Belén radiante en la cima (y = 65.5 m)
      var granEstrella = new THREE.Mesh(r.estrellaGeo, r.oroBrillanteMat);
      granEstrella.scale.setScalar(5.2);
      granEstrella.position.y = 65.5;
      arbolGigante.add(granEstrella);

      var granEstrellaCruz = new THREE.Mesh(r.estrellaGeo, r.oroBrillanteMat);
      granEstrellaCruz.scale.setScalar(4.4);
      granEstrellaCruz.rotation.y = Math.PI / 2;
      granEstrellaCruz.position.y = 65.5;
      arbolGigante.add(granEstrellaCruz);

      var haloCentral = new THREE.Mesh(r.esferaBolaGeo, r.luzCalidaMat);
      haloCentral.scale.setScalar(3.2);
      haloCentral.position.y = 65.5;
      arbolGigante.add(haloCentral);

      escenaGrupo.add(arbolGigante);

      // 2. Islas flotantes lejanas de Edén y Polo Norte en el horizonte (fog: false) para riqueza visual 360°
      var cantIslas = esBaja ? 6 : 10;
      for (var hi = 0; hi < cantIslas; hi++) {
        var angH = (hi / cantIslas) * Math.PI * 2;
        var distH = 470 + (hi % 3) * 55;
        var islaH = new THREE.Group();
        islaH.position.set(Math.cos(angH) * distH, 12 + (hi % 3) * 16, Math.sin(angH) * distH);

        var nubeBaseH = new THREE.Mesh(r.nubeBolaGeo, r.islaHorizonteMat);
        nubeBaseH.scale.set(15, 4.5, 12);
        islaH.add(nubeBaseH);

        if (hi < cantIslas / 2) {
          // Islas cálidas del Edén al Este/Sur
          var copaEd = new THREE.Mesh(r.esferaBolaGeo, r.islaCopaEdenMat);
          copaEd.scale.set(18, 12, 18);
          copaEd.position.y = 11;
          islaH.add(copaEd);
        } else {
          // Islas nevadas del Polo Norte Celestial al Norte/Oeste
          var pinoH = new THREE.Mesh(r.conoPinoGeo, r.pinoNavidadMat);
          pinoH.scale.set(6.5, 4.2, 6.5);
          pinoH.position.y = 16;
          islaH.add(pinoH);
        }

        var faroOro = new THREE.Mesh(r.estrellaGeo, r.islaOroHorizonteMat);
        faroOro.scale.setScalar(3.4);
        faroOro.position.y = 33;
        islaH.add(faroOro);

        escenaGrupo.add(islaH);
      }

      scene.add(escenaGrupo);
      return escenaGrupo;
    },

    decorarSegmento: function (ctx) {
      var r = asegurarRecursos();
      var grupo = ctx.grupo;
      var compartidos = ctx.compartidos;
      var chunkIndex = ctx.chunkIndex;
      var s = ctx.s;
      var t = ctx.t;
      var anchoMitad = ctx.anchoMitad;
      var anchoTotalMitad = ctx.anchoTotalMitad;
      var ly = ctx.ly;
      var ry = ctx.ry;
      var _tmpVecA = ctx._tmpVecA;
      var _tmpVecB = ctx._tmpVecB;
      var _tmpVecC = ctx._tmpVecC;
      var esBaja = (ctx.track && ctx.track.modoCalidad === 'BAJA');
      var yawSeg = Math.atan2(_tmpVecB.x, _tmpVecB.z);

      if (t < 0.31) {
        // TRAMO 1: EDÉN CÁLIDO — Jardines densos y flores junto a la calzada de madera
        for (var lado1 = -1; lado1 <= 1; lado1 += 2) {
          var py1 = (lado1 < 0 ? ly : ry);
          var distFlor = anchoMitad + 2.4;
          var fx = _tmpVecA.x + _tmpVecC.x * distFlor * lado1;
          var fz = _tmpVecA.z + _tmpVecC.z * distFlor * lado1;

          var arbusto = new THREE.Mesh(compartidos.copaGeo, r.verdeEdenMat);
          arbusto.scale.set(0.78, 0.55, 0.78);
          arbusto.position.set(fx, py1 + 0.65, fz);
          grupo.add(arbusto);

          var flor = new THREE.Mesh(r.esferaBolaGeo, ((chunkIndex + s + (lado1 > 0 ? 1 : 0)) % 2 === 0) ? r.florRosaMat : r.florBlancaMat);
          flor.scale.setScalar(0.52);
          flor.position.set(fx, py1 + 1.55, fz);
          grupo.add(flor);

          // Arboleda verde y dorada abrazando el puente cubierto y los senderos del Edén
          var distArb = anchoMitad + 8.5 + ((chunkIndex + s) % 2) * 3.5;
          var arb = ctx.track.crearArbolDeLaVida((chunkIndex + (lado1 > 0 ? 1 : 0)) % 3, !esBaja);
          arb.scale.setScalar(1.25);
          arb.position.set(_tmpVecA.x + _tmpVecC.x * distArb * lado1, py1 - 0.3, _tmpVecA.z + _tmpVecC.z * distArb * lado1);
          grupo.add(arb);
        }
      } else if (t < 0.58) {
        // TRAMO 2: NUBES NAVIDEÑAS — Bancos continuos de nubes azul/rosa/oro pegados al borde + bastones de caramelo + regalos
        var matsNube = [r.nubeAzulMat, r.nubeRosaMat, r.nubeDoradaMat];
        for (var lado2 = -1; lado2 <= 1; lado2 += 2) {
          var py2 = (lado2 < 0 ? ly : ry);

          // Colchón de nubes iluminadas justo al borde de la pista (da sensación real de correr sobre las nubes)
          var nubeBorde = crearNubeIluminada(matsNube[(chunkIndex + s + (lado2 > 0 ? 1 : 0)) % 3], 1.28);
          var distNubeCerca = anchoMitad + 3.2;
          nubeBorde.position.set(_tmpVecA.x + _tmpVecC.x * distNubeCerca * lado2, py2 - 0.55, _tmpVecA.z + _tmpVecC.z * distNubeCerca * lado2);
          nubeBorde.rotation.y = yawSeg;
          grupo.add(nubeBorde);

          // Bastón de caramelo alto junto a la baranda
          var distBaston = anchoMitad + 1.45;
          var bx = _tmpVecA.x + _tmpVecC.x * distBaston * lado2;
          var bz = _tmpVecA.z + _tmpVecC.z * distBaston * lado2;
          var posteB = new THREE.Mesh(r.bastonPosteGeo, r.bastonMat);
          posteB.position.set(bx, py2 + 2.5, bz);
          grupo.add(posteB);

          var curvaB = new THREE.Mesh(r.bastonCurvaGeo, r.bastonMat);
          curvaB.position.set(bx - _tmpVecC.x * 0.92 * lado2, py2 + 5.05, bz - _tmpVecC.z * 0.92 * lado2);
          curvaB.rotation.y = yawSeg + Math.PI / 2;
          grupo.add(curvaB);

          // Regalos flotantes sobre nubes exteriores
          if (s === 2 || (!esBaja && s === 6)) {
            var distReg = anchoMitad + 8.2;
            var nubeExt = crearNubeIluminada(matsNube[(chunkIndex + 2) % 3], 1.45);
            nubeExt.position.set(_tmpVecA.x + _tmpVecC.x * distReg * lado2, py2 + 0.4, _tmpVecA.z + _tmpVecC.z * distReg * lado2);
            grupo.add(nubeExt);

            var regFlot = crearRegalo3D(((chunkIndex + (lado2 > 0 ? 1 : 0)) % 2 === 0) ? r.rojoFestivoMat : r.azulRegaloMat);
            var ryFlot = py2 + 3.8;
            regFlot.position.set(_tmpVecA.x + _tmpVecC.x * distReg * lado2, ryFlot, _tmpVecA.z + _tmpVecC.z * distReg * lado2);
            grupo.add(regFlot);
            grupo.userData.animables.push({ tipo: 'isla', mesh: regFlot, baseY: ryFlot, fase: chunkIndex + lado2 });
          }
        }
      } else {
        // TRAMO 3: ESPIRAL DE LA ESTRELLA — Faroles estelares y pinos nevados acompañando la subida alrededor del Gran Árbol
        for (var lado3 = -1; lado3 <= 1; lado3 += 2) {
          var py3 = (lado3 < 0 ? ly : ry);
          var distEst = anchoMitad + 1.5;
          var ex = _tmpVecA.x + _tmpVecC.x * distEst * lado3;
          var ez = _tmpVecA.z + _tmpVecC.z * distEst * lado3;

          var posteLuz = new THREE.Mesh(r.letreroPosteGeo, r.oroBrillanteMat);
          posteLuz.scale.set(0.68, 0.72, 0.68);
          posteLuz.position.set(ex, py3 + 2.0, ez);
          grupo.add(posteLuz);

          var luzBola = new THREE.Mesh(r.farolGeo, r.luzCalidaMat);
          luzBola.position.set(ex, py3 + 4.35, ez);
          grupo.add(luzBola);

          // En el lado exterior de la espiral (+_tmpVecC = derecha), pinos nevados sin tapar jamás la vista al Gran Árbol de la izquierda
          if (lado3 === 1 && s === 2) {
            var distPino = anchoMitad + 6.2;
            var pinoG = new THREE.Group();
            pinoG.position.set(_tmpVecA.x + _tmpVecC.x * distPino, py3 - 0.3, _tmpVecA.z + _tmpVecC.z * distPino);
            var trP = new THREE.Mesh(r.troncoPinoGeo, r.maderaCalidaMat);
            trP.position.y = 1.4;
            pinoG.add(trP);
            var coP = new THREE.Mesh(r.conoPinoGeo, r.pinoNavidadMat);
            coP.scale.setScalar(1.25);
            coP.position.y = 5.8;
            pinoG.add(coP);
            grupo.add(pinoG);
          }
        }
      }
    },

    construirHito: function (ctx) {
      var r = asegurarRecursos();
      var grupo = ctx.grupo;
      var chunkIndex = ctx.chunkIndex;
      var t = ctx.t;
      var anchoMitad = ctx.anchoMitad;
      var ly = ctx.ly;
      var ry = ctx.ry;
      var _tmpVecA = ctx._tmpVecA;
      var _tmpVecB = ctx._tmpVecB;
      var _tmpVecC = ctx._tmpVecC;
      if (chunkIndex <= 0) return;

      var yaw = Math.atan2(_tmpVecB.x, _tmpVecB.z);

      if (t < 0.31) {
        // TRAMO 1: PUENTE CUBIERTO DE MADERA CONTINUO (chunks 3 al 8 = ~250 metros de túnel cálido de madera con ruedas giratorias de estrella)
        if (chunkIndex >= 3 && chunkIndex <= 8) {
          var puenteGrp = new THREE.Group();
          puenteGrp.position.copy(_tmpVecA);
          puenteGrp.rotation.y = yaw;

          var xCol = anchoMitad + 1.4;
          for (var sp = -1; sp <= 1; sp += 2) {
            // 3 columnas de madera por lado en cada chunk para formar galería continua con ventanales abiertos
            for (var zOff = -14; zOff <= 14; zOff += 14) {
              var colM = new THREE.Mesh(r.pilarPuenteGeo, r.maderaCalidaMat);
              colM.position.set(sp * xCol, 5.6, zOff);
              puenteGrp.add(colM);
            }

            var barandaM = new THREE.Mesh(r.barandaPuenteGeo, r.maderaCalidaMat);
            barandaM.position.set(sp * xCol, 1.5, 0);
            puenteGrp.add(barandaM);

            // Gran rueda giratoria de madera con estrella dorada en los flancos del puente
            var rueda = crearRuedaEstrellaGiratoria();
            var ruedaSoporte = new THREE.Group();
            ruedaSoporte.position.set(sp * (xCol + 0.85), 5.2, 0);
            ruedaSoporte.rotation.y = Math.PI / 2;
            ruedaSoporte.add(rueda);
            puenteGrp.add(ruedaSoporte);
            grupo.userData.animables.push({ tipo: 'molino', mesh: rueda, fase: chunkIndex });

            // Guirnalda de faroles cálidos colgando bajo el techo
            for (var zF = -12; zF <= 12; zF += 12) {
              var farol = new THREE.Mesh(r.farolGeo, r.luzCalidaMat);
              farol.position.set(sp * (xCol - 2.2), 10.1, zF);
              puenteGrp.add(farol);
            }
          }

          // Vigas transversales y techo continuo de madera a dos aguas
          for (var zV = -14; zV <= 14; zV += 14) {
            var viga = new THREE.Mesh(r.vigaPuenteGeo, r.maderaCalidaMat);
            viga.position.set(0, 11.1, zV);
            puenteGrp.add(viga);
          }

          var techoIzq = new THREE.Mesh(r.techoContinuoLadoGeo, r.techoMaderaMat);
          techoIzq.position.set(-8.2, 13.2, 0);
          techoIzq.rotation.z = 0.27;
          puenteGrp.add(techoIzq);

          var techoDer = new THREE.Mesh(r.techoContinuoLadoGeo, r.techoMaderaMat);
          techoDer.position.set(8.2, 13.2, 0);
          techoDer.rotation.z = -0.27;
          puenteGrp.add(techoDer);

          var caballete = new THREE.Mesh(r.caballeteTechoGeo, r.oroBrillanteMat);
          caballete.position.set(0, 15.35, 0);
          puenteGrp.add(caballete);

          grupo.add(puenteGrp);
        }

        // LOS 3 LETREROS DE MADERA GRANDES Y CERCANOS A LA CALZADA ("Familia", "Amor", "Crecer Juntos")
        var matLetrero = null;
        var ladoLetrero = -1;
        if (chunkIndex === 2) {
          matLetrero = r.letreroFamiliaMat;
          ladoLetrero = -1;
        } else if (chunkIndex === 6) {
          matLetrero = r.letreroAmorMat;
          ladoLetrero = 1;
        } else if (chunkIndex === 10) {
          matLetrero = r.letreroCrecerMat;
          ladoLetrero = -1;
        }
        if (matLetrero) {
          var pyL = (ladoLetrero < 0 ? ly : ry);
          // Muy cerca del borde de la pista (anchoMitad + 4.8 m) para lectura perfecta en teléfono
          var distL = anchoMitad + 4.8;
          var letGrp = new THREE.Group();
          letGrp.position.set(_tmpVecA.x + _tmpVecC.x * distL * ladoLetrero, pyL, _tmpVecA.z + _tmpVecC.z * distL * ladoLetrero);
          letGrp.rotation.y = yaw + Math.PI + (ladoLetrero < 0 ? -0.26 : 0.26);

          for (var lp = -1; lp <= 1; lp += 2) {
            var posP = new THREE.Mesh(r.letreroPosteGeo, r.maderaCalidaMat);
            posP.position.set(lp * 2.9, 3.0, -0.15);
            letGrp.add(posP);
          }
          var tablaL = new THREE.Mesh(r.letreroTablaGeo, matLetrero);
          tablaL.position.set(0, 4.8, 0.14);
          letGrp.add(tablaL);

          var farolLet = new THREE.Mesh(r.farolGeo, r.luzCalidaMat);
          farolLet.position.set(0, 7.35, 0.2);
          letGrp.add(farolLet);

          grupo.add(letGrp);
        }
      } else if (t < 0.58) {
        // TRAMO 2: Arcos de bastón de caramelo + Muñecos de Nieve y Hombres de Jengibre grandes justo al lado del camino
        if (chunkIndex % 4 === 0) {
          var arcoCaramelo = new THREE.Group();
          arcoCaramelo.position.copy(_tmpVecA);
          arcoCaramelo.rotation.y = yaw;
          var arcoT = new THREE.Mesh(r.arcoCarameloTorusGeo, r.bastonMat);
          arcoT.position.y = 0.5;
          arcoCaramelo.add(arcoT);
          var estArc = new THREE.Mesh(r.estrellaGeo, r.oroBrillanteMat);
          estArc.scale.setScalar(1.3);
          estArc.position.set(0, 17.2, 0);
          arcoCaramelo.add(estArc);
          grupo.add(arcoCaramelo);
        }

        if (chunkIndex % 2 === 1) {
          var esMuneco = ((Math.floor(chunkIndex / 2) % 2) === 0);
          var ladoFig = esMuneco ? -1 : 1;
          var pyF = (ladoFig < 0 ? ly : ry);
          // Cerca de la calzada (anchoMitad + 5.6 m) sobre su nube luminosa, sin obstruir jamás el paso
          var distF = anchoMitad + 5.6;
          var fig = esMuneco ? crearMunecoNieve() : crearHombreJengibre();
          fig.position.set(_tmpVecA.x + _tmpVecC.x * distF * ladoFig, pyF - 0.2, _tmpVecA.z + _tmpVecC.z * distF * ladoFig);
          fig.rotation.y = yaw + Math.PI + (ladoFig < 0 ? -0.30 : 0.30);
          grupo.add(fig);
        }
      } else {
        // TRAMO 3: Pilares dorados de viaducto bajo el ascenso en espiral y arcos de estrellas guiando hacia la meta
        if (_tmpVecA.y > 7.5) {
          var soporte = new THREE.Mesh(r.soporteInferiorGeo, r.oroBrillanteMat);
          soporte.position.set(_tmpVecA.x, _tmpVecA.y - 9.4, _tmpVecA.z);
          grupo.add(soporte);
        }
        if (chunkIndex % 3 === 0) {
          var arcoEsp = new THREE.Group();
          arcoEsp.position.copy(_tmpVecA);
          arcoEsp.rotation.y = yaw;
          var estTop = new THREE.Mesh(r.estrellaGeo, r.oroBrillanteMat);
          estTop.scale.setScalar(1.55);
          estTop.position.set(0, 13.5, 0);
          arcoEsp.add(estTop);
          grupo.userData.animables.push({ tipo: 'cristal', mesh: estTop, baseY: 13.5, fase: chunkIndex * 0.7 });
          grupo.add(arcoEsp);
        }
      }
    }
  };
})();
