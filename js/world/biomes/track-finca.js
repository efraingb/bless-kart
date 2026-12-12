/**
 * @fileoverview BLESS KART — Bioma 8 Bonus: Finca del Amor · Mi Especial Tesoro
 * @module CK.TrackBiomes.FINCA_GRANJA
 *
 * Módulo de bioma desacoplado de js/world/track.js (100% file:// compatible, sin ES Modules).
 * Todos los recursos de compartidos tienen userData = { shared: true }.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};
  window.CK.TrackBiomes = window.CK.TrackBiomes || {};

  window.CK.TrackBiomes.FINCA_GRANJA = {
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
            // Pista 8 Bonus (Finca del Amor · Mi Especial Tesoro):
            // Cercas blancas de granja, sandías rayadas, girasoles, flores y árboles redondos frutales a ambos lados
            var yawFincaSeg = Math.atan2(_tmpVecB.x, _tmpVecB.z);
            for (var ladoF = -1; ladoF <= 1; ladoF += 2) {
              var pyF = (ladoF < 0 ? ly : ry);
              var distValla = anchoTotalMitad + 0.45;
              var vx = _tmpVecA.x + _tmpVecC.x * distValla * ladoF;
              var vz = _tmpVecA.z + _tmpVecC.z * distValla * ladoF;

              var posteV = new THREE.Mesh(compartidos.fincaVallaPosteGeo, compartidos.fincaBlancoMat);
              posteV.position.set(vx, pyF + 0.85, vz);
              posteV.rotation.y = yawFincaSeg;
              grupo.add(posteV);

              var tablaV = new THREE.Mesh(compartidos.fincaVallaTablaGeo, compartidos.fincaBlancoMat);
              tablaV.position.set(vx, pyF + 1.25, vz);
              tablaV.rotation.y = yawFincaSeg;
              grupo.add(tablaV);

              // Sandía rayada y/o girasol floreciente junto al cercado de la finca
              var distBordeF = anchoTotalMitad + 2.6 + ((chunkIndex + s + (ladoF > 0 ? 1 : 0)) % 3) * 0.9;
              var bxF = _tmpVecA.x + _tmpVecC.x * distBordeF * ladoF;
              var bzF = _tmpVecA.z + _tmpVecC.z * distBordeF * ladoF;

              if (((chunkIndex + s + (ladoF > 0 ? 1 : 0)) % 2) === 0) {
                var sandiaB = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
                var escSan = 0.85 + ((chunkIndex + s) % 3) * 0.22;
                sandiaB.scale.setScalar(escSan);
                sandiaB.position.set(bxF, pyF + 0.78 * escSan, bzF);
                sandiaB.rotation.y = (chunkIndex * 1.1 + s);
                grupo.add(sandiaB);
              } else {
                var girGrp = new THREE.Group();
                girGrp.position.set(bxF, pyF, bzF);
                girGrp.rotation.y = yawFincaSeg + (ladoF > 0 ? Math.PI / 2 : -Math.PI / 2);
                var talloG = new THREE.Mesh(compartidos.fincaTalloGeo, compartidos.fincaVerdeClaroMat);
                talloG.position.y = 1.3;
                girGrp.add(talloG);
                var petG = new THREE.Mesh(compartidos.fincaGirasolDiscoGeo, compartidos.fincaGirasolMat);
                petG.position.set(0, 2.75, 0);
                girGrp.add(petG);
                var cenG = new THREE.Mesh(compartidos.fincaGirasolCentroGeo, compartidos.fincaGirasolCentroMat);
                cenG.position.set(0, 2.75, 0.08);
                girGrp.add(cenG);
                grupo.add(girGrp);
              }

              // Árbol redondo de campo o árbol frutal (manzanas / naranjas) salpicando toda la pradera
              if ((s === 2 && ladoF === 1) || (s === 6 && ladoF === -1)) {
                var distArbF = anchoTotalMitad + 5.8 + ((chunkIndex + s) % 3) * 2.8;
                var arbF = new THREE.Group();
                arbF.position.set(
                  _tmpVecA.x + _tmpVecC.x * distArbF * ladoF,
                  pyF,
                  _tmpVecA.z + _tmpVecC.z * distArbF * ladoF
                );
                var escArb = 0.92 + ((chunkIndex + s) % 3) * 0.18;
                arbF.scale.setScalar(escArb);
                var trF = new THREE.Mesh(compartidos.fincaLollipopTroncoGeo, compartidos.troncoMat);
                trF.position.y = 2.0;
                arbF.add(trF);
                var copaF = new THREE.Mesh(compartidos.fincaLollipopCopaGeo, ((chunkIndex + s) % 3 === 0) ? compartidos.copaVerdeMat : compartidos.fincaVerdeClaroMat);
                copaF.position.y = 5.4;
                arbF.add(copaF);
                // Frutas de colores (manzanas rojas, naranjas o flores rosadas)
                var matFruta = ((chunkIndex + s) % 3 === 0) ? compartidos.fincaSandiaPulpaMat : (((chunkIndex + s) % 3 === 1) ? compartidos.fincaNaranjaMat : compartidos.fincaFlorRosaMat);
                for (var fr = 0; fr < 4; fr++) {
                  var angFr = (fr / 4) * Math.PI * 2 + chunkIndex * 0.5;
                  var fru = new THREE.Mesh(compartidos.fincaFrutaGeo, matFruta);
                  fru.position.set(Math.cos(angFr) * 2.15, 5.1 + (fr % 2) * 0.9, Math.sin(angFr) * 2.15);
                  arbF.add(fru);
                }
                grupo.add(arbF);
              }
            }
            // Mariposa alegre revoloteando sobre las sandías y girasoles de la finca
            if (s === 2 && (chunkIndex % 2 === 0)) {
              var ladoMar = ((chunkIndex % 4) === 0) ? 1 : -1;
              var pyMar = (ladoMar < 0 ? ly : ry) + 3.2;
              var distMar = anchoTotalMitad + 3.8;
              var mx = _tmpVecA.x + _tmpVecC.x * distMar * ladoMar;
              var mz = _tmpVecA.z + _tmpVecC.z * distMar * ladoMar;
              var marGrp = new THREE.Group();
              marGrp.position.set(mx, pyMar, mz);
              var matAlaM = ((chunkIndex % 4) === 0) ? compartidos.fincaFlorRosaMat : compartidos.fincaGirasolMat;
              var alaMI = new THREE.Mesh(compartidos.fincaFrutaGeo, matAlaM);
              alaMI.scale.set(1.4, 0.28, 1.1);
              alaMI.position.set(-0.32, 0, 0);
              marGrp.add(alaMI);
              var alaMD = new THREE.Mesh(compartidos.fincaFrutaGeo, matAlaM);
              alaMD.scale.set(1.4, 0.28, 1.1);
              alaMD.position.set(0.32, 0, 0);
              marGrp.add(alaMD);
              grupo.add(marGrp);
              grupo.userData.animables.push({ tipo: 'mariposa', mesh: marGrp, alaIzq: alaMI, alaDer: alaMD, baseX: mx, baseY: pyMar, baseZ: mz, fase: chunkIndex * 1.1 });
            }
            // Luciérnaga dorada flotando suavemente sobre la huerta de la Finca
            if (s === 6 && (chunkIndex % 2 === 1)) {
              var pyLF = ry + 2.8;
              var distLF = anchoTotalMitad + 3.2;
              var lfx = _tmpVecA.x + _tmpVecC.x * distLF;
              var lfz = _tmpVecA.z + _tmpVecC.z * distLF;
              var lucF = new THREE.Mesh(compartidos.luciernagaGeo, compartidos.luciernagaOroMat);
              lucF.position.set(lfx, pyLF, lfz);
              grupo.add(lucF);
              grupo.userData.animables.push({ tipo: 'luciernaga', mesh: lucF, baseX: lfx, baseY: pyLF, baseZ: lfz, fase: chunkIndex * 0.9 });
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
            // Los 6 Grandes Rincones de la Finca Soñada & Tarjeta de Aniversario de Susi
            var hitoFinca = chunkIndex % 6;
            var yawFinca = Math.atan2(_tmpVecB.x, _tmpVecB.z);

            if (hitoFinca === 1) {
              // #1: Nuestra Casa Soñada de Campo + Porche + Chimenea + Letrero "Mi Especial Tesoro · Te Amo · SER ♥"
              var casaFGrp = new THREE.Group();
              var distCasaF = anchoTotalMitad + 12.5;
              casaFGrp.position.set(_tmpVecA.x - _tmpVecC.x * distCasaF, ly - 0.2, _tmpVecA.z - _tmpVecC.z * distCasaF);
              casaFGrp.rotation.y = yawFinca - Math.PI / 2;

              var muroCF = new THREE.Mesh(compartidos.fincaCasaCuerpoGeo, compartidos.fincaCremaMat);
              muroCF.position.y = 4.1;
              casaFGrp.add(muroCF);

              var techoCF = new THREE.Mesh(compartidos.fincaCasaTechoGeo, compartidos.fincaTechoRojoMat);
              techoCF.position.y = 10.8;
              casaFGrp.add(techoCF);

              var chimCF = new THREE.Mesh(compartidos.albaCartelPosteGeo, compartidos.albaPiedraMat);
              chimCF.scale.set(2.1, 0.46, 2.1);
              chimCF.position.set(3.8, 11.8, -1.8);
              casaFGrp.add(chimCF);

              var humoCF = new THREE.Mesh(compartidos.nubeBordeGeo, compartidos.fincaBlancoMat);
              humoCF.scale.set(0.45, 0.55, 0.45);
              humoCF.position.set(3.8, 14.8, -1.8);
              casaFGrp.add(humoCF);

              // Porche acogedor mirando hacia la pista (+Z)
              var porcheTecho = new THREE.Mesh(compartidos.fincaPorcheTechoGeo, compartidos.fincaTechoRojoMat);
              porcheTecho.position.set(0, 4.5, 6.8);
              casaFGrp.add(porcheTecho);

              for (var pc = -5.4; pc <= 5.5; pc += 3.6) {
                var colPorche = new THREE.Mesh(compartidos.fincaPilarPorcheGeo, compartidos.fincaBlancoMat);
                colPorche.position.set(pc, 2.2, 8.2);
                casaFGrp.add(colPorche);
              }

              // Puerta cálida de madera y ventanas luminosas en ambos pisos
              var puertaCF = new THREE.Mesh(compartidos.albaHojaPuertaGeo, compartidos.albaMaderaMat);
              puertaCF.scale.set(0.32, 0.27, 0.4);
              puertaCF.position.set(0, 2.0, 5.2);
              casaFGrp.add(puertaCF);

              for (var vxC = -4.2; vxC <= 4.3; vxC += 8.4) {
                var ventInf = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.albaVentanaLuzMat);
                ventInf.scale.set(0.42, 1.3, 0.55);
                ventInf.position.set(vxC, 2.6, 5.2);
                casaFGrp.add(ventInf);

                var ventSup = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.albaVentanaLuzMat);
                ventSup.scale.set(0.42, 1.3, 0.55);
                ventSup.position.set(vxC, 6.1, 5.2);
                casaFGrp.add(ventSup);
              }

              // Letrero de jardín "Mi Especial Tesoro · Te amo · SER ♥" junto a la casa
              var letreroGrp = new THREE.Group();
              letreroGrp.position.set(9.8, 0, 5.8);
              letreroGrp.rotation.y = -0.22;
              for (var lp = -2.2; lp <= 2.3; lp += 4.4) {
                var pLet = new THREE.Mesh(compartidos.fincaPilarPorcheGeo, compartidos.albaMaderaMat);
                pLet.position.set(lp, 2.2, 0);
                letreroGrp.add(pLet);
              }
              var placaTesoro = new THREE.Mesh(compartidos.fincaLetreroPlacaGeo, compartidos.fincaLetreroTesoroMat);
              placaTesoro.position.set(0, 4.2, 0);
              letreroGrp.add(placaTesoro);
              casaFGrp.add(letreroGrp);

              // Sandías y flores adornando la entrada de la casa soñada
              for (var sf = -5.5; sf <= 5.6; sf += 5.5) {
                var sanEntrada = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
                sanEntrada.scale.setScalar(0.9);
                sanEntrada.position.set(sf, 0.85, 9.6);
                casaFGrp.add(sanEntrada);
              }

              grupo.add(casaFGrp);
            } else if (hitoFinca === 2) {
              // #2: La Casita de Paja Elevada de las Sandías (Fiel a la tarjeta de aniversario de Susi!)
              var palapaGrp = new THREE.Group();
              var distPalapa = anchoTotalMitad + 9.2;
              palapaGrp.position.set(_tmpVecA.x + _tmpVecC.x * distPalapa, ry - 0.2, _tmpVecA.z + _tmpVecC.z * distPalapa);
              palapaGrp.rotation.y = yawFinca + Math.PI / 2;

              // 4 pilotes de madera + plataforma elevada
              for (var pxP = -3.3; pxP <= 3.4; pxP += 6.6) {
                for (var pzP = -2.5; pzP <= 2.6; pzP += 5.0) {
                  var pilP = new THREE.Mesh(compartidos.fincaPalapaPilarGeo, compartidos.albaMaderaMat);
                  pilP.position.set(pxP, 4.3, pzP);
                  palapaGrp.add(pilP);
                }
              }
              var platP = new THREE.Mesh(compartidos.fincaPalapaPlataformaGeo, compartidos.albaMaderaMat);
              platP.position.set(0, 4.1, 0);
              palapaGrp.add(platP);

              // Escalera de madera subiendo por el lado izquierdo
              for (var el = 0; el < 6; el++) {
                var peld = new THREE.Mesh(compartidos.fincaEscaleraPelGeo, compartidos.albaMaderaMat);
                peld.position.set(-2.2, 0.65 + el * 0.62, 3.25 - el * 0.14);
                palapaGrp.add(peld);
              }

              // Techo cónico dorado de paja coronado con sandías rayadas, enredadera y letrerito con sol
              var techoPaja = new THREE.Mesh(compartidos.fincaPalapaTechoGeo, compartidos.fincaPajaMat);
              techoPaja.position.set(0, 10.1, 0);
              palapaGrp.add(techoPaja);

              var sanTecho1 = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
              sanTecho1.scale.setScalar(0.72);
              sanTecho1.position.set(-1.9, 10.6, 2.3);
              palapaGrp.add(sanTecho1);
              var sanTecho2 = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
              sanTecho2.scale.setScalar(0.55);
              sanTecho2.position.set(2.2, 9.8, 2.4);
              palapaGrp.add(sanTecho2);

              // Letrerito de madera con solecito arriba del techo de paja
              var paloSol = new THREE.Mesh(compartidos.fincaVallaPosteGeo, compartidos.albaMaderaMat);
              paloSol.position.set(1.6, 12.1, 0.5);
              paloSol.rotation.z = -0.18;
              palapaGrp.add(paloSol);
              var solTop = new THREE.Mesh(compartidos.fincaGirasolDiscoGeo, compartidos.fincaGirasolMat);
              solTop.scale.setScalar(0.68);
              solTop.position.set(1.85, 13.1, 0.5);
              palapaGrp.add(solTop);

              // Mariposa posada en el techo de paja
              var marip = new THREE.Mesh(compartidos.fincaFrutaGeo, compartidos.fincaFlorRosaMat);
              marip.scale.set(1.6, 0.9, 0.5);
              marip.position.set(-0.2, 9.6, 3.5);
              palapaGrp.add(marip);

              // Los dos personajes adorables de la tarjeta compartiendo sandía roja sobre la tarima
              // Chica (izquierda) con moñitos + vestido cálido
              var cuerpoNina = new THREE.Mesh(compartidos.fincaChibiCuerpoGeo, compartidos.fincaPajaMat);
              cuerpoNina.position.set(-1.3, 5.05, 1.3);
              palapaGrp.add(cuerpoNina);
              var cabNina = new THREE.Mesh(compartidos.fincaChibiCabezaGeo, compartidos.fincaPielMat);
              cabNina.position.set(-1.3, 6.1, 1.3);
              palapaGrp.add(cabNina);
              for (var mn = -1; mn <= 1; mn += 2) {
                var monoN = new THREE.Mesh(compartidos.fincaFrutaGeo, compartidos.fincaGirasolCentroMat);
                monoN.position.set(-1.3 + mn * 0.62, 6.35, 1.2);
                palapaGrp.add(monoN);
              }

              // Chico (derecha) con sombrero de paja + overol rojo
              var cuerpoNino = new THREE.Mesh(compartidos.fincaChibiCuerpoGeo, compartidos.fincaTechoRojoMat);
              cuerpoNino.position.set(1.3, 5.05, 1.3);
              palapaGrp.add(cuerpoNino);
              var cabNino = new THREE.Mesh(compartidos.fincaChibiCabezaGeo, compartidos.fincaPielMat);
              cabNino.position.set(1.3, 6.1, 1.3);
              palapaGrp.add(cabNino);
              var sombNino = new THREE.Mesh(compartidos.fincaSombreroGeo, compartidos.fincaPajaMat);
              sombNino.position.set(1.3, 6.65, 1.3);
              palapaGrp.add(sombNino);

              // Rebanada jugosa de sandía roja entre los dos
              var rebSandia = new THREE.Mesh(compartidos.fincaSandiaRebanadaGeo, compartidos.fincaSandiaPulpaMat);
              rebSandia.position.set(0, 4.7, 1.55);
              rebSandia.rotation.x = Math.PI / 2;
              palapaGrp.add(rebSandia);

              // Sandías grandes rodando en el pasto al pie de la casita de paja
              var sanPie1 = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
              sanPie1.scale.setScalar(1.25);
              sanPie1.position.set(3.2, 1.15, 3.8);
              palapaGrp.add(sanPie1);
              var sanPie2 = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
              sanPie2.scale.setScalar(0.95);
              sanPie2.position.set(-3.4, 0.9, 4.0);
              palapaGrp.add(sanPie2);

              grupo.add(palapaGrp);
            } else if (hitoFinca === 3) {
              // #3: Molino de Viento Giratorio con 4 Aspas Azules + Casita de Techo Rojo + Arbolitos Redondos (Tarjeta de Susi)
              var molinoGrp = new THREE.Group();
              var distMol = anchoTotalMitad + 11.0;
              molinoGrp.position.set(_tmpVecA.x - _tmpVecC.x * distMol, ly - 0.2, _tmpVecA.z - _tmpVecC.z * distMol);
              molinoGrp.rotation.y = yawFinca - Math.PI / 2;

              var torreMol = new THREE.Mesh(compartidos.fincaMolinoTorreGeo, compartidos.albaMaderaMat);
              torreMol.position.set(2.2, 7.25, 0);
              molinoGrp.add(torreMol);

              var techoMol = new THREE.Mesh(compartidos.fincaCasitaTechoGeo, compartidos.fincaTechoRojoMat);
              techoMol.scale.set(0.62, 0.72, 0.62);
              techoMol.position.set(2.2, 15.6, 0);
              molinoGrp.add(techoMol);

              // Rotor animado con 4 aspas azules y centro verde
              var aspasGrp = new THREE.Group();
              aspasGrp.position.set(2.2, 12.6, 2.25);
              var centroAspa = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaVerdeClaroMat);
              centroAspa.scale.setScalar(0.62);
              aspasGrp.add(centroAspa);
              for (var ap = 0; ap < 4; ap++) {
                var angAp = (ap / 4) * Math.PI * 2 + Math.PI / 4;
                var brazo = new THREE.Group();
                brazo.rotation.z = angAp;
                var aspa = new THREE.Mesh(compartidos.fincaMolinoAspaGeo, compartidos.fincaAspaAzulMat);
                aspa.position.y = 3.2;
                brazo.add(aspa);
                var marcoAspa = new THREE.Mesh(compartidos.fincaVallaPosteGeo, compartidos.fincaBlancoMat);
                marcoAspa.scale.set(0.45, 3.1, 0.65);
                marcoAspa.position.y = 3.2;
                brazo.add(marcoAspa);
                aspasGrp.add(brazo);
              }
              molinoGrp.add(aspasGrp);
              grupo.userData.animables.push({ tipo: 'molino', mesh: aspasGrp, fase: chunkIndex });

              // Casita adorable de pared azul pizarra y techo rojo brillante junto al molino
              var casitaM = new THREE.Mesh(compartidos.fincaCasitaCuerpoGeo, compartidos.fincaCasitaAzulMat);
              casitaM.position.set(-4.6, 2.2, 1.2);
              molinoGrp.add(casitaM);
              var techoCasM = new THREE.Mesh(compartidos.fincaCasitaTechoGeo, compartidos.fincaTechoRojoMat);
              techoCasM.position.set(-4.6, 6.0, 1.2);
              molinoGrp.add(techoCasM);
              var ventCasM1 = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.albaVentanaLuzMat);
              ventCasM1.scale.set(0.24, 0.85, 0.5);
              ventCasM1.position.set(-5.8, 2.5, 3.85);
              molinoGrp.add(ventCasM1);
              var ventCasM2 = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.albaVentanaLuzMat);
              ventCasM2.scale.set(0.24, 0.85, 0.5);
              ventCasM2.position.set(-3.4, 2.5, 3.85);
              molinoGrp.add(ventCasM2);

              // Arbolitos redondos esmeralda flanqueando el molino y la casita
              var posArbM = [-9.4, -1.2, 7.6, 10.2];
              for (var am = 0; am < posArbM.length; am++) {
                var aM = new THREE.Group();
                aM.position.set(posArbM[am], 0, 1.5);
                aM.scale.setScalar(0.72 + (am % 2) * 0.25);
                var tM = new THREE.Mesh(compartidos.fincaLollipopTroncoGeo, compartidos.troncoMat);
                tM.position.y = 2.0;
                aM.add(tM);
                var cM = new THREE.Mesh(compartidos.fincaLollipopCopaGeo, compartidos.fincaVerdeClaroMat);
                cM.position.y = 5.1;
                aM.add(cM);
                molinoGrp.add(aM);
              }

              grupo.add(molinoGrp);
            } else if (hitoFinca === 4) {
              // #4: Huerta Gigante de Sandías, Girasoles, Calabazas, Hortalizas y Pozo de Agua
              var huertaGrp = new THREE.Group();
              var distHuerta = anchoTotalMitad + 10.5;
              huertaGrp.position.set(_tmpVecA.x + _tmpVecC.x * distHuerta, ry - 0.15, _tmpVecA.z + _tmpVecC.z * distHuerta);
              huertaGrp.rotation.y = yawFinca + Math.PI / 2;

              // 4 surcos largos de tierra fértil repletos de cultivos
              for (var su = 0; su < 4; su++) {
                var zSu = 4.2 - su * 3.1;
                var surco = new THREE.Mesh(compartidos.fincaSurcoGeo, compartidos.fincaTierraMat);
                surco.position.set(0, 0.28, zSu);
                huertaGrp.add(surco);

                for (var cx = -4.5; cx <= 4.6; cx += 2.25) {
                  if (su === 0) {
                    // Surco 1: Sandías rayadas gigantes
                    var sanH = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
                    sanH.scale.setScalar(0.86);
                    sanH.position.set(cx, 1.15, zSu);
                    sanH.rotation.y = cx;
                    huertaGrp.add(sanH);
                  } else if (su === 1) {
                    // Surco 2: Girasoles altos soleados
                    var gH = new THREE.Group();
                    gH.position.set(cx, 0.45, zSu);
                    var tgH = new THREE.Mesh(compartidos.fincaTalloGeo, compartidos.fincaVerdeClaroMat);
                    tgH.position.y = 1.3;
                    gH.add(tgH);
                    var pgH = new THREE.Mesh(compartidos.fincaGirasolDiscoGeo, compartidos.fincaGirasolMat);
                    pgH.position.y = 2.75;
                    gH.add(pgH);
                    var cgH = new THREE.Mesh(compartidos.fincaGirasolCentroGeo, compartidos.fincaGirasolCentroMat);
                    cgH.position.set(0, 2.75, 0.08);
                    gH.add(cgH);
                    huertaGrp.add(gH);
                  } else if (su === 2) {
                    // Surco 3: Calabazas naranjas y lechugas verdes
                    var veg = new THREE.Mesh(compartidos.fincaSandiaGeo, (Math.round(cx) % 2 === 0) ? compartidos.fincaNaranjaMat : compartidos.fincaVerdeClaroMat);
                    veg.scale.set(0.68, 0.58, 0.68);
                    veg.position.set(cx, 0.92, zSu);
                    huertaGrp.add(veg);
                  } else {
                    // Surco 4: Jardín de flores rosadas y doradas
                    var flH = new THREE.Mesh(compartidos.fincaLollipopCopaGeo, (Math.round(cx) % 2 === 0) ? compartidos.fincaFlorRosaMat : compartidos.fincaGirasolMat);
                    flH.scale.setScalar(0.36);
                    flH.position.set(cx, 1.15, zSu);
                    huertaGrp.add(flH);
                  }
                }
              }

              // Pozo de agua rústico de piedra con techito de madera a un lado de la huerta
              var pozoBase = new THREE.Mesh(compartidos.fincaSiloGeo, compartidos.albaPiedraMat);
              pozoBase.scale.set(0.52, 0.14, 0.52);
              pozoBase.position.set(8.6, 1.05, 1.5);
              huertaGrp.add(pozoBase);
              var pozoTecho = new THREE.Mesh(compartidos.fincaCasitaTechoGeo, compartidos.fincaTechoRojoMat);
              pozoTecho.scale.set(0.68, 0.62, 0.68);
              pozoTecho.position.set(8.6, 4.4, 1.5);
              huertaGrp.add(pozoTecho);
              for (var pp = -1.2; pp <= 1.3; pp += 2.4) {
                var ppM = new THREE.Mesh(compartidos.fincaPilarPorcheGeo, compartidos.albaMaderaMat);
                ppM.scale.set(0.75, 0.72, 0.75);
                ppM.position.set(8.6 + pp, 2.5, 1.5);
                huertaGrp.add(ppM);
              }

              grupo.add(huertaGrp);
            } else if (hitoFinca === 5) {
              // #5: Granero Rojo, Silo Plateado, Pacas de Heno Doradas y Huerto de Árboles Frutales
              var graneroGrp = new THREE.Group();
              var distGran = anchoTotalMitad + 13.5;
              graneroGrp.position.set(_tmpVecA.x - _tmpVecC.x * distGran, ly - 0.2, _tmpVecA.z - _tmpVecC.z * distGran);
              graneroGrp.rotation.y = yawFinca - Math.PI / 2;

              var cuerpoGr = new THREE.Mesh(compartidos.fincaGraneroCuerpoGeo, compartidos.fincaGraneroRojoMat);
              cuerpoGr.position.y = 4.75;
              graneroGrp.add(cuerpoGr);

              var techoGr = new THREE.Mesh(compartidos.fincaGraneroTechoGeo, compartidos.fincaTechoRojoMat);
              techoGr.position.y = 12.2;
              graneroGrp.add(techoGr);

              // Gran portón blanco en X mirando a la pista (+Z)
              var marcoPuertaGr = new THREE.Mesh(compartidos.albaHojaPuertaGeo, compartidos.fincaBlancoMat);
              marcoPuertaGr.scale.set(0.78, 0.36, 0.45);
              marcoPuertaGr.position.set(0, 2.55, 6.08);
              graneroGrp.add(marcoPuertaGr);

              var ventGr = new THREE.Mesh(compartidos.albaCartelTablaGeo, compartidos.albaVentanaLuzMat);
              ventGr.scale.set(0.45, 1.45, 0.55);
              ventGr.position.set(0, 7.2, 6.08);
              graneroGrp.add(ventGr);

              // Silo plateado con cúpula junto al granero
              var silo = new THREE.Mesh(compartidos.fincaSiloGeo, compartidos.fincaSiloMat);
              silo.position.set(9.6, 7.5, -0.8);
              graneroGrp.add(silo);
              var siloCup = new THREE.Mesh(compartidos.fincaSiloCupulaGeo, compartidos.fincaSiloMat);
              siloCup.position.set(9.6, 15.0, -0.8);
              graneroGrp.add(siloCup);

              // Pacas doradas de heno apiladas frente al granero
              var heno1 = new THREE.Mesh(compartidos.fincaHenoGeo, compartidos.fincaPajaMat);
              heno1.position.set(-5.6, 1.35, 8.2);
              graneroGrp.add(heno1);
              var heno2 = new THREE.Mesh(compartidos.fincaHenoGeo, compartidos.fincaPajaMat);
              heno2.position.set(-2.9, 1.35, 8.2);
              graneroGrp.add(heno2);
              var heno3 = new THREE.Mesh(compartidos.fincaHenoGeo, compartidos.fincaPajaMat);
              heno3.position.set(-4.25, 3.65, 8.2);
              graneroGrp.add(heno3);

              // Huerto frutal junto al granero (manzanos y naranjos)
              for (var hf = 0; hf < 3; hf++) {
                var arbO = new THREE.Group();
                arbO.position.set(-11.2 - hf * 4.2, 0, 3.0 - hf * 2.5);
                var trO = new THREE.Mesh(compartidos.fincaLollipopTroncoGeo, compartidos.troncoMat);
                trO.position.y = 2.0;
                arbO.add(trO);
                var cpO = new THREE.Mesh(compartidos.fincaLollipopCopaGeo, compartidos.copaVerdeMat);
                cpO.position.y = 5.4;
                arbO.add(cpO);
                var matFrO = (hf % 2 === 0) ? compartidos.fincaSandiaPulpaMat : compartidos.fincaNaranjaMat;
                for (var fi = 0; fi < 4; fi++) {
                  var afi = (fi / 4) * Math.PI * 2;
                  var frO = new THREE.Mesh(compartidos.fincaFrutaGeo, matFrO);
                  frO.position.set(Math.cos(afi) * 2.15, 5.2, Math.sin(afi) * 2.15);
                  arbO.add(frO);
                }
                graneroGrp.add(arbO);
              }

              // 3 Ovejitas pacíficas estilizadas pastando junto al granero (100% primitivas compartidas)
              var posOv = [[-9.2, 8.6], [-7.5, 9.4], [-10.8, 7.2]];
              for (var ov = 0; ov < posOv.length; ov++) {
                var oveja = new THREE.Group();
                oveja.position.set(posOv[ov][0], 0.85, posOv[ov][1]);
                oveja.rotation.y = ov * 1.35 + 0.4;
                var lanaOv = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaBlancoMat);
                lanaOv.scale.set(0.68, 0.56, 0.85);
                oveja.add(lanaOv);
                var cabOv = new THREE.Mesh(compartidos.fincaChibiCabezaGeo, compartidos.fincaGirasolCentroMat);
                cabOv.scale.setScalar(0.62);
                cabOv.position.set(0, 0.18, 0.92);
                oveja.add(cabOv);
                graneroGrp.add(oveja);
              }

              // 3 Pollitos alegres estilizados picoteando cerca del granero (100% primitivas compartidas)
              var posPol = [[8.6, 8.2], [9.5, 9.1], [7.8, 9.4]];
              for (var pl = 0; pl < posPol.length; pl++) {
                var pol = new THREE.Group();
                pol.position.set(posPol[pl][0], 0.42, posPol[pl][1]);
                pol.rotation.y = pl * 1.9 + 0.3;
                var cuePol = new THREE.Mesh(compartidos.fincaFrutaGeo, compartidos.fincaGirasolMat);
                cuePol.scale.set(1.05, 0.92, 1.25);
                pol.add(cuePol);
                var picPol = new THREE.Mesh(compartidos.fincaFrutaGeo, compartidos.fincaNaranjaMat);
                picPol.scale.set(0.35, 0.3, 0.55);
                picPol.position.set(0, 0.08, 0.48);
                pol.add(picPol);
                graneroGrp.add(pol);
              }

              grupo.add(graneroGrp);
            } else {
              // #6 (hitoFinca === 0): Arco Romántico sobre la pista: "First year, amadísimo ♥ Mi especial tesoro · Te amo · SER"
              var arcoFGrp = new THREE.Group();
              arcoFGrp.position.set(_tmpVecA.x, _tmpVecA.y, _tmpVecA.z);
              arcoFGrp.rotation.y = yawFinca;

              for (var sAf = -1; sAf <= 1; sAf += 2) {
                var pilAf = new THREE.Mesh(compartidos.fincaArcoPilarGeo, compartidos.albaMaderaMat);
                pilAf.position.set(sAf * (anchoMitad + 1.8), 7.0, 0);
                arcoFGrp.add(pilAf);

                // Enredaderas y flores abrazando los postes del arco
                var follAf = new THREE.Mesh(compartidos.fincaLollipopCopaGeo, compartidos.fincaVerdeClaroMat);
                follAf.scale.set(0.62, 0.72, 0.62);
                follAf.position.set(sAf * (anchoMitad + 1.8), 13.8, 0);
                arcoFGrp.add(follAf);

                // Sandía gigante y girasol a los costados exteriores del arco (lejos de la calzada)
                var sanAf = new THREE.Mesh(compartidos.fincaSandiaGeo, compartidos.fincaSandiaMat);
                sanAf.scale.setScalar(1.35);
                sanAf.position.set(sAf * (anchoMitad + 5.2), 1.25, 0);
                arcoFGrp.add(sanAf);
              }

              var banAf = new THREE.Mesh(compartidos.fincaArcoBannerGeo, compartidos.fincaArcoBannerMat);
              banAf.position.set(0, 12.6, 0);
              arcoFGrp.add(banAf);

              grupo.add(arcoFGrp);
            }
    }
  };
})();