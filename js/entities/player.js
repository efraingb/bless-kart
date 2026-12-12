/**
 * @fileoverview BLESS KART — Entidad del Jugador, Fábrica de Vehículos 3D y Física Arcade (window.CK.Player)
 * @module CK.Player
 *
 * Orden de carga en index.html: #7.
 * Requiere: THREE, CK.CONFIG, CK.Storage, CK.Track, CK.Audio, CK.Items.
 * Consumido por: AIRivals y Game.
 *
 * Responsabilidades:
 *   - Fábrica de los 5 arquetipos de vehículos 3D y 18 conductores con recursos compartidos (`kartShared`).
 *   - Gestión de controles de teclado (`WASD`/Flechas, `Shift` derrape, `Espacio`/`F` poder, `B`/`C` retrovisor)
 *     y controles táctiles responsivos de pantalla completa.
 *   - Motor físico compartido (`actualizarFisicaCorredor`) usado por jugador y rivales IA:
 *       * Derrape de 3 niveles (Mini/Súper/Ultra) con salto inicial (hop) y drift slip angle visual.
 *       * Overdrive de Recta Limpia (+9% velocidad punta, llamas de crucero y pitch aerodinámico).
 *       * Smart Steering vectorial 3D (`atan2` hacia el centro de la pista adelante).
 *       * Vuelo Jet por rampas y anillos aéreos, Boost Pads, detección de contravía y Auto-Reparación.
 *
 * Invariantes:
 *   - Todo recurso en `kartShared` debe llevar `userData = { shared: true }`.
 *   - En `actualizarFisicaCorredor`, `input.acelerar` viene del argumento `input` y `dirGiro` se calcula
 *     después de `velMax`; cualquier lectura previa debe calcular el giro desde `input`.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  var _scratchTargetAssist = new THREE.Vector3();
  var _scratchTargetAuto = new THREE.Vector3();
  var _scratchRuedaI = new THREE.Vector3();
  var _scratchRuedaD = new THREE.Vector3();

  function normalizarAngulo(ang) {
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;
    return ang;
  }

  var kartShared = {
    inicializado: false,
    underbodyGeo: null,
    underbodyMat: null,
    chasisGeo: null,
    pontonGeo: null,
    franjaGeo: null,
    splitterGeo: null,
    cabinaGeo: null,
    parabrisasGeo: null,
    parabrisasMat: null,
    asientoRespaldoGeo: null,
    asientoMat: null,
    volanteAroGeo: null,
    volanteColumnaGeo: null,
    aleronGeo: null,
    soporteAleronGeo: null,
    endplateGeo: null,
    narizGeo: null,
    faroGeo: null,
    faroMat: null,
    luzFrenoGeo: null,
    luzFrenoMat: null,
    ejeGeo: null,
    ejeMat: null,
    ruedaGeo: null,
    ruedaMat: null,
    rinGeo: null,
    rinMat: null,
    tapacuboGeo: null,
    // Personaje 3D completo y detallado
    torsoGeo: null,
    fajaGeo: null,
    hombroGeo: null,
    brazoGeo: null,
    manoGeo: null,
    capaGeo: null,
    cascoGeo: null,
    pielMat: null,
    ojoBlancoGeo: null,
    ojoBlancoMat: null,
    pupilaGeo: null,
    pupilaMat: null,
    cabelloCortoGeo: null,
    cabelloLargoGeo: null,
    cabelloOscuroMat: null,
    cabelloCastanoMat: null,
    haloGeo: null,
    haloMat: null,
    alaGeo: null,
    alaMat: null,
    fuegoAuraGeo: null,
    fuegoAuraMat: null,
    emblemaRayoGeo: null,
    emblemaRayoMat: null,
    emblemaShofarGeo: null,
    emblemaShofarMat: null,
    emblemaEscudoGeo: null,
    emblemaEscudoMat: null,
    emblemaNubeGeo: null,
    emblemaNubeMat: null,
    emblemaAngelGeo: null,
    emblemaAngelMat: null,
    emblemaHondaGeo: null,
    emblemaHondaMat: null,
    emblemaZarzaGeo: null,
    emblemaZarzaMat: null,
    // Rasgos 3D de personajes y arquetipos
    barbaGeo: null,
    barbaMat: null,
    crestaGeo: null,
    crestaMat: null,
    coronaGeo: null,
    gemaCoronaGeo: null,
    gemaRosaMat: null,
    diademaGeo: null,
    visorGeo: null,
    visorMat: null,
    toberaGeo: null,
    toberaMat: null,
    barandaCarruajeGeo: null,
    aroFuegoRuedaGeo: null,
    aroFuegoRuedaMat: null,
    llamaAzulGeo: null,
    llamaAzulMat: null,
    llamaNaranjaGeo: null,
    llamaNaranjaMat: null,
    caballoCuerpoGeo: null,
    caballoCuelloGeo: null,
    caballoCabezaGeo: null,
    caballoCrinGeo: null,
    caballoBlancoMat: null,
    caballoOroMat: null,
    auraAngelGeo: null,
    auraAngelMat: null,
    escudoAnilloGeo: null,
    escudoAnilloMat: null,
    stunHaloMat: null,
    pincelTex: null,
    pincelBumpTex: null
  };

  function crearTexturasPictoricasKart() {
    var cColor = document.createElement('canvas');
    cColor.width = 128;
    cColor.height = 128;
    var ctxC = cColor.getContext('2d');
    ctxC.fillStyle = '#fafafa';
    ctxC.fillRect(0, 0, 128, 128);
    var tonos = ['#ffffff', '#f5f5f4', '#fefce8', '#ede9fe'];
    for (var i = 0; i < 85; i++) {
      var x = (i * 47) % 128;
      var y = (i * 89) % 128;
      var ang = ((i * 31) % 100) * 0.0314;
      ctxC.globalAlpha = 0.25;
      ctxC.fillStyle = tonos[i % tonos.length];
      ctxC.beginPath();
      ctxC.ellipse(x, y, 10 + (i % 14), 3 + (i % 5), ang, 0, Math.PI * 2);
      ctxC.fill();
    }
    var texC = new THREE.CanvasTexture(cColor);
    texC.wrapS = THREE.RepeatWrapping;
    texC.wrapT = THREE.RepeatWrapping;
    texC.userData = { shared: true };

    var texB = new THREE.CanvasTexture(cColor);
    texB.wrapS = THREE.RepeatWrapping;
    texB.wrapT = THREE.RepeatWrapping;
    texB.userData = { shared: true };

    kartShared.pincelTex = texC;
    kartShared.pincelBumpTex = texB;
  }

  function asegurarKartShared() {
    if (kartShared.inicializado) return;
    crearTexturasPictoricasKart();

    // 1. Piso difusor aerodinámico (Underbody)
    kartShared.underbodyGeo = new THREE.BoxGeometry(2.22, 0.18, 3.85);
    kartShared.underbodyGeo.userData = { shared: true };
    kartShared.underbodyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.45,
      metalness: 0.75
    });
    kartShared.underbodyMat.userData = { shared: true };

    // 2. Cuerpo central esculpido + Pontones laterales (Sidepods)
    kartShared.chasisGeo = new THREE.BoxGeometry(1.42, 0.56, 3.55);
    kartShared.chasisGeo.userData = { shared: true };

    kartShared.pontonGeo = new THREE.CylinderGeometry(0.32, 0.36, 2.25, 12);
    kartShared.pontonGeo.rotateX(Math.PI / 2);
    kartShared.pontonGeo.userData = { shared: true };

    kartShared.franjaGeo = new THREE.BoxGeometry(0.36, 0.04, 2.95);
    kartShared.franjaGeo.userData = { shared: true };

    kartShared.splitterGeo = new THREE.BoxGeometry(2.05, 0.10, 0.55);
    kartShared.splitterGeo.userData = { shared: true };

    // 3. Morro aerodinámico redondeado (no piramidal cuadrado)
    kartShared.narizGeo = new THREE.CylinderGeometry(0.32, 0.72, 1.45, 14);
    kartShared.narizGeo.rotateX(Math.PI / 2);
    kartShared.narizGeo.scale(1.15, 0.68, 1.0);
    kartShared.narizGeo.userData = { shared: true };

    // 4. Habitáculo, Parabrisas de Cristal Zafiro, Butaca y Volante
    kartShared.cabinaGeo = new THREE.CylinderGeometry(0.58, 0.72, 1.35, 12);
    kartShared.cabinaGeo.rotateX(Math.PI / 2);
    kartShared.cabinaGeo.scale(1.05, 0.65, 1.0);
    kartShared.cabinaGeo.userData = { shared: true };

    kartShared.parabrisasGeo = new THREE.CylinderGeometry(0.54, 0.64, 0.68, 14, 1, false, -Math.PI * 0.48, Math.PI * 0.96);
    kartShared.parabrisasGeo.rotateZ(Math.PI / 2);
    kartShared.parabrisasGeo.rotateX(-0.42);
    kartShared.parabrisasGeo.userData = { shared: true };

    kartShared.parabrisasMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.9,
      transparent: true,
      opacity: 0.72
    });
    kartShared.parabrisasMat.userData = { shared: true };

    kartShared.asientoRespaldoGeo = new THREE.BoxGeometry(0.82, 0.92, 0.22);
    kartShared.asientoRespaldoGeo.rotateX(-0.18);
    kartShared.asientoRespaldoGeo.userData = { shared: true };
    kartShared.asientoMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      roughness: 0.4,
      metalness: 0.3
    });
    kartShared.asientoMat.userData = { shared: true };

    kartShared.volanteAroGeo = new THREE.TorusGeometry(0.24, 0.045, 8, 16);
    kartShared.volanteAroGeo.rotateX(-0.55);
    kartShared.volanteAroGeo.userData = { shared: true };

    kartShared.volanteColumnaGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.55, 8);
    kartShared.volanteColumnaGeo.rotateX(0.95);
    kartShared.volanteColumnaGeo.userData = { shared: true };

    // 5. Alerón de competición con soportes y endplates
    kartShared.aleronGeo = new THREE.BoxGeometry(2.38, 0.12, 0.52);
    kartShared.aleronGeo.rotateX(0.14);
    kartShared.aleronGeo.userData = { shared: true };

    kartShared.soporteAleronGeo = new THREE.BoxGeometry(0.10, 0.55, 0.28);
    kartShared.soporteAleronGeo.rotateX(-0.22);
    kartShared.soporteAleronGeo.userData = { shared: true };

    kartShared.endplateGeo = new THREE.BoxGeometry(0.08, 0.42, 0.68);
    kartShared.endplateGeo.userData = { shared: true };

    // 6. Faros LED y Luces Traseras
    kartShared.faroGeo = new THREE.SphereGeometry(0.16, 10, 8);
    kartShared.faroGeo.scale(1.2, 0.65, 0.8);
    kartShared.faroGeo.userData = { shared: true };
    kartShared.faroMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    kartShared.faroMat.userData = { shared: true };

    kartShared.luzFrenoGeo = new THREE.BoxGeometry(0.42, 0.12, 0.08);
    kartShared.luzFrenoGeo.userData = { shared: true };
    kartShared.luzFrenoMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    kartShared.luzFrenoMat.userData = { shared: true };

    // 7. Ejes de suspensión y Ruedas detalladas
    kartShared.ejeGeo = new THREE.CylinderGeometry(0.09, 0.09, 2.25, 8);
    kartShared.ejeGeo.rotateZ(Math.PI / 2);
    kartShared.ejeGeo.userData = { shared: true };
    kartShared.ejeMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.3,
      metalness: 0.85
    });
    kartShared.ejeMat.userData = { shared: true };

    kartShared.ruedaGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.46, 20);
    kartShared.ruedaGeo.rotateZ(Math.PI / 2);
    kartShared.ruedaGeo.userData = { shared: true };

    kartShared.ruedaMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.65,
      metalness: 0.25
    });
    kartShared.ruedaMat.userData = { shared: true };

    kartShared.rinGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.48, 12);
    kartShared.rinGeo.rotateZ(Math.PI / 2);
    kartShared.rinGeo.userData = { shared: true };

    kartShared.rinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.9
    });
    kartShared.rinMat.userData = { shared: true };

    kartShared.tapacuboGeo = new THREE.SphereGeometry(0.16, 10, 8);
    kartShared.tapacuboGeo.scale(0.45, 1, 1);
    kartShared.tapacuboGeo.userData = { shared: true };

    // 8. Geometrías de Personajes 3D Completos (Torso, Hombros, Brazos, Rostro, Cabello y Capa)
    kartShared.torsoGeo = new THREE.CylinderGeometry(0.32, 0.40, 0.72, 12);
    kartShared.torsoGeo.userData = { shared: true };

    kartShared.fajaGeo = new THREE.CylinderGeometry(0.36, 0.37, 0.14, 12);
    kartShared.fajaGeo.userData = { shared: true };

    kartShared.hombroGeo = new THREE.SphereGeometry(0.18, 10, 8);
    kartShared.hombroGeo.userData = { shared: true };

    kartShared.brazoGeo = new THREE.CylinderGeometry(0.10, 0.09, 0.56, 8);
    kartShared.brazoGeo.rotateX(Math.PI * 0.36);
    kartShared.brazoGeo.userData = { shared: true };

    kartShared.manoGeo = new THREE.SphereGeometry(0.10, 8, 8);
    kartShared.manoGeo.userData = { shared: true };

    kartShared.capaGeo = new THREE.BoxGeometry(0.68, 0.65, 0.06);
    kartShared.capaGeo.rotateX(0.32);
    kartShared.capaGeo.userData = { shared: true };

    kartShared.cascoGeo = new THREE.SphereGeometry(0.36, 16, 14);
    kartShared.cascoGeo.userData = { shared: true };

    kartShared.pielMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.12,
      roughness: 0.42,
      metalness: 0.05
    });
    kartShared.pielMat.userData = { shared: true };

    kartShared.ojoBlancoGeo = new THREE.SphereGeometry(0.065, 8, 8);
    kartShared.ojoBlancoGeo.scale(1.0, 1.15, 0.5);
    kartShared.ojoBlancoGeo.userData = { shared: true };
    kartShared.ojoBlancoMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    kartShared.ojoBlancoMat.userData = { shared: true };

    kartShared.pupilaGeo = new THREE.SphereGeometry(0.038, 8, 8);
    kartShared.pupilaGeo.scale(1.0, 1.15, 0.5);
    kartShared.pupilaGeo.userData = { shared: true };
    kartShared.pupilaMat = new THREE.MeshBasicMaterial({ color: 0x1e1b4b });
    kartShared.pupilaMat.userData = { shared: true };

    kartShared.cabelloCortoGeo = new THREE.SphereGeometry(0.38, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
    kartShared.cabelloCortoGeo.rotateX(-0.22);
    kartShared.cabelloCortoGeo.userData = { shared: true };

    kartShared.cabelloLargoGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.62, 10);
    kartShared.cabelloLargoGeo.rotateX(0.18);
    kartShared.cabelloLargoGeo.userData = { shared: true };

    kartShared.cabelloOscuroMat = new THREE.MeshStandardMaterial({
      color: 0x27171c,
      roughness: 0.55
    });
    kartShared.cabelloOscuroMat.userData = { shared: true };

    kartShared.cabelloCastanoMat = new THREE.MeshStandardMaterial({
      color: 0x5c2d16,
      roughness: 0.48
    });
    kartShared.cabelloCastanoMat.userData = { shared: true };

    kartShared.haloGeo = new THREE.TorusGeometry(0.32, 0.045, 8, 20);
    kartShared.haloGeo.rotateX(Math.PI / 2);
    kartShared.haloGeo.userData = { shared: true };

    kartShared.haloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.9
    });
    kartShared.haloMat.userData = { shared: true };

    kartShared.alaGeo = new THREE.BoxGeometry(2.5, 0.14, 1.25);
    kartShared.alaGeo.userData = { shared: true };

    kartShared.alaMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.7
    });
    kartShared.alaMat.userData = { shared: true };

    kartShared.fuegoAuraGeo = new THREE.ConeGeometry(1.75, 3.8, 12, 1, true);
    kartShared.fuegoAuraGeo.rotateX(-Math.PI / 2);
    kartShared.fuegoAuraGeo.userData = { shared: true };

    kartShared.fuegoAuraMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    kartShared.fuegoAuraMat.userData = { shared: true };

    kartShared.emblemaRayoGeo = new THREE.OctahedronGeometry(0.48, 0);
    kartShared.emblemaRayoGeo.userData = { shared: true };
    kartShared.emblemaRayoMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.9
    });
    kartShared.emblemaRayoMat.userData = { shared: true };

    kartShared.emblemaShofarGeo = new THREE.ConeGeometry(0.38, 0.95, 10);
    kartShared.emblemaShofarGeo.rotateZ(Math.PI / 3);
    kartShared.emblemaShofarGeo.userData = { shared: true };
    kartShared.emblemaShofarMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xd97706,
      emissiveIntensity: 0.75
    });
    kartShared.emblemaShofarMat.userData = { shared: true };

    kartShared.emblemaEscudoGeo = new THREE.TorusGeometry(0.42, 0.12, 8, 16);
    kartShared.emblemaEscudoGeo.userData = { shared: true };
    kartShared.emblemaEscudoMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x2563eb,
      emissiveIntensity: 0.85
    });
    kartShared.emblemaEscudoMat.userData = { shared: true };

    kartShared.emblemaNubeGeo = new THREE.SphereGeometry(0.45, 10, 8);
    kartShared.emblemaNubeGeo.userData = { shared: true };
    kartShared.emblemaNubeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.7
    });
    kartShared.emblemaNubeMat.userData = { shared: true };

    kartShared.emblemaAngelGeo = new THREE.TorusGeometry(0.44, 0.12, 8, 16);
    kartShared.emblemaAngelGeo.userData = { shared: true };
    kartShared.emblemaAngelMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.95,
      roughness: 0.2
    });
    kartShared.emblemaAngelMat.userData = { shared: true };

    kartShared.emblemaHondaGeo = new THREE.OctahedronGeometry(0.44, 1);
    kartShared.emblemaHondaGeo.userData = { shared: true };
    kartShared.emblemaHondaMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.95
    });
    kartShared.emblemaHondaMat.userData = { shared: true };

    kartShared.emblemaZarzaGeo = new THREE.DodecahedronGeometry(0.46, 0);
    kartShared.emblemaZarzaGeo.userData = { shared: true };
    kartShared.emblemaZarzaMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xdc2626,
      emissiveIntensity: 0.95
    });
    kartShared.emblemaZarzaMat.userData = { shared: true };

    // Rasgos de personajes y detalles de vehículos
    kartShared.barbaGeo = new THREE.ConeGeometry(0.28, 0.56, 10);
    kartShared.barbaGeo.rotateX(Math.PI);
    kartShared.barbaGeo.scale(1.1, 1.0, 0.75);
    kartShared.barbaGeo.userData = { shared: true };
    kartShared.barbaMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.55
    });
    kartShared.barbaMat.userData = { shared: true };

    kartShared.crestaGeo = new THREE.BoxGeometry(0.12, 0.38, 0.72);
    kartShared.crestaGeo.userData = { shared: true };
    kartShared.crestaMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45
    });
    kartShared.crestaMat.userData = { shared: true };

    kartShared.coronaGeo = new THREE.CylinderGeometry(0.32, 0.27, 0.22, 10, 1, false);
    kartShared.coronaGeo.userData = { shared: true };

    kartShared.gemaCoronaGeo = new THREE.OctahedronGeometry(0.09, 0);
    kartShared.gemaCoronaGeo.userData = { shared: true };
    kartShared.gemaRosaMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.85
    });
    kartShared.gemaRosaMat.userData = { shared: true };

    kartShared.diademaGeo = new THREE.TorusGeometry(0.31, 0.04, 8, 16, Math.PI * 1.15);
    kartShared.diademaGeo.rotateX(Math.PI / 2);
    kartShared.diademaGeo.rotateZ(-Math.PI * 0.075);
    kartShared.diademaGeo.userData = { shared: true };

    kartShared.visorGeo = new THREE.BoxGeometry(0.58, 0.16, 0.28);
    kartShared.visorGeo.userData = { shared: true };
    kartShared.visorMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.95,
      roughness: 0.1,
      metalness: 0.9
    });
    kartShared.visorMat.userData = { shared: true };

    kartShared.toberaGeo = new THREE.CylinderGeometry(0.22, 0.30, 0.78, 12);
    kartShared.toberaGeo.rotateX(Math.PI / 2);
    kartShared.toberaGeo.userData = { shared: true };
    kartShared.toberaMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.95,
      metalness: 0.8,
      roughness: 0.2
    });
    kartShared.toberaMat.userData = { shared: true };

    kartShared.barandaCarruajeGeo = new THREE.BoxGeometry(0.14, 0.48, 2.5);
    kartShared.barandaCarruajeGeo.userData = { shared: true };

    kartShared.aroFuegoRuedaGeo = new THREE.TorusGeometry(0.56, 0.055, 8, 16);
    kartShared.aroFuegoRuedaGeo.rotateY(Math.PI / 2);
    kartShared.aroFuegoRuedaGeo.userData = { shared: true };
    kartShared.aroFuegoRuedaMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.85
    });
    kartShared.aroFuegoRuedaMat.userData = { shared: true };

    // Llamas traseras dobles de Boost
    kartShared.llamaAzulGeo = new THREE.ConeGeometry(0.28, 1.4, 8);
    kartShared.llamaAzulGeo.rotateX(-Math.PI / 2);
    kartShared.llamaAzulGeo.userData = { shared: true };
    kartShared.llamaAzulMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92
    });
    kartShared.llamaAzulMat.userData = { shared: true };

    kartShared.llamaNaranjaGeo = new THREE.ConeGeometry(0.45, 2.5, 8);
    kartShared.llamaNaranjaGeo.rotateX(-Math.PI / 2);
    kartShared.llamaNaranjaGeo.userData = { shared: true };
    kartShared.llamaNaranjaMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.78
    });
    kartShared.llamaNaranjaMat.userData = { shared: true };

    // Corceles Celestiales esculpidos
    kartShared.caballoCuerpoGeo = new THREE.CylinderGeometry(0.26, 0.28, 1.35, 10);
    kartShared.caballoCuerpoGeo.rotateX(Math.PI / 2);
    kartShared.caballoCuerpoGeo.userData = { shared: true };
    kartShared.caballoCuelloGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.72, 10);
    kartShared.caballoCuelloGeo.rotateX(0.42);
    kartShared.caballoCuelloGeo.userData = { shared: true };
    kartShared.caballoCabezaGeo = new THREE.ConeGeometry(0.20, 0.58, 10);
    kartShared.caballoCabezaGeo.rotateX(Math.PI * 0.45);
    kartShared.caballoCabezaGeo.userData = { shared: true };
    kartShared.caballoCrinGeo = new THREE.BoxGeometry(0.08, 0.55, 0.22);
    kartShared.caballoCrinGeo.rotateX(0.42);
    kartShared.caballoCrinGeo.userData = { shared: true };

    kartShared.caballoBlancoMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kartShared.pincelTex,
      bumpMap: kartShared.pincelBumpTex,
      bumpScale: 0.025,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.32,
      roughness: 0.34
    });
    kartShared.caballoBlancoMat.userData = { shared: true };

    kartShared.caballoOroMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      map: kartShared.pincelTex,
      bumpMap: kartShared.pincelBumpTex,
      bumpScale: 0.025,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.78
    });
    kartShared.caballoOroMat.userData = { shared: true };

    kartShared.auraAngelGeo = new THREE.TorusGeometry(1.55, 0.11, 8, 24);
    kartShared.auraAngelGeo.rotateX(Math.PI / 2);
    kartShared.auraAngelGeo.userData = { shared: true };

    kartShared.auraAngelMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.85
    });
    kartShared.auraAngelMat.userData = { shared: true };

    kartShared.escudoAnilloGeo = new THREE.TorusGeometry(2.45, 0.09, 8, 24);
    kartShared.escudoAnilloGeo.userData = { shared: true };

    kartShared.escudoAnilloMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.75
    });
    kartShared.escudoAnilloMat.userData = { shared: true };

    // Recursos compartidos del 6.º arquetipo: Galeón Estelar (Capitán del Alba · Trillion Moments)
    kartShared.galeonProaGeo = new THREE.ConeGeometry(0.18, 1.55, 8);
    kartShared.galeonProaGeo.rotateX(Math.PI * 0.42);
    kartShared.galeonProaGeo.userData = { shared: true };
    kartShared.galeonMastilGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.05, 8);
    kartShared.galeonMastilGeo.userData = { shared: true };
    kartShared.galeonVelaGeo = new THREE.BoxGeometry(1.55, 1.05, 0.08);
    kartShared.galeonVelaGeo.userData = { shared: true };
    kartShared.galeonMaderaMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.62,
      metalness: 0.18
    });
    kartShared.galeonMaderaMat.userData = { shared: true };
    kartShared.galeonVelaMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.28,
      roughness: 0.55
    });
    kartShared.galeonVelaMat.userData = { shared: true };
    kartShared.tricornioAlaGeo = new THREE.CylinderGeometry(0.56, 0.62, 0.08, 3);
    kartShared.tricornioAlaGeo.userData = { shared: true };
    kartShared.tricornioCopaGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.24, 10);
    kartShared.tricornioCopaGeo.userData = { shared: true };
    kartShared.tricornioMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      roughness: 0.52,
      metalness: 0.15
    });
    kartShared.tricornioMat.userData = { shared: true };

    kartShared.stunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.92
    });
    kartShared.stunHaloMat.userData = { shared: true };

    // Sombra de contacto radial suave de 2 zonas (planta visualmente cada kart sobre el asfalto incluso con sombras OFF en móvil)
    var cvSombra = document.createElement('canvas');
    cvSombra.width = 128;
    cvSombra.height = 128;
    var ctxSom = cvSombra.getContext('2d');
    var gradSom = ctxSom.createRadialGradient(64, 64, 8, 64, 64, 60);
    gradSom.addColorStop(0.0, 'rgba(4, 6, 18, 0.64)');
    gradSom.addColorStop(0.45, 'rgba(5, 8, 22, 0.44)');
    gradSom.addColorStop(0.76, 'rgba(6, 8, 22, 0.16)');
    gradSom.addColorStop(1.0, 'rgba(6, 8, 22, 0.0)');
    ctxSom.fillStyle = gradSom;
    ctxSom.fillRect(0, 0, 128, 128);
    var sombraTex = new THREE.CanvasTexture(cvSombra);
    sombraTex.userData = { shared: true };
    kartShared.sombraContactoTex = sombraTex;
    kartShared.sombraContactoGeo = new THREE.CircleGeometry(2.15, 20);
    kartShared.sombraContactoGeo.rotateX(-Math.PI / 2);
    kartShared.sombraContactoGeo.userData = { shared: true };
    kartShared.sombraContactoMat = new THREE.MeshBasicMaterial({
      map: sombraTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2
    });
    kartShared.sombraContactoMat.userData = { shared: true };

    kartShared.inicializado = true;
  }

  function crearModeloKart(personajeCfg, conSombras) {
    asegurarKartShared();

    var raiz = new THREE.Group();
    var inclinacionGroup = new THREE.Group();
    // Orden YXZ: Yaw (derrape) -> Pitch (ascenso/descenso) -> Roll axial limpio (evita precesión rara en giros aéreos)
    inclinacionGroup.rotation.order = 'YXZ';
    raiz.add(inclinacionGroup);

    var estilo = personajeCfg.estiloVehiculo || 'CARRUAJE_REAL';
    var rasgo = personajeCfg.rasgoAvatar || 'CORONA_REAL';

    var sombraBaseX = 0.94;
    var sombraBaseZ = 1.32;
    if (estilo === 'ARCA_ALIANZA' || estilo === 'GALEON_ESTELAR' || estilo === 'TRONO_SOLAR' || estilo === 'BARCA_FE') {
      sombraBaseX = 1.08;
      sombraBaseZ = 1.48;
    } else if (estilo === 'ALAS_LUZ' || estilo === 'RELAMPAGO_SION' || estilo === 'AGUILA_DORADA' || estilo === 'COMETA_SION') {
      sombraBaseX = 0.88;
      sombraBaseZ = 1.38;
    }
    var sombraContacto = new THREE.Mesh(kartShared.sombraContactoGeo, kartShared.sombraContactoMat);
    sombraContacto.scale.set(sombraBaseX, 1, sombraBaseZ);
    sombraContacto.position.set(0, 0.08, -0.05);
    sombraContacto.renderOrder = 2;
    raiz.add(sombraContacto);

    var matCuerpo = new THREE.MeshStandardMaterial({
      color: personajeCfg.color || 0xd4af37,
      map: kartShared.pincelTex,
      bumpMap: kartShared.pincelBumpTex,
      bumpScale: 0.032,
      roughness: 0.28,
      metalness: 0.58,
      emissive: personajeCfg.emissive || 0xffaa00,
      emissiveIntensity: 0.24
    });

    var matDetalle = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      map: kartShared.pincelTex,
      bumpMap: kartShared.pincelBumpTex,
      bumpScale: 0.028,
      emissive: personajeCfg.emissive || 0xffaa00,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.80
    });

    // 1. Piso Difusor y Ejes de Suspensión Metálicos
    var underbody = new THREE.Mesh(kartShared.underbodyGeo, kartShared.underbodyMat);
    underbody.position.set(0, 0.34, -0.05);
    inclinacionGroup.add(underbody);

    var ejeDelantero = new THREE.Mesh(kartShared.ejeGeo, kartShared.ejeMat);
    ejeDelantero.position.set(0, 0.48, 1.18);
    var ejeTrasero = new THREE.Mesh(kartShared.ejeGeo, kartShared.ejeMat);
    ejeTrasero.position.set(0, 0.48, -1.18);
    inclinacionGroup.add(ejeDelantero);
    inclinacionGroup.add(ejeTrasero);

    // 2. Cuerpo Principal + Pontones Aerodinámicos Laterales (Sidepods)
    var chasis = new THREE.Mesh(kartShared.chasisGeo, matCuerpo);
    chasis.position.y = 0.58;
    chasis.castShadow = !!conSombras;
    inclinacionGroup.add(chasis);

    for (var sp = -1; sp <= 1; sp += 2) {
      var ponton = new THREE.Mesh(kartShared.pontonGeo, matCuerpo);
      ponton.position.set(sp * 0.78, 0.54, -0.10);
      ponton.castShadow = !!conSombras;
      chasis.add(ponton);
    }

    // Franja central dorada de competición + Alerón Frontal (Splitter)
    var franja = new THREE.Mesh(kartShared.franjaGeo, matDetalle);
    franja.position.set(0, 0.29, 0.25);
    chasis.add(franja);

    var splitter = new THREE.Mesh(kartShared.splitterGeo, matDetalle);
    splitter.position.set(0, -0.18, 1.95);
    chasis.add(splitter);

    // 3. Morro Deportivo Redondeado + Faros LED Delanteros + Luces Traseras
    var nariz = new THREE.Mesh(kartShared.narizGeo, matCuerpo);
    nariz.position.set(0, 0.54, 2.08);
    inclinacionGroup.add(nariz);

    for (var fl = -1; fl <= 1; fl += 2) {
      var faro = new THREE.Mesh(kartShared.faroGeo, kartShared.faroMat);
      faro.position.set(fl * 0.48, 0.65, 2.28);
      inclinacionGroup.add(faro);

      var luzTrasera = new THREE.Mesh(kartShared.luzFrenoGeo, kartShared.luzFrenoMat);
      luzTrasera.position.set(fl * 0.58, 0.78, -1.80);
      inclinacionGroup.add(luzTrasera);
    }

    // 4. Habitáculo, Parabrisas de Cristal Zafiro, Butaca y Volante Deportivo
    var cabina = new THREE.Mesh(kartShared.cabinaGeo, matDetalle);
    cabina.position.set(0, 0.84, 0.28);
    inclinacionGroup.add(cabina);

    var parabrisas = new THREE.Mesh(kartShared.parabrisasGeo, kartShared.parabrisasMat);
    parabrisas.position.set(0, 1.12, 0.56);
    inclinacionGroup.add(parabrisas);

    var respaldo = new THREE.Mesh(kartShared.asientoRespaldoGeo, kartShared.asientoMat);
    respaldo.position.set(0, 1.15, -0.62);
    inclinacionGroup.add(respaldo);

    var colVolante = new THREE.Mesh(kartShared.volanteColumnaGeo, kartShared.underbodyMat);
    colVolante.position.set(0, 1.05, 0.35);
    inclinacionGroup.add(colVolante);

    var volanteAro = new THREE.Mesh(kartShared.volanteAroGeo, matDetalle);
    volanteAro.position.set(0, 1.22, 0.16);
    inclinacionGroup.add(volanteAro);

    // 5. Alerón Trasero de Competición con Soportes y Endplates
    var aleron = new THREE.Mesh(kartShared.aleronGeo, matDetalle);
    aleron.position.set(0, 1.38, -1.66);
    for (var sa = -1; sa <= 1; sa += 2) {
      var sop = new THREE.Mesh(kartShared.soporteAleronGeo, kartShared.underbodyMat);
      sop.position.set(sa * 0.52, -0.26, 0.08);
      aleron.add(sop);

      var endp = new THREE.Mesh(kartShared.endplateGeo, matCuerpo);
      endp.position.set(sa * 1.18, 0.02, 0);
      aleron.add(endp);
    }
    inclinacionGroup.add(aleron);

    // 6. Toberas traseras dobles y Llamas de Boost
    var toberaIzq = new THREE.Mesh(kartShared.toberaGeo, kartShared.toberaMat);
    toberaIzq.position.set(-0.55, 0.58, -1.86);
    var toberaDer = new THREE.Mesh(kartShared.toberaGeo, kartShared.toberaMat);
    toberaDer.position.set(0.55, 0.58, -1.86);
    inclinacionGroup.add(toberaIzq);
    inclinacionGroup.add(toberaDer);

    var llamasBoostGroup = new THREE.Group();
    llamasBoostGroup.position.set(0, 0.58, -2.35);
    var llamaAzIzq = new THREE.Mesh(kartShared.llamaAzulGeo, kartShared.llamaAzulMat);
    llamaAzIzq.position.set(-0.55, 0, -0.2);
    var llamaAzDer = new THREE.Mesh(kartShared.llamaAzulGeo, kartShared.llamaAzulMat);
    llamaAzDer.position.set(0.55, 0, -0.2);
    var llamaNarIzq = new THREE.Mesh(kartShared.llamaNaranjaGeo, kartShared.llamaNaranjaMat);
    llamaNarIzq.position.set(-0.55, -0.05, -0.95);
    var llamaNarDer = new THREE.Mesh(kartShared.llamaNaranjaGeo, kartShared.llamaNaranjaMat);
    llamaNarDer.position.set(0.55, -0.05, -0.95);
    llamasBoostGroup.add(llamaAzIzq);
    llamasBoostGroup.add(llamaAzDer);
    llamasBoostGroup.add(llamaNarIzq);
    llamasBoostGroup.add(llamaNarDer);
    llamasBoostGroup.visible = false;
    inclinacionGroup.add(llamasBoostGroup);

    var caballosGroup = null;

    // 7. Detalles distintivos por Arquetipo de Vehículo
    if (estilo === 'CARRUAJE_REAL' || estilo === 'CARRUAJE_FUEGO' || estilo === 'CARRUAJE_GUERRERO') {
      var barandaIzq = new THREE.Mesh(kartShared.barandaCarruajeGeo, matDetalle);
      barandaIzq.position.set(-1.05, 0.94, -0.1);
      var barandaDer = new THREE.Mesh(kartShared.barandaCarruajeGeo, matDetalle);
      barandaDer.position.set(1.05, 0.94, -0.1);
      inclinacionGroup.add(barandaIzq);
      inclinacionGroup.add(barandaDer);

      if (estilo === 'CARRUAJE_GUERRERO') {
        var asta = new THREE.Mesh(kartShared.toberaGeo, matDetalle);
        asta.scale.set(0.18, 2.4, 0.18);
        asta.position.set(0.88, 1.8, -1.4);
        var estandarte = new THREE.Mesh(kartShared.aleronGeo, kartShared.crestaMat);
        estandarte.scale.set(0.1, 0.9, 1.2);
        estandarte.position.set(0.88, 2.2, -1.9);
        inclinacionGroup.add(asta);
        inclinacionGroup.add(estandarte);
      } else if (estilo === 'CARRUAJE_FUEGO') {
        for (var fz = -1; fz <= 1; fz += 2) {
          var bracero = new THREE.Mesh(kartShared.rinGeo, matDetalle);
          bracero.scale.set(1.3, 1.1, 1.3);
          bracero.position.set(fz * 0.98, 1.32, -1.35);
          var llamaBracero = new THREE.Mesh(kartShared.llamaNaranjaGeo, kartShared.llamaNaranjaMat);
          llamaBracero.scale.set(0.6, 0.85, 0.6);
          llamaBracero.position.set(fz * 0.98, 1.68, -1.35);
          inclinacionGroup.add(bracero);
          inclinacionGroup.add(llamaBracero);
        }
      } else if (estilo === 'CARRUAJE_REAL') {
        var emblemaReal = new THREE.Mesh(kartShared.coronaGeo, kartShared.rinMat);
        emblemaReal.scale.set(1.15, 1.15, 1.15);
        emblemaReal.position.set(0, 0.92, 1.92);
        inclinacionGroup.add(emblemaReal);
      }
    } else if (estilo === 'SERAFIN_ALADO') {
      var alaFijaIzq = new THREE.Mesh(kartShared.alaGeo, kartShared.alaMat);
      alaFijaIzq.scale.set(0.65, 0.8, 0.75);
      alaFijaIzq.position.set(-1.45, 1.15, -0.5);
      alaFijaIzq.rotation.z = 0.42;
      var alaFijaDer = new THREE.Mesh(kartShared.alaGeo, kartShared.alaMat);
      alaFijaDer.scale.set(0.65, 0.8, 0.75);
      alaFijaDer.position.set(1.45, 1.15, -0.5);
      alaFijaDer.rotation.z = -0.42;
      inclinacionGroup.add(alaFijaIzq);
      inclinacionGroup.add(alaFijaDer);
    } else if (estilo === 'DEPORTIVO_LUZ') {
      for (var sd = -1; sd <= 1; sd += 2) {
        var faldon = new THREE.Mesh(kartShared.aleronGeo, kartShared.visorMat);
        faldon.scale.set(0.18, 0.42, 1.6);
        faldon.position.set(sd * 1.12, 0.44, 0.15);
        inclinacionGroup.add(faldon);
      }
    } else if (estilo === 'GALEON_ESTELAR') {
      // Galeón Estelar de Cristales del Alba: bauprés dorado, bordas de madera y velas laterales desplegadas (vista central despejada)
      var proaGal = new THREE.Mesh(kartShared.galeonProaGeo, kartShared.rinMat);
      proaGal.position.set(0, 0.92, 2.55);
      inclinacionGroup.add(proaGal);

      for (var sg = -1; sg <= 1; sg += 2) {
        var bordaGal = new THREE.Mesh(kartShared.aleronGeo, kartShared.galeonMaderaMat);
        bordaGal.scale.set(0.16, 0.95, 1.55);
        bordaGal.position.set(sg * 1.14, 0.72, 0.05);
        inclinacionGroup.add(bordaGal);

        var mastilLat = new THREE.Mesh(kartShared.galeonMastilGeo, kartShared.galeonMaderaMat);
        mastilLat.scale.set(0.85, 0.72, 0.85);
        mastilLat.position.set(sg * 1.05, 1.38, -1.35);
        mastilLat.rotation.z = -sg * 0.24;
        inclinacionGroup.add(mastilLat);

        var velaLat = new THREE.Mesh(kartShared.galeonVelaGeo, kartShared.galeonVelaMat);
        velaLat.scale.set(0.56, 0.72, 1.0);
        velaLat.position.set(sg * 1.32, 1.48, -1.28);
        velaLat.rotation.y = sg * 0.34;
        velaLat.rotation.z = -sg * 0.20;
        inclinacionGroup.add(velaLat);
      }
    }

    if (estilo === 'SERAFIN_ALADO' || estilo === 'CARRUAJE_GUERRERO') {
      caballosGroup = new THREE.Group();
      caballosGroup.position.set(0, 0.65, 3.05);
      var matCorcel = (estilo === 'SERAFIN_ALADO') ? kartShared.caballoBlancoMat : kartShared.caballoOroMat;
      for (var hc = -1; hc <= 1; hc += 2) {
        var corcel = new THREE.Group();
        corcel.position.set(hc * 0.58, 0, 0);
        var cCuerpo = new THREE.Mesh(kartShared.caballoCuerpoGeo, matCorcel);
        var cCuello = new THREE.Mesh(kartShared.caballoCuelloGeo, matCorcel);
        cCuello.position.set(0, 0.42, 0.52);
        var cCabeza = new THREE.Mesh(kartShared.caballoCabezaGeo, matCorcel);
        cCabeza.position.set(0, 0.72, 0.78);
        var cCrin = new THREE.Mesh(kartShared.caballoCrinGeo, kartShared.rinMat);
        cCrin.position.set(0, 0.48, 0.36);
        corcel.add(cCuerpo);
        corcel.add(cCuello);
        corcel.add(cCabeza);
        corcel.add(cCrin);
        caballosGroup.add(corcel);
      }
      inclinacionGroup.add(caballosGroup);
    }

    // 8. CONDUCTOR 3D COMPLETO (Torso, Túnica, Faja, Brazos al Volante, Capa, Rostro, Ojos, Cabello y Tocado)
    var conductorGroup = new THREE.Group();
    conductorGroup.position.set(0, 0.88, -0.22);
    inclinacionGroup.add(conductorGroup);

    var torso = new THREE.Mesh(kartShared.torsoGeo, matCuerpo);
    torso.position.set(0, 0.32, 0);
    conductorGroup.add(torso);

    var faja = new THREE.Mesh(kartShared.fajaGeo, matDetalle);
    faja.position.set(0, 0.16, 0);
    conductorGroup.add(faja);

    // Hombros, brazos y manos sujetando el volante
    for (var br = -1; br <= 1; br += 2) {
      var hombro = new THREE.Mesh(kartShared.hombroGeo, matDetalle);
      hombro.position.set(br * 0.38, 0.56, 0.02);
      conductorGroup.add(hombro);

      var brazo = new THREE.Mesh(kartShared.brazoGeo, matCuerpo);
      brazo.position.set(br * 0.30, 0.44, 0.22);
      brazo.rotation.z = br * 0.26;
      conductorGroup.add(brazo);

      var mano = new THREE.Mesh(kartShared.manoGeo, kartShared.pielMat);
      mano.position.set(br * 0.22, 0.34, 0.40);
      conductorGroup.add(mano);
    }

    // Capa / Manto real que ondea al correr
    var capaMesh = new THREE.Mesh(kartShared.capaGeo, matDetalle);
    capaMesh.position.set(0, 0.36, -0.34);
    conductorGroup.add(capaMesh);

    // Cabeza y Rostro con ojos expresivos
    var cabezaGroup = new THREE.Group();
    cabezaGroup.position.set(0, 0.88, 0.04);
    conductorGroup.add(cabezaGroup);

    var cabeza = new THREE.Mesh(kartShared.cascoGeo, kartShared.pielMat);
    cabezaGroup.add(cabeza);

    for (var oj = -1; oj <= 1; oj += 2) {
      var ojoB = new THREE.Mesh(kartShared.ojoBlancoGeo, kartShared.ojoBlancoMat);
      ojoB.position.set(oj * 0.13, 0.05, 0.31);
      cabezaGroup.add(ojoB);

      var pupila = new THREE.Mesh(kartShared.pupilaGeo, kartShared.pupilaMat);
      pupila.position.set(oj * 0.13, 0.05, 0.34);
      cabezaGroup.add(pupila);
    }

    // Cabello y Rasgo Distintivo 3D por Personaje
    if (rasgo === 'BARBA_BLANCA') {
      var peloBlanco = new THREE.Mesh(kartShared.cabelloCortoGeo, kartShared.barbaMat);
      peloBlanco.position.set(0, 0.05, -0.02);
      cabezaGroup.add(peloBlanco);

      var barba = new THREE.Mesh(kartShared.barbaGeo, kartShared.barbaMat);
      barba.position.set(0, -0.26, 0.20);
      cabezaGroup.add(barba);

      var diademaProfeta = new THREE.Mesh(kartShared.diademaGeo, kartShared.rinMat);
      diademaProfeta.position.set(0, 0.20, 0.02);
      cabezaGroup.add(diademaProfeta);
    } else if (rasgo === 'YELMO_CRESTA') {
      var yelmo = new THREE.Mesh(kartShared.cabelloCortoGeo, kartShared.rinMat);
      yelmo.scale.set(1.06, 1.08, 1.06);
      yelmo.position.set(0, 0.04, 0);
      cabezaGroup.add(yelmo);

      var cresta = new THREE.Mesh(kartShared.crestaGeo, kartShared.crestaMat);
      cresta.position.set(0, 0.42, -0.05);
      cabezaGroup.add(cresta);
    } else if (rasgo === 'CORONA_DIADEMA') {
      // Cabellera larga femenina (Rut/Susi, Miriam, Débora) + Diadema Real con Gema Rosa
      var peloSuperior = new THREE.Mesh(kartShared.cabelloCortoGeo, kartShared.cabelloCastanoMat);
      peloSuperior.position.set(0, 0.05, -0.02);
      cabezaGroup.add(peloSuperior);

      var peloLargo = new THREE.Mesh(kartShared.cabelloLargoGeo, kartShared.cabelloCastanoMat);
      peloLargo.position.set(0, -0.22, -0.22);
      cabezaGroup.add(peloLargo);

      var diademaReal = new THREE.Mesh(kartShared.diademaGeo, kartShared.rinMat);
      diademaReal.position.set(0, 0.22, 0.04);
      cabezaGroup.add(diademaReal);

      var joyaCentral = new THREE.Mesh(kartShared.gemaCoronaGeo, kartShared.gemaRosaMat);
      joyaCentral.position.set(0, 0.28, 0.32);
      cabezaGroup.add(joyaCentral);
    } else if (rasgo === 'TRICORNIO') {
      var peloCap = new THREE.Mesh(kartShared.cabelloCortoGeo, kartShared.cabelloOscuroMat);
      peloCap.position.set(0, 0.04, -0.02);
      cabezaGroup.add(peloCap);

      var alaTri = new THREE.Mesh(kartShared.tricornioAlaGeo, kartShared.tricornioMat);
      alaTri.position.set(0, 0.28, 0.02);
      alaTri.rotation.y = Math.PI / 3;
      cabezaGroup.add(alaTri);

      var copaTri = new THREE.Mesh(kartShared.tricornioCopaGeo, kartShared.tricornioMat);
      copaTri.position.set(0, 0.40, 0);
      cabezaGroup.add(copaTri);

      var cintaCap = new THREE.Mesh(kartShared.diademaGeo, kartShared.rinMat);
      cintaCap.position.set(0, 0.30, 0.02);
      cabezaGroup.add(cintaCap);
    } else if (rasgo === 'CORONA_REAL') {
      var peloReal = new THREE.Mesh(kartShared.cabelloCortoGeo, kartShared.cabelloOscuroMat);
      peloReal.position.set(0, 0.04, -0.02);
      cabezaGroup.add(peloReal);

      var corona = new THREE.Mesh(kartShared.coronaGeo, kartShared.rinMat);
      corona.position.set(0, 0.34, 0);
      cabezaGroup.add(corona);

      var joyaRey = new THREE.Mesh(kartShared.gemaCoronaGeo, kartShared.visorMat);
      joyaRey.position.set(0, 0.34, 0.29);
      cabezaGroup.add(joyaRey);
    } else if (rasgo === 'VISOR_FUTURISTA') {
      var peloEster = new THREE.Mesh(kartShared.cabelloCortoGeo, kartShared.cabelloOscuroMat);
      peloEster.position.set(0, 0.05, -0.02);
      cabezaGroup.add(peloEster);

      var visor = new THREE.Mesh(kartShared.visorGeo, kartShared.visorMat);
      visor.position.set(0, 0.05, 0.24);
      cabezaGroup.add(visor);

      var coronaEster = new THREE.Mesh(kartShared.coronaGeo, kartShared.rinMat);
      coronaEster.scale.set(0.88, 0.85, 0.88);
      coronaEster.position.set(0, 0.34, 0);
      cabezaGroup.add(coronaEster);
    } else {
      var peloBase = new THREE.Mesh(kartShared.cabelloCortoGeo, kartShared.cabelloOscuroMat);
      peloBase.position.set(0, 0.04, -0.02);
      cabezaGroup.add(peloBase);
    }

    var halo = new THREE.Mesh(kartShared.haloGeo, kartShared.haloMat);
    halo.position.set(0, 0.62, -0.04);
    cabezaGroup.add(halo);

    var stunHaloMesh = new THREE.Mesh(kartShared.haloGeo, kartShared.stunHaloMat);
    stunHaloMesh.scale.setScalar(1.45);
    stunHaloMesh.position.set(0, 0.78, 0);
    stunHaloMesh.rotation.z = 0.28;
    stunHaloMesh.visible = false;
    cabezaGroup.add(stunHaloMesh);

    // Alas de Águila / Alas Jet desplegables
    var alasGroup = new THREE.Group();
    alasGroup.position.set(0, 1.05, -0.3);
    var alaIzq = new THREE.Mesh(kartShared.alaGeo, kartShared.alaMat);
    alaIzq.position.set(-1.85, 0.2, 0);
    alaIzq.rotation.z = 0.28;
    var alaDer = new THREE.Mesh(kartShared.alaGeo, kartShared.alaMat);
    alaDer.position.set(1.85, 0.2, 0);
    alaDer.rotation.z = -0.28;
    alasGroup.add(alaIzq);
    alasGroup.add(alaDer);
    alasGroup.visible = false;
    inclinacionGroup.add(alasGroup);

    // Aura de Carro de Fuego
    var fuegoMesh = new THREE.Mesh(kartShared.fuegoAuraGeo, kartShared.fuegoAuraMat);
    fuegoMesh.position.set(0, 0.9, -0.4);
    fuegoMesh.visible = false;
    inclinacionGroup.add(fuegoMesh);

    // Aureola Celestial de Ángel Guía (PILOTO_AUTO)
    var auraAngelMesh = new THREE.Mesh(kartShared.auraAngelGeo, kartShared.auraAngelMat);
    auraAngelMesh.position.set(0, 2.35, -0.2);
    auraAngelMesh.visible = false;
    inclinacionGroup.add(auraAngelMesh);

    // Portador físico 3D estilo Mario Kart: cada poder equipado se ve claramente montado o remolcado en el carro
    var portadorItemGroup = new THREE.Group();
    portadorItemGroup.position.set(0, 0, 0);
    inclinacionGroup.add(portadorItemGroup);

    // 1. TURBO: Cohetes gemelos dorados montados sobre el alerón trasero
    var badgeTurbo = new THREE.Group();
    for (var stT = -1; stT <= 1; stT += 2) {
      var cohT = new THREE.Mesh(kartShared.toberaGeo, matDetalle);
      cohT.scale.set(1.25, 1.25, 1.45);
      cohT.position.set(stT * 0.82, 1.15, -1.92);
      badgeTurbo.add(cohT);
      var flT = new THREE.Mesh(kartShared.llamaAzulGeo, kartShared.emblemaRayoMat || matDetalle);
      flT.scale.set(0.95, 0.95, 0.82);
      flT.position.set(stT * 0.82, 1.15, -2.65);
      badgeTurbo.add(flT);
    }

    // 2. HONDA_DAVID (Bola de Fuego / Proyectil): gran esfera ígnea con anillo orbitando al frente-costado lista para lanzar
    var badgeHonda = new THREE.Group();
    var bolaFuegoDer = new THREE.Group();
    bolaFuegoDer.position.set(1.42, 1.18, 0.55);
    var nucFuego = new THREE.Mesh(kartShared.emblemaNubeGeo, kartShared.llamaNaranjaMat);
    nucFuego.scale.setScalar(1.38);
    bolaFuegoDer.add(nucFuego);
    var corFuego = new THREE.Mesh(kartShared.emblemaHondaGeo, kartShared.faroMat);
    corFuego.scale.setScalar(0.95);
    bolaFuegoDer.add(corFuego);
    var aroBola = new THREE.Mesh(kartShared.volanteAroGeo, kartShared.aroFuegoRuedaMat);
    aroBola.scale.setScalar(2.6);
    bolaFuegoDer.add(aroBola);
    badgeHonda.add(bolaFuegoDer);

    // Segunda bola de fuego en el flanco izquierdo (visible al cargar Disparo Doble x2)
    var bolaFuegoIzq = bolaFuegoDer.clone();
    bolaFuegoIzq.position.set(-1.42, 1.18, 0.55);
    bolaFuegoIzq.visible = false;
    badgeHonda.add(bolaFuegoIzq);

    // 3. ZARZA_ARDIENTE (Trampa estilo banano/caparazón): gran zarzal ígneo remolcado detrás de la defensa trasera
    var badgeZarza = new THREE.Group();
    badgeZarza.position.set(0, 0.78, -2.85);
    var zarzaNuc = new THREE.Mesh(kartShared.emblemaZarzaGeo, kartShared.emblemaZarzaMat);
    zarzaNuc.scale.setScalar(1.95);
    badgeZarza.add(zarzaNuc);
    var zarzaAro = new THREE.Mesh(kartShared.auraAngelGeo, kartShared.aroFuegoRuedaMat);
    zarzaAro.scale.setScalar(0.72);
    zarzaAro.position.y = -0.35;
    badgeZarza.add(zarzaAro);

    // 4. COLUMNA_NUBE (Trampa trasera de nube): nube esponjosa brillante remolcada detrás del vehículo
    var badgeNube = new THREE.Group();
    badgeNube.position.set(0, 0.92, -2.95);
    var nbCen = new THREE.Mesh(kartShared.emblemaNubeGeo, kartShared.emblemaNubeMat);
    nbCen.scale.set(2.1, 1.55, 1.85);
    badgeNube.add(nbCen);
    var nbIzq = new THREE.Mesh(kartShared.emblemaNubeGeo, kartShared.emblemaNubeMat);
    nbIzq.scale.setScalar(1.25);
    nbIzq.position.set(-0.72, -0.15, 0);
    badgeNube.add(nbIzq);
    var nbDer = new THREE.Mesh(kartShared.emblemaNubeGeo, kartShared.emblemaNubeMat);
    nbDer.scale.setScalar(1.25);
    nbDer.position.set(0.72, -0.15, 0);
    badgeNube.add(nbDer);

    // 5. ESCUDO: par de escudos protectores celestes-dorados flotando a ambos flancos del vehículo antes de desplegar la cúpula
    var badgeEscudo = new THREE.Group();
    for (var stE = -1; stE <= 1; stE += 2) {
      var escFlanco = new THREE.Mesh(kartShared.emblemaEscudoGeo, kartShared.parabrisasMat);
      escFlanco.scale.set(1.55, 1.75, 0.55);
      escFlanco.position.set(stE * 1.48, 1.05, 0.15);
      escFlanco.rotation.y = stE * (Math.PI / 2);
      badgeEscudo.add(escFlanco);
      var aroEscF = new THREE.Mesh(kartShared.volanteAroGeo, kartShared.auraAngelMat);
      aroEscF.scale.setScalar(2.4);
      aroEscF.position.set(stE * 1.52, 1.05, 0.15);
      aroEscF.rotation.y = Math.PI / 2;
      badgeEscudo.add(aroEscF);
    }

    // 6. ALAS_AGUILA, CARRO_FUEGO, PILOTO_AUTO y TRUMPET_ONDA visibles en chasis
    var badgeAlas = new THREE.Mesh(kartShared.alaGeo, kartShared.alaMat);
    badgeAlas.scale.set(0.55, 0.9, 0.55);
    badgeAlas.position.set(0, 2.35, -0.85);

    var badgeFuego = new THREE.Group();
    for (var stF = -1; stF <= 1; stF += 2) {
      var antF = new THREE.Mesh(kartShared.llamaNaranjaGeo, kartShared.llamaNaranjaMat);
      antF.scale.set(0.85, 0.85, 0.68);
      antF.position.set(stF * 1.28, 1.08, -1.65);
      badgeFuego.add(antF);
    }

    var badgeAngel = new THREE.Mesh(kartShared.auraAngelGeo, kartShared.auraAngelMat);
    badgeAngel.scale.setScalar(0.82);
    badgeAngel.position.set(0, 2.38, -0.15);

    var badgeShofar = new THREE.Group();
    var shofarM = new THREE.Mesh(kartShared.emblemaShofarGeo, kartShared.emblemaShofarMat);
    shofarM.scale.setScalar(1.85);
    shofarM.position.set(1.38, 1.25, 0.35);
    badgeShofar.add(shofarM);

    var badges = {
      TURBO: badgeTurbo,
      HONDA_DAVID: badgeHonda,
      ZARZA_ARDIENTE: badgeZarza,
      ALAS_AGUILA: badgeAlas,
      CARRO_FUEGO: badgeFuego,
      PILOTO_AUTO: badgeAngel,
      ESCUDO: badgeEscudo,
      TRUMPET_ONDA: badgeShofar,
      COLUMNA_NUBE: badgeNube
    };

    var badgeKeys = Object.keys(badges);
    for (var b = 0; b < badgeKeys.length; b++) {
      var k = badgeKeys[b];
      badges[k].visible = false;
      portadorItemGroup.add(badges[k]);
    }

    var ruedas = [];
    var arosFuegoRuedas = [];
    var esCarruajeConFuegoBase = (estilo === 'CARRUAJE_FUEGO' || estilo === 'CARRUAJE_REAL');
    var posRuedas = [
      { x: -1.18, y: 0.52, z: 1.18 },
      { x: 1.18, y: 0.52, z: 1.18 },
      { x: -1.18, y: 0.52, z: -1.18 },
      { x: 1.18, y: 0.52, z: -1.18 }
    ];

    for (var i = 0; i < posRuedas.length; i++) {
      var rGroup = new THREE.Group();
      rGroup.position.set(posRuedas[i].x, posRuedas[i].y, posRuedas[i].z);
      var llanta = new THREE.Mesh(kartShared.ruedaGeo, kartShared.ruedaMat);
      var rin = new THREE.Mesh(kartShared.rinGeo, kartShared.rinMat);
      var tapacubo = new THREE.Mesh(kartShared.tapacuboGeo, matDetalle);
      tapacubo.position.x = (posRuedas[i].x > 0) ? 0.24 : -0.24;
      rGroup.add(llanta);
      rGroup.add(rin);
      rGroup.add(tapacubo);
      var aroFuego = new THREE.Mesh(kartShared.aroFuegoRuedaGeo, kartShared.aroFuegoRuedaMat);
      aroFuego.visible = esCarruajeConFuegoBase;
      rGroup.add(aroFuego);
      arosFuegoRuedas.push(aroFuego);
      raiz.add(rGroup);
      ruedas.push(rGroup);
    }

    var escudoMesh = new THREE.Mesh(
      window.CK.Items.obtenerGeometriaEscudo(),
      window.CK.Items.obtenerMaterialEscudo()
    );
    escudoMesh.position.y = 1.10;
    if (window.CK.Items.obtenerMaterialEscudoRed) {
      var escudoRedMesh = new THREE.Mesh(
        window.CK.Items.obtenerGeometriaEscudo(),
        window.CK.Items.obtenerMaterialEscudoRed()
      );
      escudoRedMesh.scale.setScalar(1.02);
      escudoMesh.add(escudoRedMesh);
    }
    var escudoAnillo = new THREE.Mesh(kartShared.escudoAnilloGeo, kartShared.escudoAnilloMat);
    escudoAnillo.rotation.x = Math.PI * 0.35;
    escudoMesh.add(escudoAnillo);
    var escudoAnillo2 = new THREE.Mesh(kartShared.escudoAnilloGeo, kartShared.auraAngelMat);
    escudoAnillo2.rotation.x = -Math.PI * 0.35;
    escudoAnillo2.scale.setScalar(0.94);
    escudoMesh.add(escudoAnillo2);
    escudoMesh.visible = false;
    raiz.add(escudoMesh);

    return {
      raiz: raiz,
      inclinacionGroup: inclinacionGroup,
      sombraContacto: sombraContacto,
      sombraBaseX: sombraBaseX,
      sombraBaseZ: sombraBaseZ,
      conductorGroup: conductorGroup,
      cabezaGroup: cabezaGroup,
      capaMesh: capaMesh,
      volanteAro: volanteAro,
      chasis: chasis,
      nariz: nariz,
      cabina: cabina,
      aleron: aleron,
      ruedas: ruedas,
      arosFuegoRuedas: arosFuegoRuedas,
      esCarruajeConFuegoBase: esCarruajeConFuegoBase,
      escudoMesh: escudoMesh,
      stunHaloMesh: stunHaloMesh,
      auraAngelMesh: auraAngelMesh,
      alasGroup: alasGroup,
      alaIzq: alaIzq,
      alaDer: alaDer,
      fuegoMesh: fuegoMesh,
      llamasBoostGroup: llamasBoostGroup,
      caballosGroup: caballosGroup,
      portadorItemGroup: portadorItemGroup,
      badges: badges,
      matCuerpo: matCuerpo,
      matDetalle: matDetalle
    };
  }

  function actualizarCheckpointsYVuelta(corredor, nuevoT) {
    var prevT = corredor.progresoT;
    var deltaT = nuevoT - prevT;

    if (deltaT < -0.5) {
      if (corredor.checkpointsMask === 7) {
        corredor.vuelta += 1;
        corredor.checkpointsMask = 0;
        if (corredor.personaje && corredor.personaje.donEspiritual && corredor.personaje.donEspiritual.efecto === 'ESCUDO_VUELTA') {
          corredor.activarEscudo(7.5);
        }
        if (corredor.esJugador && window.CK.Audio) {
          window.CK.Audio.sfxVuelta();
        }
      }
    } else if (deltaT > 0 && deltaT < 0.5) {
      if (prevT < 0.25 && nuevoT >= 0.25) {
        corredor.checkpointsMask |= 1;
      }
      if (prevT < 0.50 && nuevoT >= 0.50 && (corredor.checkpointsMask & 1)) {
        corredor.checkpointsMask |= 2;
      }
      if (prevT < 0.75 && nuevoT >= 0.75 && (corredor.checkpointsMask & 3) === 3) {
        corredor.checkpointsMask |= 4;
      }
    }

    if (nuevoT >= 0.22 && nuevoT <= 0.35) {
      corredor.checkpointsMask |= 1;
    } else if (nuevoT >= 0.47 && nuevoT <= 0.60 && (corredor.checkpointsMask & 1)) {
      corredor.checkpointsMask |= 2;
    } else if (nuevoT >= 0.72 && nuevoT <= 0.88 && (corredor.checkpointsMask & 3) === 3) {
      corredor.checkpointsMask |= 4;
    }

    corredor.progresoT = nuevoT;
    corredor.progresoTotal = (corredor.vuelta - 1) + nuevoT;
  }

  function crearInstanciaCorredorBase(personajeCfg, esJugador, conSombras) {
    var modelo = crearModeloKart(personajeCfg, conSombras);
    return {
      esJugador: !!esJugador,
      personaje: personajeCfg,
      modelo: modelo,
      mesh: modelo.raiz,
      posicion: modelo.raiz.position,
      velocidad: 0,
      velLateral: 0,
      rotacion: 0,
      vuelta: 1,
      checkpointsMask: 0,
      progresoT: 0,
      progresoTotal: 0,
      distanciaLateral: 0,
      enArcen: false,
      biomaActual: 'METROPOLI_ORO',
      itemActual: null,
      ultimoItemRecogido: '',
      monedasCarrera: 0,
      turboTimer: 0,
      turboDuracion: 3.2,
      alasTimer: 0,
      alasDuracion: 4.5,
      carroFuegoTimer: 0,
      carroFuegoDuracion: 4.2,
      escudoActivo: false,
      escudoTimer: 0,
      escudoDuracion: 8.5,
      aturdidoTimer: 0,
      recupStunTimer: 0,
      postImpactoTimer: 0,
      vallaCooldown: 0,
      boostPadCooldown: 0,
      // Vuelo Jet y Daño con Auto-Reparación Celestial
      vueloJetTimer: 0,
      vueloJetDuracion: 4.5,
      alturaVueloActual: 0,
      danoVisualTimer: 0,
      // Ángel Guía / Piloto Automático Celestial (Salmo 91:11)
      pilotoAutoTimer: 0,
      pilotoAutoDuracion: 5.2,
      enContraVia: false,
      contraViaTimer: 0,
      derrapeCooldown: 0,
      // Derrape Celestial & Mini-Turbo Progresivo (Mario Kart Style)
      derrapando: false,
      tiempoCargaDerrape: 0,
      tierDerrapeActual: 0,
      hopTimer: 0,
      animTimer: 0,
      infoProgreso: { t: 0, lateral: 0, altura: 0, chunkIndex: 0 },

      setItemEquipado: function (tipoItem) {
        this.itemActual = tipoItem || null;
        var badges = this.modelo.badges;
        var keys = Object.keys(badges);
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          badges[k].visible = (k === this.itemActual);
        }
        this.modelo.alasGroup.visible = (this.itemActual === 'ALAS_AGUILA' || this.alasTimer > 0 || this.vueloJetTimer > 0 || this.pilotoAutoTimer > 0);
      },

      activarPilotoAuto: function (segundos) {
        var segFinal = segundos || 5.2;
        if (this.personaje && this.personaje.donEspiritual && this.personaje.donEspiritual.efecto === 'VUELO_PROLONGADO') {
          segFinal = (segundos || 5.2) + 1.5;
        }
        this.pilotoAutoDuracion = segFinal;
        this.pilotoAutoTimer = segFinal;
        this.activarTurbo(segFinal);
        this.activarEscudo(segFinal + 0.8);
        this.modelo.alasGroup.visible = true;
        if (this.modelo.auraAngelMesh) this.modelo.auraAngelMesh.visible = true;
        this.modelo.matCuerpo.emissiveIntensity = 1.0;
      },

      activarTurbo: function (segundos, sinCadena) {
        var segFinal = segundos;
        if (this.personaje && this.personaje.donEspiritual && this.personaje.donEspiritual.efecto === 'TURBO_EXTENDIDO') {
          segFinal = segundos * 1.25;
        } else if (this.personaje && this.personaje.donEspiritual && this.personaje.donEspiritual.efecto === 'CORONA_ETERNA') {
          segFinal = segundos * 1.20;
        }
        if (this.esJugador && !sinCadena) {
          var estabaCaliente = (this.turboTimer > 0 || (this.cadenaVentanaTimer || 0) > 0);
          if (estabaCaliente && (this.cadenaCooldown || 0) <= 0) {
            this.cadenaBoost = Math.min(5, (this.cadenaBoost || 1) + 1);
            this.cadenaCooldown = 0.72;
            segFinal += 0.30;
            if (this.cadenaBoost >= 2 && window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              var msgCad = (this.cadenaBoost >= 4)
                ? ('👑 ¡CADENA IMPARABLE ×' + this.cadenaBoost + '!')
                : ('🔥 ¡CADENA DE TURBO ×' + this.cadenaBoost + '!');
              window.CK.HUD.mostrarFeedbackRapido(msgCad, 'estilo-turbo');
              if (window.CK.Audio && window.CK.Audio.sfxCadenaBoost) {
                window.CK.Audio.sfxCadenaBoost(this.cadenaBoost);
              }
            }
          } else if (!estabaCaliente) {
            this.cadenaBoost = 1;
            this.cadenaCooldown = 0.45;
          }
          this.cadenaVentanaTimer = 1.15;
        }
        if (segFinal >= this.turboTimer) this.turboDuracion = segFinal;
        this.turboTimer = Math.max(this.turboTimer, segFinal);
        this.modelo.matCuerpo.emissiveIntensity = 0.85;
      },

      activarAlasAguila: function (segundos) {
        if (segundos >= this.alasTimer) this.alasDuracion = segundos;
        this.alasTimer = Math.max(this.alasTimer, segundos);
        this.modelo.alasGroup.visible = true;
        this.modelo.matCuerpo.emissiveIntensity = 0.95;
      },

      activarCarroFuego: function (segundos) {
        var segFinal = segundos;
        if (this.personaje && this.personaje.donEspiritual && this.personaje.donEspiritual.efecto === 'FUEGO_EXTENDIDO') {
          segFinal = segundos * 1.5;
        }
        if (segFinal >= this.carroFuegoTimer) this.carroFuegoDuracion = segFinal;
        this.carroFuegoTimer = Math.max(this.carroFuegoTimer, segFinal);
        this.modelo.fuegoMesh.visible = true;
        if (this.modelo.arosFuegoRuedas) {
          for (var i = 0; i < this.modelo.arosFuegoRuedas.length; i++) {
            this.modelo.arosFuegoRuedas[i].visible = true;
          }
        }
        this.modelo.matCuerpo.emissiveIntensity = 1.0;
      },

      activarVueloJet: function (segundos, alturaMax) {
        var segFinal = segundos || 4.6;
        if (this.personaje && this.personaje.donEspiritual && this.personaje.donEspiritual.efecto === 'VUELO_PROLONGADO') {
          segFinal = (segundos || 4.6) + 2.0;
        }
        this.vueloJetDuracion = segFinal;
        this.vueloJetTimer = this.vueloJetDuracion;
        this.alturaMaxVuelo = alturaMax || 19.5;
        this.anilloCombo = 0;
        this.trucoAereoHecho = false;
        this.trucoSpinTimer = 0;
        this.derrapando = false;
        this.tiempoCargaDerrape = 0;
        this.tierDerrapeActual = 0;
        if (this.modelo && this.modelo.inclinacionGroup) {
          this.modelo.inclinacionGroup.rotation.z = normalizarAngulo(this.modelo.inclinacionGroup.rotation.z);
        }
        this.modelo.alasGroup.visible = true;
        this.activarTurbo(segFinal);
      },

      ejecutarAcrobaciaAerea: function () {
        if (this.vueloJetTimer <= 0.35 || this.trucoAereoHecho) return false;
        this.trucoAereoHecho = true;
        this.trucoSpinTimer = 0.48;
        this.anilloCombo = Math.max(1, this.anilloCombo || 0);
        this.monedasCarrera = (this.monedasCarrera || 0) + 3;
        this.activarTurbo(1.15);
        if (this.esJugador) {
          if (window.CK.Audio) {
            if (window.CK.Audio.sfxAnilloAereo) window.CK.Audio.sfxAnilloAereo(3);
            else if (window.CK.Audio.sfxTurbo) window.CK.Audio.sfxTurbo();
          }
          if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.20, 0.14);
          if (Player.vibrar) Player.vibrar([18, 14, 24]);
          if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
            window.CK.HUD.mostrarFeedbackRapido('🌀 ¡ACROBACIA 360°! +3 🪙', 'estilo-turbo');
          }
        }
        if (window.CK.Items) {
          window.CK.Items.emitirChispas(this.posicion, 16, 0xfacc15);
          if (window.CK.Items.lanzarOndaImpacto) {
            window.CK.Items.lanzarOndaImpacto(this.posicion, 0xfde047, 6.2, 0.28);
          }
        }
        return true;
      },

      /**
       * Aplica daño visual evidente al chocar a alta velocidad contra un objeto sólido o cazador,
       * con explosión de chispas, pero como estamos en el Cielo se repara solo en 1.8 segundos.
       * (Con Débora: recuperación ultra-rápida).
       */
      aplicarDanoYAutoReparacion: function () {
        var dur = 1.85;
        if (this.personaje && this.personaje.donEspiritual && this.personaje.donEspiritual.efecto === 'RECUPERACION_CHOQUE') {
          dur = 0.92;
        }
        this.danoVisualTimer = dur;
        // Achatar/desencajar visualmente las piezas del vehículo
        this.modelo.chasis.scale.set(1.22, 0.58, 0.78);
        this.modelo.nariz.rotation.z = 0.38;
        this.modelo.aleron.rotation.z = -0.32;
        this.modelo.cabina.scale.set(1.12, 0.72, 1.0);
        if (window.CK.Items) {
          window.CK.Items.emitirChispas(this.posicion, 16);
        }
      },

      activarEscudo: function (segundos) {
        var segFinal = segundos || 8.0;
        if (this.personaje && this.personaje.donEspiritual && this.personaje.donEspiritual.efecto === 'ESCUDO_MEJORADO') {
          segFinal = (segundos || 8.0) * 1.8;
        }
        this.escudoActivo = true;
        if (segFinal >= this.escudoTimer) this.escudoDuracion = segFinal;
        this.escudoTimer = Math.max(this.escudoTimer, segFinal);
        this.modelo.escudoMesh.visible = true;
      },

      consumirEscudo: function (porImpacto) {
        if (!this.escudoActivo) return false;
        this.escudoActivo = false;
        this.escudoTimer = 0;
        this.modelo.escudoMesh.visible = false;
        if (porImpacto !== false && window.CK.Items) {
          var jug = Player.corredor;
          var cerca = this.esJugador || !jug || (
            Math.pow(this.posicion.x - jug.posicion.x, 2) + Math.pow(this.posicion.z - jug.posicion.z, 2) < 3600
          );
          if (cerca) {
            window.CK.Items.emitirChispas(this.posicion, 16, 0x38bdf8);
            window.CK.Items.emitirChispas(this.posicion, 8, 0xfde047);
            if (window.CK.Items.lanzarOndaImpacto) {
              window.CK.Items.lanzarOndaImpacto(this.posicion, 0x38bdf8, 7.2, 0.32);
            }
          }
          if (this.esJugador) {
            this.activarTurbo(0.55, true);
            this.velocidad = Math.max(this.velocidad, 32);
            if (Player.vibrar) Player.vibrar([18, 12, 24]);
            if (window.CK.Audio && window.CK.Audio.sfxEscudo) window.CK.Audio.sfxEscudo();
            if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.20, 0.14);
            if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              window.CK.HUD.mostrarFeedbackRapido('🛡️ ¡IMPACTO BLOQUEADO!', 'estilo-acierto');
            }
          }
          this.postImpactoTimer = Math.max(this.postImpactoTimer || 0, 1.2);
        }
        return true;
      },

      recibirImpactoTrompeta: function (segundos) {
        if ((this.postImpactoTimer || 0) > 0 || this.consumirEscudo() || this.carroFuegoTimer > 0 || this.vueloJetTimer > 0) {
          return false;
        }
        var durStun = Math.min(0.85, Math.max(0.45, segundos || 0.72));
        this.chocoEnVuelta = true;
        // Conservar impulso al recibir un poder para no quedar detenido en pista
        this.velocidad = (this.velocidad > 10)
          ? Math.max(19, this.velocidad * 0.58)
          : (this.velocidad * 0.65);
        this.aturdidoTimer = Math.max(this.aturdidoTimer, durStun);
        // Protección temporal post-golpe contra ataques consecutivos
        this.postImpactoTimer = this.esJugador ? 3.2 : 2.1;
        return true;
      },

      destruir: function (scene) {
        if (scene && this.mesh) {
          scene.remove(this.mesh);
        }
        if (this.modelo) {
          if (this.modelo.matCuerpo) this.modelo.matCuerpo.dispose();
          if (this.modelo.matDetalle) this.modelo.matDetalle.dispose();
        }
      }
    };
  }

  function actualizarFisicaKart(corredor, input, delta, track) {
    var cfgFis = window.CK.CONFIG.FISICAS;
    var cfgItems = window.CK.CONFIG.ITEMS;
    var stats = corredor.personaje.stats || { aceleracion: 1, velocidad: 1, giro: 1 };

    corredor.animTimer += delta;
    if (corredor.vallaCooldown > 0) corredor.vallaCooldown -= delta;
    if (corredor.boostPadCooldown > 0) corredor.boostPadCooldown -= delta;
    if ((corredor.postImpactoTimer || 0) > 0) {
      corredor.postImpactoTimer = Math.max(0, corredor.postImpactoTimer - delta);
      if (corredor.modelo && corredor.modelo.inclinacionGroup) {
        corredor.modelo.inclinacionGroup.visible = corredor.terminoCarrera
          ? true
          : (Math.floor(corredor.animTimer * 18) % 2 === 0);
      }
    } else if (corredor.modelo && corredor.modelo.inclinacionGroup && !corredor.modelo.inclinacionGroup.visible) {
      corredor.modelo.inclinacionGroup.visible = true;
    }

    // Auto-Reparación Celestial progresiva tras un choque fuerte
    if (corredor.danoVisualTimer > 0) {
      corredor.danoVisualTimer -= delta;
      var factorRep = Math.min(1, delta * 3.5);
      corredor.modelo.chasis.scale.x += (1 - corredor.modelo.chasis.scale.x) * factorRep;
      corredor.modelo.chasis.scale.y += (1 - corredor.modelo.chasis.scale.y) * factorRep;
      corredor.modelo.chasis.scale.z += (1 - corredor.modelo.chasis.scale.z) * factorRep;
      corredor.modelo.nariz.rotation.z *= (1 - factorRep);
      corredor.modelo.aleron.rotation.z *= (1 - factorRep);
      corredor.modelo.cabina.scale.x += (1 - corredor.modelo.cabina.scale.x) * factorRep;
      corredor.modelo.cabina.scale.y += (1 - corredor.modelo.cabina.scale.y) * factorRep;

      // Brillo dorado de restauración divina
      corredor.modelo.matCuerpo.emissiveIntensity = 0.6 + Math.sin(corredor.animTimer * 22) * 0.35;

      if (corredor.danoVisualTimer <= 0) {
        corredor.danoVisualTimer = 0;
        corredor.modelo.chasis.scale.set(1, 1, 1);
        corredor.modelo.nariz.rotation.z = 0;
        corredor.modelo.aleron.rotation.z = 0;
        corredor.modelo.cabina.scale.set(1, 1, 1);
      }
    }

    if (corredor.itemActual && corredor.modelo.portadorItemGroup) {
      corredor.modelo.portadorItemGroup.rotation.y += delta * 3.2;
      corredor.modelo.portadorItemGroup.position.y = 2.5 + Math.sin(corredor.animTimer * 5) * 0.16;
    }

    if (corredor.turboTimer > 0) {
      corredor.turboTimer -= delta;
      if (corredor.turboTimer <= 0) corredor.turboTimer = 0;
    }
    if (corredor.cadenaCooldown > 0) {
      corredor.cadenaCooldown = Math.max(0, corredor.cadenaCooldown - delta);
    }
    if (corredor.turboTimer <= 0 && corredor.vueloJetTimer <= 0 && corredor.alasTimer <= 0 && corredor.carroFuegoTimer <= 0) {
      if (corredor.cadenaVentanaTimer > 0) {
        corredor.cadenaVentanaTimer -= delta;
        if (corredor.cadenaVentanaTimer <= 0) {
          corredor.cadenaVentanaTimer = 0;
          corredor.cadenaBoost = 0;
        }
      }
    }

    if (corredor.alasTimer > 0) {
      corredor.alasTimer -= delta;
      var aleteo = Math.sin(corredor.animTimer * 10) * 0.22;
      corredor.modelo.alaIzq.rotation.z = 0.25 + aleteo;
      corredor.modelo.alaDer.rotation.z = -0.25 - aleteo;
      if (corredor.alasTimer <= 0) {
        corredor.alasTimer = 0;
        corredor.modelo.alasGroup.visible = (corredor.itemActual === 'ALAS_AGUILA' || corredor.vueloJetTimer > 0);
      }
    }

    // Modo Vuelo Jet (al saltar por la Gran Rampa hacia los Anillos Gigantes)
    if (corredor.vueloJetTimer > 0) {
      corredor.vueloJetTimer -= delta;
      if (corredor.esJugador && input.derrape && !corredor.trucoAereoHecho && corredor.vueloJetTimer > 0.52) {
        corredor.ejecutarAcrobaciaAerea();
      }
      // En modo Jet las alas quedan firmes extendidas horizontalmente como un avión
      corredor.modelo.alaIzq.rotation.z = 0.04;
      corredor.modelo.alaDer.rotation.z = -0.04;
      var progVuelo = 1.0 - (corredor.vueloJetTimer / Math.max(0.1, corredor.vueloJetDuracion));
      // Arco parabólico suave por el cielo (hasta +19.5m o +21.5m en Autopista de los Cielos)
      corredor.alturaVueloActual = Math.sin(progVuelo * Math.PI) * (corredor.alturaMaxVuelo || 19.5);
      var pitchVueloObj = Math.cos(progVuelo * Math.PI) * -0.22;
      corredor.modelo.inclinacionGroup.rotation.x += (pitchVueloObj - corredor.modelo.inclinacionGroup.rotation.x) * Math.min(1, delta * 9.0);

      if (corredor.vueloJetTimer <= 0) {
        var anillosEnVuelo = corredor.anilloCombo || 0;
        var hizoTruco = !!corredor.trucoAereoHecho;
        corredor.vueloJetTimer = 0;
        corredor.alturaVueloActual = 0;
        corredor.anilloCombo = 0;
        corredor.trucoAereoHecho = false;
        corredor.trucoSpinTimer = 0;
        corredor.squashTimer = 0.24; // Compresión elástica de suspensión al aterrizar
        corredor.modelo.inclinacionGroup.rotation.x = 0;
        corredor.modelo.inclinacionGroup.rotation.z = normalizarAngulo(corredor.modelo.inclinacionGroup.rotation.z);
        corredor.modelo.alasGroup.visible = (corredor.itemActual === 'ALAS_AGUILA' || corredor.alasTimer > 0 || corredor.pilotoAutoTimer > 0);
        // Aterrizaje Turbo si atravesaste al menos 1 anillo aéreo o realizaste acrobacia 360°
        if (anillosEnVuelo >= 1 || hizoTruco) {
          var durAterrizaje = 0.75 + Math.min(3, anillosEnVuelo) * 0.35 + (hizoTruco ? 0.35 : 0);
          corredor.activarTurbo(durAterrizaje);
          corredor.velocidad = Math.max(corredor.velocidad, cfgFis.VELOCIDAD_MAX * 1.40);
          if (corredor.esJugador) {
            if (window.CK.Audio && window.CK.Audio.sfxTurbo) window.CK.Audio.sfxTurbo();
            if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.24, 0.18);
            if (Player.vibrar) Player.vibrar([20, 15, 28]);
            if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              var msgAterr = (anillosEnVuelo >= 2)
                ? ('🛬 ¡ATERRIZAJE TURBO ×' + anillosEnVuelo + '!')
                : '🛬 ¡ATERRIZAJE TURBO!';
              window.CK.HUD.mostrarFeedbackRapido(msgAterr, 'estilo-turbo');
            }
          }
          if (window.CK.Items) {
            window.CK.Items.emitirChispas(corredor.posicion, 16, 0xfacc15);
            if (window.CK.Items.lanzarOndaImpacto) {
              window.CK.Items.lanzarOndaImpacto(corredor.posicion, 0xfde047, 7.2, 0.30);
            }
          }
        }
      }
    } else {
      corredor.alturaVueloActual = 0;
      corredor.modelo.inclinacionGroup.rotation.x = 0;
    }

    if (corredor.carroFuegoTimer > 0) {
      corredor.carroFuegoTimer -= delta;
      corredor.modelo.fuegoMesh.rotation.z += delta * 12;
      var fuegoEsc = 1.0 + Math.sin(corredor.animTimer * 24) * 0.14;
      corredor.modelo.fuegoMesh.scale.set(fuegoEsc, fuegoEsc, fuegoEsc);
      if (corredor.carroFuegoTimer <= 0) {
        corredor.carroFuegoTimer = 0;
        corredor.modelo.fuegoMesh.visible = false;
        corredor.modelo.fuegoMesh.scale.setScalar(1);
        if (corredor.modelo.arosFuegoRuedas && !corredor.modelo.esCarruajeConFuegoBase) {
          for (var rf = 0; rf < corredor.modelo.arosFuegoRuedas.length; rf++) {
            corredor.modelo.arosFuegoRuedas[rf].visible = false;
          }
        }
      }
    }

    // Modo Ángel Guía / Piloto Automático Celestial (Salmo 91:11: supervelocidad guiada por la trayectoria central)
    if (corredor.pilotoAutoTimer > 0) {
      corredor.pilotoAutoTimer -= delta;
      if (corredor.vueloJetTimer <= 0) {
        var aleteoAuto = Math.sin(corredor.animTimer * 14) * 0.18;
        corredor.modelo.alaIzq.rotation.z = 0.20 + aleteoAuto;
        corredor.modelo.alaDer.rotation.z = -0.20 - aleteoAuto;
      }
      corredor.modelo.alasGroup.visible = true;
      if (corredor.modelo.auraAngelMesh) {
        corredor.modelo.auraAngelMesh.visible = true;
        corredor.modelo.auraAngelMesh.rotation.z += delta * 4.5;
        var haloEsc = 1.0 + Math.sin(corredor.animTimer * 10) * 0.10;
        corredor.modelo.auraAngelMesh.scale.setScalar(haloEsc);
      }

      // Resplandor celestial dorado/celeste pulsante
      corredor.modelo.matCuerpo.emissiveIntensity = 0.85 + Math.sin(corredor.animTimer * 20) * 0.25;

      // Seguimiento matemático autónomo y suave a lo largo de la spline central (aún más suave en pleno vuelo)
      var tAutoAhead = (corredor.progresoT + (corredor.vueloJetTimer > 0 ? 0.036 : 0.026)) % 1;
      track.obtenerPosicionEnPista(tAutoAhead, 0, _scratchTargetAuto);
      var adx = _scratchTargetAuto.x - corredor.posicion.x;
      var adz = _scratchTargetAuto.z - corredor.posicion.z;
      var yawTargetAuto = Math.atan2(adx, adz);
      var diffAuto = normalizarAngulo(yawTargetAuto - corredor.rotacion);

      var velYawAuto = (corredor.vueloJetTimer > 0) ? 4.2 : 9.5;
      corredor.rotacion += diffAuto * Math.min(1.0, delta * velYawAuto);
      corredor.velocidad = cfgFis.VELOCIDAD_MAX * (cfgItems.PILOTO_AUTO_MULT || 1.68);
      corredor.velLateral *= Math.pow(0.08, delta * 60);

      if (corredor.pilotoAutoTimer <= 0) {
        corredor.pilotoAutoTimer = 0;
        corredor.modelo.alasGroup.visible = (corredor.itemActual === 'ALAS_AGUILA' || corredor.alasTimer > 0 || corredor.vueloJetTimer > 0);
        if (corredor.modelo.auraAngelMesh) {
          corredor.modelo.auraAngelMesh.visible = false;
        }
      }
    }

    // Estelas de chispas independientes de FPS (priorizando al jugador y rivales cercanos para no agotar el pool)
    var enCualquierBoost = (corredor.turboTimer > 0 || corredor.alasTimer > 0 || corredor.carroFuegoTimer > 0 || corredor.vueloJetTimer > 0 || corredor.pilotoAutoTimer > 0);
    if (enCualquierBoost && window.CK.Items) {
      var intervaloSpark = 0;
      var colorSparkBoost = 0xfacc15;
      if (corredor.esJugador) {
        if (corredor.carroFuegoTimer > 0) { intervaloSpark = 0.065; colorSparkBoost = 0xf97316; }
        else if (corredor.pilotoAutoTimer > 0) { intervaloSpark = 0.095; colorSparkBoost = 0x7dd3fc; }
        else if (corredor.alasTimer > 0 || corredor.vueloJetTimer > 0) { intervaloSpark = 0.11; colorSparkBoost = 0x38bdf8; }
        else if (corredor.turboTimer > 0) { intervaloSpark = 0.11; colorSparkBoost = 0xfacc15; }
      } else if (corredor.carroFuegoTimer > 0 && Player.corredor) {
        var dxJ = corredor.posicion.x - Player.corredor.posicion.x;
        var dzJ = corredor.posicion.z - Player.corredor.posicion.z;
        if (dxJ * dxJ + dzJ * dzJ < 3600) {
          intervaloSpark = 0.28;
          colorSparkBoost = 0xf97316;
        }
      }
      if (intervaloSpark > 0) {
        corredor.sparkTrailTimer = (corredor.sparkTrailTimer || 0) - delta;
        if (corredor.sparkTrailTimer <= 0) {
          corredor.sparkTrailTimer = intervaloSpark;
          window.CK.Items.emitirChispas(corredor.posicion, 1, colorSparkBoost);
        }
      }
    } else {
      corredor.sparkTrailTimer = 0;
    }

    var enOverdriveRecta = (!enCualquierBoost && (corredor.rectaOverdrive || 0) > 0.35);
    if (corredor.modelo.llamasBoostGroup) {
      corredor.modelo.llamasBoostGroup.visible = enCualquierBoost || enOverdriveRecta;
      if (enCualquierBoost) {
        var largoBoost = (corredor.carroFuegoTimer > 0 || corredor.alasTimer > 0 || corredor.pilotoAutoTimer > 0) ? 1.32 : 1.0;
        var pulsoLlama = (0.85 + Math.sin(corredor.animTimer * 38) * 0.25) * largoBoost;
        corredor.modelo.llamasBoostGroup.scale.set(1, 1, pulsoLlama);
      } else if (enOverdriveRecta) {
        var ovEsc = 0.42 + (corredor.rectaOverdrive || 0) * 0.42 + Math.sin(corredor.animTimer * 44) * 0.12;
        corredor.modelo.llamasBoostGroup.scale.set(0.75, 0.75, ovEsc);
      }
    }

    if (corredor.modelo.caballosGroup) {
      var velRatioCab = Math.min(1.5, Math.abs(corredor.velocidad) / 30);
      corredor.modelo.caballosGroup.position.y = 0.65 + Math.abs(Math.sin(corredor.animTimer * 14)) * 0.16 * velRatioCab;
      corredor.modelo.caballosGroup.rotation.x = Math.sin(corredor.animTimer * 14) * 0.09 * velRatioCab;
    }

    if (!enCualquierBoost && corredor.danoVisualTimer <= 0) {
      corredor.modelo.matCuerpo.emissiveIntensity = 0.22;
    }

    if (corredor.itemActual && corredor.modelo && corredor.modelo.badges) {
      var bAct = corredor.modelo.badges[corredor.itemActual];
      if (bAct) {
        if (corredor.itemActual === 'HONDA_DAVID') {
          if (bAct.children[0]) {
            bAct.children[0].position.y = 1.18 + Math.sin(corredor.animTimer * 6.5) * 0.14;
            bAct.children[0].rotation.y += delta * 4.5;
          }
          if (bAct.children[1]) {
            bAct.children[1].visible = !!corredor.disparoDobleListo;
            if (bAct.children[1].visible) {
              bAct.children[1].position.y = 1.18 + Math.cos(corredor.animTimer * 6.5) * 0.14;
              bAct.children[1].rotation.y -= delta * 4.5;
            }
          }
        } else if (corredor.itemActual === 'ZARZA_ARDIENTE' || corredor.itemActual === 'COLUMNA_NUBE') {
          bAct.position.y = 0.82 + Math.abs(Math.sin(corredor.animTimer * 7.0)) * 0.14;
          if (bAct.children[0]) bAct.children[0].rotation.y += delta * 2.4;
        } else if (corredor.itemActual === 'ESCUDO') {
          bAct.position.y = Math.sin(corredor.animTimer * 5.0) * 0.10;
        }
      }
    }

    if (corredor.escudoActivo) {
      corredor.escudoTimer -= delta;
      corredor.modelo.escudoMesh.rotation.y += delta * 2.5;
      corredor.modelo.escudoMesh.rotation.x += delta * 1.1;
      if (corredor.escudoTimer < 2.0) {
        corredor.modelo.escudoMesh.visible = (Math.sin(corredor.animTimer * 24) > -0.2);
      } else {
        corredor.modelo.escudoMesh.visible = true;
      }
      if (corredor.escudoTimer <= 0) {
        corredor.consumirEscudo(false);
      }
    }

    var multPoder = 1.0;
    if (corredor.pilotoAutoTimer > 0) {
      multPoder = cfgItems.PILOTO_AUTO_MULT || 1.68;
    } else if (corredor.vueloJetTimer > 0 || corredor.alasTimer > 0) {
      multPoder = cfgItems.ALAS_MULT || 1.82;
    } else if (corredor.carroFuegoTimer > 0) {
      multPoder = cfgItems.FUEGO_MULT || 1.68;
    } else if (corredor.turboTimer > 0) {
      multPoder = cfgItems.TURBO_MULT || 1.55;
    }

    // Dones Espirituales Pasivos en la Conducción
    var don = (corredor.personaje && corredor.personaje.donEspiritual) ? corredor.personaje.donEspiritual.efecto : '';

    // En la Pradera Abierta o con el don de Moisés (RESISTENCIA_JARDIN), el pasto no detiene tu marcha
    var factorTerreno = 1.0;
    if (corredor.enArcen && corredor.vueloJetTimer <= 0 && corredor.alasTimer <= 0 && corredor.turboTimer <= 0 && corredor.carroFuegoTimer <= 0 && corredor.pilotoAutoTimer <= 0) {
      if (don === 'RESISTENCIA_JARDIN') {
        factorTerreno = 0.94;
      } else {
        var anchoCalzMitad = ((track && track.obtenerAnchoCalzada) ? track.obtenerAnchoCalzada() : (window.CK.CONFIG.PISTA.ANCHO || 24)) * 0.5;
        var excesoArcen = Math.max(0, Math.abs(corredor.distanciaLateral || 0) - anchoCalzMitad);
        var ratioPasto = Math.min(1.0, excesoArcen / 4.5);
        var basePasto = (corredor.biomaActual === 'PRADERA_ABIERTA') ? 0.90 : (cfgFis.FACTOR_FUERA_PISTA || 0.68);
        factorTerreno = 1.0 - (1.0 - basePasto) * ratioPasto;
      }
    }

    var multDonVel = 1.0;
    if (don === 'VELOCIDAD_EXTRA') multDonVel = 1.08;
    if (don === 'AURA_SUPREMA') multDonVel = 1.05;
    if (don === 'CORONA_ETERNA') multDonVel = 1.06;
    if (don === 'ALAS_ALBA' && (corredor.turboTimer > 0 || corredor.alasTimer > 0)) {
      multDonVel = 1.07;
    }
    if (don === 'CARRERA_PROGRESIVA' && corredor.vuelta > 1) {
      multDonVel = 1.0 + (corredor.vuelta - 1) * 0.04;
    }

    // Viento a Favor / Overdrive de Recta Limpia: mantener trazada recta sobre la calzada da hasta +9% de velocidad punta
    var giroRecta = (input.izq ? 1 : 0) - (input.der ? 1 : 0) + (input.giroContinuo || 0);
    var enRectaLimpia = (
      !corredor.enArcen &&
      !corredor.derrapando &&
      corredor.vueloJetTimer <= 0 &&
      corredor.aturdidoTimer <= 0 &&
      !!input.acelerar &&
      !input.frenar &&
      Math.abs(giroRecta) < 0.26 &&
      corredor.velocidad > cfgFis.VELOCIDAD_MAX * 0.84
    );
    if (enRectaLimpia) {
      corredor.rectaLimpiaTimer = Math.min(2.4, (corredor.rectaLimpiaTimer || 0) + delta);
    } else {
      corredor.rectaLimpiaTimer = Math.max(0, (corredor.rectaLimpiaTimer || 0) - delta * 2.4);
    }
    corredor.rectaOverdrive = (corredor.rectaLimpiaTimer > 1.2)
      ? Math.min(1, (corredor.rectaLimpiaTimer - 1.2) / 1.2)
      : 0;
    var multOverdrive = 1.0 + corredor.rectaOverdrive * 0.09;

    var multMonedas = 1.0 + Math.min(10, corredor.monedasCarrera || 0) * 0.01;
    var multCadena = (corredor.turboTimer > 0 && (corredor.cadenaBoost || 0) >= 2)
      ? (1.0 + Math.min(4, corredor.cadenaBoost - 1) * 0.022)
      : 1.0;
    var velMax = cfgFis.VELOCIDAD_MAX * stats.velocidad * multPoder * factorTerreno * multDonVel * multMonedas * multCadena * multOverdrive * (corredor.factorVelocidadIA || 1.0);
    var acel = cfgFis.ACELERACION * stats.aceleracion * multPoder * ((don === 'AURA_SUPREMA') ? 1.05 : ((don === 'CORONA_ETERNA') ? 1.06 : 1.0));

    // Apóstol Pedro: aceleración instantánea al salir de baja velocidad
    if (don === 'ACEL_INSTANTANEA' && Math.abs(corredor.velocidad) < velMax * 0.45) {
      acel *= 1.45;
    }

    // Recuperación ágil inmediata al salir de un aturdimiento
    if (corredor.recupStunTimer > 0) {
      corredor.recupStunTimer -= delta;
      if (Math.abs(corredor.velocidad) < velMax * 0.85) {
        acel *= 1.85;
      }
    }

    if (corredor.aturdidoTimer > 0) {
      corredor.aturdidoTimer -= delta;
      if (corredor.aturdidoTimer <= 0) {
        corredor.aturdidoTimer = 0;
        corredor.recupStunTimer = 0.90;
      }
      if (corredor.velocidad > 10) {
        corredor.velocidad = Math.max(19, corredor.velocidad * Math.max(0.75, 1 - delta * 0.35));
      }
      corredor.modelo.inclinacionGroup.rotation.y += delta * 11;
      if (corredor.modelo.stunHaloMesh) {
        corredor.modelo.stunHaloMesh.visible = true;
        corredor.modelo.stunHaloMesh.rotation.y += delta * 8;
      }
    } else {
      if (corredor.modelo.stunHaloMesh && corredor.modelo.stunHaloMesh.visible) {
        corredor.modelo.stunHaloMesh.visible = false;
      }

      if (input.frenar) {
        if (corredor.velocidad > 0) {
          corredor.velocidad -= cfgFis.FRENADO * delta;
        } else {
          corredor.velocidad -= (cfgFis.ACELERACION * 0.55) * delta;
        }
      } else if (input.acelerar) {
        corredor.velocidad += acel * delta;
      } else {
        var factorFriccion = Math.pow(cfgFis.FRICCION, delta * 60);
        corredor.velocidad *= factorFriccion;
        if (Math.abs(corredor.velocidad) < 0.15) corredor.velocidad = 0;
      }
    }

    if (corredor.velocidad > velMax) {
      corredor.velocidad -= (corredor.velocidad - velMax) * Math.min(1, delta * 2.8);
    }
    corredor.velocidad = Math.max(-velMax * 0.35, corredor.velocidad);

    var dirGiro = (input.izq ? 1 : 0) - (input.der ? 1 : 0) + (input.giroContinuo || 0);
    dirGiro = Math.max(-1, Math.min(1, dirGiro));

    var absVel = Math.abs(corredor.velocidad);
    if (absVel > 0.4 && corredor.pilotoAutoTimer <= 0) {
      var ratioVel = Math.min(1, absVel / (cfgFis.VELOCIDAD_MAX * stats.velocidad));
      var escalaGiro = (0.42 + 0.58 * Math.min(1, absVel / 8)) * (1.0 - ratioVel * 0.22);
      var signoMarcha = corredor.velocidad >= 0 ? 1 : -1;
      var deltaYaw = dirGiro * cfgFis.GIRO * stats.giro * escalaGiro * signoMarcha * delta;
      if (corredor.vueloJetTimer > 0) {
        // Control aéreo más ágil para alinear con anillos y cajas flotantes
        deltaYaw *= 1.24;
      } else if (input.frenar && Math.abs(dirGiro) > 0.2 && corredor.velocidad > 10) {
        // Giro cerrado al frenar en horquillas y curvas cerradas
        deltaYaw *= 1.38;
      }

      // Nivel de Sensibilidad configurable desde Menú (Suave / Media / Rápida)
      if (corredor.esJugador && window.CK.Storage && window.CK.Storage.perfil) {
        var sensKey = window.CK.Storage.perfil.sensibilidad || 'SUAVE';
        var cfgSens = (window.CK.CONFIG && window.CK.CONFIG.SENSIBILIDAD && window.CK.CONFIG.SENSIBILIDAD[sensKey]) || { mult: 0.72 };
        deltaYaw *= (cfgSens.mult || 0.72);

        // Asistencia de Dirección Inteligente estilo Mario Kart 8 (Smart Steering / Manejo Suave):
        // 100% libertad en toda la calzada; solo interviene en el último ~15% junto a la baranda para evitar atascos
        var cnAssist = window.CK.CopaNavidad;
        var manejoSuaveCopa = !!(cnAssist && cnAssist.estaEnCarreraActiva && cnAssist.estaEnCarreraActiva() && cnAssist.esManejoSuaveActivo && cnAssist.esManejoSuaveActivo());
        if (manejoSuaveCopa || window.CK.Storage.perfil.asistenciaGiro) {
          var anchoCalzadaMitad = ((track && track.obtenerAnchoCalzada) ? track.obtenerAnchoCalzada() : (window.CK.CONFIG.PISTA.ANCHO || 24)) * 0.5;
          var latActual = corredor.distanciaLateral || 0;
          var ratioOrilla = Math.abs(latActual) / anchoCalzadaMitad;
          if (ratioOrilla > 0.84) {
            var tLookAhead = (corredor.progresoT + 0.025) % 1;
            track.obtenerPosicionEnPista(tLookAhead, latActual * 0.65, _scratchTargetAssist);
            var hx = _scratchTargetAssist.x - corredor.posicion.x;
            var hz = _scratchTargetAssist.z - corredor.posicion.z;
            var yawHaciaPista = Math.atan2(hx, hz);
            var diffAnguloPista = normalizarAngulo(yawHaciaPista - corredor.rotacion);

            if (diffAnguloPista * dirGiro < 0) {
              deltaYaw *= Math.max(0.18, 1.0 - (ratioOrilla - 0.84) * 4.5);
            }

            var factorAssist = Math.min(1.25, (ratioOrilla - 0.84) * (manejoSuaveCopa ? 5.2 : 3.8));
            var torqueAssist = Math.sign(diffAnguloPista) * Math.min(Math.abs(diffAnguloPista), 1.0) * 2.2 * factorAssist;
            corredor.rotacion += torqueAssist * delta;
            corredor.velLateral *= Math.max(0.68, 1.0 - factorAssist * delta * 40);
          }
        }
      }

      corredor.rotacion += deltaYaw;

      var factorDerrape = (don === 'MAXIMO_AGARRE') ? 0.96 : Math.pow(cfgFis.DERRAPE, delta * 60);
      corredor.velLateral = corredor.velLateral * factorDerrape +
        (-dirGiro * absVel * 0.05) * delta * 10;

      // Derrape Celestial y Carga Progresiva de Mini-Turbo (solo en tierra, nunca en pleno Vuelo Jet)
      if (corredor.derrapeCooldown > 0) corredor.derrapeCooldown -= delta;
      var quiereDerrapar = input.derrape || (Math.abs(dirGiro) > 0.45 && absVel > 12);
      if (quiereDerrapar && corredor.vueloJetTimer <= 0 && Math.abs(dirGiro) > 0.12 && absVel > 10 && corredor.pilotoAutoTimer <= 0) {
        if (!corredor.derrapando) {
          corredor.derrapando = true;
          corredor.hopTimer = 0.16; // Pequeño salto hop clásico de entrada a curva
          corredor.tierDerrapeActual = 0;
          corredor.tiempoCargaDerrape = 0;
          if (corredor.esJugador && window.CK.Audio && window.CK.Audio.sfxDerrape) {
            window.CK.Audio.sfxDerrape();
          }
        }

        corredor.tiempoCargaDerrape += delta;

        // Tiers: 1 (Azul Celeste: >0.65s), 2 (Oro Puro: >1.55s), 3 (Ultra Púrpura Celestial: >2.60s)
        var nuevoTier = 0;
        var colorTier = 0x38bdf8;
        if (corredor.tiempoCargaDerrape >= 2.60) {
          nuevoTier = 3;
          colorTier = 0xc084fc; // Púrpura celestial
        } else if (corredor.tiempoCargaDerrape >= 1.55) {
          nuevoTier = 2;
          colorTier = 0xfacc15; // Oro celestial
        } else if (corredor.tiempoCargaDerrape >= 0.65) {
          nuevoTier = 1;
          colorTier = 0x38bdf8; // Azul celeste
        }

        if (nuevoTier > corredor.tierDerrapeActual) {
          corredor.tierDerrapeActual = nuevoTier;
          if (corredor.esJugador) {
            if (window.CK.Audio && window.CK.Audio.sfxCargaMiniTurbo) {
              window.CK.Audio.sfxCargaMiniTurbo(nuevoTier);
            }
            if (Player.vibrar) Player.vibrar(14 + nuevoTier * 4);
          }
          if (window.CK.Items) {
            var sYDr = Math.sin(corredor.rotacion);
            var cYDr = Math.cos(corredor.rotacion);
            _scratchRuedaI.set(corredor.posicion.x - sYDr * 1.55 - cYDr * 1.18, corredor.posicion.y + 0.18, corredor.posicion.z - cYDr * 1.55 + sYDr * 1.18);
            _scratchRuedaD.set(corredor.posicion.x - sYDr * 1.55 + cYDr * 1.18, corredor.posicion.y + 0.18, corredor.posicion.z - cYDr * 1.55 - sYDr * 1.18);
            window.CK.Items.emitirChispas(_scratchRuedaI, 5, colorTier);
            window.CK.Items.emitirChispas(_scratchRuedaD, 5, colorTier);
          }
        }

        // Chispas 3D duales brotando directamente de ambas ruedas traseras (blanco fricción -> celeste -> oro -> púrpura)
        if (corredor.tiempoCargaDerrape >= 0.16 && window.CK.Items) {
          corredor.driftSparkTimer = (corredor.driftSparkTimer || 0) - delta;
          if (corredor.driftSparkTimer <= 0) {
            var tierAct = corredor.tierDerrapeActual || 0;
            var colorRueda = (tierAct >= 1) ? colorTier : 0xe2e8f0;
            if (corredor.esJugador && window.CK.Storage && window.CK.Storage.perfil && window.CK.CONFIG && window.CK.CONFIG.COSMETICOS) {
              var idEst = window.CK.Storage.perfil.estelaEquipada || 'estela_clasica';
              if (idEst !== 'estela_clasica') {
                var catCos = window.CK.CONFIG.COSMETICOS;
                for (var ciE = 0; ciE < catCos.length; ciE++) {
                  if (catCos[ciE].id === idEst && catCos[ciE].colores && catCos[ciE].colores.length) {
                    var colsE = catCos[ciE].colores;
                    corredor._estelaIdx = ((corredor._estelaIdx || 0) + 1) % colsE.length;
                    colorRueda = colsE[corredor._estelaIdx];
                    break;
                  }
                }
              }
            }
            corredor.driftSparkTimer = corredor.esJugador ? (tierAct >= 2 ? 0.045 : 0.068) : 0.15;
            var sYR = Math.sin(corredor.rotacion);
            var cYR = Math.cos(corredor.rotacion);
            _scratchRuedaI.set(corredor.posicion.x - sYR * 1.55 - cYR * 1.18, corredor.posicion.y + 0.16, corredor.posicion.z - cYR * 1.55 + sYR * 1.18);
            _scratchRuedaD.set(corredor.posicion.x - sYR * 1.55 + cYR * 1.18, corredor.posicion.y + 0.16, corredor.posicion.z - cYR * 1.55 - sYR * 1.18);
            window.CK.Items.emitirChispas(_scratchRuedaI, 1, colorRueda);
            if (corredor.esJugador || tierAct >= 2) {
              window.CK.Items.emitirChispas(_scratchRuedaD, 1, colorRueda);
            }
          }
        }

        if ((corredor.derrapeCooldown || 0) <= 0) {
          corredor.derrapeCooldown = 0.32;
          if (corredor.esJugador && window.CK.Audio && window.CK.Audio.sfxDerrape) {
            window.CK.Audio.sfxDerrape();
          }
        }
      } else {
        if (corredor.derrapando) {
          var tierFinal = corredor.tierDerrapeActual || 0;
          if (tierFinal >= 3) {
            // Ultra Mini-Turbo (Nivel 3)
            corredor.activarTurbo(2.2);
            corredor.velocidad = Math.max(corredor.velocidad, cfgFis.VELOCIDAD_MAX * 1.55);
            if (corredor.esJugador && window.CK.Audio && window.CK.Audio.sfxMiniTurbo) {
              window.CK.Audio.sfxMiniTurbo(3);
            }
            if (corredor.esJugador && window.CK.HUD && window.CK.HUD.mostrarAvisoMiniTurbo) {
              window.CK.HUD.mostrarAvisoMiniTurbo(3);
            }
            if (window.CK.Items) {
              window.CK.Items.emitirChispas(corredor.posicion, 16, 0xc084fc);
            }
            if (corredor.esJugador && window.CK.Storage && window.CK.Storage.registrarUltraMiniTurbo) {
              window.CK.Storage.registrarUltraMiniTurbo();
            }
          } else if (tierFinal === 2) {
            // Super Mini-Turbo (Nivel 2)
            corredor.activarTurbo(1.3);
            corredor.velocidad = Math.max(corredor.velocidad, cfgFis.VELOCIDAD_MAX * 1.35);
            if (corredor.esJugador && window.CK.Audio && window.CK.Audio.sfxMiniTurbo) {
              window.CK.Audio.sfxMiniTurbo(2);
            }
            if (corredor.esJugador && window.CK.HUD && window.CK.HUD.mostrarAvisoMiniTurbo) {
              window.CK.HUD.mostrarAvisoMiniTurbo(2);
            }
            if (window.CK.Items) {
              window.CK.Items.emitirChispas(corredor.posicion, 10, 0xfacc15);
            }
          } else if (tierFinal === 1) {
            // Mini-Turbo (Nivel 1)
            corredor.activarTurbo(0.68);
            corredor.velocidad = Math.max(corredor.velocidad, cfgFis.VELOCIDAD_MAX * 1.20);
            if (corredor.esJugador && window.CK.Audio && window.CK.Audio.sfxMiniTurbo) {
              window.CK.Audio.sfxMiniTurbo(1);
            }
            if (corredor.esJugador && window.CK.HUD && window.CK.HUD.mostrarAvisoMiniTurbo) {
              window.CK.HUD.mostrarAvisoMiniTurbo(1);
            }
            if (window.CK.Items) {
              window.CK.Items.emitirChispas(corredor.posicion, 6, 0x38bdf8);
            }
          }
          if (tierFinal >= 1 && corredor.esJugador) {
            if (window.CK.Game && window.CK.Game.sacudirCamara) {
              window.CK.Game.sacudirCamara(0.14 + tierFinal * 0.05, 0.14);
            }
            if (Player.vibrar) Player.vibrar(tierFinal >= 3 ? [24, 16, 32] : 22);
            if (tierFinal >= 2 && window.CK.Items && window.CK.Items.lanzarOndaImpacto) {
              window.CK.Items.lanzarOndaImpacto(corredor.posicion, tierFinal >= 3 ? 0xc084fc : 0xfacc15, tierFinal >= 3 ? 6.4 : 4.8, 0.25);
            }
          }
          corredor.derrapando = false;
          corredor.tiempoCargaDerrape = 0;
          corredor.tierDerrapeActual = 0;
        }
      }
    } else if (corredor.pilotoAutoTimer <= 0) {
      corredor.velLateral *= 0.8;
      if (corredor.derrapando) {
        corredor.derrapando = false;
        corredor.tiempoCargaDerrape = 0;
        corredor.tierDerrapeActual = 0;
      }
    }

    if (corredor.trucoSpinTimer > 0) {
      corredor.trucoSpinTimer = Math.max(0, corredor.trucoSpinTimer - delta);
      if (corredor.trucoSpinTimer <= 0) {
        // Cierre exacto en 0 rad para evitar desbobinado inverso de 2π y sacudida brusca de cámara
        corredor.modelo.inclinacionGroup.rotation.z = 0;
      } else {
        var progSpin = 1.0 - (corredor.trucoSpinTimer / 0.48);
        var easeSpin = progSpin * progSpin * (3.0 - 2.0 * progSpin);
        corredor.modelo.inclinacionGroup.rotation.z = easeSpin * Math.PI * 2;
      }
    } else {
      var curRollZ = normalizarAngulo(corredor.modelo.inclinacionGroup.rotation.z);
      var rollObjetivo = -dirGiro * Math.min(0.28, (absVel / 45) * 0.28);
      corredor.modelo.inclinacionGroup.rotation.z = curRollZ + (rollObjetivo - curRollZ) * Math.min(1, delta * 10);
    }

    // Ángulo visual de cola suelta al derrapar (Drift Slip Angle estilo Mario Kart) y postura aerodinámica en recta
    if (corredor.aturdidoTimer <= 0) {
      var slipObj = (corredor.derrapando && corredor.vueloJetTimer <= 0) ? (dirGiro * 0.25) : 0;
      corredor.driftVisualYaw = (corredor.driftVisualYaw || 0) + (slipObj - (corredor.driftVisualYaw || 0)) * Math.min(1, delta * 9);
      corredor.modelo.inclinacionGroup.rotation.y = corredor.driftVisualYaw;
      if (corredor.vueloJetTimer <= 0) {
        var pitchAero = (corredor.rectaOverdrive || 0) * 0.042 + (enCualquierBoost ? 0.032 : 0);
        corredor.modelo.inclinacionGroup.rotation.x += (pitchAero - corredor.modelo.inclinacionGroup.rotation.x) * Math.min(1, delta * 7);
      }
    }

    // Animar giro visual del volante, cabeza viva del conductor (mira a la curva o atrás en retrovisor), postura de boost y ondeo del manto
    if (corredor.modelo.volanteAro) {
      corredor.modelo.volanteAro.rotation.z = dirGiro * 0.55;
    }
    if (corredor.modelo.cabezaGroup) {
      var targetHeadYaw = (corredor.esJugador && input.mirarAtras)
        ? ((dirGiro >= 0) ? 1.32 : -1.32)
        : (dirGiro * 0.36);
      var targetHeadRoll = -dirGiro * 0.14;
      corredor.modelo.cabezaGroup.rotation.y += (targetHeadYaw - corredor.modelo.cabezaGroup.rotation.y) * Math.min(1, delta * 9.5);
      corredor.modelo.cabezaGroup.rotation.z += (targetHeadRoll - corredor.modelo.cabezaGroup.rotation.z) * Math.min(1, delta * 8.0);
    }
    if (corredor.modelo.conductorGroup) {
      var leanTarget = enCualquierBoost ? 0.16 : ((corredor.rectaOverdrive || 0) * 0.11);
      corredor.modelo.conductorGroup.rotation.x += (leanTarget - corredor.modelo.conductorGroup.rotation.x) * Math.min(1, delta * 7.5);
    }
    if (corredor.modelo.capaMesh) {
      var velOnd = Math.min(1.65, absVel / 30) + (corredor.rectaOverdrive || 0) * 0.25;
      corredor.modelo.capaMesh.rotation.x = 0.28 + velOnd * 0.36 + Math.sin(corredor.animTimer * (16 + velOnd * 4)) * 0.085 * velOnd;
    }

    // Compresión elástica de suspensión al aterrizar tras salto o vuelo jet
    if (corredor.squashTimer > 0) {
      corredor.squashTimer = Math.max(0, corredor.squashTimer - delta);
      var sq = Math.sin((corredor.squashTimer / 0.24) * Math.PI);
      corredor.modelo.inclinacionGroup.scale.set(1 + sq * 0.085, 1 - sq * 0.135, 1 + sq * 0.06);
    } else if (corredor.modelo.inclinacionGroup.scale.y !== 1) {
      corredor.modelo.inclinacionGroup.scale.set(1, 1, 1);
    }

    // Salpicadura / polvo de terreno diferenciado al pisar el arcén según el bioma de cada pista
    if (corredor.enArcen && corredor.vueloJetTimer <= 0 && absVel > 12 && window.CK.Items) {
      corredor.arcenSparkTimer = (corredor.arcenSparkTimer || 0) - delta;
      if (corredor.arcenSparkTimer <= 0) {
        corredor.arcenSparkTimer = corredor.esJugador ? 0.095 : 0.24;
        var temaArc = (track && track.pistaCfg && track.pistaCfg.tema) || 'CIUDAD';
        var colTerreno = 0x4ade80;
        if (temaArc === 'BOSQUE_RIO' || temaArc === 'CASCADA_SUSI') colTerreno = 0x38bdf8;
        else if (temaArc === 'MONTE_SION' || temaArc === 'CRISTALES_ALBA') colTerreno = 0xf472b6;
        else if (temaArc === 'PLANETA_SUSI' || temaArc === 'CIELOS_COMBATE') colTerreno = 0x93c5fd;
        var sYA = Math.sin(corredor.rotacion);
        var cYA = Math.cos(corredor.rotacion);
        _scratchRuedaI.set(corredor.posicion.x - sYA * 1.45 - cYA * 1.15, corredor.posicion.y + 0.18, corredor.posicion.z - cYA * 1.45 + sYA * 1.15);
        _scratchRuedaD.set(corredor.posicion.x - sYA * 1.45 + cYA * 1.15, corredor.posicion.y + 0.18, corredor.posicion.z - cYA * 1.45 - sYA * 1.15);
        window.CK.Items.emitirChispas(_scratchRuedaI, 1, colTerreno);
        if (corredor.esJugador) {
          window.CK.Items.emitirChispas(_scratchRuedaD, 1, colTerreno);
        }
      }
    }

    var avance = corredor.velocidad * delta;
    var sinYaw = Math.sin(corredor.rotacion);
    var cosYaw = Math.cos(corredor.rotacion);

    corredor.posicion.x += sinYaw * avance + cosYaw * corredor.velLateral * delta;
    corredor.posicion.z += cosYaw * avance - sinYaw * corredor.velLateral * delta;

    for (var r = 0; r < corredor.modelo.ruedas.length; r++) {
      corredor.modelo.ruedas[r].children[0].rotation.x += avance * 0.9;
      corredor.modelo.ruedas[r].children[1].rotation.x += avance * 0.9;
      if (r < 2) {
        corredor.modelo.ruedas[r].rotation.y = dirGiro * 0.36;
      }
    }

    var prog = track.getProgreso(corredor.posicion, corredor.infoProgreso, corredor.progresoT);
    var elevacionAlas = (corredor.alasTimer > 0 && corredor.vueloJetTimer <= 0) ? 0.95 : 0;
    var elevacionHop = 0;
    if (corredor.hopTimer > 0) {
      corredor.hopTimer -= delta;
      var hopNorm = Math.max(0, corredor.hopTimer / 0.16);
      elevacionHop = Math.sin(hopNorm * Math.PI) * 0.42;
      if (corredor.hopTimer <= 0) {
        corredor.squashTimer = 0.14;
      }
    }
    var elevTotal = elevacionAlas + corredor.alturaVueloActual + elevacionHop;
    corredor.posicion.y = prog.altura + elevTotal;
    if (corredor.modelo && corredor.modelo.sombraContacto) {
      var som = corredor.modelo.sombraContacto;
      var sBaseX = corredor.modelo.sombraBaseX || 0.94;
      var sBaseZ = corredor.modelo.sombraBaseZ || 1.32;
      var inclZ = (corredor.modelo.inclinacionGroup && corredor.modelo.inclinacionGroup.rotation && !(corredor.trucoSpinTimer > 0))
        ? Math.max(-0.35, Math.min(0.35, normalizarAngulo(corredor.modelo.inclinacionGroup.rotation.z)))
        : 0;
      som.position.set(-inclZ * 0.42, Math.max(0.08 - elevTotal, -14), -0.05);
      var factorSom = 1 / (1 + Math.max(0, elevTotal) * 0.14);
      som.scale.set(sBaseX * factorSom, 1, sBaseZ * factorSom);
      som.visible = (elevTotal < 16);
    }
    corredor.distanciaLateral = prog.lateral;
    corredor.biomaActual = prog.bioma || 'METROPOLI_ORO';

    var anchoCalzadaMitad = ((track && track.obtenerAnchoCalzada) ? track.obtenerAnchoCalzada() : window.CK.CONFIG.PISTA.ANCHO) * 0.5;
    var anchoArcenDinamico = prog.anchoArcen || (window.CK.CONFIG.PISTA.ANCHO_ARCEN || 8.5);
    var limiteExteriorJardin = anchoCalzadaMitad + anchoArcenDinamico - 1.2;

    corredor.enArcen = Math.abs(prog.lateral) > (anchoCalzadaMitad + 1.4);

    // Detección de Contravía (Sentido Contrario):
    // Compara el vector frontal del kart con la dirección hacia adelante de la pista (prog.tangente)
    if (prog.tangente && corredor.pilotoAutoTimer <= 0) {
      var fwdX = Math.sin(corredor.rotacion);
      var fwdZ = Math.cos(corredor.rotacion);
      var dotAlineacion = (fwdX * prog.tangente.x + fwdZ * prog.tangente.z);
      if (dotAlineacion < -0.22) {
        corredor.contraViaTimer = (corredor.contraViaTimer || 0) + delta;
      } else {
        corredor.contraViaTimer = Math.max(0, (corredor.contraViaTimer || 0) - delta * 3.8);
      }
      corredor.enContraVia = (corredor.contraViaTimer > 0.32);
    } else {
      corredor.enContraVia = false;
      corredor.contraViaTimer = 0;
    }

    // 1. Detectar paso por Plataformas Aceleradoras (Boost Pads)
    if (corredor.vueloJetTimer <= 0 && corredor.boostPadCooldown <= 0 && track.boostPads) {
      for (var bp = 0; bp < track.boostPads.length; bp++) {
        var pad = track.boostPads[bp];
        var bdx = corredor.posicion.x - pad.posicion.x;
        var bdz = corredor.posicion.z - pad.posicion.z;
        if (bdx * bdx + bdz * bdz <= pad.radioSq) {
          corredor.activarTurbo(pad.impulsoSeg);
          var multVelPad = pad.esAtajo ? 1.56 : 1.45;
          corredor.velocidad = Math.max(corredor.velocidad, cfgFis.VELOCIDAD_MAX * multVelPad);
          corredor.boostPadCooldown = pad.esAtajo ? 1.15 : 0.65;
          if (pad.esAtajo) {
            corredor.monedasCarrera = (corredor.monedasCarrera || 0) + 5;
            corredor.atajosUsadosCarrera = (corredor.atajosUsadosCarrera || 0) + 1;
            if (corredor.esJugador) {
              if (window.CK.Audio) {
                if (window.CK.Audio.sfxAnilloAereo) window.CK.Audio.sfxAnilloAereo(2);
                else window.CK.Audio.sfxTurbo();
              }
              if (window.CK.Player && window.CK.Player.vibrar) window.CK.Player.vibrar([18, 12, 24]);
              if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
                window.CK.HUD.mostrarFeedbackRapido('⚡ ¡ATAJO: ' + (pad.nombreAtajo || 'Senda Secreta') + '! +5 🪙', 'estilo-turbo');
              }
            }
            if (window.CK.Items) window.CK.Items.emitirChispas(corredor.posicion, 16, 0x34d399);
          } else {
            if (corredor.esJugador && window.CK.Audio) window.CK.Audio.sfxTurbo();
            if (window.CK.Items) window.CK.Items.emitirChispas(corredor.posicion, 8);
          }
          break;
        }
      }
    }

    // 2. Detectar despegue en cualquiera de las Grandes Rampas de Vuelo Jet
    var rampasLista = (track.rampasVuelo && track.rampasVuelo.length) ? track.rampasVuelo : (track.rampaVuelo ? [track.rampaVuelo] : []);
    if (corredor.vueloJetTimer <= 0 && rampasLista.length) {
      for (var rv = 0; rv < rampasLista.length; rv++) {
        var rampa = rampasLista[rv];
        var rdx = corredor.posicion.x - rampa.posicion.x;
        var rdz = corredor.posicion.z - rampa.posicion.z;
        if (rdx * rdx + rdz * rdz <= rampa.radioSq) {
          corredor.activarVueloJet(rampa.duracionVuelo || 4.6, rampa.alturaMax || 19.5);
          if (corredor.esJugador) {
            if (window.CK.Audio) {
              if (window.CK.Audio.sfxSaltoRampa) window.CK.Audio.sfxSaltoRampa();
              window.CK.Audio.sfxAlasAguila();
            }
            if (window.CK.Game && window.CK.Game.sacudirCamara) {
              window.CK.Game.sacudirCamara(0.24, 0.18);
            }
            if (Player.vibrar) Player.vibrar(20);
          }
          if (window.CK.Items) {
            window.CK.Items.emitirChispas(corredor.posicion, 14, 0x38bdf8);
            if (window.CK.Items.lanzarOndaImpacto) {
              window.CK.Items.lanzarOndaImpacto(corredor.posicion, 0x38bdf8, 6.2, 0.28);
            }
          }
          break;
        }
      }
    }

    // 3. Si va volando como Jet y atraviesa un Anillo Gigante en el aire, recibe impulso + combo aéreo + monedas
    if (corredor.vueloJetTimer > 0 && track.anillosAereos && corredor.boostPadCooldown <= 0) {
      for (var an = 0; an < track.anillosAereos.length; an++) {
        var anillo = track.anillosAereos[an];
        var adx = corredor.posicion.x - anillo.posicion.x;
        var adz = corredor.posicion.z - anillo.posicion.z;
        if (adx * adx + adz * adz <= anillo.radioSq) {
          corredor.activarTurbo(2.0);
          corredor.boostPadCooldown = 0.6;
          corredor.anilloCombo = (corredor.anilloCombo || 0) + 1;
          corredor.anillosCarrera = (corredor.anillosCarrera || 0) + 1;
          var bonoAnillo = 2;
          corredor.monedasCarrera = (corredor.monedasCarrera || 0) + bonoAnillo;
          if (corredor.esJugador) {
            if (window.CK.Audio) {
              if (window.CK.Audio.sfxAnilloAereo) window.CK.Audio.sfxAnilloAereo(corredor.anilloCombo);
              else window.CK.Audio.sfxMoneda();
            }
            if (Player.vibrar) Player.vibrar(16);
            if (window.CK.Items && window.CK.Items.lanzarOndaImpacto) {
              window.CK.Items.lanzarOndaImpacto(corredor.posicion, 0xfde047, 7.0, 0.28);
            }
            if (window.CK.Game && window.CK.Game.sacudirCamara) {
              window.CK.Game.sacudirCamara(0.18, 0.14);
            }
            if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
              var txtAnillo = (corredor.anilloCombo > 1)
                ? ('✈️ ¡ANILLO ×' + corredor.anilloCombo + '! +' + bonoAnillo + ' 🪙')
                : ('✈️ ¡ANILLO AÉREO! +' + bonoAnillo + ' 🪙');
              window.CK.HUD.mostrarFeedbackRapido(txtAnillo, 'estilo-anillo');
            }
          }
          if (window.CK.Items) window.CK.Items.emitirChispas(corredor.posicion, 10, 0x38bdf8);
          break;
        }
      }
    }

    // 4. Murete externo al final del campo/jardín
    if (Math.abs(prog.lateral) > limiteExteriorJardin) {
      var signoLado = prog.lateral > 0 ? 1 : -1;
      var exceso = Math.abs(prog.lateral) - limiteExteriorJardin;
      corredor.posicion.x -= prog.normalLateral.x * signoLado * (exceso + 0.3);
      corredor.posicion.z -= prog.normalLateral.z * signoLado * (exceso + 0.3);

      if (corredor.vallaCooldown <= 0 && corredor.pilotoAutoTimer <= 0) {
        var esPistaAmigable = !!(track && track.pistaCfg && track.pistaCfg.tema === 'SENDERO_ESTRELLA');
        if (!corredor.consumirEscudo() && corredor.carroFuegoTimer <= 0) {
          corredor.velocidad *= esPistaAmigable ? 0.88 : 0.72;
          corredor.chocoEnVuelta = true;
        }
        corredor.vallaCooldown = 0.45;
        if (corredor.esJugador) {
          if (window.CK.Audio) window.CK.Audio.sfxChoque();
          if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.24, 0.15);
        }
        if (window.CK.Items) window.CK.Items.emitirChispas(corredor.posicion, 4);
      }
    }

    // 5. Colisión contra obstáculos sólidos (si choca a alta velocidad sufre daño visual + auto-reparación celestial)
    if (corredor.vueloJetTimer <= 0 && corredor.alasTimer <= 0 && corredor.pilotoAutoTimer <= 0) {
      for (var o = 0; o < track.obstaculos.length; o++) {
        var obs = track.obstaculos[o];
        var diffTObs = Math.abs(corredor.progresoT - obs.t);
        if (diffTObs > 0.5) diffTObs = 1.0 - diffTObs;
        if (diffTObs > 0.035) continue; // Solo obstáculos físicamente en la sección actual de la pista

        var odx = corredor.posicion.x - obs.posicion.x;
        var odz = corredor.posicion.z - obs.posicion.z;
        var distSq = odx * odx + odz * odz;
        var minRad = 1.35;
        if (distSq < minRad * minRad && distSq > 0.0001) {
          var dist = Math.sqrt(distSq);
          var pen = minRad - dist;
          corredor.posicion.x += (odx / dist) * (pen + 0.15);
          corredor.posicion.z += (odz / dist) * (pen + 0.15);
          if (corredor.vallaCooldown <= 0) {
            var ibaMuyRapido = Math.abs(corredor.velocidad) > 28;
            if (!corredor.consumirEscudo() && corredor.carroFuegoTimer <= 0) {
              corredor.velocidad *= 0.82;
              corredor.chocoEnVuelta = true;
              if (ibaMuyRapido) {
                corredor.aplicarDanoYAutoReparacion();
              }
            }
            corredor.vallaCooldown = 0.40;
            if (corredor.esJugador) {
              if (window.CK.Audio) window.CK.Audio.sfxChoque();
              if (window.CK.Game && window.CK.Game.sacudirCamara) window.CK.Game.sacudirCamara(0.28, 0.18);
            }
          }
        }
      }
    }

    corredor.mesh.rotation.y = corredor.rotacion;
    actualizarCheckpointsYVuelta(corredor, prog.t);
  }

  var Player = {
    corredor: null,
    input: {
      acelerar: false,
      frenar: false,
      izq: false,
      der: false,
      item: false
    },
    _teclas: {},
    _botonesTouch: {},
    _listenersRegistrados: false,
    _boundKeyDown: null,
    _boundKeyUp: null,
    _boundBlur: null,
    _touchCleanups: [],
    _gpItemPrev: false,
    _gpPausaPrev: false,
    _gpConectado: false,
    onUsarItemCallback: null,

    crearCorredorBase: crearInstanciaCorredorBase,
    actualizarFisicaKart: actualizarFisicaKart,

    inicializar: function (scene, track, personajeCfg, conSombras, onUsarItem) {
      this.limpiar(scene);
      this.onUsarItemCallback = onUsarItem || null;

      this.corredor = crearInstanciaCorredorBase(personajeCfg, true, conSombras);

      var posInicial = new THREE.Vector3();
      track.obtenerPosicionEnPista(0.992, -3.2, posInicial);
      var tanInicial = track.getTangente(0.992);

      this.corredor.posicion.copy(posInicial);
      this.corredor.rotacion = Math.atan2(tanInicial.x, tanInicial.z);
      this.corredor.mesh.rotation.y = this.corredor.rotacion;
      this.corredor.progresoT = 0.992;
      this.corredor.vuelta = 0;
      this.corredor.checkpointsMask = 7;

      scene.add(this.corredor.mesh);
      this.registrarControles();
      this.sincronizarEstadoInput();
      return this.corredor;
    },

    estaPulsandoArranque: function () {
      var t = this._teclas || {};
      var b = this._botonesTouch || {};
      return !!(b.salidaTurbo || b.acelerar || t.ArrowUp || t.KeyW || t.Space);
    },

    limpiarMarcasTactiles: function () {
      try {
        var marcados = document.querySelectorAll('[data-accion-activa]');
        for (var i = 0; i < marcados.length; i++) {
          marcados[i].removeAttribute('data-accion-activa');
          marcados[i].classList.remove('activo');
        }
      } catch (eMarcas) {}
      if (this._punterosPorBoton) {
        for (var k in this._punterosPorBoton) {
          if (Object.prototype.hasOwnProperty.call(this._punterosPorBoton, k)) {
            this._punterosPorBoton[k] = {};
          }
        }
      }
    },

    resetearInput: function () {
      this._teclas = {};
      this._botonesTouch = {};
      this.limpiarMarcasTactiles();
      this.input.acelerar = false;
      this.input.frenar = false;
      this.input.izq = false;
      this.input.der = false;
      this.input.item = false;
      this.input.mirarAtras = false;
    },

    sincronizarEstadoInput: function () {
      var t = this._teclas;
      var b = this._botonesTouch;
      var cn = window.CK.CopaNavidad;
      var autoAcelerar = (cn && cn.estaEnCarreraActiva && cn.estaEnCarreraActiva())
        ? !!(cn.esManejoSuaveActivo && cn.esManejoSuaveActivo())
        : !!(window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.autoAcelerar);
      var frenando = !!(t.ArrowDown || t.KeyS || b.frenar);

      this.input.frenar = frenando;
      this.input.acelerar = (!frenando && autoAcelerar) || !!(t.ArrowUp || t.KeyW || b.acelerar);
      this.input.izq = !!(t.ArrowLeft || t.KeyA || b.izq);
      this.input.der = !!(t.ArrowRight || t.KeyD || b.der);
      this.input.derrape = !!(t.ShiftLeft || t.ShiftRight || t.KeyE || b.derrape);
      this.input.mirarAtras = !!(t.KeyB || t.KeyC || b.mirarAtras);
      this.input.giroContinuo = 0;

      this.leerGamepad(autoAcelerar);
    },

    leerGamepad: function (autoAcelerar) {
      if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
      var pads = null;
      try { pads = navigator.getGamepads(); } catch (e) { return; }
      if (!pads) return;

      var gp = null;
      for (var i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) {
          gp = pads[i];
          break;
        }
      }
      if (!gp) {
        this._gpConectado = false;
        this._gpItemPrev = false;
        this._gpPausaPrev = false;
        return;
      }

      if (!this._gpConectado) {
        this._gpConectado = true;
        if (window.CK.HUD && window.CK.HUD.mostrarFeedbackRapido) {
          window.CK.HUD.mostrarFeedbackRapido('🎮 ¡Control conectado!', 'estilo-anillo');
        }
      }

      var btns = gp.buttons || [];
      var axes = gp.axes || [];
      var pulsado = function (idx) {
        return !!(btns[idx] && (btns[idx].pressed || btns[idx].value > 0.35));
      };

      // Stick izquierdo analógico con zona muerta (0.14); eje negativo = izquierda (+dirGiro)
      var axX = axes[0] || 0;
      if (Math.abs(axX) > 0.14) {
        var normX = (Math.abs(axX) - 0.14) / 0.86;
        this.input.giroContinuo = -Math.sign(axX) * Math.min(1, normX);
      }
      if (pulsado(14)) this.input.izq = true;
      if (pulsado(15)) this.input.der = true;

      var gpFrenar = pulsado(1) || pulsado(6);
      var gpAcel = pulsado(0) || pulsado(7);
      if (gpFrenar) {
        this.input.frenar = true;
        this.input.acelerar = false;
      } else if (gpAcel || (autoAcelerar && !this.input.frenar)) {
        this.input.acelerar = true;
      }

      if (pulsado(4) || pulsado(5)) this.input.derrape = true;
      if (pulsado(8) || pulsado(10) || pulsado(11)) this.input.mirarAtras = true;

      var gpItem = pulsado(2) || pulsado(3);
      if (gpItem && !this._gpItemPrev) {
        if (this.onUsarItemCallback) this.onUsarItemCallback();
      }
      this._gpItemPrev = gpItem;

      var gpPausa = pulsado(9);
      if (gpPausa && !this._gpPausaPrev && window.CK.Game) {
        if (window.CK.Game.estado === 'CARRERA' && window.CK.Game.pausarPartida) {
          window.CK.Game.pausarPartida();
        } else if (window.CK.Game.estado === 'PAUSA' && window.CK.Game.reanudarPartida) {
          window.CK.Game.reanudarPartida();
        }
      }
      this._gpPausaPrev = gpPausa;
    },

    vibrar: function (patron) {
      try {
        if (window.CK.Audio && window.CK.Audio.isMuted && window.CK.Audio.isMuted()) return;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(patron);
        }
        if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
          var pads = navigator.getGamepads();
          var durMs = Array.isArray(patron) ? (patron[0] || 30) : Math.max(20, Math.min(180, Number(patron) || 30));
          for (var g = 0; g < pads.length; g++) {
            var p = pads[g];
            if (p && p.connected && p.vibrationActuator && typeof p.vibrationActuator.playEffect === 'function') {
              p.vibrationActuator.playEffect('dual-rumble', {
                startDelay: 0,
                duration: durMs * 2,
                weakMagnitude: 0.45,
                strongMagnitude: Math.min(0.85, durMs / 50)
              });
              break;
            }
          }
        }
      } catch (e) {}
    },

    registrarControles: function () {
      this.removerControles();
      var self = this;

      this._boundKeyDown = function (e) {
        var code = e.code;
        if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' ||
            code === 'ArrowRight' || code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
          e.preventDefault();
        }
        self._teclas[code] = true;
        self.sincronizarEstadoInput();

        if ((code === 'ArrowUp' || code === 'KeyW') && !e.repeat && window.CK.Game && window.CK.Game.intentarCargaSalidaTurbo) {
          window.CK.Game.intentarCargaSalidaTurbo();
        }
        if ((code === 'Space' || code === 'KeyF' || code === 'Enter') && !e.repeat) {
          if (window.CK.Game && window.CK.Game.intentarCargaSalidaTurbo && window.CK.Game.intentarCargaSalidaTurbo()) {
            return;
          }
          if (self.onUsarItemCallback) {
            self.onUsarItemCallback();
          }
        }
      };

      this._boundKeyUp = function (e) {
        self._teclas[e.code] = false;
        self.sincronizarEstadoInput();
      };

      this._boundBlur = function () {
        self._teclas = {};
        self._botonesTouch = {};
        self.limpiarMarcasTactiles();
        self.sincronizarEstadoInput();
      };

      window.addEventListener('keydown', this._boundKeyDown, { passive: false });
      window.addEventListener('keyup', this._boundKeyUp);
      window.addEventListener('blur', this._boundBlur);

      // Botones táctiles y barras laterales de gran altura + derrape + retrovisor + zona central de Poder
      var mapaBotones = [
        { id: 'btn-touch-izq', accion: 'izq' },
        { id: 'btn-touch-der', accion: 'der' },
        { id: 'zona-lateral-izq', accion: 'izq' },
        { id: 'zona-lateral-der', accion: 'der' },
        { id: 'zona-centro-poder', accion: 'item' },
        { id: 'hud-item-slot', accion: 'item' },
        { id: 'btn-poder-lateral', accion: 'item' },
        { id: 'btn-salida-turbo', accion: 'salidaTurbo' },
        { id: 'btn-touch-acelerar', accion: 'acelerar' },
        { id: 'btn-touch-frenar', accion: 'frenar' },
        { id: 'btn-touch-derrape', accion: 'derrape' },
        { id: 'btn-touch-atras', accion: 'mirarAtras' },
        { id: 'btn-touch-item', accion: 'item' }
      ];

      for (var i = 0; i < mapaBotones.length; i++) {
        (function (cfgBtn) {
          var el = document.getElementById(cfgBtn.id);
          if (!el) return;
          if (!self._punterosPorBoton) self._punterosPorBoton = {};
          self._punterosPorBoton[cfgBtn.id] = {};
          var obtenerPunteros = function () {
            if (!self._punterosPorBoton[cfgBtn.id]) self._punterosPorBoton[cfgBtn.id] = {};
            return self._punterosPorBoton[cfgBtn.id];
          };

          var actualizarEstadoAccion = function () {
            var activos = document.querySelectorAll('[data-accion-activa="' + cfgBtn.accion + '"]');
            self._botonesTouch[cfgBtn.accion] = (activos && activos.length > 0);
            self.sincronizarEstadoInput();
          };

          var onContextMenu = function (ev) {
            ev.preventDefault();
          };

          var onDown = function (ev) {
            ev.preventDefault();
            if (el.setPointerCapture && ev.pointerId !== undefined) {
              try { el.setPointerCapture(ev.pointerId); } catch (eCap) {}
            }
            if (cfgBtn.accion === 'salidaTurbo') {
              self._botonesTouch.salidaTurbo = true;
              el.setAttribute('data-accion-activa', 'salidaTurbo');
              if (window.CK.Game && window.CK.Game.intentarCargaSalidaTurbo) {
                window.CK.Game.intentarCargaSalidaTurbo();
              }
              self.vibrar(18);
              el.classList.add('activo');
              return;
            }
            if (cfgBtn.accion === 'item') {
              if (self.onUsarItemCallback) self.onUsarItemCallback();
              self.vibrar(16);
              el.classList.add('activo');
              return;
            }
            if (ev.pointerId !== undefined) {
              obtenerPunteros()[ev.pointerId] = true;
            }
            el.setAttribute('data-accion-activa', cfgBtn.accion);
            self._botonesTouch[cfgBtn.accion] = true;
            if (cfgBtn.accion === 'acelerar' && window.CK.Game && window.CK.Game.intentarCargaSalidaTurbo) {
              window.CK.Game.intentarCargaSalidaTurbo();
            }
            if (cfgBtn.accion === 'derrape') self.vibrar(10);
            el.classList.add('activo');
            self.sincronizarEstadoInput();
          };

          var onUp = function (ev) {
            if (ev && ev.preventDefault) ev.preventDefault();
            var punterosBoton = obtenerPunteros();
            if (ev && ev.pointerId !== undefined) {
              delete punterosBoton[ev.pointerId];
              if (el.releasePointerCapture) {
                try { el.releasePointerCapture(ev.pointerId); } catch (eRel) {}
              }
            } else {
              self._punterosPorBoton[cfgBtn.id] = {};
              punterosBoton = self._punterosPorBoton[cfgBtn.id];
            }
            if (Object.keys(punterosBoton).length === 0) {
              el.removeAttribute('data-accion-activa');
              el.classList.remove('activo');
              if (cfgBtn.accion === 'salidaTurbo') {
                self._botonesTouch.salidaTurbo = false;
              } else if (cfgBtn.accion !== 'item') {
                actualizarEstadoAccion();
              }
            }
          };

          // Red de seguridad: si el navegador no soporta captura de puntero y el dedo se suelta fuera del botón
          var onUpGlobal = function (ev) {
            if (ev && ev.pointerId !== undefined && obtenerPunteros()[ev.pointerId]) {
              onUp(ev);
            }
          };

          el.addEventListener('contextmenu', onContextMenu);
          el.addEventListener('pointerdown', onDown);
          el.addEventListener('pointerup', onUp);
          el.addEventListener('pointercancel', onUp);
          el.addEventListener('lostpointercapture', onUp);
          window.addEventListener('pointerup', onUpGlobal);
          window.addEventListener('pointercancel', onUpGlobal);

          self._touchCleanups.push(function () {
            el.removeEventListener('contextmenu', onContextMenu);
            el.removeEventListener('pointerdown', onDown);
            el.removeEventListener('pointerup', onUp);
            el.removeEventListener('pointercancel', onUp);
            el.removeEventListener('lostpointercapture', onUp);
            window.removeEventListener('pointerup', onUpGlobal);
            window.removeEventListener('pointercancel', onUpGlobal);
            el.removeAttribute('data-accion-activa');
            el.classList.remove('activo');
          });
        })(mapaBotones[i]);
      }

      this._listenersRegistrados = true;
    },

    removerControles: function () {
      if (this._boundKeyDown) {
        window.removeEventListener('keydown', this._boundKeyDown);
        this._boundKeyDown = null;
      }
      if (this._boundKeyUp) {
        window.removeEventListener('keyup', this._boundKeyUp);
        this._boundKeyUp = null;
      }
      if (this._boundBlur) {
        window.removeEventListener('blur', this._boundBlur);
        this._boundBlur = null;
      }
      for (var i = 0; i < this._touchCleanups.length; i++) {
        this._touchCleanups[i]();
      }
      this._touchCleanups = [];
      this.resetearInput();
      this._listenersRegistrados = false;
    },

    actualizar: function (delta, track) {
      if (!this.corredor) return;
      this.sincronizarEstadoInput();
      actualizarFisicaKart(this.corredor, this.input, delta, track);
    },

    crearModeloPreview: function (personajeCfg) {
      return crearModeloKart(personajeCfg, false);
    },

    limpiar: function (scene) {
      this.removerControles();
      if (this.corredor) {
        this.corredor.destruir(scene);
        this.corredor = null;
      }
    }
  };

  window.CK.Player = Player;
})();
