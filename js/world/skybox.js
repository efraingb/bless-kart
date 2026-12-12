/**
 * @fileoverview BLESS KART — Cielo Evolutivo GLSL, Mar de Cristal y Horizonte Temático (window.CK.Skybox)
 * @module CK.Skybox
 *
 * Orden de carga en index.html: #4.
 * Requiere: THREE, CK.CONFIG.
 * Consumido por: Game.
 *
 * Responsabilidades:
 *   - Cielo shader evolutivo (`uDayProgress`: 0.0 Día -> 0.5 Atardecer -> 1.0 Noche Estrellada)
 *     adaptado por pista (`uTema`: 0 Ciudad, 1 Río, 2 Monte Sión, 3 Lienzo/Planeta Susi, 4 Cielos).
 *   - Mar de Cristal animado con shader, aves celestiales, acrópolis panorámica (`ciudadGroup`)
 *     y campo de partículas estelares que siguen a la cámara.
 *   - Horizonte dedicado para la Pista 6 (`PLANETA_SUSI`): Gran Planeta Azul anillado pintado a mano
 *     (`crearTexturaPlanetaAzul`) + nubes azules 360° con `fog: false` (oculta `ciudadGroup`).
 *
 * Invariante: todos los recursos en `recursosCompartidos` deben llevar `userData = { shared: true }`,
 * y todo grupo añadido a `scene` en `crear()` debe removerse explícitamente en `limpiar()`.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var recursosCompartidos = {
    inicializado: false,
    skyGeo: null,
    skyMat: null,
    seaGeo: null,
    seaMat: null,
    starTex: null,
    torreGeo: null,
    cupulaGeo: null,
    cascadaGeo: null,
    islaGeo: null,
    aveAlaGeo: null,
    aveMat: null,
    oroCiudadMat: null,
    jaspeCiudadMat: null,
    esmeraldaMat: null,
    cascadaMat: null
  };

  function crearTexturaMotaPictorica() {
    var canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    var ctx = canvas.getContext('2d');
    var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    g.addColorStop(0.35, 'rgba(255, 248, 220, 0.85)');
    g.addColorStop(0.7, 'rgba(255, 230, 180, 0.28)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var tex = new THREE.CanvasTexture(canvas);
    tex.userData = { shared: true };
    return tex;
  }

  function crearTexturaPlanetaAzul() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0.0, '#0284c7');
    grad.addColorStop(0.35, '#0ea5e9');
    grad.addColorStop(0.68, '#0369a1');
    grad.addColorStop(1.0, '#38bdf8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Pinceladas diagonales estilo pintura acrílica/acuarela de Susi
    var colores = ['#0369a1', '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#075985'];
    for (var i = 0; i < 160; i++) {
      var x = (i * 53) % 256;
      var y = (i * 97) % 256;
      var rw = 18 + (i % 5) * 10;
      var rh = 5 + (i % 3) * 4;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.42 + ((i % 7) - 3) * 0.04);
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = colores[i % colores.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.userData = { shared: true };
    return tex;
  }

  function inicializarRecursosCompartidos() {
    if (recursosCompartidos.inicializado) return;

    recursosCompartidos.starTex = crearTexturaMotaPictorica();

    // 1. Esfera invertida con ShaderMaterial pictórico evolutivo (Día -> Atardecer -> Noche) + Nubes impresionistas
    recursosCompartidos.skyGeo = new THREE.SphereGeometry(1150, 28, 18);
    recursosCompartidos.skyGeo.userData = { shared: true };

    recursosCompartidos.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDayProgress: { value: 0 }, // 0 = Día, 0.5 = Atardecer, 1.0 = Noche Estrellada
        uTema: { value: 0 }         // 0 = Ciudad de Oro, 1 = Río de Vida, 2 = Monte Sión
      },
      vertexShader: [
        'varying vec3 vWorldPosition;',
        'void main() {',
        '  vec4 worldPos = modelMatrix * vec4(position, 1.0);',
        '  vWorldPosition = position;',
        '  gl_Position = projectionMatrix * viewMatrix * worldPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vWorldPosition;',
        'uniform float uTime;',
        'uniform float uDayProgress;',
        'uniform float uTema;',
        '',
        'float pinceladaNube(vec3 d, float t) {',
        '  vec2 uv = vec2(atan(d.z, d.x) * 2.2, d.y * 6.5);',
        '  float n = sin(uv.x * 2.4 + t * 0.06) * cos(uv.y * 2.8 - sin(uv.x * 1.3) * 0.7);',
        '  n += 0.55 * sin((uv.x + uv.y * 1.4) * 5.2 - t * 0.09);',
        '  n += 0.28 * cos((uv.x * 3.1 - uv.y * 2.7) * 4.0 + t * 0.05);',
        '  return smoothstep(0.18, 1.15, n);',
        '}',
        '',
        'void main() {',
        '  vec3 dir = normalize(vWorldPosition);',
        '  float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);',
        '',
        '  // Paletas base por pista',
        '  vec3 diaHor = vec3(1.0, 0.94, 0.74);',
        '  vec3 diaMed = vec3(0.36, 0.74, 0.98);',
        '  vec3 diaCen = vec3(0.12, 0.42, 0.86);',
        '  vec3 tardeHor = vec3(1.0, 0.72, 0.22);',
        '  vec3 tardeMed = vec3(0.96, 0.38, 0.22);',
        '  vec3 tardeCen = vec3(0.44, 0.14, 0.50);',
        '  vec3 nocheHor = vec3(0.34, 0.16, 0.52);',
        '  vec3 nocheMed = vec3(0.11, 0.06, 0.28);',
        '  vec3 nocheCen = vec3(0.03, 0.02, 0.12);',
        '  vec3 nubeTinte = vec3(1.0, 0.96, 0.88);',
        '  vec3 auroraCol = vec3(1.0, 0.82, 0.38);',
        '',
        '  if (uTema > 0.5 && uTema < 1.5) {',
        '    // 2. Río de Agua de Vida: cielos turquesa acuarela, durazno y esmeralda boreal',
        '    diaHor = vec3(0.98, 0.92, 0.78);',
        '    diaMed = vec3(0.24, 0.82, 0.82);',
        '    diaCen = vec3(0.06, 0.50, 0.66);',
        '    tardeHor = vec3(1.0, 0.76, 0.45);',
        '    tardeMed = vec3(0.94, 0.46, 0.36);',
        '    tardeCen = vec3(0.10, 0.42, 0.48);',
        '    nocheHor = vec3(0.10, 0.46, 0.48);',
        '    nocheMed = vec3(0.04, 0.20, 0.32);',
        '    nocheCen = vec3(0.02, 0.08, 0.16);',
        '    nubeTinte = vec3(0.94, 1.0, 0.96);',
        '    auroraCol = vec3(0.38, 0.98, 0.78);',
        '  } else if (uTema >= 1.5 && uTema < 2.5) {',
        '    // 3. Cumbres del Monte Sión: rosa óleo romántico, lavanda y púrpura imperial',
        '    diaHor = vec3(1.0, 0.84, 0.74);',
        '    diaMed = vec3(0.86, 0.52, 0.88);',
        '    diaCen = vec3(0.32, 0.18, 0.64);',
        '    tardeHor = vec3(1.0, 0.66, 0.32);',
        '    tardeMed = vec3(0.92, 0.28, 0.56);',
        '    tardeCen = vec3(0.28, 0.08, 0.42);',
        '    nocheHor = vec3(0.56, 0.18, 0.54);',
        '    nocheMed = vec3(0.20, 0.06, 0.36);',
        '    nocheCen = vec3(0.06, 0.02, 0.16);',
        '    nubeTinte = vec3(1.0, 0.88, 0.94);',
        '    auroraCol = vec3(0.98, 0.68, 0.92);',
        '  } else if (uTema >= 2.5 && uTema < 3.5) {',
        '    // 4. Lienzo de Susi (Peñascos de Agua Viva): cielo celeste acuarela luminoso con trazos suaves',
        '    diaHor = vec3(0.93, 0.98, 1.0);',
        '    diaMed = vec3(0.68, 0.89, 0.98);',
        '    diaCen = vec3(0.45, 0.76, 0.96);',
        '    tardeHor = vec3(1.0, 0.82, 0.52);',
        '    tardeMed = vec3(0.78, 0.68, 0.82);',
        '    tardeCen = vec3(0.26, 0.44, 0.72);',
        '    nocheHor = vec3(0.14, 0.42, 0.66);',
        '    nocheMed = vec3(0.06, 0.18, 0.44);',
        '    nocheCen = vec3(0.02, 0.06, 0.20);',
        '    nubeTinte = vec3(0.86, 0.96, 1.0);',
        '    auroraCol = vec3(0.45, 0.92, 1.0);',
        '  } else if (uTema >= 3.5 && uTema < 4.5) {',
        '    // 5. Autopista de los Cielos (Vuelo y Disparos): azul eléctrico de gran altura con nubes doradas',
        '    diaHor = vec3(1.0, 0.92, 0.68);',
        '    diaMed = vec3(0.18, 0.62, 0.98);',
        '    diaCen = vec3(0.05, 0.24, 0.72);',
        '    tardeHor = vec3(1.0, 0.65, 0.20);',
        '    tardeMed = vec3(0.95, 0.34, 0.26);',
        '    tardeCen = vec3(0.16, 0.14, 0.52);',
        '    nocheHor = vec3(0.12, 0.38, 0.82);',
        '    nocheMed = vec3(0.04, 0.12, 0.40);',
        '    nocheCen = vec3(0.01, 0.04, 0.16);',
        '    nubeTinte = vec3(1.0, 0.98, 0.86);',
        '    auroraCol = vec3(0.32, 0.92, 1.0);',
        '  } else if (uTema >= 4.5 && uTema < 5.5) {',
        '    // 7. Cristales del Alba (Trillion Moments · Susi): alba mágico-científica oro rosado, lavanda e índigo estelar',
        '    diaHor = vec3(1.0, 0.86, 0.78);',
        '    diaMed = vec3(0.54, 0.46, 0.86);',
        '    diaCen = vec3(0.16, 0.14, 0.44);',
        '    tardeHor = vec3(0.98, 0.62, 0.74);',
        '    tardeMed = vec3(0.46, 0.22, 0.68);',
        '    tardeCen = vec3(0.10, 0.08, 0.32);',
        '    nocheHor = vec3(0.36, 0.22, 0.66);',
        '    nocheMed = vec3(0.10, 0.07, 0.28);',
        '    nocheCen = vec3(0.02, 0.02, 0.12);',
        '    nubeTinte = vec3(0.98, 0.90, 0.98);',
        '    auroraCol = vec3(0.86, 0.52, 1.0);',
        '  } else if (uTema >= 5.5 && uTema < 6.5) {',
        '    // 8. Finca del Amor · Mi Especial Tesoro: cielo soleado campestre celeste pastel, crema y atardecer dorado de granja',
        '    diaHor = vec3(0.97, 0.99, 0.90);',
        '    diaMed = vec3(0.54, 0.84, 0.99);',
        '    diaCen = vec3(0.24, 0.62, 0.94);',
        '    tardeHor = vec3(1.0, 0.82, 0.46);',
        '    tardeMed = vec3(0.98, 0.54, 0.38);',
        '    tardeCen = vec3(0.38, 0.24, 0.54);',
        '    nocheHor = vec3(0.16, 0.34, 0.44);',
        '    nocheMed = vec3(0.07, 0.15, 0.30);',
        '    nocheCen = vec3(0.02, 0.06, 0.16);',
        '    nubeTinte = vec3(1.0, 0.99, 0.95);',
        '    auroraCol = vec3(0.76, 0.98, 0.56);',
        '  } else if (uTema >= 6.5) {',
        '    // 9. Sendero de la Estrella: película animada cálida con horizonte dorado-rosa y cielo celeste estrellado',
        '    diaHor = vec3(1.0, 0.91, 0.74);',
        '    diaMed = vec3(0.56, 0.80, 0.99);',
        '    diaCen = vec3(0.18, 0.42, 0.86);',
        '    tardeHor = vec3(1.0, 0.76, 0.52);',
        '    tardeMed = vec3(0.88, 0.52, 0.78);',
        '    tardeCen = vec3(0.18, 0.22, 0.62);',
        '    nocheHor = vec3(0.34, 0.24, 0.62);',
        '    nocheMed = vec3(0.10, 0.14, 0.42);',
        '    nocheCen = vec3(0.03, 0.05, 0.20);',
        '    nubeTinte = vec3(1.0, 0.96, 0.92);',
        '    auroraCol = vec3(1.0, 0.86, 0.48);',
        '  }',
        '',
        '  vec3 colDia = mix(diaHor, diaMed, smoothstep(0.0, 0.42, h));',
        '  colDia = mix(colDia, diaCen, smoothstep(0.40, 0.95, h));',
        '  vec3 colTarde = mix(tardeHor, tardeMed, smoothstep(0.0, 0.38, h));',
        '  colTarde = mix(colTarde, tardeCen, smoothstep(0.35, 0.92, h));',
        '  vec3 colNoche = mix(nocheHor, nocheMed, smoothstep(0.0, 0.38, h));',
        '  colNoche = mix(colNoche, nocheCen, smoothstep(0.35, 0.95, h));',
        '',
        '  float p = clamp(uDayProgress, 0.0, 1.0);',
        '  vec3 col = (p < 0.5) ? mix(colDia, colTarde, p * 2.0) : mix(colTarde, colNoche, (p - 0.5) * 2.0);',
        '',
        '  // Pinceladas suaves de nubes impresionistas sobre el horizonte medio',
        '  float bandaNubes = smoothstep(0.38, 0.56, h) * (1.0 - smoothstep(0.72, 0.96, h));',
        '  float nube = pinceladaNube(dir, uTime) * bandaNubes;',
        '  vec3 colNubeActual = mix(nubeTinte, tardeHor, smoothstep(0.15, 0.55, p) * (1.0 - smoothstep(0.55, 0.95, p)));',
        '  colNubeActual = mix(colNubeActual, auroraCol * 0.85, smoothstep(0.6, 1.0, p));',
        '  col = mix(col, colNubeActual, nube * (0.42 - 0.18 * p));',
        '',
        '  // Halo solar / gloria radiante pintada al óleo',
        '  vec3 solDir = normalize(vec3(0.45, 0.32 - p * 0.18, 0.82));',
        '  float sunDot = max(0.0, dot(dir, solDir));',
        '  col += vec3(1.0, 0.92, 0.65) * pow(sunDot, 12.0) * (0.48 - p * 0.24);',
        '',
        '  // Aurora celestial luminosa',
        '  float aurora = sin(dir.x * 6.0 + uTime * 0.4) * cos(dir.z * 6.0 - uTime * 0.3) * 0.12;',
        '  float baseAurora = (uTema >= 1.5) ? 0.6 : 0.38;',
        '  col += auroraCol * max(0.0, aurora) * (baseAurora + 0.65 * p);',
        '',
        '  // Textura sutil de grano pictórico de lienzo en cielo',
        '  float lienzo = sin(dir.x * 95.0 + dir.y * 55.0) * cos(dir.z * 95.0 - dir.y * 45.0) * 0.016;',
        '  col += lienzo;',
        '',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    recursosCompartidos.skyMat.userData = { shared: true };

    // 2. Mar de Cristal pictórico en y = -10 con pinceladas luminosas por pista
    recursosCompartidos.seaGeo = new THREE.PlaneGeometry(2400, 2400, 32, 32);
    recursosCompartidos.seaGeo.rotateX(-Math.PI / 2);
    recursosCompartidos.seaGeo.userData = { shared: true };

    recursosCompartidos.seaMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uDayProgress: { value: 0 },
        uTema: { value: 0 },
        uOffset: { value: new THREE.Vector2(0, 0) }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'uniform float uTime;',
        'uniform vec2 uOffset;',
        'void main() {',
        '  vUv = uv * 28.0 + uOffset * 0.015;',
        '  vec3 p = position;',
        '  float wave = sin((p.x + uOffset.x) * 0.04 + uTime * 1.4) * cos((p.z + uOffset.y) * 0.04 + uTime * 1.1) * 0.45;',
        '  p.y += wave;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec2 vUv;',
        'uniform float uTime;',
        'uniform float uDayProgress;',
        'uniform float uTema;',
        'float ruidoCristal(vec2 p) {',
        '  return sin(p.x * 2.5 + uTime * 0.9) * cos(p.y * 2.5 - uTime * 0.7) +',
        '         0.55 * sin((p.x * 1.2 + p.y) * 4.6 - uTime * 1.3);',
        '}',
        'void main() {',
        '  float n = ruidoCristal(vUv);',
        '  float brillo = smoothstep(0.35, 1.35, n);',
        '  vec3 aguaDia = vec3(0.18, 0.58, 0.92);',
        '  vec3 aguaTarde = vec3(0.85, 0.38, 0.25);',
        '  vec3 aguaNoche = vec3(0.08, 0.16, 0.42);',
        '  vec3 refLuz = vec3(1.0, 0.88, 0.52);',
        '  if (uTema > 0.5 && uTema < 1.5) {',
        '    aguaDia = vec3(0.08, 0.64, 0.68);',
        '    aguaTarde = vec3(0.22, 0.66, 0.58);',
        '    aguaNoche = vec3(0.04, 0.26, 0.34);',
        '    refLuz = vec3(0.76, 1.0, 0.88);',
        '  } else if (uTema >= 1.5 && uTema < 2.5) {',
        '    aguaDia = vec3(0.56, 0.32, 0.76);',
        '    aguaTarde = vec3(0.84, 0.36, 0.62);',
        '    aguaNoche = vec3(0.18, 0.08, 0.34);',
        '    refLuz = vec3(1.0, 0.84, 0.96);',
        '  } else if (uTema >= 2.5 && uTema < 3.5) {',
        '    // Poza azul cerúleo viva como en la pintura de Susi',
        '    aguaDia = vec3(0.08, 0.64, 0.96);',
        '    aguaTarde = vec3(0.16, 0.62, 0.88);',
        '    aguaNoche = vec3(0.04, 0.26, 0.54);',
        '    refLuz = vec3(0.88, 0.97, 1.0);',
        '  } else if (uTema >= 3.5 && uTema < 4.5) {',
        '    // Mar de nubes luminosas bajo la Autopista de los Cielos',
        '    aguaDia = vec3(0.28, 0.68, 0.98);',
        '    aguaTarde = vec3(0.88, 0.54, 0.36);',
        '    aguaNoche = vec3(0.06, 0.16, 0.44);',
        '    refLuz = vec3(1.0, 0.95, 0.72);',
        '  } else if (uTema >= 4.5 && uTema < 5.5) {',
        '    // Mar estelar amatista-índigo con destellos oro rosado (Cristales del Alba)',
        '    aguaDia = vec3(0.22, 0.18, 0.48);',
        '    aguaTarde = vec3(0.42, 0.18, 0.46);',
        '    aguaNoche = vec3(0.06, 0.05, 0.22);',
        '    refLuz = vec3(0.98, 0.76, 0.94);',
        '  } else if (uTema >= 5.5 && uTema < 6.5) {',
        '    // Colinas verdes y praderas soleadas de la Finca del Amor rodeando el circuito',
        '    aguaDia = vec3(0.18, 0.56, 0.32);',
        '    aguaTarde = vec3(0.34, 0.48, 0.22);',
        '    aguaNoche = vec3(0.06, 0.18, 0.14);',
        '    refLuz = vec3(0.74, 0.96, 0.52);',
        '  } else if (uTema >= 6.5) {',
        '    // Mar de nubes iluminadas (azul cielo, rosa suave y luz dorada) bajo Sendero de la Estrella',
        '    aguaDia = vec3(0.68, 0.86, 0.99);',
        '    aguaTarde = vec3(0.94, 0.70, 0.82);',
        '    aguaNoche = vec3(0.14, 0.22, 0.50);',
        '    refLuz = vec3(1.0, 0.95, 0.86);',
        '  }',
        '  float p = clamp(uDayProgress, 0.0, 1.0);',
        '  vec3 base = (p < 0.5) ? mix(aguaDia, aguaTarde, p * 2.0) : mix(aguaTarde, aguaNoche, (p - 0.5) * 2.0);',
        '  vec3 color = mix(base, refLuz, brillo * 0.66);',
        '  gl_FragColor = vec4(color, 0.92);',
        '}'
      ].join('\n')
    });
    recursosCompartidos.seaMat.userData = { shared: true };

    recursosCompartidos.torreGeo = new THREE.BoxGeometry(1, 1, 1);
    recursosCompartidos.torreGeo.userData = { shared: true };

    recursosCompartidos.cupulaGeo = new THREE.SphereGeometry(0.65, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    recursosCompartidos.cupulaGeo.userData = { shared: true };

    recursosCompartidos.cascadaGeo = new THREE.CylinderGeometry(1, 2.2, 1, 10);
    recursosCompartidos.cascadaGeo.userData = { shared: true };

    recursosCompartidos.islaGeo = new THREE.ConeGeometry(1, 1, 7);
    recursosCompartidos.islaGeo.rotateX(Math.PI);
    recursosCompartidos.islaGeo.userData = { shared: true };

    recursosCompartidos.aveAlaGeo = new THREE.BoxGeometry(2.6, 0.14, 0.75);
    recursosCompartidos.aveAlaGeo.userData = { shared: true };
    recursosCompartidos.aveMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.92
    });
    recursosCompartidos.aveMat.userData = { shared: true };

    // Gran Planeta Azul Anillado de la pintura de Susi (solo visible en tema PLANETA_SUSI)
    recursosCompartidos.planetaAzulTex = crearTexturaPlanetaAzul();
    recursosCompartidos.planetaAzulGeo = new THREE.SphereGeometry(68, 28, 22);
    recursosCompartidos.planetaAzulGeo.userData = { shared: true };
    recursosCompartidos.planetaAnilloGeo = new THREE.TorusGeometry(102, 7.2, 12, 56);
    recursosCompartidos.planetaAnilloGeo.userData = { shared: true };
    recursosCompartidos.planetaAnilloBordeGeo = new THREE.TorusGeometry(108.5, 2.2, 8, 56);
    recursosCompartidos.planetaAnilloBordeGeo.userData = { shared: true };
    recursosCompartidos.planetaNubeGeo = new THREE.SphereGeometry(30, 14, 10);
    recursosCompartidos.planetaNubeGeo.userData = { shared: true };

    recursosCompartidos.planetaAzulMat = new THREE.MeshStandardMaterial({
      map: recursosCompartidos.planetaAzulTex,
      color: 0xffffff,
      emissive: 0x0ea5e9,
      emissiveMap: recursosCompartidos.planetaAzulTex,
      emissiveIntensity: 0.48,
      roughness: 0.44,
      metalness: 0.08,
      fog: false
    });
    recursosCompartidos.planetaAzulMat.userData = { shared: true };

    recursosCompartidos.planetaAnilloMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.92,
      fog: false
    });
    recursosCompartidos.planetaAnilloMat.userData = { shared: true };

    recursosCompartidos.planetaAnilloBordeMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.95,
      fog: false
    });
    recursosCompartidos.planetaAnilloBordeMat.userData = { shared: true };

    recursosCompartidos.planetaNubeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.90,
      fog: false
    });
    recursosCompartidos.planetaNubeMat.userData = { shared: true };

    recursosCompartidos.planetaNubeOscMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.92,
      fog: false
    });
    recursosCompartidos.planetaNubeOscMat.userData = { shared: true };

    recursosCompartidos.oroCiudadMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xd97706,
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.78
    });
    recursosCompartidos.oroCiudadMat.userData = { shared: true };

    recursosCompartidos.jaspeCiudadMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.55
    });
    recursosCompartidos.jaspeCiudadMat.userData = { shared: true };

    recursosCompartidos.esmeraldaMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.42,
      roughness: 0.3,
      metalness: 0.35
    });
    recursosCompartidos.esmeraldaMat.userData = { shared: true };

    recursosCompartidos.cascadaMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.72
    });
    recursosCompartidos.cascadaMat.userData = { shared: true };

    // Recursos compartidos para Cristales del Alba (Trillion Moments): Lunas Gemelas con cráteres y Estrellas de 4 puntas
    var cvLuna = document.createElement('canvas');
    cvLuna.width = 256;
    cvLuna.height = 256;
    var ctxLuna = cvLuna.getContext('2d');
    var gradLuna = ctxLuna.createRadialGradient(104, 96, 18, 128, 128, 128);
    gradLuna.addColorStop(0, '#fef9c3');
    gradLuna.addColorStop(0.55, '#e2e8f0');
    gradLuna.addColorStop(1, '#94a3b8');
    ctxLuna.fillStyle = gradLuna;
    ctxLuna.fillRect(0, 0, 256, 256);
    var crateres = [
      [78, 86, 22], [156, 108, 30], [116, 162, 24], [182, 68, 15],
      [62, 158, 16], [134, 62, 14], [176, 174, 18], [96, 122, 11]
    ];
    for (var cr = 0; cr < crateres.length; cr++) {
      ctxLuna.fillStyle = 'rgba(71, 85, 105, 0.34)';
      ctxLuna.beginPath();
      ctxLuna.arc(crateres[cr][0], crateres[cr][1], crateres[cr][2], 0, Math.PI * 2);
      ctxLuna.fill();
      ctxLuna.strokeStyle = 'rgba(255, 251, 235, 0.45)';
      ctxLuna.lineWidth = 2;
      ctxLuna.stroke();
    }
    var lunaTex = new THREE.CanvasTexture(cvLuna);
    lunaTex.userData = { shared: true };
    recursosCompartidos.lunaAlbaTex = lunaTex;
    recursosCompartidos.lunaAlbaGeo = new THREE.SphereGeometry(52, 22, 16);
    recursosCompartidos.lunaAlbaGeo.userData = { shared: true };
    recursosCompartidos.lunaAlbaMat = new THREE.MeshBasicMaterial({
      map: lunaTex,
      fog: false
    });
    recursosCompartidos.lunaAlbaMat.userData = { shared: true };
    recursosCompartidos.estrellaAlbaGeo = new THREE.OctahedronGeometry(7.5, 0);
    recursosCompartidos.estrellaAlbaGeo.scale(0.42, 1.9, 0.42);
    recursosCompartidos.estrellaAlbaGeo.userData = { shared: true };
    recursosCompartidos.estrellaAlbaMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      fog: false
    });
    recursosCompartidos.estrellaAlbaMat.userData = { shared: true };

    recursosCompartidos.inicializado = true;
  }

  function construirMegaciudadNuevaJerusalen() {
    var grupo = new THREE.Group();
    grupo.name = 'NuevaJerusalenPanorama';

    var numAcropolis = 16;
    var radioAnilloExterior = 560;

    for (var i = 0; i < numAcropolis; i++) {
      var ang = (i / numAcropolis) * Math.PI * 2;
      var cx = Math.cos(ang) * radioAnilloExterior;
      var cz = Math.sin(ang) * radioAnilloExterior;
      var baseAlt = 14 + (i % 3) * 12;

      var distrito = new THREE.Group();
      distrito.position.set(cx, baseAlt, cz);
      distrito.rotation.y = -ang;

      var isla = new THREE.Mesh(recursosCompartidos.islaGeo, recursosCompartidos.jaspeCiudadMat);
      isla.scale.set(55, 38, 55);
      isla.position.y = -18;
      distrito.add(isla);

      var terrazaBosque = new THREE.Mesh(recursosCompartidos.cupulaGeo, recursosCompartidos.esmeraldaMat);
      terrazaBosque.scale.set(50, 8, 50);
      terrazaBosque.position.y = -1;
      distrito.add(terrazaBosque);

      var hPrincipal = 75 + (i % 4) * 28;
      var torreCentral = new THREE.Mesh(recursosCompartidos.torreGeo, recursosCompartidos.oroCiudadMat);
      torreCentral.scale.set(22, hPrincipal, 22);
      torreCentral.position.y = hPrincipal * 0.5;
      distrito.add(torreCentral);

      var cupula = new THREE.Mesh(recursosCompartidos.cupulaGeo, recursosCompartidos.jaspeCiudadMat);
      cupula.scale.set(18, 22, 18);
      cupula.position.y = hPrincipal;
      distrito.add(cupula);

      for (var s = -1; s <= 1; s += 2) {
        var hLat = hPrincipal * 0.65;
        var tLat = new THREE.Mesh(recursosCompartidos.torreGeo, recursosCompartidos.jaspeCiudadMat);
        tLat.scale.set(14, hLat, 14);
        tLat.position.set(s * 24, hLat * 0.5, 6);
        distrito.add(tLat);
      }

      if (i % 2 === 0) {
        var alturaCascada = baseAlt + 26;
        var cascada = new THREE.Mesh(recursosCompartidos.cascadaGeo, recursosCompartidos.cascadaMat);
        cascada.scale.set(5.5, alturaCascada, 5.5);
        cascada.position.set(0, -alturaCascada * 0.5 + 2, -26);
        distrito.add(cascada);
      }

      grupo.add(distrito);
    }

    var santuario = new THREE.Group();
    santuario.position.set(0, -6, 0);

    var baseSantuario = new THREE.Mesh(recursosCompartidos.cupulaGeo, recursosCompartidos.esmeraldaMat);
    baseSantuario.scale.set(95, 16, 95);
    santuario.add(baseSantuario);

    var agujaOro = new THREE.Mesh(recursosCompartidos.torreGeo, recursosCompartidos.oroCiudadMat);
    agujaOro.scale.set(26, 130, 26);
    agujaOro.position.y = 65;
    santuario.add(agujaOro);

    var coronaLuz = new THREE.Mesh(recursosCompartidos.cupulaGeo, recursosCompartidos.jaspeCiudadMat);
    coronaLuz.scale.set(24, 30, 24);
    coronaLuz.position.y = 130;
    santuario.add(coronaLuz);

    grupo.add(santuario);
    return grupo;
  }

  function construirAvesCelestiales() {
    var grupo = new THREE.Group();
    grupo.name = 'AvesDeLuz';
    for (var i = 0; i < 10; i++) {
      var ave = new THREE.Group();
      var alaIzq = new THREE.Mesh(recursosCompartidos.aveAlaGeo, recursosCompartidos.aveMat);
      alaIzq.position.x = -1.2;
      alaIzq.rotation.z = 0.25;
      var alaDer = new THREE.Mesh(recursosCompartidos.aveAlaGeo, recursosCompartidos.aveMat);
      alaDer.position.x = 1.2;
      alaDer.rotation.z = -0.25;
      ave.add(alaIzq);
      ave.add(alaDer);

      var esc = 0.85 + (i % 3) * 0.35;
      ave.scale.setScalar(esc);
      ave.userData = {
        anguloBase: (i / 10) * Math.PI * 2,
        radio: 190 + (i % 4) * 58,
        alturaBase: 36 + (i % 5) * 14,
        velocidad: 0.045 + (i % 3) * 0.014,
        alaIzq: alaIzq,
        alaDer: alaDer,
        fase: i * 1.1
      };
      grupo.add(ave);
    }
    return grupo;
  }

  var _colorDia = new THREE.Color(0xfffbeb);
  var _colorTarde = new THREE.Color(0xfb923c);
  var _colorNoche = new THREE.Color(0x818cf8);

  var Skybox = {
    skyMesh: null,
    seaMesh: null,
    ciudadGroup: null,
    avesGroup: null,
    starPoints: null,
    starGeo: null,
    starMat: null,
    hemiLight: null,
    dirLight: null,
    rimLight: null,
    tiempo: 0,
    progresoDia: 0,
    temaActual: 'CIUDAD',
    rangoEstrellas: 240,

    crear: function (scene, modoCalidad, temaPista) {
      inicializarRecursosCompartidos();
      this.limpiar(scene);

      var cfgCalidad = window.CK.CONFIG.CALIDAD[modoCalidad] || window.CK.CONFIG.CALIDAD.ALTA;

      this.skyMesh = new THREE.Mesh(recursosCompartidos.skyGeo, recursosCompartidos.skyMat);
      scene.add(this.skyMesh);

      this.seaMesh = new THREE.Mesh(recursosCompartidos.seaGeo, recursosCompartidos.seaMat);
      this.seaMesh.position.y = -10;
      scene.add(this.seaMesh);

      this.ciudadGroup = construirMegaciudadNuevaJerusalen();
      scene.add(this.ciudadGroup);

      this.avesGroup = construirAvesCelestiales();
      scene.add(this.avesGroup);

      this.hemiLight = new THREE.HemisphereLight(0xffe6aa, 0x4c1d95, 0.86);
      scene.add(this.hemiLight);

      this.dirLight = new THREE.DirectionalLight(0xfff1c1, 1.32);
      this.dirLight.position.set(60, 110, 50);
      if (cfgCalidad.sombras) {
        this.dirLight.castShadow = true;
        this.dirLight.shadow.mapSize.width = (modoCalidad === 'ALTA') ? 2048 : 1024;
        this.dirLight.shadow.mapSize.height = (modoCalidad === 'ALTA') ? 2048 : 1024;
        this.dirLight.shadow.camera.near = 10;
        this.dirLight.shadow.camera.far = 280;
        this.dirLight.shadow.bias = -0.0006;
        if (this.dirLight.shadow.normalBias !== undefined) {
          this.dirLight.shadow.normalBias = 0.04;
        }
        var d = 88;
        this.dirLight.shadow.camera.left = -d;
        this.dirLight.shadow.camera.right = d;
        this.dirLight.shadow.camera.top = d;
        this.dirLight.shadow.camera.bottom = -d;
      }
      scene.add(this.dirLight);

      // Luz de contraluz/rim celestial (sin sombras, ultra ligera) para realzar volumen 3D de karts, árboles y monumentos
      this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.42);
      this.rimLight.position.set(-70, 55, -60);
      scene.add(this.rimLight);

      var numParticulas = cfgCalidad.particulasCielo || 400;
      var posiciones = new Float32Array(numParticulas * 3);
      var colores = new Float32Array(numParticulas * 3);
      var rango = this.rangoEstrellas;

      for (var i = 0; i < numParticulas; i++) {
        var i3 = i * 3;
        posiciones[i3] = (Math.random() - 0.5) * rango * 2;
        posiciones[i3 + 1] = Math.random() * 85 + 2;
        posiciones[i3 + 2] = (Math.random() - 0.5) * rango * 2;

        var tCol = Math.random();
        if (tCol < 0.45) {
          colores[i3] = 1.0;
          colores[i3 + 1] = 0.92;
          colores[i3 + 2] = 0.62;
        } else if (tCol < 0.78) {
          colores[i3] = 1.0;
          colores[i3 + 1] = 0.82;
          colores[i3 + 2] = 0.94;
        } else {
          colores[i3] = 0.68;
          colores[i3 + 1] = 0.98;
          colores[i3 + 2] = 0.88;
        }
      }

      this.starGeo = new THREE.BufferGeometry();
      this.starGeo.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
      this.starGeo.setAttribute('color', new THREE.BufferAttribute(colores, 3));

      this.starMat = new THREE.PointsMaterial({
        size: 3.1,
        map: recursosCompartidos.starTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.45,
        depthWrite: false
      });

      this.starPoints = new THREE.Points(this.starGeo, this.starMat);
      scene.add(this.starPoints);

      // Planeta Azul Anillado pintado en el horizonte (visible en Islas del Planeta Azul · Pista de Susi)
      this.planetaAzulGroup = new THREE.Group();
      var planetaEsfera = new THREE.Mesh(recursosCompartidos.planetaAzulGeo, recursosCompartidos.planetaAzulMat);
      this.planetaAzulGroup.add(planetaEsfera);
      this.planetaEsferaMesh = planetaEsfera;

      var anilloCont = new THREE.Group();
      anilloCont.rotation.x = Math.PI * 0.44;
      anilloCont.rotation.y = 0.22;
      anilloCont.rotation.z = 0.42;
      anilloCont.add(new THREE.Mesh(recursosCompartidos.planetaAnilloGeo, recursosCompartidos.planetaAnilloMat));
      anilloCont.add(new THREE.Mesh(recursosCompartidos.planetaAnilloBordeGeo, recursosCompartidos.planetaAnilloBordeMat));
      this.planetaAzulGroup.add(anilloCont);
      this.planetaAnilloMesh = anilloCont;

      // Macizo de nubes azules pintadas en 2 tonos: azul cerúleo profundo atrás a la izquierda y celeste al frente (Pintura de Susi)
      var nubesOscPos = [
        [-118, -14, -18, 1.85, 1.45, 1.0],
        [-78, -22, -10, 1.65, 1.25, 1.0],
        [-146, -34, -22, 1.45, 1.15, 0.95]
      ];
      for (var no = 0; no < nubesOscPos.length; no++) {
        var nbOsc = new THREE.Mesh(recursosCompartidos.planetaNubeGeo, recursosCompartidos.planetaNubeOscMat);
        nbOsc.position.set(nubesOscPos[no][0], nubesOscPos[no][1], nubesOscPos[no][2]);
        nbOsc.scale.set(nubesOscPos[no][3], nubesOscPos[no][4], nubesOscPos[no][5]);
        this.planetaAzulGroup.add(nbOsc);
      }
      var nubesClarasPos = [
        [-52, -52, 34, 1.55, 0.95, 0.95],
        [-4, -60, 44, 1.75, 1.05, 1.0],
        [48, -50, 30, 1.45, 0.90, 0.90],
        [92, -62, 16, 1.35, 0.85, 0.90]
      ];
      for (var np = 0; np < nubesClarasPos.length; np++) {
        var nbPl = new THREE.Mesh(recursosCompartidos.planetaNubeGeo, recursosCompartidos.planetaNubeMat);
        nbPl.position.set(nubesClarasPos[np][0], nubesClarasPos[np][1], nubesClarasPos[np][2]);
        nbPl.scale.set(nubesClarasPos[np][3], nubesClarasPos[np][4], nubesClarasPos[np][5]);
        this.planetaAzulGroup.add(nbPl);
      }
      this.planetaAzulGroup.position.set(-105, 88, 365);
      this.planetaAzulGroup.visible = false;
      scene.add(this.planetaAzulGroup);

      // Anillo panorámico de bancos de nubes azules pintadas alrededor del horizonte (solo en PLANETA_SUSI)
      this.nubesHorizonteSusiGroup = new THREE.Group();
      for (var nh = 0; nh < 10; nh++) {
        var angNh = (nh / 10) * Math.PI * 2 + 0.35;
        var radNh = 490;
        var banco = new THREE.Group();
        banco.position.set(Math.cos(angNh) * radNh, -12 + (nh % 3) * 14, Math.sin(angNh) * radNh);
        banco.rotation.y = -angNh;
        var matNbH = (nh % 2 === 0) ? recursosCompartidos.planetaNubeOscMat : recursosCompartidos.planetaNubeMat;
        var nbA = new THREE.Mesh(recursosCompartidos.planetaNubeGeo, matNbH);
        nbA.scale.set(2.1, 1.05, 1.15);
        banco.add(nbA);
        var nbB = new THREE.Mesh(recursosCompartidos.planetaNubeGeo, recursosCompartidos.planetaNubeMat);
        nbB.position.set(34, -8, 12);
        nbB.scale.set(1.65, 0.85, 1.0);
        banco.add(nbB);
        this.nubesHorizonteSusiGroup.add(banco);
      }
      this.nubesHorizonteSusiGroup.visible = false;
      scene.add(this.nubesHorizonteSusiGroup);

      // Lunas Gemelas con cráteres y Estrellas de 4 puntas (Cristales del Alba · Trillion Moments)
      this.lunasAlbaGroup = new THREE.Group();
      var lunaMayor = new THREE.Mesh(recursosCompartidos.lunaAlbaGeo, recursosCompartidos.lunaAlbaMat);
      lunaMayor.position.set(-145, 138, 385);
      lunaMayor.scale.setScalar(1.18);
      this.lunasAlbaGroup.add(lunaMayor);

      var lunaMenor = new THREE.Mesh(recursosCompartidos.lunaAlbaGeo, recursosCompartidos.lunaAlbaMat);
      lunaMenor.position.set(162, 146, 365);
      lunaMenor.scale.setScalar(0.86);
      this.lunasAlbaGroup.add(lunaMenor);

      var estrellasCoords = [
        [-225, 118, 330, 1.2], [-45, 165, 370, 1.0], [55, 128, 380, 1.35],
        [240, 110, 320, 1.05], [-190, 92, -310, 1.15], [140, 135, -340, 1.25]
      ];
      for (var es = 0; es < estrellasCoords.length; es++) {
        var estGrp = new THREE.Group();
        estGrp.position.set(estrellasCoords[es][0], estrellasCoords[es][1], estrellasCoords[es][2]);
        estGrp.scale.setScalar(estrellasCoords[es][3]);
        var pV = new THREE.Mesh(recursosCompartidos.estrellaAlbaGeo, recursosCompartidos.estrellaAlbaMat);
        var pH = new THREE.Mesh(recursosCompartidos.estrellaAlbaGeo, recursosCompartidos.estrellaAlbaMat);
        pH.rotation.z = Math.PI / 2;
        estGrp.add(pV);
        estGrp.add(pH);
        this.lunasAlbaGroup.add(estGrp);
      }
      this.lunasAlbaGroup.visible = false;
      scene.add(this.lunasAlbaGroup);

      this.setTemaPista(temaPista || 'CIUDAD');
      this.setProgresoDia(0);
    },

    setTemaPista: function (tema) {
      this.temaActual = tema || 'CIUDAD';
      var uTema = 0;
      if (this.temaActual === 'BOSQUE_RIO') {
        uTema = 1;
        _colorDia.setHex(0xecfeff);
        _colorTarde.setHex(0xfdba74);
        _colorNoche.setHex(0x34d399);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xa7f3d0);
          this.hemiLight.groundColor.setHex(0x064e3b);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0xd1fae5);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0x059669);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0x67e8f9);
        }
      } else if (this.temaActual === 'MONTE_SION') {
        uTema = 2;
        _colorDia.setHex(0xfdf2f8);
        _colorTarde.setHex(0xf472b6);
        _colorNoche.setHex(0xc084fc);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xfbcfe8);
          this.hemiLight.groundColor.setHex(0x4c1d95);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0xfce7f3);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0xa855f7);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0xf0abfc);
        }
      } else if (this.temaActual === 'CASCADA_SUSI') {
        uTema = 3;
        _colorDia.setHex(0xffffff);
        _colorTarde.setHex(0xfcd34d);
        _colorNoche.setHex(0x60a5fa);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xbae6fd);
          this.hemiLight.groundColor.setHex(0x784623);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0xb8844c);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0x784623);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0x0ea5e9);
        }
      } else if (this.temaActual === 'PLANETA_SUSI') {
        uTema = 3;
        _colorDia.setHex(0xffffff);
        _colorTarde.setHex(0xfdba74);
        _colorNoche.setHex(0x38bdf8);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xe0f2fe);
          this.hemiLight.groundColor.setHex(0x0284c7);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0x92400e);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0x78350f);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0x0ea5e9);
        }
      } else if (this.temaActual === 'CIELOS_COMBATE') {
        uTema = 4;
        _colorDia.setHex(0xf0f9ff);
        _colorTarde.setHex(0xf59e0b);
        _colorNoche.setHex(0x38bdf8);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xe0f2fe);
          this.hemiLight.groundColor.setHex(0x1e3a8a);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0xbae6fd);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0x0284c7);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0x38bdf8);
        }
      } else if (this.temaActual === 'CRISTALES_ALBA') {
        uTema = 5;
        _colorDia.setHex(0xfef2f2);
        _colorTarde.setHex(0xf472b6);
        _colorNoche.setHex(0xa78bfa);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xfce7f3);
          this.hemiLight.groundColor.setHex(0x312e81);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0xe9d5ff);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0x7c3aed);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0xc084fc);
        }
      } else if (this.temaActual === 'FINCA_GRANJA') {
        uTema = 6;
        _colorDia.setHex(0xfffbeb);
        _colorTarde.setHex(0xfdba74);
        _colorNoche.setHex(0x93c5fd);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xfefce8);
          this.hemiLight.groundColor.setHex(0x15803d);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0xfef3c7);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0x16a34a);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0x86efac);
        }
      } else if (this.temaActual === 'SENDERO_ESTRELLA') {
        uTema = 7;
        _colorDia.setHex(0xfffbeb);
        _colorTarde.setHex(0xfde68a);
        _colorNoche.setHex(0xbae6fd);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xfff7ed);
          this.hemiLight.groundColor.setHex(0x7dd3fc);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0xfef3c7);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0xf59e0b);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0xbae6fd);
        }
      } else {
        uTema = 0;
        _colorDia.setHex(0xfffbeb);
        _colorTarde.setHex(0xfb923c);
        _colorNoche.setHex(0x818cf8);
        if (this.hemiLight) {
          this.hemiLight.color.setHex(0xffe6aa);
          this.hemiLight.groundColor.setHex(0x4c1d95);
        }
        if (recursosCompartidos.jaspeCiudadMat) {
          recursosCompartidos.jaspeCiudadMat.color.setHex(0xfef9c3);
          recursosCompartidos.jaspeCiudadMat.emissive.setHex(0xf59e0b);
        }
        if (recursosCompartidos.cascadaMat) {
          recursosCompartidos.cascadaMat.color.setHex(0x7dd3fc);
        }
      }

      if (this.rimLight) {
        var rimHex = 0x7dd3fc;
        if (this.temaActual === 'FINCA_GRANJA' || this.temaActual === 'SENDERO_ESTRELLA') rimHex = 0xfef08a;
        else if (this.temaActual === 'CRISTALES_ALBA' || this.temaActual === 'MONTE_SION') rimHex = 0xf0abfc;
        else if (this.temaActual === 'BOSQUE_RIO') rimHex = 0x6ee7b7;
        else if (this.temaActual === 'CASCADA_SUSI' || this.temaActual === 'PLANETA_SUSI') rimHex = 0xbae6fd;
        this.rimLight.color.setHex(rimHex);
      }

      if (recursosCompartidos.skyMat) {
        recursosCompartidos.skyMat.uniforms.uTema.value = uTema;
      }
      if (recursosCompartidos.seaMat) {
        recursosCompartidos.seaMat.uniforms.uTema.value = uTema;
      }
      var esPlanetaSusi = (this.temaActual === 'PLANETA_SUSI');
      var esCristalesAlba = (this.temaActual === 'CRISTALES_ALBA');
      var esFincaGranja = (this.temaActual === 'FINCA_GRANJA');
      var esSenderoEstrella = (this.temaActual === 'SENDERO_ESTRELLA');
      if (this.planetaAzulGroup) {
        this.planetaAzulGroup.visible = esPlanetaSusi;
      }
      if (this.nubesHorizonteSusiGroup) {
        this.nubesHorizonteSusiGroup.visible = (esPlanetaSusi || esSenderoEstrella);
      }
      if (this.lunasAlbaGroup) {
        this.lunasAlbaGroup.visible = esCristalesAlba;
      }
      if (this.ciudadGroup) {
        this.ciudadGroup.visible = !esPlanetaSusi && !esCristalesAlba && !esFincaGranja && !esSenderoEstrella;
      }

      // Personalizar paleta y comportamiento atmosférico de partículas vivas según cada circuito
      if (this.starGeo) {
        var colAttr = this.starGeo.getAttribute('color');
        if (colAttr && colAttr.array) {
          var cArr = colAttr.array;
          var palP = [
            [1.0, 0.92, 0.62], [1.0, 0.84, 0.94], [0.72, 0.92, 1.0]
          ];
          if (this.temaActual === 'CASCADA_SUSI') {
            palP = [[0.56, 0.88, 1.0], [0.88, 0.97, 1.0], [0.42, 0.82, 0.98]];
          } else if (this.temaActual === 'BOSQUE_RIO') {
            palP = [[0.45, 0.96, 0.72], [0.99, 0.94, 0.56], [0.58, 0.98, 0.86]];
          } else if (this.temaActual === 'MONTE_SION') {
            palP = [[0.98, 0.68, 0.86], [0.99, 0.86, 0.42], [0.86, 0.62, 0.98]];
          } else if (this.temaActual === 'CIELOS_COMBATE') {
            palP = [[0.42, 0.86, 1.0], [1.0, 0.96, 0.72], [0.92, 0.98, 1.0]];
          } else if (this.temaActual === 'PLANETA_SUSI') {
            palP = [[0.62, 0.86, 1.0], [1.0, 0.78, 0.52], [0.94, 0.98, 1.0]];
          } else if (this.temaActual === 'CRISTALES_ALBA') {
            palP = [[0.92, 0.52, 0.98], [0.99, 0.94, 0.58], [0.46, 0.84, 1.0]];
          } else if (this.temaActual === 'FINCA_GRANJA') {
            palP = [[1.0, 0.95, 0.55], [0.58, 0.96, 0.62], [1.0, 0.72, 0.84]];
          } else if (this.temaActual === 'SENDERO_ESTRELLA') {
            palP = [[1.0, 0.96, 0.68], [0.98, 0.99, 1.0], [1.0, 0.78, 0.88]];
          }
          for (var ci = 0; ci < cArr.length; ci += 3) {
            var pCol = palP[(ci / 3) % 3];
            cArr[ci] = pCol[0];
            cArr[ci + 1] = pCol[1];
            cArr[ci + 2] = pCol[2];
          }
          colAttr.needsUpdate = true;
        }
      }
      this.setProgresoDia(this.progresoDia);
    },

    /**
     * Ajusta el ciclo celestial (0 = Día radiante, 0.5 = Atardecer naranja, 1.0 = Noche estrellada)
     */
    setProgresoDia: function (p) {
      var prog = Math.max(0, Math.min(1, p || 0));
      this.progresoDia = prog;

      if (recursosCompartidos.skyMat) {
        recursosCompartidos.skyMat.uniforms.uDayProgress.value = prog;
      }
      if (recursosCompartidos.seaMat) {
        recursosCompartidos.seaMat.uniforms.uDayProgress.value = prog;
      }
      // Las estrellas y motas pictóricas brillan más conforme cae el atardecer y la noche
      if (this.starMat) {
        this.starMat.opacity = 0.38 + prog * 0.58;
        this.starMat.size = 2.6 + prog * 1.4;
      }
      if (this.dirLight) {
        if (prog < 0.5) {
          this.dirLight.color.copy(_colorDia).lerp(_colorTarde, prog * 2.0);
        } else {
          this.dirLight.color.copy(_colorTarde).lerp(_colorNoche, (prog - 0.5) * 2.0);
        }
      }
    },

    actualizar: function (delta, camaraPos, progresoCarrera) {
      this.tiempo += delta;

      if (typeof progresoCarrera === 'number') {
        this.setProgresoDia(progresoCarrera);
      }

      if (recursosCompartidos.skyMat) {
        recursosCompartidos.skyMat.uniforms.uTime.value = this.tiempo;
      }

      if (recursosCompartidos.seaMat) {
        recursosCompartidos.seaMat.uniforms.uTime.value = this.tiempo;
        if (camaraPos) {
          recursosCompartidos.seaMat.uniforms.uOffset.value.set(camaraPos.x, camaraPos.z);
        }
      }

      if (camaraPos) {
        if (this.skyMesh) {
          this.skyMesh.position.copy(camaraPos);
        }
        if (this.seaMesh) {
          this.seaMesh.position.x = camaraPos.x;
          this.seaMesh.position.z = camaraPos.z;
        }
        if (this.planetaAzulGroup && this.planetaAzulGroup.visible) {
          this.planetaAzulGroup.position.set(camaraPos.x - 105, 88, camaraPos.z + 365);
          if (this.planetaEsferaMesh) {
            this.planetaEsferaMesh.rotation.y += delta * 0.07;
          }
          if (this.planetaAnilloMesh) {
            this.planetaAnilloMesh.rotation.z = 0.42 + Math.sin(this.tiempo * 0.35) * 0.08;
          }
        }
        if (this.nubesHorizonteSusiGroup && this.nubesHorizonteSusiGroup.visible) {
          this.nubesHorizonteSusiGroup.position.set(camaraPos.x, 0, camaraPos.z);
        }
        if (this.lunasAlbaGroup && this.lunasAlbaGroup.visible) {
          this.lunasAlbaGroup.position.set(camaraPos.x, 0, camaraPos.z);
        }
        if (this.dirLight) {
          this.dirLight.position.set(camaraPos.x + 60, 110, camaraPos.z + 50);
          this.dirLight.target.position.set(camaraPos.x, 0, camaraPos.z);
          this.dirLight.target.updateMatrixWorld();
        }
      }

      if (this.avesGroup) {
        var aves = this.avesGroup.children;
        for (var a = 0; a < aves.length; a++) {
          var ave = aves[a];
          var ud = ave.userData;
          var ang = ud.anguloBase + this.tiempo * ud.velocidad;
          ave.position.set(
            Math.cos(ang) * ud.radio,
            ud.alturaBase + Math.sin(this.tiempo * 0.9 + ud.fase) * 4.5,
            Math.sin(ang) * ud.radio
          );
          ave.rotation.y = -ang;
          var aleteo = Math.sin(this.tiempo * 7.5 + ud.fase) * 0.42;
          ud.alaIzq.rotation.z = 0.15 + aleteo;
          ud.alaDer.rotation.z = -0.15 - aleteo;
        }
      }

      if (this.starPoints && this.starGeo && camaraPos) {
        var posAttr = this.starGeo.getAttribute('position');
        var arr = posAttr.array;
        var rango = this.rangoEstrellas;
        var dobleRango = rango * 2;
        var velYMult = (this.temaActual === 'CIELOS_COMBATE') ? 4.4 : ((this.temaActual === 'CASCADA_SUSI') ? 3.2 : ((this.temaActual === 'CRISTALES_ALBA' || this.temaActual === 'FINCA_GRANJA') ? 1.8 : 2.2));
        var subirVel = delta * velYMult;
        var brisaX = (this.temaActual === 'BOSQUE_RIO' || this.temaActual === 'CRISTALES_ALBA' || this.temaActual === 'PLANETA_SUSI' || this.temaActual === 'FINCA_GRANJA')
          ? Math.sin(this.tiempo * 0.75) * delta * 2.6
          : 0;

        for (var i = 0; i < arr.length; i += 3) {
          arr[i + 1] += subirVel;
          if (brisaX !== 0) arr[i] += brisaX * (((i % 2) === 0) ? 1 : -0.7);
          if (arr[i + 1] > 90) arr[i + 1] = 2;

          var dx = arr[i] - camaraPos.x;
          if (dx > rango) arr[i] -= dobleRango;
          else if (dx < -rango) arr[i] += dobleRango;

          var dz = arr[i + 2] - camaraPos.z;
          if (dz > rango) arr[i + 2] -= dobleRango;
          else if (dz < -rango) arr[i + 2] += dobleRango;
        }
        posAttr.needsUpdate = true;
      }
    },

    limpiar: function (scene) {
      if (this.skyMesh && scene) scene.remove(this.skyMesh);
      this.skyMesh = null;

      if (this.seaMesh && scene) scene.remove(this.seaMesh);
      this.seaMesh = null;

      if (this.ciudadGroup && scene) scene.remove(this.ciudadGroup);
      this.ciudadGroup = null;

      if (this.avesGroup && scene) scene.remove(this.avesGroup);
      this.avesGroup = null;

      if (this.planetaAzulGroup && scene) scene.remove(this.planetaAzulGroup);
      this.planetaAzulGroup = null;
      this.planetaEsferaMesh = null;
      this.planetaAnilloMesh = null;

      if (this.nubesHorizonteSusiGroup && scene) scene.remove(this.nubesHorizonteSusiGroup);
      this.nubesHorizonteSusiGroup = null;

      if (this.lunasAlbaGroup && scene) scene.remove(this.lunasAlbaGroup);
      this.lunasAlbaGroup = null;

      if (this.hemiLight && scene) scene.remove(this.hemiLight);
      this.hemiLight = null;

      if (this.dirLight && scene) {
        if (this.dirLight.target) scene.remove(this.dirLight.target);
        scene.remove(this.dirLight);
      }
      this.dirLight = null;

      if (this.rimLight && scene) {
        scene.remove(this.rimLight);
      }
      this.rimLight = null;

      if (this.starPoints && scene) scene.remove(this.starPoints);
      if (this.starGeo) {
        this.starGeo.dispose();
        this.starGeo = null;
      }
      if (this.starMat) {
        this.starMat.dispose();
        this.starMat = null;
      }
      this.starPoints = null;
    }
  };

  window.CK.Skybox = Skybox;
})();
