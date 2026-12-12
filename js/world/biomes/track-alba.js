/**
 * @fileoverview BLESS KART — Bioma 7: Cristales del Alba (Trillion Moments · Susi)
 * @module CK.TrackBiomes.CRISTALES_ALBA
 *
 * Módulo de bioma desacoplado de js/world/track.js (100% file:// compatible, sin ES Modules).
 * Todos los recursos de compartidos tienen userData = { shared: true }.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};
  window.CK.TrackBiomes = window.CK.TrackBiomes || {};

  window.CK.TrackBiomes.CRISTALES_ALBA = {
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
            // Pista 7 (Cristales del Alba · Trillion Moments):
            // Cristales del Alba flotantes + pinos alpinos + luciérnagas luminosas
            var distCrisAlba = anchoMitad + 5.2;
            var crisAlbaI = new THREE.Mesh(compartidos.cristalGeo, compartidos.cristalMat);
            crisAlbaI.position.set(_tmpVecA.x - _tmpVecC.x * distCrisAlba, ly + 3.6, _tmpVecA.z - _tmpVecC.z * distCrisAlba);
            grupo.add(crisAlbaI);
            grupo.userData.animables.push({ tipo: 'cristal', mesh: crisAlbaI, baseY: ly + 3.6, fase: chunkIndex * 0.8 + s });

            var ladoPino = (s === 2) ? 1 : -1;
            var pyPino = (ladoPino < 0 ? ly : ry);
            var distPino = anchoTotalMitad + 5.5 + ((chunkIndex + s) % 3) * 3.0;
            var pinoA = new THREE.Mesh(compartidos.albaPinoGeo, compartidos.albaPinoMat);
            pinoA.position.set(_tmpVecA.x + _tmpVecC.x * distPino * ladoPino, pyPino + 5.0, _tmpVecA.z + _tmpVecC.z * distPino * ladoPino);
            grupo.add(pinoA);

            if (s === 2 || s === 6) {
              var ladoLuc = (s === 2) ? -1 : 1;
              var pyLuc = (ladoLuc < 0 ? ly : ry) + 3.4;
              var distLuc = anchoMitad + 4.2;
              var lx = _tmpVecA.x + _tmpVecC.x * distLuc * ladoLuc;
              var lz = _tmpVecA.z + _tmpVecC.z * distLuc * ladoLuc;
              var matLuc = ((chunkIndex + s) % 2 === 0) ? compartidos.luciernagaOroMat : compartidos.luciernagaVioletaMat;
              var lucMesh = new THREE.Mesh(compartidos.luciernagaGeo, matLuc);
              lucMesh.position.set(lx, pyLuc, lz);
              grupo.add(lucMesh);
              grupo.userData.animables.push({ tipo: 'luciernaga', mesh: lucMesh, baseX: lx, baseY: pyLuc, baseZ: lz, fase: chunkIndex * 1.4 + s });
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
      if (chunkIndex <= 0) return;
            // Los 6 Monumentos Icónicos de los dibujos a lápiz de Susi (Trillion Moments)
            var hitoTipo = chunkIndex % 6;
            var yawHito = Math.atan2(_tmpVecB.x, _tmpVecB.z);

            if (hitoTipo === 1) {
              // Dibujo #1: Puerta Dimensional del Alba abierta sobre la pista con nubes y brillo estelar
              var puertaGrp = new THREE.Group();
              puertaGrp.position.set(_tmpVecA.x, _tmpVecA.y, _tmpVecA.z);
              puertaGrp.rotation.y = yawHito;

              var pI = new THREE.Mesh(compartidos.albaMarcoPilarGeo, compartidos.albaMaderaMat);
              pI.position.set(-anchoMitad - 1.2, 7.5, 0);
              puertaGrp.add(pI);
              var pD = new THREE.Mesh(compartidos.albaMarcoPilarGeo, compartidos.albaMaderaMat);
              pD.position.set(anchoMitad + 1.2, 7.5, 0);
              puertaGrp.add(pD);
              var dintel = new THREE.Mesh(compartidos.albaMarcoDintelGeo, compartidos.albaMaderaMat);
              dintel.position.set(0, 15.2, 0);
              puertaGrp.add(dintel);

              var hoja = new THREE.Mesh(compartidos.albaHojaPuertaGeo, compartidos.albaPuertaMat);
              hoja.position.set(-anchoMitad - 3.6, 7.2, -3.0);
              hoja.rotation.y = 0.72;
              puertaGrp.add(hoja);

              var veloPortal = new THREE.Mesh(compartidos.albaPortalVeloGeo, compartidos.albaPortalLuzMat);
              veloPortal.position.set(0, 7.2, 0);
              puertaGrp.add(veloPortal);

              for (var nbP = -1; nbP <= 1; nbP += 2) {
                var nubeP = new THREE.Mesh(compartidos.nubeBordeGeo, compartidos.nubeBordeMat);
                nubeP.scale.set(1.35, 1.05, 1.15);
                nubeP.position.set(nbP * (anchoMitad + 9.2), 2.0, 0.8);
                puertaGrp.add(nubeP);
              }
              grupo.add(puertaGrp);
            } else if (hitoTipo === 2) {
              // Dibujo #2: La Cruz de Madera en el valle flanqueada por Picos Alpinos Gemelos
              var cruzGrp = new THREE.Group();
              var distCruz = anchoTotalMitad + 9.5;
              cruzGrp.position.set(_tmpVecA.x - _tmpVecC.x * distCruz, ly - 0.5, _tmpVecA.z - _tmpVecC.z * distCruz);
              cruzGrp.rotation.y = yawHito - Math.PI / 2;

              var cVert = new THREE.Mesh(compartidos.albaCruzVertGeo, compartidos.albaMaderaMat);
              cVert.position.y = 5.8;
              cruzGrp.add(cVert);
              var cHor = new THREE.Mesh(compartidos.albaCruzHorizGeo, compartidos.albaMaderaMat);
              cHor.position.y = 8.4;
              cruzGrp.add(cHor);
              var haloCruz = new THREE.Mesh(compartidos.perlaOrbeGeo, compartidos.albaVentanaLuzMat);
              haloCruz.scale.set(1.2, 1.2, 0.35);
              haloCruz.position.set(0, 8.4, -0.7);
              cruzGrp.add(haloCruz);

              var pico1 = new THREE.Mesh(compartidos.albaMontanaGeo, compartidos.albaMontanaMat);
              pico1.position.set(-18, 21, -26);
              cruzGrp.add(pico1);
              var pico2 = new THREE.Mesh(compartidos.albaMontanaGeo, compartidos.albaMontanaMat);
              pico2.scale.set(0.85, 0.92, 0.85);
              pico2.position.set(16, 19, -24);
              cruzGrp.add(pico2);

              grupo.add(cruzGrp);
            } else if (hitoTipo === 3) {
              // Dibujo #3: La Casa del Árbol Antiguo con puerta redonda con ventana en cruz
              var casaArbGrp = new THREE.Group();
              var distCasa = anchoTotalMitad + 10.5;
              casaArbGrp.position.set(_tmpVecA.x + _tmpVecC.x * distCasa, ry - 0.5, _tmpVecA.z + _tmpVecC.z * distCasa);
              casaArbGrp.rotation.y = yawHito + Math.PI / 2;

              var troncoC = new THREE.Mesh(compartidos.albaTroncoCasaGeo, compartidos.albaMaderaMat);
              troncoC.position.y = 6.2;
              casaArbGrp.add(troncoC);
              for (var rC = -1; rC <= 1; rC += 2) {
                var ramaC = new THREE.Mesh(compartidos.albaRamaCasaGeo, compartidos.albaMaderaMat);
                ramaC.position.set(rC * 3.8, 12.8, 0);
                ramaC.rotation.z = -rC * 0.45;
                casaArbGrp.add(ramaC);
              }
              var techoC = new THREE.Mesh(compartidos.albaTechoCasaGeo, compartidos.albaMaderaMat);
              techoC.position.set(0, 7.6, 3.9);
              casaArbGrp.add(techoC);
              var puertaRed = new THREE.Mesh(compartidos.albaPuertaRedondaGeo, compartidos.albaCasaPuertaMat);
              puertaRed.position.set(0, 3.2, 5.2);
              casaArbGrp.add(puertaRed);
              var escalon = new THREE.Mesh(compartidos.canonBaseGeo, compartidos.albaPiedraMat);
              escalon.scale.set(2.2, 0.8, 1.2);
              escalon.position.set(0, 0.5, 5.8);
              casaArbGrp.add(escalon);

              grupo.add(casaArbGrp);
            } else if (hitoTipo === 4) {
              // Dibujo #4: La Ciudadela del Risco (Castillo fantástico sobre peñasco)
              var castGrp = new THREE.Group();
              var distCast = anchoTotalMitad + 16.5;
              castGrp.position.set(_tmpVecA.x - _tmpVecC.x * distCast, ly - 2.0, _tmpVecA.z - _tmpVecC.z * distCast);
              castGrp.rotation.y = yawHito - Math.PI / 2;

              var riscoCast = new THREE.Mesh(compartidos.riscoGeo, compartidos.albaMontanaMat);
              riscoCast.scale.set(1.55, 0.85, 1.35);
              riscoCast.position.y = 9.0;
              castGrp.add(riscoCast);
              var cuerpoCast = new THREE.Mesh(compartidos.albaCastCuerpoGeo, compartidos.albaPiedraMat);
              cuerpoCast.position.y = 22.5;
              castGrp.add(cuerpoCast);
              var agujaCen = new THREE.Mesh(compartidos.albaCastAgujaGeo, compartidos.albaTechoCastMat);
              agujaCen.scale.set(1.65, 1.35, 1.65);
              agujaCen.position.y = 33.2;
              castGrp.add(agujaCen);
              var ventCast = new THREE.Mesh(compartidos.albaHojaPuertaGeo, compartidos.albaVentanaLuzMat);
              ventCast.scale.set(0.32, 0.34, 0.4);
              ventCast.position.set(0, 22.5, 4.4);
              castGrp.add(ventCast);
              for (var tCast = -1; tCast <= 1; tCast += 2) {
                var torCast = new THREE.Mesh(compartidos.albaCastTorreGeo, compartidos.albaPiedraMat);
                torCast.position.set(tCast * 6.8, 24.5, 0.8);
                castGrp.add(torCast);
                var agLat = new THREE.Mesh(compartidos.albaCastAgujaGeo, compartidos.albaTechoCastMat);
                agLat.position.set(tCast * 6.8, 34.5, 0.8);
                castGrp.add(agLat);
              }

              grupo.add(castGrp);
            } else if (hitoTipo === 5) {
              // Dibujo #5: El Galeón Volador del Alba surcando el cielo junto a la pista
              var galGrp = new THREE.Group();
              var distGal = anchoTotalMitad + 15.0;
              var baseYGal = ry + 11.5;
              galGrp.position.set(_tmpVecA.x + _tmpVecC.x * distGal, baseYGal, _tmpVecA.z + _tmpVecC.z * distGal);
              galGrp.rotation.y = yawHito;

              var cascoG = new THREE.Mesh(compartidos.albaGaleonCascoGeo, compartidos.albaMaderaMat);
              galGrp.add(cascoG);
              var mastG = new THREE.Mesh(compartidos.albaGaleonMastilGeo, compartidos.albaMaderaMat);
              mastG.position.set(0, 9.8, 0.8);
              galGrp.add(mastG);
              var velaG1 = new THREE.Mesh(compartidos.albaGaleonVelaGeo, compartidos.albaVelaMat);
              velaG1.position.set(0, 11.2, 1.4);
              galGrp.add(velaG1);
              var velaG2 = new THREE.Mesh(compartidos.albaGaleonVelaGeo, compartidos.albaVelaMat);
              velaG2.scale.set(0.72, 0.65, 1.0);
              velaG2.position.set(0, 15.8, 1.2);
              galGrp.add(velaG2);

              grupo.add(galGrp);
              grupo.userData.animables.push({ tipo: 'isla', mesh: galGrp, baseY: baseYGal, fase: chunkIndex * 0.7 });
            } else {
              // Dibujo #6: Poste de Caminos BURIS LAO / NOREWES / BISMEN + Cabaña Alpina con chimenea
              var posteGrp = new THREE.Group();
              var distPoste = anchoMitad + 4.8;
              posteGrp.position.set(_tmpVecA.x - _tmpVecC.x * distPoste, ly, _tmpVecA.z - _tmpVecC.z * distPoste);
              posteGrp.rotation.y = yawHito + Math.PI + 0.32;

              var paloP = new THREE.Mesh(compartidos.albaCartelPosteGeo, compartidos.albaMaderaMat);
              paloP.position.y = 4.6;
              posteGrp.add(paloP);

              var tab1 = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.cartelBurisMat);
              tab1.position.set(0.6, 7.6, 0.35);
              tab1.rotation.z = 0.08;
              posteGrp.add(tab1);

              var tab2 = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.cartelNorewesMat);
              tab2.position.set(-0.5, 5.9, 0.35);
              tab2.rotation.z = -0.06;
              posteGrp.add(tab2);

              var tab3 = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.cartelBismenMat);
              tab3.position.set(0.0, 4.1, 0.35);
              posteGrp.add(tab3);
              grupo.add(posteGrp);

              var cabGrp = new THREE.Group();
              var distCab = anchoTotalMitad + 9.5;
              cabGrp.position.set(_tmpVecA.x + _tmpVecC.x * distCab, ry, _tmpVecA.z + _tmpVecC.z * distCab);
              cabGrp.rotation.y = yawHito + Math.PI / 2;
              var muroCab = new THREE.Mesh(compartidos.albaCabanaGeo, compartidos.albaMaderaMat);
              muroCab.position.y = 2.5;
              cabGrp.add(muroCab);
              var techoCab = new THREE.Mesh(compartidos.albaCabanaTechoGeo, compartidos.albaTechoCastMat);
              techoCab.position.y = 7.0;
              cabGrp.add(techoCab);
              var chimCab = new THREE.Mesh(compartidos.albaCartelPosteGeo, compartidos.albaPiedraMat);
              chimCab.scale.set(1.4, 0.35, 1.4);
              chimCab.position.set(2.0, 8.2, -1.0);
              cabGrp.add(chimCab);
              var humoCab = new THREE.Mesh(compartidos.nubeBordeGeo, compartidos.nubeBordeMat);
              humoCab.scale.set(0.32, 0.42, 0.32);
              humoCab.position.set(2.0, 10.4, -1.0);
              cabGrp.add(humoCab);
              var ventCab = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.albaVentanaLuzMat);
              ventCab.scale.set(0.32, 1.05, 0.6);
              ventCab.position.set(0, 2.5, 3.35);
              cabGrp.add(ventCab);
              grupo.add(cabGrp);
            }
    }
  };
})();