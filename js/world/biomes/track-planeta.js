/**
 * @fileoverview BLESS KART — Bioma 6: Islas del Planeta Azul (Pista de Susi)
 * @module CK.TrackBiomes.ISLAS_PLANETA_SUSI
 *
 * Módulo de bioma desacoplado de js/world/track.js (100% file:// compatible, sin ES Modules).
 * Todos los recursos de compartidos tienen userData = { shared: true }.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};
  window.CK.TrackBiomes = window.CK.TrackBiomes || {};

  window.CK.TrackBiomes.ISLAS_PLANETA_SUSI = {
    decorarSegmento: function (ctx) {
      var track = ctx.track;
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
      var _tmpVecD = ctx._tmpVecD;
            // Pista 6 (Islas del Planeta Azul · Pintura de Susi):
            // 1) Esferas naranja-coral bordeando ambos lados de la pista + pilares rojo y blanco visibles al filo del viaducto + nubes azules abajo
            var distOrbe = anchoMitad + 1.25;
            var distPilar = anchoTotalMitad - 0.35;
            var matPilarViad = (((chunkIndex * 4 + s) % 2) === 0) ? compartidos.pilarRojoMat : compartidos.pilarBlancoMat;
            for (var ladoPS = -1; ladoPS <= 1; ladoPS += 2) {
              var pyPS = (ladoPS < 0 ? ly : ry);
              var ox = _tmpVecA.x + _tmpVecC.x * distOrbe * ladoPS;
              var oz = _tmpVecA.z + _tmpVecC.z * distOrbe * ladoPS;

              var orbeNar = new THREE.Mesh(compartidos.esferaNaranjaGeo, compartidos.esferaNaranjaMat);
              orbeNar.position.set(ox, pyPS + 1.25, oz);
              grupo.add(orbeNar);
              if (s === 2 || s === 6) {
                grupo.userData.animables.push({ tipo: 'orbeSusi', mesh: orbeNar, baseY: pyPS + 1.25, fase: chunkIndex * 0.7 + s + ladoPS });
              }

              var pxV = _tmpVecA.x + _tmpVecC.x * distPilar * ladoPS;
              var pzV = _tmpVecA.z + _tmpVecC.z * distPilar * ladoPS;
              var pilViad = new THREE.Mesh(compartidos.pilarViaductoGeo, matPilarViad);
              pilViad.position.set(pxV, pyPS - 13.0, pzV);
              grupo.add(pilViad);

              // Nubes azules esponjosas 3D abrazando la base de los pilares rojo y blanco
              if (s === 2) {
                var nubeBase = new THREE.Mesh(compartidos.nubeBaseViaductoGeo, compartidos.nubeBaseViaductoMat);
                nubeBase.scale.set(1.55, 0.72, 1.35);
                nubeBase.position.set(pxV, pyPS - 13.5, pzV);
                grupo.add(nubeBase);
              }
            }

            // 1b) Señales viales de curva tipo Chevron (amarillo y negro) en el borde exterior de curvas cerradas
            if (s === 2 || s === 6) {
              var tChNext = (t + 0.02) % 1;
              track.getTangente(tChNext, _tmpVecD);
              var yawCh0 = Math.atan2(_tmpVecB.x, _tmpVecB.z);
              var yawCh1 = Math.atan2(_tmpVecD.x, _tmpVecD.z);
              var dCh = yawCh1 - yawCh0;
              while (dCh > Math.PI) dCh -= Math.PI * 2;
              while (dCh < -Math.PI) dCh += Math.PI * 2;
              if (Math.abs(dCh) > 0.13) {
                // Curva a la izquierda (dCh > 0) -> exterior a la derecha (+1); curva derecha -> exterior a la izquierda (-1)
                var ladoExtCh = (dCh > 0) ? 1 : -1;
                var pyCh = (ladoExtCh < 0 ? ly : ry);
                var distCh = anchoMitad + 2.35;
                var chGrp = new THREE.Group();
                chGrp.position.set(
                  _tmpVecA.x + _tmpVecC.x * distCh * ladoExtCh,
                  pyCh,
                  _tmpVecA.z + _tmpVecC.z * distCh * ladoExtCh
                );
                // Orientar la placa de frente a los autos que se aproximan
                chGrp.rotation.y = yawCh0 + Math.PI + (ladoExtCh * 0.28);
                var posteCh = new THREE.Mesh(compartidos.chevronPosteGeo, compartidos.chevronPosteMat);
                posteCh.position.y = 1.3;
                chGrp.add(posteCh);
                var placaCh = new THREE.Mesh(compartidos.chevronPlacaGeo, compartidos.chevronMat);
                placaCh.position.y = 2.85;
                if (dCh > 0) placaCh.scale.x = -1; // Apuntar flecha hacia el interior de la curva
                chGrp.add(placaCh);
                grupo.add(chGrp);
              }
            }

            // 2) Dos variantes de Islas Flotantes fieles a la pintura (Palmera Grande de 6 frondas + Isla Gemela con Cascada Central)
            if (s === 2 || s === 6) {
              var ladoIsla = (s === 2) ? 1 : -1;
              var esIslaGemela = ((chunkIndex + s) % 2 === 1);
              var distIsla = anchoTotalMitad + 12.5 + ((chunkIndex + s) % 3) * 5.2;
              var pyIsla = (ladoIsla < 0 ? ly : ry) + 5.5 + ((chunkIndex + s) % 3) * 4.2;
              var islaGrp = new THREE.Group();
              islaGrp.position.set(
                _tmpVecA.x + _tmpVecC.x * distIsla * ladoIsla,
                pyIsla,
                _tmpVecA.z + _tmpVecC.z * distIsla * ladoIsla
              );
              islaGrp.rotation.y = Math.atan2(_tmpVecB.x, _tmpVecB.z);

              var baseIsla = new THREE.Mesh(compartidos.islaFlotanteGeo, compartidos.cliffMatSusi);
              baseIsla.position.y = -7.2;
              islaGrp.add(baseIsla);

              var cimaVerde = new THREE.Mesh(compartidos.islaCimaVerdeGeo, compartidos.hierbaSusiMat);
              cimaVerde.position.y = 0.9;
              islaGrp.add(cimaVerde);

              var palmaX = esIslaGemela ? (-ladoIsla * 2.2) : (1.1 * ladoIsla);
              var palmaBaseY = esIslaGemela ? 3.2 : 1.6;
              if (esIslaGemela) {
                // Dos lomas de pasto verde como la isla superior derecha de la pintura de Susi
                var lomaA = new THREE.Mesh(compartidos.islaLomaVerdeGeo, compartidos.hierbaSusiMat);
                lomaA.position.set(-2.5, 1.4, -1.2);
                lomaA.scale.set(0.95, 0.85, 0.95);
                islaGrp.add(lomaA);
                var lomaB = new THREE.Mesh(compartidos.islaLomaVerdeGeo, compartidos.hierbaSusiMat);
                lomaB.position.set(2.4, 1.4, 1.3);
                lomaB.scale.set(0.82, 0.72, 0.82);
                islaGrp.add(lomaB);
              }

              // Palmera tropical con tronco inclinado, 3 cocos pegados bajo la copa y 6 frondas arqueadas en 2 segmentos
              var troncoPalma = new THREE.Mesh(compartidos.palmaTroncoGeo, compartidos.troncoMat);
              troncoPalma.position.set(palmaX, palmaBaseY + 3.4, 0);
              troncoPalma.rotation.z = -0.15 * ladoIsla;
              islaGrp.add(troncoPalma);

              var copaY = palmaBaseY + 6.6;
              for (var cc = 0; cc < 3; cc++) {
                var angCc = (cc / 3) * Math.PI * 2;
                var coco = new THREE.Mesh(compartidos.cocoGeo, compartidos.cocoMat);
                coco.position.set(palmaX + Math.cos(angCc) * 0.62, copaY - 0.35, Math.sin(angCc) * 0.62);
                islaGrp.add(coco);
              }
              for (var hj = 0; hj < 6; hj++) {
                var angHj = (hj / 6) * Math.PI * 2;
                var fronda = new THREE.Group();
                fronda.position.set(palmaX, copaY + 0.15, 0);
                fronda.rotation.y = angHj;

                var hojaBase = new THREE.Mesh(compartidos.palmaHojaGeo, compartidos.copaVerdeMat);
                hojaBase.position.set(2.1, 0.15, 0);
                hojaBase.rotation.z = -0.22;
                fronda.add(hojaBase);

                var hojaPunta = new THREE.Mesh(compartidos.palmaHojaPuntaGeo, compartidos.copaVerdeMat);
                hojaPunta.position.set(4.8, -0.75, 0);
                hojaPunta.rotation.z = -0.68;
                fronda.add(hojaPunta);

                islaGrp.add(fronda);
              }

              // Cascada azul brillante cayendo desde la isla hacia las nubes + espuma blanca en la base
              var cascIsla = new THREE.Mesh(compartidos.cascadaIslaGeo, compartidos.waterfallMatSusi);
              cascIsla.position.set(ladoIsla * (esIslaGemela ? 3.8 : 4.8), -12.0, 0);
              cascIsla.rotation.y = Math.PI / 2;
              islaGrp.add(cascIsla);

              if (esIslaGemela) {
                var espumaIsla = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.perlaMat);
                espumaIsla.scale.set(1.2, 0.55, 1.35);
                espumaIsla.position.set(ladoIsla * 3.8, -24.0, 0);
                islaGrp.add(espumaIsla);
              }

              grupo.add(islaGrp);
              grupo.userData.animables.push({ tipo: 'isla', mesh: islaGrp, baseY: pyIsla, fase: chunkIndex * 0.9 + s });
            }

            // Gaviotas blancas planeando en círculos altos sobre Planeta Azul
            if (s === 2 && (chunkIndex % 3 === 0)) {
              var aveGrp = new THREE.Group();
              var ayP = Math.max(ly, ry) + 17.5;
              aveGrp.position.set(_tmpVecA.x, ayP, _tmpVecA.z);
              aveGrp.add(new THREE.Mesh(compartidos.aveCuerpoGeo, compartidos.fincaBlancoMat));
              var alaAvI = new THREE.Mesh(compartidos.aveAlaGeo, compartidos.fincaBlancoMat);
              alaAvI.position.set(-0.78, 0, 0);
              aveGrp.add(alaAvI);
              var alaAvD = new THREE.Mesh(compartidos.aveAlaGeo, compartidos.fincaBlancoMat);
              alaAvD.position.set(0.78, 0, 0);
              aveGrp.add(alaAvD);
              grupo.add(aveGrp);
              grupo.userData.animables.push({
                tipo: 'ave',
                mesh: aveGrp,
                alaIzq: alaAvI,
                alaDer: alaAvD,
                baseX: _tmpVecA.x,
                baseY: ayP,
                baseZ: _tmpVecA.z,
                radio: 15.5,
                fase: chunkIndex * 1.3
              });
            }
    },

    construirHito: function (ctx) {
      var track = ctx.track;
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
      var _tmpVecD = ctx._tmpVecD;
            // 3) Montaña marrón izquierda en 2 niveles escalonados con arco de túnel visible, cascada azul, espuma y esferas naranjas al pie
            if (chunkIndex % 2 === 0) {
              var distMont = anchoTotalMitad + 12.2;
              var montGrp = new THREE.Group();
              montGrp.position.set(
                _tmpVecA.x - _tmpVecC.x * distMont,
                ly - 2.0,
                _tmpVecA.z - _tmpVecC.z * distMont
              );
              montGrp.rotation.y = Math.atan2(_tmpVecB.x, _tmpVecB.z);

              var terrazaInf = new THREE.Mesh(compartidos.riscoGeo, compartidos.cliffMatSusi);
              terrazaInf.scale.set(1.35, 0.52, 1.35);
              terrazaInf.position.set(0, 5.7, 0);
              montGrp.add(terrazaInf);

              var hierbaInf = new THREE.Mesh(compartidos.hierbaCimaGeo, compartidos.hierbaSusiMat);
              hierbaInf.scale.set(1.38, 0.9, 1.38);
              hierbaInf.position.set(0, 11.6, 0);
              montGrp.add(hierbaInf);

              var colinaSup = new THREE.Mesh(compartidos.riscoGeo, compartidos.cliffMatSusi);
              colinaSup.scale.set(0.95, 0.56, 1.02);
              colinaSup.position.set(1.2, 17.5, 0);
              montGrp.add(colinaSup);

              var cimaMont = new THREE.Mesh(compartidos.hierbaCimaGeo, compartidos.hierbaSusiMat);
              cimaMont.scale.set(0.98, 0.92, 1.05);
              cimaMont.position.set(1.2, 23.8, 0);
              montGrp.add(cimaMont);

              var arcoRoca = new THREE.Mesh(compartidos.arcoTunelRocaGeo, compartidos.rocaBaseMatSusi);
              arcoRoca.position.set(-4.3, 12.4, 0);
              arcoRoca.rotation.y = Math.PI / 2;
              montGrp.add(arcoRoca);

              var arcoHueco = new THREE.Mesh(compartidos.arcoHuecoGeo, compartidos.arcoHuecoMat);
              arcoHueco.position.set(-4.15, 12.4, 0);
              arcoHueco.rotation.y = Math.PI / 2;
              montGrp.add(arcoHueco);

              var cascMont = new THREE.Mesh(compartidos.cascadaIslaGeo, compartidos.waterfallMatSusi);
              cascMont.scale.set(0.95, 0.52, 1.0);
              cascMont.position.set(-7.9, 5.4, 0);
              cascMont.rotation.y = Math.PI / 2;
              montGrp.add(cascMont);

              for (var em = -1; em <= 1; em++) {
                var espM = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.perlaMat);
                espM.scale.set(0.95, 0.45, 1.15);
                espM.position.set(-8.6, 1.2, em * 1.9);
                montGrp.add(espM);
                grupo.userData.animables.push({ tipo: 'perla', mesh: espM, baseY: 1.2, fase: chunkIndex + em * 0.8 });
              }

              for (var obM = -1; obM <= 1; obM += 2) {
                var orbePie = new THREE.Mesh(compartidos.esferaNaranjaGeo, compartidos.esferaNaranjaMat);
                orbePie.scale.set(1.65, 1.65, 1.65);
                orbePie.position.set(-8.2, 2.2, obM * 5.6);
                montGrp.add(orbePie);
              }

              grupo.add(montGrp);
            }

            // 4) Puente Elevado de Susi cruzando sobre la pista
            var idxPuenteB = Math.max(8, Math.floor(track.totalChunks * 0.60));
            if (chunkIndex === 3 || chunkIndex === idxPuenteB) {
              var puenteGrp = new THREE.Group();
              puenteGrp.position.set(_tmpVecA.x, _tmpVecA.y + 13.8, _tmpVecA.z);
              puenteGrp.rotation.y = Math.atan2(_tmpVecB.x, _tmpVecB.z);

              var tablero = new THREE.Mesh(compartidos.puenteSusiTableroGeo, compartidos.puenteSusiTableroMat);
              puenteGrp.add(tablero);

              for (var rxP = -14; rxP <= 14; rxP += 7) {
                var rayaP = new THREE.Mesh(compartidos.puenteSusiRayaGeo, compartidos.pilarBlancoMat);
                rayaP.position.set(rxP, 0.78, 0);
                puenteGrp.add(rayaP);
              }

              for (var zBar = -2.45; zBar <= 2.45; zBar += 4.9) {
                var barandal = new THREE.Mesh(compartidos.puenteSusiBarandalGeo, compartidos.pilarRojoMat);
                barandal.position.set(0, 1.55, zBar);
                puenteGrp.add(barandal);

                for (var xp = -15; xp <= 15; xp += 5) {
                  var poste = new THREE.Mesh(compartidos.puenteSusiPosteGeo, compartidos.pilarRojoMat);
                  poste.position.set(xp, 1.35, zBar);
                  puenteGrp.add(poste);

                  var bolitaP = new THREE.Mesh(compartidos.esferaNaranjaGeo, compartidos.esferaNaranjaMat);
                  bolitaP.scale.set(0.68, 0.68, 0.68);
                  bolitaP.position.set(xp, 2.65, zBar);
                  puenteGrp.add(bolitaP);
                }
              }

              for (var sideCol = -1; sideCol <= 1; sideCol += 2) {
                var colP = new THREE.Mesh(compartidos.pilarViaductoGeo, sideCol < 0 ? compartidos.pilarRojoMat : compartidos.pilarBlancoMat);
                colP.scale.set(1.35, 1.15, 1.35);
                colP.position.set(sideCol * 18.8, -14.5, 0);
                puenteGrp.add(colP);
              }

              grupo.add(puenteGrp);
            }
    }
  };
})();