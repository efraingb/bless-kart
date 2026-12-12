/**
 * @fileoverview BLESS KART — Configuración Global Inmutable (window.CK.CONFIG)
 * @module CK.CONFIG
 *
 * Fuente única de verdad del juego, congelada recursivamente con `deepFreeze()`.
 * Orden de carga en index.html: #1 (después de lib/three.min.js).
 * Consumido por: Storage, Track, Items, Player, AIRivals, HUD, Story y Game.
 *
 * Secciones principales:
 *   - FISICAS: gravedad, velocidad base, aceleración, giro, derrape y factor fuera de pista.
 *   - SENSIBILIDAD / DIFICULTAD / CALIDAD: presets seleccionables desde el menú.
 *   - PISTA / PISTAS_CATALOGO: 6 circuitos temáticos (incluye 2 basados en pinturas de Susi).
 *   - MODOS_CARRERA: Clásica, Desafío de Monedas, Lluvia de Poderes y Prueba Mixta.
 *   - ITEMS: multiplicadores, duraciones, radios y tiempos de respawn.
 *   - PERSONAJES: catálogo de 20 corredores con stats, arquetipo 3D, habilidad en pista y biografía.
 *   - VERSICULOS: citas bíblicas NBLA rotativas para menú, vueltas y resultados.
 *
 * Invariante: cualquier pista nueva añadida a PISTAS_CATALOGO debe registrarse también en
 * `storage.js` (victoriasPistas), `skybox.js`, `track.js`, `hud.js` e `index.html`.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  function deepFreeze(obj) {
    if (obj && typeof obj === 'object') {
      Object.freeze(obj);
      Object.keys(obj).forEach(function (key) {
        deepFreeze(obj[key]);
      });
    }
    return obj;
  }

  var config = {
    FISICAS: {
      GRAVEDAD: -9.8,
      VELOCIDAD_MAX: 46,
      ACELERACION: 19,
      FRENADO: 30,
      FRICCION: 0.965,
      GIRO: 2.25,
      DERRAPE: 0.85,
      FACTOR_FUERA_PISTA: 0.56 // En el pasto/jardín fuera de la calzada te ralentizas sin detenerte de golpe
    },
    SENSIBILIDAD: {
      SUAVE: { id: 'SUAVE', nombre: 'Suave (Recomendado)', mult: 0.72 },
      MEDIA: { id: 'MEDIA', nombre: 'Media (Equilibrado)', mult: 1.0 },
      RAPIDA: { id: 'RAPIDA', nombre: 'Rápida (Ágil)', mult: 1.28 }
    },
    DIFICULTAD: {
      ADAPTATIVA: {
        id: 'ADAPTATIVA',
        nombre: 'Adaptativa (Anti-Frustración)',
        icono: '⚖️',
        desc: 'Equilibrio inteligente: reduce presión si te retrasas y desafía si vas primero'
      },
      DESAFIANTE: {
        id: 'DESAFIANTE',
        nombre: 'Desafiante (Competición Alta)',
        icono: '🔥',
        desc: 'Rivales veloces y combativos sin concesiones de velocidad'
      },
      RELAJADA: {
        id: 'RELAJADA',
        nombre: 'Relajada (Paseo Celestial)',
        icono: '🌸',
        desc: 'Ritmo suave y placentero para disfrutar el circuito sin estrés'
      }
    },
    PISTA: {
      ANCHO: 24,            // Ancho de la calzada principal de oro
      ANCHO_ARCEN: 8.5,     // Ancho extra a cada lado (jardines/ribera donde te ralentizas)
      ALTO_VALLA: 1.5,
      SEGMENTOS_VISIBLES: 8,
      LARGO_CHUNK: 40,
      MAX_DESVIO_GRADOS: 15,
      VUELTAS: 3,
      TIEMPO_LIMITE_SEG: 300
    },
    PISTAS_CATALOGO: [
      {
        id: 'calles_oro',
        universo: 'NUEVA_JERUSALEN',
        nombre: '1. Calles de Oro (Metrópoli)',
        subtitulo: 'Avenidas imperiales de oro vivo, palacios de jaspe y doce puertas de perla',
        semilla: 1207,
        radioX: 295,
        radioZ: 205,
        ondulacionY: 3.0,
        vueltas: 3,
        tema: 'CIUDAD',
        colorCalzada: '#f5d061',
        colorBorde: '#ffffff',
        colorArcen: 0x3b82f6,
        fogColor: 0x2e1a5f
      },
      {
        id: 'penascos_agua_viva',
        universo: 'NUEVA_JERUSALEN',
        nombre: '2. Peñascos de Agua Viva (Lienzo de Susi)',
        subtitulo: 'Riscos tierra y oro, hierba verde y gran cascada azul inspirada en la pintura de Susi',
        semilla: 2111,
        radioX: 285,
        radioZ: 225,
        ondulacionY: 8.5,
        vueltas: 4,
        tema: 'CASCADA_SUSI',
        colorCalzada: '#d97706',
        colorBorde: '#38bdf8',
        colorArcen: 0x16a34a,
        fogColor: 0x9bdcf5
      },
      {
        id: 'rio_vida',
        universo: 'NUEVA_JERUSALEN',
        nombre: '3. Río de Agua de Vida',
        subtitulo: 'Avenida panorámica muy ancha junto al río cristalino, paisaje abierto, miradores suaves y señales guía en curvas',
        semilla: 4099,
        radioX: 355,
        radioZ: 270,
        ondulacionY: 7.2,
        vueltas: 4,
        anchoCalzada: 34.0,
        enfoqueContemplativo: true,
        tema: 'BOSQUE_RIO',
        colorCalzada: '#6ee7b7',
        colorBorde: '#fde047',
        colorArcen: 0x10b981,
        fogColor: 0x8be9dd
      },
      {
        id: 'monte_sion',
        universo: 'NUEVA_JERUSALEN',
        nombre: '4. Cumbres del Monte Sión',
        subtitulo: 'Puentes suspendidos entre nubes, antorchas doradas y vuelo sobre el abismo estelar',
        semilla: 8821,
        radioX: 255,
        radioZ: 265,
        ondulacionY: 11.5,
        vueltas: 5,
        tema: 'MONTE_SION',
        colorCalzada: '#f9a8d4',
        colorBorde: '#fde047',
        colorArcen: 0x9333ea,
        fogColor: 0x3b1254
      },
      {
        id: 'autopista_cielos',
        universo: 'NUEVA_JERUSALEN',
        nombre: '5. Autopista de los Cielos (Vuelo y Disparos)',
        subtitulo: '3 grandes vuelos largos por vuelta, 12 anillos aéreos y lluvia de poderes de disparo',
        semilla: 5577,
        radioX: 335,
        radioZ: 255,
        ondulacionY: 13.0,
        vueltas: 4,
        tema: 'CIELOS_COMBATE',
        colorCalzada: '#38bdf8',
        colorBorde: '#fde047',
        colorArcen: 0x0284c7,
        fogColor: 0x1e3a8a
      },
      {
        id: 'islas_planeta_azul',
        universo: 'TRILLION_MOMENTS',
        nombre: '6. Islas del Planeta Azul (Pista de Susi)',
        subtitulo: 'Asfalto con bordillos rojo y blanco, islas flotantes con palmeras, cascadas y planeta azul anillado',
        semilla: 6421,
        radioX: 305,
        radioZ: 235,
        ondulacionY: 10.5,
        vueltas: 4,
        tema: 'PLANETA_SUSI',
        colorCalzada: '#382e31',
        colorBorde: '#ef4444',
        colorArcen: 0x0ea5e9,
        fogColor: 0x93d5f8
      },
      {
        id: 'cristales_alba',
        universo: 'TRILLION_MOMENTS',
        nombre: '7. Cristales del Alba (Trillion Moments · Susi)',
        subtitulo: 'Puerta estelar, la Cruz del valle, Casa-Árbol, Ciudadela del Risco, Galeón y senderos a Buris Lao, Norewes y Bismen',
        semilla: 7777,
        radioX: 318,
        radioZ: 242,
        ondulacionY: 10.8,
        vueltas: 4,
        tema: 'CRISTALES_ALBA',
        colorCalzada: '#6b4c35',
        colorBorde: '#f472b6',
        colorArcen: 0x312e81,
        fogColor: 0x4c3a7a
      },
      {
        id: 'finca_sueno',
        universo: 'TRILLION_MOMENTS',
        nombre: '8. Finca del Amor · Mi Especial Tesoro (Bonus)',
        subtitulo: 'Nuestra casa soñada en el campo, huertas de sandías y girasoles, casita de paja, molino giratorio, granero rojo y mensaje SER ❤️',
        semilla: 21118,
        radioX: 322,
        radioZ: 248,
        ondulacionY: 6.2,
        vueltas: 4,
        tema: 'FINCA_GRANJA',
        colorCalzada: '#c29b6d',
        colorBorde: '#22c55e',
        colorArcen: 0x22c55e,
        fogColor: 0xbae6fd
      },
      {
        id: 'sendero_estrella',
        universo: 'NUEVA_JERUSALEN',
        nombre: '9. Sendero de la Estrella (Familiar)',
        subtitulo: 'Puente cálido del Edén, nubes festivas con regalos y espiral luminosa alrededor del Gran Árbol de la Estrella',
        semilla: 2512,
        radioX: 298,
        radioZ: 236,
        ondulacionY: 7.4,
        vueltas: 3,
        anchoCalzada: 27.6,
        excluirGranPremio: true,
        optimizadaMovil: true,
        tema: 'SENDERO_ESTRELLA',
        colorCalzada: '#e8c07d',
        colorBorde: '#ef4444',
        colorArcen: 0xbae6fd,
        fogColor: 0xbae6fd
      }
    ],
    UNIVERSOS_IP: {
      NUEVA_JERUSALEN: {
        id: 'NUEVA_JERUSALEN',
        etiqueta: '🏛️ Universo Bíblico · La Nueva Jerusalén',
        corto: '🏛️ Canon Bíblico',
        clase: 'ip-badge-biblico'
      },
      TRILLION_MOMENTS: {
        id: 'TRILLION_MOMENTS',
        etiqueta: '🎨 Colección Bonus · Mundos de Susi & Trillion Moments',
        corto: '✨ Colección Bonus · Trillion Moments',
        clase: 'ip-badge-bonus'
      }
    },
    MODOS_CARRERA: {
      CLASICA: {
        id: 'CLASICA',
        nombre: '🏆 Carrera Clásica',
        metaMonedas: 0,
        metaPoderes: 0,
        desc: 'Compite por el mejor puesto hasta la meta'
      },
      GRAN_PREMIO: {
        id: 'GRAN_PREMIO',
        nombre: '👑 Gran Premio (8 Pistas)',
        metaMonedas: 0,
        metaPoderes: 0,
        desc: 'Campeonato seguido por los 8 circuitos acumulando puntos (15-12-10-8-6-4-2-1)'
      },
      MONEDAS: {
        id: 'MONEDAS',
        nombre: '🪙 Desafío de Monedas',
        metaMonedas: 20,
        metaPoderes: 0,
        desc: 'Reúne 20 monedas en la pista antes de terminar la carrera'
      },
      PODERES: {
        id: 'PODERES',
        nombre: '⚡ Desafío de Poderes',
        metaMonedas: 0,
        metaPoderes: 8,
        desc: 'Activa al menos 8 poderes en carrera y termina en el Top 4'
      }
    },
    ITEMS: {
      TIPOS: [
        'TURBO',
        'HONDA_DAVID',
        'ZARZA_ARDIENTE',
        'ALAS_AGUILA',
        'CARRO_FUEGO',
        'PILOTO_AUTO',
        'ESCUDO',
        'TRUMPET_ONDA',
        'COLUMNA_NUBE'
      ],
      RESPAWN_SEG: 4.5,
      TURBO_MULT: 1.55,
      TURBO_SEG: 3.2,
      ALAS_MULT: 1.82,
      ALAS_SEG: 4.5,
      FUEGO_MULT: 1.68,
      FUEGO_SEG: 4.2,
      PILOTO_AUTO_MULT: 1.68,
      PILOTO_AUTO_SEG: 5.2,
      TROMPETA_RADIO: 17,
      TROMPETA_SEG: 0.82,
      NUBE_RADIO: 4.2,
      NUBE_VIDA_SEG: 18,
      ZARZA_RADIO: 3.6,
      ZARZA_VIDA_SEG: 22,
      PROYECTIL_VEL: 64,
      PROYECTIL_VIDA_SEG: 6.5,
      PROYECTIL_RADIO: 3.2
    },
    RIVALES: {
      CANTIDAD: 7,
      OSCILACION: 3.4
    },
    PERSONAJES: [
      {
        id: 'moises',
        nombre: 'Moisés',
        titulo: 'Libertador del Mar Rojo',
        precio: 0,
        color: 0xd4af37,
        emissive: 0xffaa00,
        estiloVehiculo: 'CARRUAJE_REAL',
        rasgoAvatar: 'BARBA_BLANCA',
        stats: { aceleracion: 1.02, velocidad: 1.02, giro: 1.06 },
        donEspiritual: { nombre: 'Paso por el Mar Rojo', desc: 'Inmune a la ralentización en jardines y arcenes', efecto: 'RESISTENCIA_JARDIN' },
        historia: 'Dios lo llamó para guiar a Israel fuera de Egipto y abrió el Mar Rojo delante de ellos. En la pista, su ventaja evita que el césped frene su marcha.',
        cita: 'Éxodo 14:21-22'
      },
      {
        id: 'miriam',
        nombre: 'Miriam',
        titulo: 'Cántico de Liberación',
        precio: 0,
        color: 0x14b8a6,
        emissive: 0x2dd4bf,
        estiloVehiculo: 'DEPORTIVO_LUZ',
        rasgoAvatar: 'CORONA_DIADEMA',
        stats: { aceleracion: 1.06, velocidad: 1.00, giro: 1.12 },
        donEspiritual: { nombre: 'Cántico de Alabanza', desc: 'Los turbos e impulsos duran 25% más', efecto: 'TURBO_EXTENDIDO' },
        historia: 'Entonó el cántico de alabanza al Señor tras el cruce del Mar Rojo. En carrera, sus impulsos de velocidad se prolongan un 25% más.',
        cita: 'Éxodo 15:20-21'
      },
      {
        id: 'josue',
        nombre: 'Josué',
        titulo: 'Líder Esforzado y Valiente',
        precio: 80,
        color: 0xd97706,
        emissive: 0xfbbf24,
        estiloVehiculo: 'CARRUAJE_GUERRERO',
        rasgoAvatar: 'YELMO_CRESTA',
        stats: { aceleracion: 1.08, velocidad: 1.04, giro: 1.05 },
        donEspiritual: { nombre: 'Firmeza en Jericó', desc: 'El escudo en pista dura el doble y repele impactos', efecto: 'ESCUDO_MEJORADO' },
        historia: 'Sucesor de Moisés a quien Dios mandó esforzarse y ser valiente al entrar a la tierra prometida. En pista, su escudo dura el doble.',
        cita: 'Josué 1:9'
      },
      {
        id: 'rut',
        nombre: 'Rut',
        titulo: 'Lealtad y Providencia',
        precio: 0,
        color: 0xf472b6,
        emissive: 0xfb7185,
        estiloVehiculo: 'DEPORTIVO_LUZ',
        rasgoAvatar: 'CORONA_DIADEMA',
        stats: { aceleracion: 1.10, velocidad: 1.04, giro: 1.16 },
        donEspiritual: { nombre: 'Espigas de Provisión', desc: 'Cada moneda recogida en pista otorga el doble (+2)', efecto: 'DOBLE_MONEDAS' },
        historia: 'Ejemplo bíblico de lealtad y providencia de Dios («Tu pueblo será mi pueblo, y tu Dios mi Dios»), bisabuela del rey David. En pista, cada moneda vale el doble.',
        cita: 'Rut 1:16'
      },
      {
        id: 'capitan_alba',
        universo: 'TRILLION_MOMENTS',
        nombre: 'Capitán del Alba',
        titulo: 'Navegante de Trillion Moments',
        precio: 0,
        color: 0x7c3aed,
        emissive: 0xf472b6,
        estiloVehiculo: 'GALEON_ESTELAR',
        rasgoAvatar: 'TRICORNIO',
        stats: { aceleracion: 1.12, velocidad: 1.08, giro: 1.14 },
        donEspiritual: { nombre: 'Alas del Alba', desc: 'Atrae monedas a mayor distancia y suma +7% de velocidad en turbos', efecto: 'ALAS_ALBA' },
        historia: 'Personaje del cuento «Cristales del Alba» (Trillion Moments), nacido de los dibujos a lápiz de Susi. Su Galeón Estelar une imaginación y asombro por la creación de Dios.',
        cita: 'Salmos 139:9-10 · «Si tomo las alas del alba… aun allí me guiará Tu mano»'
      },
      {
        id: 'david',
        nombre: 'Rey David',
        titulo: 'Pastor y Salmista de Israel',
        precio: 150,
        color: 0x3b82f6,
        emissive: 0x60a5fa,
        estiloVehiculo: 'CARRUAJE_REAL',
        rasgoAvatar: 'CORONA_REAL',
        stats: { aceleracion: 1.14, velocidad: 1.06, giro: 1.12 },
        donEspiritual: { nombre: 'Valor del Pastor', desc: 'Los rebases limpios otorgan un súper impulso extra (+10 monedas)', efecto: 'REBASE_PODEROSO' },
        historia: 'Pastor conforme al corazón de Dios que confió en el Señor frente a Goliat y escribió gran parte de los Salmos. Recibe impulso extra al adelantar rivales.',
        cita: '1 Samuel 17:45'
      },
      {
        id: 'debora',
        nombre: 'Profetisa Débora',
        titulo: 'Jueza bajo la Palmera',
        precio: 190,
        color: 0x10b981,
        emissive: 0x34d399,
        estiloVehiculo: 'DEPORTIVO_LUZ',
        rasgoAvatar: 'CORONA_DIADEMA',
        stats: { aceleracion: 1.12, velocidad: 1.08, giro: 1.16 },
        donEspiritual: { nombre: 'Cántico de Débora', desc: 'Recuperación ultra rápida tras roces y choques', efecto: 'RECUPERACION_CHOQUE' },
        historia: 'Jueza en Israel que llamó al pueblo a confiar en la liberación del Señor. En carrera, se recupera casi al instante tras cualquier choque.',
        cita: 'Jueces 5:12'
      },
      {
        id: 'gedeon',
        nombre: 'Gedeón',
        titulo: 'Antorcha de los Trescientos',
        precio: 230,
        color: 0xf97316,
        emissive: 0xfb923c,
        estiloVehiculo: 'CARRUAJE_GUERRERO',
        rasgoAvatar: 'YELMO_CRESTA',
        stats: { aceleracion: 1.16, velocidad: 1.07, giro: 1.08 },
        donEspiritual: { nombre: 'Antorcha y Cántaro', desc: 'La onda del Shofar tiene +45% de alcance en pista', efecto: 'SHOFAR_AMPLIO' },
        historia: 'Dios usó a Gedeón y a solo trescientos hombres para demostrar que la victoria pertenece únicamente al Señor. Su shofar tiene mayor alcance en pista.',
        cita: 'Jueces 7:20'
      },
      {
        id: 'ester',
        nombre: 'Reina Ester',
        titulo: 'Valor para Esta Hora',
        precio: 280,
        color: 0xec4899,
        emissive: 0xf472b6,
        estiloVehiculo: 'DEPORTIVO_LUZ',
        rasgoAvatar: 'VISOR_FUTURISTA',
        stats: { aceleracion: 1.12, velocidad: 1.10, giro: 1.20 },
        donEspiritual: { nombre: 'Valor Oportuno', desc: 'Mayor probabilidad de obtener Alas de Águila y Ráfagas en las cajas', efecto: 'SUERTE_ITEMS' },
        historia: 'Con oración y valentía, arriesgó su vida para interceder por su pueblo en el momento dispuesto por la providencia de Dios. Obtiene mejores objetos en pista.',
        cita: 'Ester 4:14'
      },
      {
        id: 'sanson',
        nombre: 'Sansón',
        titulo: 'Juez de Fuerza Extraordinaria',
        precio: 330,
        color: 0xb91c1c,
        emissive: 0xf87171,
        estiloVehiculo: 'CARRUAJE_GUERRERO',
        rasgoAvatar: 'YELMO_CRESTA',
        stats: { aceleracion: 1.24, velocidad: 1.14, giro: 0.96 },
        donEspiritual: { nombre: 'Empuje Imparable', desc: 'Velocidad máxima incrementada +8% de base', efecto: 'VELOCIDAD_EXTRA' },
        historia: 'Juez a quien el Espíritu del Señor dio fuerza extraordinaria aun en medio de sus propias debilidades humanas. Destaca por su gran velocidad punta.',
        cita: 'Jueces 14:6'
      },
      {
        id: 'noe',
        nombre: 'Patriarca Noé',
        titulo: 'Constructor del Arca',
        precio: 380,
        color: 0x0284c7,
        emissive: 0x38bdf8,
        estiloVehiculo: 'CARRUAJE_REAL',
        rasgoAvatar: 'BARBA_BLANCA',
        stats: { aceleracion: 1.10, velocidad: 1.12, giro: 1.18 },
        donEspiritual: { nombre: 'Timón Firme', desc: 'Máxima adherencia en curvas y giros cerrados', efecto: 'MAXIMO_AGARRE' },
        historia: 'Halló gracia ante los ojos de Dios y construyó el arca en obediencia antes del diluvio. En pista sobresale por su estabilidad y agarre.',
        cita: 'Génesis 9:13'
      },
      {
        id: 'daniel',
        nombre: 'Profeta Daniel',
        titulo: 'Fiel en Babilonia',
        precio: 440,
        color: 0x6366f1,
        emissive: 0x818cf8,
        estiloVehiculo: 'DEPORTIVO_LUZ',
        rasgoAvatar: 'CORONA_REAL',
        stats: { aceleracion: 1.16, velocidad: 1.14, giro: 1.14 },
        donEspiritual: { nombre: 'Mente Clara', desc: 'Inmune a la niebla y nubes dejadas por los rivales', efecto: 'INMUNE_NUBE' },
        historia: 'Permaneció fiel en oración al Dios vivo aun frente al foso de los leones. En carrera, ninguna nube de tormenta nubla su camino.',
        cita: 'Daniel 6:22'
      },
      {
        id: 'elias',
        nombre: 'Profeta Elías',
        titulo: 'Profeta del Monte Carmelo',
        precio: 500,
        color: 0xef4444,
        emissive: 0xf97316,
        estiloVehiculo: 'CARRUAJE_FUEGO',
        rasgoAvatar: 'BARBA_BLANCA',
        stats: { aceleracion: 1.22, velocidad: 1.17, giro: 1.05 },
        donEspiritual: { nombre: 'Torbellino Veloz', desc: 'El poder Carro de Fuego dura 50% más', efecto: 'FUEGO_EXTENDIDO' },
        historia: 'Profeta celoso por la gloria del único Dios verdadero, llevado al cielo en un torbellino con carros de fuego. Extiende la duración del Carro de Fuego.',
        cita: '2 Reyes 2:11'
      },
      {
        id: 'salomon',
        nombre: 'Rey Salomón',
        titulo: 'Constructor del Templo',
        precio: 570,
        color: 0xeab308,
        emissive: 0xfef08a,
        estiloVehiculo: 'CARRUAJE_REAL',
        rasgoAvatar: 'CORONA_REAL',
        stats: { aceleracion: 1.18, velocidad: 1.18, giro: 1.12 },
        donEspiritual: { nombre: 'Tesoro de Ofir', desc: '+50% monedas adicionales de recompensa al cruzar la meta', efecto: 'BONO_META' },
        historia: 'Pidió a Dios sabiduría antes que riquezas para gobernar con justicia y edificó el templo en Jerusalén. Suma +50% monedas al cruzar la meta.',
        cita: '1 Reyes 3:9'
      },
      {
        id: 'pedro',
        nombre: 'Apóstol Pedro',
        titulo: 'Pescador y Apóstol de Cristo',
        precio: 640,
        color: 0x06b6d4,
        emissive: 0x22d3ee,
        estiloVehiculo: 'DEPORTIVO_LUZ',
        rasgoAvatar: 'BARBA_BLANCA',
        stats: { aceleracion: 1.20, velocidad: 1.16, giro: 1.16 },
        donEspiritual: { nombre: 'Arranque Decidido', desc: 'Aceleración rápida instantánea tras frenar o reanudar', efecto: 'ACEL_INSTANTANEA' },
        historia: 'Pescador llamado por Jesús que dio un paso de fe sobre las aguas y predicó el Evangelio con denuedo en Pentecostés. Acelera al instante tras frenar.',
        cita: 'Mateo 14:29'
      },
      {
        id: 'pablo',
        nombre: 'Apóstol Pablo',
        titulo: 'Apóstol a los Gentiles',
        precio: 720,
        color: 0x8b5cf6,
        emissive: 0xa78bfa,
        estiloVehiculo: 'DEPORTIVO_LUZ',
        rasgoAvatar: 'VISOR_FUTURISTA',
        stats: { aceleracion: 1.22, velocidad: 1.19, giro: 1.15 },
        donEspiritual: { nombre: 'Perseverancia Final', desc: 'Su velocidad aumenta progresivamente en cada vuelta', efecto: 'CARRERA_PROGRESIVA' },
        historia: 'Usó la metáfora de la carrera para llamar a los creyentes a perseverar con los ojos puestos en Cristo. En pista, cierra más rápido cada vuelta.',
        cita: '2 Timoteo 4:7'
      },
      {
        id: 'gabriel',
        nombre: 'Heraldo Gabriel',
        titulo: 'Mensajero de Lucas 1',
        precio: 820,
        color: 0xa855f7,
        emissive: 0xc084fc,
        estiloVehiculo: 'SERAFIN_ALADO',
        rasgoAvatar: 'ALAS_ANGEL',
        stats: { aceleracion: 1.22, velocidad: 1.21, giro: 1.18 },
        donEspiritual: { nombre: 'Vuelo Prolongado', desc: 'El modo de Vuelo Jet dura 2 segundos adicionales en el aire', efecto: 'VUELO_PROLONGADO' },
        historia: 'Inspirado en el ángel que anunció el nacimiento de Juan el Bautista y del Salvador Jesucristo. Su planeo aéreo dura 2 segundos adicionales.',
        cita: 'Lucas 1:19'
      },
      {
        id: 'miguel',
        nombre: 'Príncipe Miguel',
        titulo: 'Inspirado en Daniel y Apocalipsis',
        precio: 950,
        color: 0x2563eb,
        emissive: 0xfacc15,
        estiloVehiculo: 'SERAFIN_ALADO',
        rasgoAvatar: 'YELMO_CRESTA',
        stats: { aceleracion: 1.25, velocidad: 1.23, giro: 1.18 },
        donEspiritual: { nombre: 'Escudo de Inicio', desc: 'Inicia automáticamente cada nueva vuelta con un Escudo activo', efecto: 'ESCUDO_VUELTA' },
        historia: 'Inspirado en el arcángel descrito en Daniel y Apocalipsis como defensor del pueblo de Dios. Empieza cada vuelta protegido por un escudo.',
        cita: 'Apocalipsis 12:7'
      },
      {
        id: 'serafin_uriel',
        nombre: 'Serafín de Luz',
        titulo: 'Inspirado en la Visión de Isaías 6',
        precio: 1100,
        color: 0xfef08a,
        emissive: 0xffffff,
        estiloVehiculo: 'SERAFIN_ALADO',
        rasgoAvatar: 'ALAS_ANGEL',
        stats: { aceleracion: 1.25, velocidad: 1.25, giro: 1.22 },
        donEspiritual: { nombre: 'Equilibrio Supremo', desc: 'Potencia de forma equilibrada velocidad, aceleración y manejo', efecto: 'AURA_SUPREMA' },
        historia: 'Inspirado en la visión de Isaías 6, donde los serafines cubren su rostro y claman «Santo, santo, santo» ante Dios. Su vehículo luminoso destaca por su balance total.',
        cita: 'Isaías 6:2-3'
      },
      {
        id: 'melquisedec',
        nombre: 'Rey Melquisedec',
        titulo: 'Rey de Justicia y Rey de Paz · Leyenda',
        precio: 7500,
        color: 0xffffff,
        emissive: 0xfde047,
        estiloVehiculo: 'SERAFIN_ALADO',
        rasgoAvatar: 'CORONA_REAL',
        stats: { aceleracion: 1.30, velocidad: 1.30, giro: 1.28 },
        donEspiritual: { nombre: 'Corona de Salem', desc: 'Leyenda: +6% velocidad y aceleración, turbos +20% más largos y +50% monedas al cruzar la meta', efecto: 'CORONA_ETERNA' },
        historia: 'Sacerdote del Dios Altísimo y Rey de Salem (Génesis 14), figura bíblica que apunta al sacerdocio eterno de Jesucristo en Hebreos 7. Es el corredor legendario de la galería.',
        cita: 'Génesis 14:18 · Hebreos 7:2'
      }
    ],
    VERSICULOS: [
      {
        texto: '«¿No saben que los que corren en el estadio, todos en verdad corren, pero solo uno obtiene el premio? Corran de tal modo que ganen.»',
        cita: '1 Corintios 9:24 (NBLA)'
      },
      {
        texto: '«Prosigo hacia la meta para obtener el premio del supremo llamamiento de Dios en Cristo Jesús.»',
        cita: 'Filipenses 3:14 (NBLA)'
      },
      {
        texto: '«Pero los que esperan en el Señor renovarán sus fuerzas. Se remontarán con alas como las águilas, correrán y no se cansarán, caminarán y no se fatigarán.»',
        cita: 'Isaías 40:31 (NBLA)'
      },
      {
        texto: '«Por tanto, puesto que tenemos en derredor nuestro tan gran nube de testigos, despojémonos también de todo peso y del pecado que tan fácilmente nos envuelve, y corramos con paciencia la carrera que tenemos por delante.»',
        cita: 'Hebreos 12:1 (NBLA)'
      },
      {
        texto: '«He peleado la buena batalla, he terminado la carrera, he guardado la fe.»',
        cita: '2 Timoteo 4:7 (NBLA)'
      },
      {
        texto: '«Todo lo puedo en Cristo que me fortalece.»',
        cita: 'Filipenses 4:13 (NBLA)'
      },
      {
        texto: '«Las doce puertas eran doce perlas; cada una de las puertas era de una sola perla. La calle de la ciudad era de oro puro, como cristal transparente.»',
        cita: 'Apocalipsis 21:21 (NBLA)'
      },
      {
        texto: '«Después el ángel me mostró un río de agua de vida, resplandeciente como cristal, que salía del trono de Dios y del Cordero.»',
        cita: 'Apocalipsis 22:1 (NBLA)'
      },
      {
        texto: '«Por el camino de Tus mandamientos correré, porque Tú ensancharás mi corazón.»',
        cita: 'Salmos 119:32 (NBLA)'
      },
      {
        texto: '«El que halla esposa halla algo bueno y alcanza el favor del Señor.»',
        cita: 'Proverbios 18:22 (NBLA)'
      },
      {
        texto: '«Las muchas aguas no podrán extinguir el amor, ni los ríos lo apagarán.»',
        cita: 'Cantares 8:7 (NBLA)'
      },
      {
        texto: '«El amor es paciente, es bondadoso. El amor no tiene envidia; el amor no es jactancioso, no es arrogante.»',
        cita: '1 Corintios 13:4 (NBLA)'
      }
    ],
    RECOMPENSAS: {
      POR_POSICION: [120, 90, 70, 50, 35, 25, 18, 12],
      PUNTOS_GRAN_PREMIO: [15, 12, 10, 8, 6, 4, 2, 1],
      RETO_DIA_21_MONEDAS: 350,
      POR_MONEDA: 1
    },
    RELIQUIAS_PISTAS: {
      calles_oro: { id: 'calles_oro', icono: '💎', nombre: 'Perla de las Doce Puertas', t: 0.44, lateral: 8.6, color: 0xfde047 },
      penascos_agua_viva: { id: 'penascos_agua_viva', icono: '🎨', nombre: 'Pincel Dorado de Susi', t: 0.36, lateral: -8.8, color: 0x38bdf8 },
      rio_vida: { id: 'rio_vida', icono: '🌿', nombre: 'Hoja del Árbol de la Vida', t: 0.58, lateral: 8.5, color: 0x34d399 },
      monte_sion: { id: 'monte_sion', icono: '🔥', nombre: 'Antorcha de Sión', t: 0.48, lateral: -8.8, color: 0xfb923c },
      autopista_cielos: { id: 'autopista_cielos', icono: '⭐', nombre: 'Estrella del Alba', t: 0.68, lateral: 8.2, color: 0xf472b6 },
      islas_planeta_azul: { id: 'islas_planeta_azul', icono: '🪐', nombre: 'Anillo del Planeta Azul', t: 0.54, lateral: -8.6, color: 0x60a5fa },
      cristales_alba: { id: 'cristales_alba', icono: '💠', nombre: 'Cristal del Alba', t: 0.52, lateral: 8.7, color: 0xe879f9 },
      finca_sueno: { id: 'finca_sueno', icono: '🍉', nombre: 'Sandía Dorada del Tesoro', t: 0.46, lateral: -8.6, color: 0x4ade80 },
      sendero_estrella: { id: 'sendero_estrella', icono: '🌟', nombre: 'Estrella Dorada de Belén', t: 0.50, lateral: 8.8, color: 0xfacc15 }
    },
    MEDALLAS_TIEMPO_PISTAS: {
      calles_oro: { oro: 92, plata: 112, bronce: 138 },
      penascos_agua_viva: { oro: 122, plata: 146, bronce: 175 },
      rio_vida: { oro: 152, plata: 182, bronce: 218 },
      monte_sion: { oro: 158, plata: 188, bronce: 222 },
      autopista_cielos: { oro: 124, plata: 148, bronce: 178 },
      islas_planeta_azul: { oro: 128, plata: 152, bronce: 182 },
      cristales_alba: { oro: 132, plata: 158, bronce: 190 },
      finca_sueno: { oro: 132, plata: 158, bronce: 190 },
      sendero_estrella: { oro: 98, plata: 120, bronce: 148 }
    },
    ATAJOS_PISTAS: {
      calles_oro: [
        { t: 0.23, lateral: -13.8, nombre: 'Galería de Jaspe' },
        { t: 0.68, lateral: 13.8, nombre: 'Atajo de las Perlas' }
      ],
      penascos_agua_viva: [
        { t: 0.22, lateral: 13.6, nombre: 'Sendero del Risco' },
        { t: 0.66, lateral: -13.8, nombre: 'Paso de la Cascada' }
      ],
      rio_vida: [
        { t: 0.25, lateral: -19.2, nombre: 'Vado del Manantial' },
        { t: 0.69, lateral: 19.0, nombre: 'Claro de los Árboles' }
      ],
      monte_sion: [
        { t: 0.24, lateral: 13.5, nombre: 'Cornisa de Antorchas' },
        { t: 0.67, lateral: -13.5, nombre: 'Senda de las Nubes' }
      ],
      autopista_cielos: [
        { t: 0.30, lateral: -13.8, nombre: 'Corriente de Águila' },
        { t: 0.62, lateral: 13.8, nombre: 'Atajo de los Cielos' }
      ],
      islas_planeta_azul: [
        { t: 0.16, lateral: 13.2, nombre: 'Borde Costero Rápido' },
        { t: 0.56, lateral: -13.2, nombre: 'Atajo de las Palmeras' }
      ],
      cristales_alba: [
        { t: 0.25, lateral: -13.8, nombre: 'Senda de los Cristales' },
        { t: 0.68, lateral: 13.8, nombre: 'Atajo hacia Norewes' }
      ],
      finca_sueno: [
        { t: 0.23, lateral: 14.0, nombre: 'Atajo entre Girasoles' },
        { t: 0.69, lateral: -14.0, nombre: 'Vereda de las Sandías' }
      ],
      sendero_estrella: []
    },
    TRIVIA_BIBLICA: [
      { id: 'tb_1', tags: ['calles_oro'], pregunta: '¿De qué estaban hechas las doce puertas de la Nueva Jerusalén en Apocalipsis 21?', opciones: ['Doce perlas', 'Doce columnas de bronce', 'Doce puertas de cedro'], correcta: 0, nota: 'Cada puerta era de una sola perla y la ciudad resplandece con la gloria de Dios y del Cordero.', cita: 'Apocalipsis 21:21-23' },
      { id: 'tb_2', tags: ['rio_vida', 'penascos_agua_viva'], pregunta: '¿De dónde sale el río de agua de vida en Apocalipsis 22?', opciones: ['De una montaña del norte', 'Del trono de Dios y del Cordero', 'Del mar de Galilea'], correcta: 1, nota: 'Toda vida verdadera y eterna fluye directamente de la presencia de Dios y de Cristo.', cita: 'Apocalipsis 22:1' },
      { id: 'tb_3', tags: ['salomon', 'calles_oro'], pregunta: '¿Qué le pidió el rey Salomón a Dios antes que riquezas o larga vida?', opciones: ['Un ejército invencible', 'Sabiduría para gobernar con justicia', 'Un palacio de oro'], correcta: 1, nota: 'El temor del Señor es el principio de la sabiduría, y Dios se agradó de la petición humilde de Salomón.', cita: '1 Reyes 3:9-12' },
      { id: 'tb_4', tags: ['rut', 'finca_sueno'], pregunta: '¿Qué gran rey de Israel descendió de la familia de Rut y Booz?', opciones: ['El rey Saúl', 'El rey David', 'El rey Ezequías'], correcta: 1, nota: 'En Su providencia, Dios integró a Rut —extranjera fiel— en el linaje de David y del Mesías Jesús.', cita: 'Rut 4:17 · Mateo 1:5' },
      { id: 'tb_5', tags: ['moises', 'miriam'], pregunta: '¿Quién guió a las mujeres de Israel con pandero y cántico tras cruzar el Mar Rojo?', opciones: ['Débora', 'Miriam', 'Ester'], correcta: 1, nota: 'La salvación que Dios obra despierta siempre adoración y gratitud gozosa en Su pueblo.', cita: 'Éxodo 15:20-21' },
      { id: 'tb_6', tags: ['david'], pregunta: 'Cuando David enfrentó a Goliat, ¿en nombre de quién dijo que venía?', opciones: ['En nombre del rey Saúl', 'En nombre del Señor de los ejércitos', 'En nombre de su propia fuerza'], correcta: 1, nota: 'David sabía que la batalla pertenecía al Señor, no a la espada ni a la lanza.', cita: '1 Samuel 17:45-47' },
      { id: 'tb_7', tags: ['pablo', 'monte_sion'], pregunta: '¿Qué metáfora deportiva usó el apóstol Pablo para animar a perseverar en la fe?', opciones: ['Correr en el estadio hacia la meta', 'Navegar sin rumbo fijo', 'Construir torres altas'], correcta: 0, nota: 'Pablo contrasta las coronas pasajeras con la corona incorruptible que Cristo guarda para los Suyos.', cita: '1 Corintios 9:24-25' },
      { id: 'tb_8', tags: ['elias', 'monte_sion'], pregunta: '¿En qué fue llevado al cielo el profeta Elías frente a Eliseo?', opciones: ['En un barco alado', 'En un torbellino con carros y caballos de fuego', 'En una nube de lluvia'], correcta: 1, nota: 'Dios vindicó la fidelidad de Su profeta con una demostración soberana de Su poder.', cita: '2 Reyes 2:11' },
      { id: 'tb_9', tags: ['daniel'], pregunta: '¿Por qué fue arrojado Daniel al foso de los leones?', opciones: ['Por seguir orando a Dios tres veces al día', 'Por escapar de Babilonia', 'Por negarse a pagar tributo'], correcta: 0, nota: 'Daniel prefirió honrar a Dios antes que temer a los hombres, y Dios envió Su ángel para cerrar la boca de los leones.', cita: 'Daniel 6:10, 22' },
      { id: 'tb_10', tags: ['gedeon'], pregunta: '¿Por qué redujo Dios el ejército de Gedeón a solo 300 hombres?', opciones: ['Por falta de lanzas', 'Para que Israel supiera que la victoria era solo de Dios', 'Porque el camino era angosto'], correcta: 1, nota: 'Dios se glorifica mostrando Su poder en nuestra debilidad para que nadie se jacte ante Él.', cita: 'Jueces 7:2-7' },
      { id: 'tb_11', tags: ['ester'], pregunta: '¿Qué frase célebre dijo Mardoqueo a la reina Ester para animarla a interceder?', opciones: ['«¿Quién sabe si para una ocasión como esta has llegado al reino?»', '«Espera hasta el próximo año»', '«Huye de la ciudad esta noche»'], correcta: 0, nota: 'La providencia soberana de Dios coloca a Sus hijos exactamente donde pueden servir con valentía.', cita: 'Ester 4:14' },
      { id: 'tb_12', tags: ['noe'], pregunta: '¿Qué señal puso Dios en las nubes como recordatorio de Su pacto después del diluvio?', opciones: ['Una estrella brillante', 'El arcoíris', 'Una columna de humo'], correcta: 1, nota: 'El arcoíris recuerda la fidelidad de Dios a Sus promesas de misericordia sobre la creación.', cita: 'Génesis 9:13' },
      { id: 'tb_13', tags: ['pedro', 'rio_vida'], pregunta: '¿Qué hizo Jesús de inmediato cuando Pedro empezó a hundirse al dudar sobre el agua?', opciones: ['Extendió Su mano y lo sostuvo', 'Le pidió que nadara solo', 'Lo reprendió desde la orilla'], correcta: 0, nota: 'Aun cuando nuestra fe titubea, la mano misericordiosa de Cristo es poderosa para salvarnos.', cita: 'Mateo 14:30-31' },
      { id: 'tb_14', tags: ['josue'], pregunta: '¿Qué mandato repitió Dios a Josué al iniciar la entrada a la tierra prometida?', opciones: ['«Confía en tus carros de hierro»', '«Sé fuerte y valiente, porque el Señor tu Dios estará contigo»', '«No hables con nadie»'], correcta: 1, nota: 'La verdadera valentía cristiana no nace de arrogancia, sino de la presencia prometida de Dios.', cita: 'Josué 1:9' },
      { id: 'tb_15', tags: ['melquisedec'], pregunta: 'En Hebreos 7, ¿a quién apunta la figura de Melquisedec, Rey de Justicia y de Paz?', opciones: ['Al sacerdocio eterno de Jesucristo', 'Al reinado de Egipto', 'A los jueces de Samaria'], correcta: 0, nota: 'Melquisedec prefigura a Jesús, nuestro Sumo Sacerdote eterno que intercede para siempre por nosotros.', cita: 'Hebreos 7:1-3, 25' },
      { id: 'tb_16', tags: ['serafin_uriel', 'autopista_cielos'], pregunta: '¿Qué claman los serafines ante el trono de Dios en Isaías 6?', opciones: ['«Fuerte, fuerte, fuerte»', '«Santo, santo, santo es el Señor de los ejércitos»', '«Rico, sabio y poderoso»'], correcta: 1, nota: 'La santidad es el único atributo de Dios repetido tres veces en la Escritura; despierta asombro y adoración.', cita: 'Isaías 6:3' },
      { id: 'tb_17', tags: ['penascos_agua_viva'], pregunta: 'Según 1 Corintios 10:4, ¿a quién representaba la Roca espiritual que dio agua en el desierto?', opciones: ['A Moisés', 'A Cristo', 'Al monte Sinaí'], correcta: 1, nota: 'Todo el Antiguo Testamento apunta hacia Jesucristo, el único que sacia la sed eterna del alma.', cita: '1 Corintios 10:4' },
      { id: 'tb_18', tags: ['finca_sueno'], pregunta: 'Según Efesios 5, ¿qué gran misterio refleja el matrimonio cristiano?', opciones: ['El amor fiel y sacrificado de Cristo por Su Iglesia', 'El éxito económico familiar', 'Una tradición únicamente cultural'], correcta: 0, nota: 'Dios diseñó el matrimonio como una parábola viva que señala hacia la entrega amorosa de Jesús.', cita: 'Efesios 5:25, 31-32' },
      { id: 'tb_19', tags: ['cristales_alba', 'capitan_alba'], pregunta: '¿Qué asegura el Salmo 139 aunque tomemos «las alas del alba» hasta lo más remoto?', opciones: ['Que allí nadie nos verá', 'Que aun allí nos guiará y sostendrá la mano de Dios', 'Que el tiempo se detendrá'], correcta: 1, nota: 'No existe lugar en el universo fuera del cuidado soberano y amoroso de nuestro Creador.', cita: 'Salmos 139:9-10' },
      { id: 'tb_20', tags: ['debora'], pregunta: '¿Bajo qué árbol se sentaba la profetisa Débora para juzgar y aconsejar a Israel?', opciones: ['Bajo una palmera', 'Bajo un cedro del Líbano', 'Bajo un olivo antiguo'], correcta: 0, nota: 'Dios levantó a Débora con sabiduría y valor para llamar al pueblo a confiar en Él.', cita: 'Jueces 4:4-5' },
      { id: 'tb_21', tags: ['gabriel', 'autopista_cielos'], pregunta: '¿Qué gran noticia anunció el ángel Gabriel a María en Lucas 1?', opciones: ['El fin del imperio romano', 'El nacimiento de Jesús, el Hijo del Altísimo', 'La reconstrucción de Jericó'], correcta: 1, nota: 'El Evangelio comienza con buenas nuevas de gran gozo: Dios vino a salvar a pecadores en Cristo.', cita: 'Lucas 1:30-33' },
      { id: 'tb_22', tags: ['islas_planeta_azul'], pregunta: '¿Qué declaran los cielos y el firmamento según el Salmo 19:1?', opciones: ['La gloria de Dios y la obra de Sus manos', 'El azar del universo', 'La grandeza humana'], correcta: 0, nota: 'Cada planeta, cielo y paisaje hermoso es un eco de la grandeza infinita del Creador.', cita: 'Salmos 19:1' },
      { id: 'tb_23', tags: ['sanson'], pregunta: '¿Cuál era la verdadera fuente de la fuerza extraordinaria de Sansón?', opciones: ['Sus músculos entrenados', 'El Espíritu del Señor que venía sobre él', 'Su armadura de bronce'], correcta: 1, nota: 'La historia de Sansón nos enseña humildad: sin el Señor, incluso el más fuerte es débil.', cita: 'Jueces 14:6 · 16:20' },
      { id: 'tb_24', tags: ['monte_sion', 'calles_oro'], pregunta: '¿En quién debemos poner los ojos al correr la carrera de la fe en Hebreos 12:2?', opciones: ['En los rivales de la pista', 'En Jesús, el autor y consumador de la fe', 'En nuestros propios méritos'], correcta: 1, nota: 'Cristo no solo marca la meta: Él es quien inicia, sostiene y perfecciona nuestra fe hasta el fin.', cita: 'Hebreos 12:2' },
      { id: 'tb_25', tags: ['miguel', 'autopista_cielos'], pregunta: 'En Judas 9, ¿cómo respondió el arcángel Miguel en lugar de pronunciar un juicio orgulloso?', opciones: ['«El Señor te reprenda»', '«Yo soy el más fuerte»', '«Volveré mañana»'], correcta: 0, nota: 'Aun el arcángel Miguel se somete con humildad a la autoridad soberana de Dios.', cita: 'Judas 1:9' },
      { id: 'tb_26', tags: ['moises', 'penascos_agua_viva'], pregunta: '¿Con qué nombre santo se reveló Dios a Moisés en Éxodo 3, mostrando que Él es eterno y autosuficiente?', opciones: ['«YO SOY EL QUE SOY»', '«El Constructor de Reyes»', '«El Viajero del Desierto»'], correcta: 0, nota: 'Dios no depende de nada ni de nadie; siglos después, Jesús afirmó esa misma eternidad al decir: «Antes que Abraham naciera, yo soy».', cita: 'Éxodo 3:14 · Juan 8:58' },
      { id: 'tb_27', tags: ['calles_oro', 'monte_sion'], pregunta: 'Según Apocalipsis 21:22, ¿por qué no habrá un edificio de templo en la Nueva Jerusalén?', opciones: ['Porque el Señor Dios Todopoderoso y el Cordero son su templo', 'Porque no hubo piedras suficientes', 'Porque se edificará en otra ciudad'], correcta: 0, nota: 'La mayor alegría del cielo no son las calles de oro, sino disfrutar para siempre de la presencia misma de Dios y de Cristo.', cita: 'Apocalipsis 21:22' },
      { id: 'tb_28', tags: ['rio_vida', 'finca_sueno'], pregunta: '¿Qué promesa consoladora hace Dios acerca de las lágrimas y el dolor en Apocalipsis 21:4?', opciones: ['Que aprenderemos a ignorarlos', 'Que Él enjugará toda lágrima y ya no habrá muerte ni dolor', 'Que solo desaparecerán por un año'], correcta: 1, nota: 'Por la victoria de Cristo sobre la muerte, Dios hará nuevas todas las cosas para quienes confían en Él.', cita: 'Apocalipsis 21:4-5' },
      { id: 'tb_29', tags: ['islas_planeta_azul', 'cristales_alba'], pregunta: 'Según Colosenses 1:16, ¿por medio de quién y para quién fueron creadas todas las cosas en el cielo y en la tierra?', opciones: ['Por medio de los ángeles', 'Por medio de Cristo y para Él', 'Por la fuerza de las estrellas'], correcta: 1, nota: 'Jesucristo no es una criatura más: Él es el Creador y Sustentador de todo el universo visible e invisible.', cita: 'Colosenses 1:16-17' },
      { id: 'tb_30', tags: ['pablo', 'pedro', 'david'], pregunta: 'Según Efesios 2:8-9, ¿cómo somos salvos delante de Dios?', opciones: ['Por gracia mediante la fe en Cristo, no por obras', 'Acumulando puntos y méritos propios', 'Por nacer en una familia famosa'], correcta: 0, nota: 'La salvación es un regalo inmerecido de Dios comprado por Jesús en la cruz, para que toda la gloria sea solo Suya.', cita: 'Efesios 2:8-9' }
    ],
    GLOSARIO_BIBLICO: [
      { id: 'gl_nj', icono: '🏛️', termino: 'Nueva Jerusalén', def: 'La ciudad celestial prometida en Apocalipsis donde Dios habitará para siempre con Su pueblo redimido. En el juego las carreras son solo imaginación alegre inspirada en sus imágenes de luz y gozo.', cita: 'Apocalipsis 21:2, 21-23 (NBLA)' },
      { id: 'gl_rio', icono: '💧', termino: 'Río de Agua de Vida', def: 'Imagen bíblica de la vida eterna y plena que fluye directamente del trono de Dios y del Cordero, saciando la sed espiritual del alma.', cita: 'Apocalipsis 22:1 · Juan 4:14 (NBLA)' },
      { id: 'gl_arb', icono: '🌳', termino: 'Árbol de la Vida', def: 'El árbol del huerto del Edén restaurado en la Nueva Creación, símbolo de la comunión eterna con Dios y de la sanidad definitiva de toda aflicción.', cita: 'Génesis 2:9 · Apocalipsis 22:2 (NBLA)' },
      { id: 'gl_sion', icono: '⛰️', termino: 'Monte Sión', def: 'El monte histórico de Jerusalén que en el Nuevo Testamento señala a la ciudad del Dios vivo, la Jerusalén celestial donde reina Cristo.', cita: 'Hebreos 12:22 · Salmos 48:2 (NBLA)' },
      { id: 'gl_cord', icono: '🐑', termino: 'El Cordero', def: 'Título glorioso de Jesucristo: el Hijo de Dios que se entregó como sacrificio perfecto en la cruz para quitar el pecado del mundo y resucitó victorioso.', cita: 'Juan 1:29 · Apocalipsis 5:12 (NBLA)' },
      { id: 'gl_grac', icono: '🕊️', termino: 'Gracia', def: 'El favor inmerecido de Dios hacia pecadores. La salvación no se compra ni se gana acumulando puntos o méritos, sino que se recibe por gracia mediante la fe en Cristo.', cita: 'Efesios 2:8-9 (NBLA)' },
      { id: 'gl_arm', icono: '🛡️', termino: 'Armadura de Dios', def: 'La metáfora del apóstol Pablo sobre descansar en la verdad, la justicia de Cristo, el Evangelio, la fe y la Palabra de Dios frente a la tentación.', cita: 'Efesios 6:10-17 (NBLA)' },
      { id: 'gl_shof', icono: '📯', termino: 'Shofar', def: 'Instrumento bíblico hecho de cuerno usado en Israel para convocar a la adoración, anunciar celebraciones solemnes y dar señal de alerta.', cita: 'Josué 6:4 · Salmos 98:6 (NBLA)' },
      { id: 'gl_melq', icono: '👑', termino: 'Melquisedec', def: '«Rey de justicia y Rey de paz», sacerdote del Dios Altísimo en Génesis 14 que en la carta a los Hebreos prefigura el sacerdocio eterno de Jesús.', cita: 'Génesis 14:18 · Hebreos 7:1-3 (NBLA)' },
      { id: 'gl_ang', icono: '🔥', termino: 'Serafines y Ángeles', def: 'Mensajeros creados por Dios que proclaman Su santidad («Santo, santo, santo») y cumplen Su voluntad; sirven al Señor y nunca deben ser adorados en lugar de Dios.', cita: 'Isaías 6:2-3 · Apocalipsis 22:8-9 (NBLA)' }
    ],
    COSMETICOS: [
      { id: 'estela_clasica', tipo: 'ESTELA', icono: '⚡', nombre: 'Chispas Clásicas', desc: 'Estela clásica que evoluciona de celeste a oro y púrpura al derrapar.', precio: 0, colores: null, muestra: ['#38bdf8', '#fde047', '#c084fc'] },
      { id: 'estela_oro', tipo: 'ESTELA', icono: '✨', nombre: 'Oro de Sión', desc: 'Chispas doradas y marfil resplandecientes en cada curva.', precio: 550, colores: [0xfde047, 0xf59e0b, 0xfffbeb], muestra: ['#fde047', '#f59e0b', '#fffbeb'] },
      { id: 'estela_petalos', tipo: 'ESTELA', icono: '🌸', nombre: 'Pétalos del Jardín', desc: 'Destellos rosa flor y verde esmeralda al derrapar.', precio: 1200, colores: [0xf472b6, 0x34d399, 0xfbcfe8], muestra: ['#f472b6', '#34d399', '#fbcfe8'] },
      { id: 'estela_cristal', tipo: 'ESTELA', icono: '💠', nombre: 'Cristales del Alba', desc: 'Brillos amatista y azul estelar inspirados en Trillion Moments.', precio: 2200, colores: [0xc084fc, 0x38bdf8, 0xe879f9], muestra: ['#c084fc', '#38bdf8', '#e879f9'] },
      { id: 'estela_arcoiris', tipo: 'ESTELA', icono: '🌈', nombre: 'Pacto de Arcoíris', desc: 'Estela vibrante con todos los colores del arcoíris en movimiento.', precio: 3000, colores: [0xef4444, 0xf59e0b, 0xfde047, 0x22c55e, 0x38bdf8, 0xa855f7], muestra: ['#ef4444', '#fde047', '#22c55e', '#38bdf8', '#a855f7'] },
      { id: 'claxon_clasico', tipo: 'CLAXON', icono: '📣', nombre: 'Claxon Arcade', desc: 'Doble toque alegre clásico (pulsa H en carrera).', precio: 0, muestra: ['#7dd3fc', '#fde047'] },
      { id: 'claxon_arpa', tipo: 'CLAXON', icono: '🎶', nombre: 'Arpa de David', desc: 'Arpegio luminoso de 4 notas en Do Mayor (pulsa H).', precio: 650, muestra: ['#fde047', '#fffbeb'] },
      { id: 'claxon_shofar', tipo: 'CLAXON', icono: '📯', nombre: 'Fanfarria Shofar', desc: 'Llamada heroica de quinta y octava para saludar al rebasar.', precio: 1500, muestra: ['#f59e0b', '#fbbf24'] },
      { id: 'claxon_campanas', tipo: 'CLAXON', icono: '🔔', nombre: 'Campanas del Alba', desc: 'Acorde cristalino con eco espacial celestial.', precio: 2400, muestra: ['#c084fc', '#7dd3fc'] },
      { id: 'celeb_clasica', tipo: 'CELEBRACION', icono: '🎆', nombre: 'Fuegos Clásicos', desc: 'Paleta festiva multicolor en la meta.', precio: 0, colores: [0xfde047, 0x38bdf8, 0xf472b6, 0x34d399, 0xc084fc, 0xf97316], muestra: ['#fde047', '#38bdf8', '#f472b6'] },
      { id: 'celeb_dorada', tipo: 'CELEBRACION', icono: '👑', nombre: 'Lluvia Real de Oro', desc: 'Salvas doradas, ámbar y marfil al conquistar el podio.', precio: 850, colores: [0xfde047, 0xf59e0b, 0xfffbeb, 0xfef08a], muestra: ['#fde047', '#f59e0b', '#fffbeb'] },
      { id: 'celeb_finca', tipo: 'CELEBRACION', icono: '🍉', nombre: 'Fiesta de la Finca', desc: 'Fuegos rojo sandía, verde pradera, girasol y rosa.', precio: 1650, colores: [0xef4444, 0x22c55e, 0xfacc15, 0xf472b6], muestra: ['#ef4444', '#22c55e', '#facc15'] },
      { id: 'celeb_aurora', tipo: 'CELEBRACION', icono: '🌌', nombre: 'Aurora Celestial', desc: 'Destellos turquesa polar, esmeralda y amatista estelar.', precio: 2800, colores: [0x38bdf8, 0x34d399, 0xc084fc, 0xf0f9ff], muestra: ['#38bdf8', '#34d399', '#c084fc'] }
    ],
    RACHA_RECOMPENSAS: [50, 65, 80, 100, 125, 150, 200],
    DEVOCIONALES: [
      {
        id: 'dev_1',
        tema: 'Perseverancia en Cristo',
        titulo: 'Puestos los Ojos en Jesús',
        versiculo: '«Por tanto, puesto que tenemos en derredor nuestro tan gran nube de testigos, despojémonos también de todo peso y del pecado que tan fácilmente nos envuelve, y corramos con paciencia la carrera que tenemos por delante, puestos los ojos en Jesús, el autor y consumador de la fe.»',
        cita: 'Hebreos 12:1-2 (NBLA)',
        reflexion: 'No perseveramos mirando nuestra propia fuerza, sino mirando a Cristo: por el gozo puesto delante de Él soportó la cruz. Quien comenzó nuestra fe es fiel para sostenernos hasta la meta.',
        oracion: '«Señor Jesús, autor y consumador de nuestra fe, líbranos de todo pecado que estorba y mantén nuestros ojos firmes en Ti hoy. Amén.»'
      },
      {
        id: 'dev_2',
        tema: 'Amor Nacido del Evangelio',
        titulo: 'El Amor que Fluye de la Cruz',
        versiculo: '«El amor es paciente, es bondadoso. El amor no tiene envidia; el amor no es jactancioso, no es arrogante. Todo lo sufre, todo lo cree, todo lo espera, todo lo soporta.»',
        cita: '1 Corintios 13:4, 7 (NBLA)',
        reflexion: 'El amor bíblico no nace de fuerza de voluntad humana, sino de haber sido amados primero por Dios en Cristo (1 Juan 4:19). Porque Él nos perdonó y nos sirve cada día, podemos amar con paciencia a nuestra familia y prójimo.',
        oracion: '«Padre celestial, llena nuestro corazón con el asombro de Tu amor en Cristo, para que amemos con paciencia y humildad a quienes nos rodean. Amén.»'
      },
      {
        id: 'dev_3',
        tema: 'Suficiencia de Dios',
        titulo: 'Fuerzas Nuevas al Esperar en el Señor',
        versiculo: '«Pero los que esperan en el Señor renovarán sus fuerzas. Se remontarán con alas como las águilas, correrán y no se cansarán, caminarán y no se fatigarán.»',
        cita: 'Isaías 40:31 (NBLA)',
        reflexion: 'Dios nunca se cansa ni se fatiga, y se glorifica cuando reconocemos nuestra debilidad y descansamos en Su poder. Esperar en el Señor significa confiar en Sus promesas antes que en nuestra autosuficiencia.',
        oracion: '«Señor, reconozco que sin Ti nada puedo hacer. Enséñame hoy a esperar en Tu fidelidad y caminar sostenido por Tu gracia. Amén.»'
      },
      {
        id: 'dev_4',
        tema: 'La Armadura de Dios',
        titulo: 'El Escudo de la Fe en Sus Promesas',
        versiculo: '«Sobre todo, tomen el escudo de la fe con el que podrán apagar todos los dardos encendidos del maligno. Tomen también el casco de la salvación, y la espada del Espíritu que es la palabra de Dios.»',
        cita: 'Efesios 6:16-17 (NBLA)',
        reflexion: 'La fe no es optimismo vacío: es confiar en las promesas seguras que Dios compró para Su pueblo mediante la sangre de Cristo. Cuando llegan la tentación o el temor, respondemos con la verdad escrita de Su Palabra.',
        oracion: '«Dios fiel, fortalécenos hoy en el poder de Tu fuerza y guarda nuestra mente con la verdad del Evangelio de Cristo. Amén.»'
      },
      {
        id: 'dev_5',
        tema: 'Suficiencia de la Escritura',
        titulo: 'Lámpara a Mis Pies',
        versiculo: '«Lámpara es a mis pies Tu palabra, y luz para mi camino.»',
        cita: 'Salmos 119:105 (NBLA)',
        reflexion: 'Dios no siempre revela todo el futuro de una vez, pero Su Palabra ilumina con claridad la obediencia de hoy. Meditar en las Escrituras transforma el corazón y nos guía a decisiones que honran a Cristo.',
        oracion: '«Señor, abre hoy mis ojos para ver las maravillas de Tu Palabra y obedecerla con un corazón dispuesto. Amén.»'
      },
      {
        id: 'dev_6',
        tema: 'Sabiduría y Humildad',
        titulo: 'La Sabiduría que Viene de lo Alto',
        versiculo: '«Y si a alguno de ustedes le falta sabiduría, que se la pida a Dios, quien da a todos abundantemente y sin reproche, y le será dada.»',
        cita: 'Santiago 1:5 (NBLA)',
        reflexion: 'El principio de la sabiduría es el temor reverente del Señor. Antes de reaccionar por impulso en una prueba, acudamos con humildad a Dios, quien promete dar sabiduría pura y pacífica a los que confían en Él.',
        oracion: '«Padre sabio y bueno, danos hoy un corazón humilde y prudente para obrar con rectitud y reflejar el carácter de Cristo. Amén.»'
      },
      {
        id: 'dev_7',
        tema: 'Gozo Supremo en Dios',
        titulo: 'El Gozo del Señor es Nuestra Fortaleza',
        versiculo: '«Estén siempre gozosos. Oren sin cesar. Den gracias en todo, porque esta es la voluntad de Dios para ustedes en Cristo Jesús.»',
        cita: '1 Tesalonicenses 5:16-18 (NBLA)',
        reflexion: 'Dios es más glorificado en nosotros cuando estamos más satisfechos en Él. El gozo cristiano no depende de que todo sea cómodo, sino de atesorar a Cristo por encima de cualquier circunstancia.',
        oracion: '«Señor, satisface hoy mi corazón con Tu presencia para que la gratitud y el gozo en Cristo resplandezcan en todo lo que haga. Amén.»'
      },
      {
        id: 'dev_8',
        tema: 'Gracia y Fidelidad',
        titulo: 'Misericordias Nuevas Cada Mañana',
        versiculo: '«Que las misericordias del Señor jamás terminan, pues nunca fallan Sus bondades; son nuevas cada mañana; ¡grande es Tu fidelidad!»',
        cita: 'Lamentaciones 3:22-23 (NBLA)',
        reflexion: 'Nuestra esperanza tras un tropiezo no está en prometer hacerlo mejor solos, sino en la obra terminada de Jesús en la cruz. Por Su misericordia podemos confesar nuestro pecado, recibir perdón y seguir adelante.',
        oracion: '«Señor, gracias porque en Cristo Tu misericordia nunca se agota. Recibo hoy Tu gracia para caminar en obediencia y gratitud. Amén.»'
      },
      {
        id: 'dev_9',
        tema: 'Confianza en Cristo',
        titulo: 'Con la Mirada en el Salvador',
        versiculo: '«"Ven", le dijo Jesús. Y descendiendo Pedro de la barca, caminó sobre las aguas, y fue hacia Jesús.»',
        cita: 'Mateo 14:29 (NBLA)',
        reflexion: 'Pedro no caminó sobre el mar por fuerza propia, sino respondiendo al llamado soberano de Jesús; y cuando dudó, Cristo extendió Su mano para salvarlo. Incluso nuestra fe débil está segura cuando descansa en un Salvador poderoso.',
        oracion: '«Jesús, aumenta nuestra confianza en Ti. Cuando el viento arrecie, recuérdanos que Tu mano poderosa nos sostiene. Amén.»'
      },
      {
        id: 'dev_10',
        tema: 'Obra del Espíritu Santo',
        titulo: 'El Fruto que Produce el Espíritu',
        versiculo: '«Pero el fruto del Espíritu es amor, gozo, paz, paciencia, benignidad, bondad, fidelidad, mansedumbre, dominio propio; contra tales cosas no hay ley.»',
        cita: 'Gálatas 5:22-23 (NBLA)',
        reflexion: 'El carácter cristiano no es un esfuerzo moralista para ganarnos el favor de Dios, sino el fruto que el Espíritu Santo produce cuando permanecemos unidos a Cristo por fe.',
        oracion: '«Espíritu Santo, obra en mí el carácter de Jesús para que hoy abunden el amor, la mansedumbre y el dominio propio para gloria del Padre. Amén.»'
      },
      {
        id: 'dev_11',
        tema: 'Cristo, Nuestro Tesoro',
        titulo: 'Tesoros que No Perecen',
        versiculo: '«Sino acumulen tesoros en el cielo, donde ni la polilla ni la herrumbre destruyen, y donde ladrones no penetran ni roban; porque donde esté tu tesoro, allí estará también tu corazón.»',
        cita: 'Mateo 6:20-21 (NBLA)',
        reflexion: 'Todo trofeo o riqueza terrenal es pasajero; nuestro verdadero tesoro en el cielo es Dios mismo. Cuando atesoramos a Cristo sobre todas las cosas, vivimos con libertad para amar y ser generosos hoy.',
        oracion: '«Señor, libra mi corazón de amar lo pasajero y enséñame a valorar a Cristo como mi mayor tesoro eterno. Amén.»'
      },
      {
        id: 'dev_12',
        tema: 'Matrimonio para Gloria de Dios',
        titulo: 'Una Parábola del Amor de Cristo',
        versiculo: '«El que halla esposa halla algo bueno y alcanza el favor del Señor.»',
        cita: 'Proverbios 18:22 (NBLA)',
        reflexion: 'Según Efesios 5, Dios diseñó el matrimonio cristiano para ser un retrato vivo del amor fiel y sacrificado de Cristo por Su Iglesia. Amar, honrar y perdonar en el hogar es una forma concreta de glorificar a Dios.',
        oracion: '«Padre amado, guarda nuestro matrimonio y nuestra familia para que reflejen fielmente el amor, la pureza y la gracia de Cristo. Amén.»'
      }
    ],
    DESAFIOS_DIARIOS: [
      { id: 'des_1', titulo: '🏁 Carrera Constante', desc: 'Completa al menos 1 carrera hoy', objetivo: 1, tipo: 'CARRERAS', premio: 60 },
      { id: 'des_2', titulo: '🪙 Recolector de Monedas', desc: 'Recoge 10 o más monedas en una sola carrera', objetivo: 10, tipo: 'MONEDAS_UNA', premio: 75 },
      { id: 'des_3', titulo: '🌊 Sendero del Río', desc: 'Corre una carrera en «Río de Agua de Vida»', objetivo: 1, tipo: 'PISTA_RIO', premio: 80 },
      { id: 'des_4', titulo: '✨ Maestro de Poderes', desc: 'Activa 2 o más poderes en una carrera', objetivo: 2, tipo: 'PODERES_CARRERA', premio: 85 },
      { id: 'des_5', titulo: '⛰️ En la Cumbre de Sión', desc: 'Termina en el podio (Top 3) en «Cumbres del Monte Sión»', objetivo: 1, tipo: 'PODIO_SION', premio: 95 },
      { id: 'des_6', titulo: '🔥 Rebase de Victoria', desc: 'Logra al menos 1 gran rebase en cualquier circuito', objetivo: 1, tipo: 'REBASES', premio: 70 },
      { id: 'des_7', titulo: '🎨 Lienzo de Aguas Vivas', desc: 'Corre una carrera en «Peñascos de Agua Viva» (el dibujo de Susi)', objetivo: 1, tipo: 'PISTA_CASCADA_SUSI', premio: 90 }
    ],
    CALIDAD: {
      ALTA: {
        sombras: true,
        pixelRatioMax: 2,
        particulasCielo: 900,
        chunksAdelante: 8,
        chunksAtras: 3,
        maxParticulasPool: 60
      },
      BAJA: {
        sombras: false,
        pixelRatioMax: 1.25,
        particulasCielo: 320,
        chunksAdelante: 8,
        chunksAtras: 2,
        maxParticulasPool: 28
      }
    },
    MULTIJUGADOR_SIM: [
      { nick: 'Hno. David', congregacion: 'Iglesia Central', region: 'Sevilla, ESP', ping: 22, frase: '¡Gloria a Dios en las alturas! 📯' },
      { nick: 'Mateo_Runner', congregacion: 'Gracia y Paz', region: 'Bogotá, COL', ping: 28, frase: '¡Buen rebase hermano! ⚡' },
      { nick: 'Ruth.Grace', congregacion: 'Nueva Vida', region: 'CDMX, MEX', ping: 31, frase: '¡Ánimo a todos en la carrera! ✨' },
      { nick: 'Lucas_Faith', congregacion: 'Comunidad de Fe', region: 'Buenos Aires, ARG', ping: 25, frase: '¡Tremendo turbo hermano! 🔥' },
      { nick: 'Sarah_Joy', congregacion: 'Calvary Chapel', region: 'Miami, USA', ping: 19, frase: '¡Dios bendiga esta pista celestial! 🕊️' },
      { nick: 'Hna. Abigail', congregacion: 'Monte Sión', region: 'Lima, PER', ping: 34, frase: '¡Corramos con paciencia la carrera! 📖' },
      { nick: 'Pastor_Andres', congregacion: 'Río de Vida', region: 'Santiago, CHI', ping: 27, frase: '¡Prosigo al blanco de la victoria! 🏆' },
      { nick: 'Samuel_Luz', congregacion: 'Casa de Oración', region: 'San José, CRI', ping: 29, frase: '¡El gozo del Señor es nuestra fuerza! 🌟' }
    ],
    VERSICULOS_NAVIDAD_NBLA: [
      { id: 'nv_1', cita: 'Salmos 127:3 (NBLA)', texto: '«Un don del Señor son los hijos, y recompensa es el fruto del vientre.»' },
      { id: 'nv_2', cita: 'Lucas 2:11 (NBLA)', texto: '«porque les ha nacido hoy, en la ciudad de David, un Salvador, que es Cristo el Señor.»' },
      { id: 'nv_3', cita: 'Mateo 2:10 (NBLA)', texto: '«Cuando vieron la estrella, se regocijaron mucho con gran alegría.»' },
      { id: 'nv_4', cita: 'Números 6:24-26 (NBLA)', texto: '«El Señor te bendiga y te guarde; el Señor haga resplandecer Su rostro sobre ti, y tenga de ti misericordia; el Señor alce sobre ti Su rostro, y te dé paz.»' },
      { id: 'nv_5', cita: 'Proverbios 22:6 (NBLA)', texto: '«Instruye al niño en el camino que debe andar, y aun cuando sea viejo no se apartará de él.»' },
      { id: 'nv_6', cita: 'Lucas 2:14 (NBLA)', texto: '«Gloria a Dios en las alturas, y en la tierra paz entre los hombres en quienes Él se complace.»' },
      { id: 'nv_7', cita: 'Isaías 9:6 (NBLA)', texto: '«Porque un Niño nos ha nacido, un Hijo nos ha sido dado, y la soberanía reposará sobre Sus hombros. Y se llamará Su nombre Admirable Consejero, Dios Poderoso, Padre Eterno, Príncipe de Paz.»' },
      { id: 'nv_8', cita: 'Mateo 1:23 (NBLA)', texto: '«He aquí, la virgen concebirá y dará a luz un Hijo, y le pondrán por nombre Emmanuel», que traducido significa: «Dios con nosotros».' },
      { id: 'nv_9', cita: 'Juan 1:5 (NBLA)', texto: '«La Luz brilla en las tinieblas, y las tinieblas no la comprendieron.»' },
      { id: 'nv_10', cita: 'Juan 8:12 (NBLA)', texto: '«Yo soy la Luz del mundo; el que me sigue no andará en tinieblas, sino que tendrá la Luz de la vida.»' },
      { id: 'nv_11', cita: 'Juan 1:14 (NBLA)', texto: '«El Verbo se hizo carne, y habitó entre nosotros, y vimos Su gloria, gloria como del unigénito del Padre, lleno de gracia y de verdad.»' },
      { id: 'nv_12', cita: 'Santiago 1:17 (NBLA)', texto: '«Toda buena dádiva y todo don perfecto viene de lo alto, desciende del Padre de las luces, con el cual no hay cambio ni sombra de variación.»' },
      { id: 'nv_13', cita: 'Salmos 128:3 (NBLA)', texto: '«Tu mujer será como fecunda vid en el interior de tu casa; tus hijos como plantas de olivo alrededor de tu mesa.»' },
      { id: 'nv_14', cita: 'Proverbios 17:6 (NBLA)', texto: '«Corona de los ancianos son los nietos, y la gloria de los hijos son sus padres.»' },
      { id: 'nv_15', cita: '3 Juan 1:4 (NBLA)', texto: '«No tengo mayor gozo que este: oír que mis hijos andan en la verdad.»' }
    ],
    ALMACENAMIENTO_KEY: 'celestial_kart_v1'
  };

  window.CK.CONFIG = deepFreeze(config);

  /**
   * Detecta si el juego se abrió en la «Edición Regalo para Susi» mediante
   * enlace dedicado (?para=susi, ?susi=1, ?edicion=susi o #para=susi),
   * o en la «Edición Pública / Familiar» por defecto.
   */
  window.CK.esEdicionRegaloSusi = function () {
    try {
      var qs = (window.location && window.location.search) ? window.location.search.toLowerCase() : '';
      var hash = (window.location && window.location.hash) ? window.location.hash.toLowerCase() : '';
      var combo = qs + ' ' + hash;
      return (
        combo.indexOf('para=susi') !== -1 ||
        combo.indexOf('susi=1') !== -1 ||
        combo.indexOf('edicion=susi') !== -1
      );
    } catch (e) {
      return false;
    }
  };

  /**
   * Permite reabrir siempre el sobre sorpresa inicial usando ?para=susi&sobre=1
   * (útil para probar o volver a entregar el regalo sin borrar localStorage).
   */
  window.CK.forzarSobreRegalo = function () {
    try {
      var qs = (window.location && window.location.search) ? window.location.search.toLowerCase() : '';
      var hash = (window.location && window.location.hash) ? window.location.hash.toLowerCase() : '';
      var combo = qs + ' ' + hash;
      return combo.indexOf('sobre=1') !== -1;
    } catch (e) {
      return false;
    }
  };
})();
