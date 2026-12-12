/**
 * @fileoverview BLESS KART — Modo Historia, Capítulos y Crónicas de Amor (window.CK.Story)
 * @module CK.Story
 *
 * Orden de carga en index.html: #10.
 * Requiere: CK.CONFIG, CK.Storage, CK.HUD.
 * Consumido por: Game y HUD.
 *
 * Responsabilidades:
 *   - Define los 5 capítulos progresivos de la campaña (pista, vueltas, objetivo y carta narrativa).
 *   - Evalúa cumplimiento de metas al concluir cada carrera de historia y desbloquea recompensas.
 *   - Emite susurros discretos en carrera (vueltas, liderato) y gestiona las Crónicas/Cartas.
 *
 * Invariante de seguridad: todo contenido dinámico insertado en HTML debe pasar por `escaparHTMLStory()`.
 */
(function () {
  'use strict';

  window.CK = window.CK || {};

  function escaparHTMLStory(valor) {
    return String(valor == null ? '' : valor)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var CAPITULOS = [
    {
      id: 'cap_1',
      numero: 1,
      titulo: 'Las Puertas de Perla',
      subtitulo: 'Dos son mejores que uno · El inicio del recorrido',
      pistaId: 'calles_oro',
      nombrePista: '1. Calles de Oro (Metrópoli de Jaspe)',
      vueltas: 3,
      tipoMision: 'CLASICA',
      puestoObjetivo: 3,
      descObjetivo: 'Llega en el Top 3 (1º, 2º o 3º Lugar)',
      premioMonedas: 150,
      insignia: '🚪 Peregrino de la Puerta de Perla',
      icono: '✨',
      versiculoClave: '«Más valen dos que uno solo, pues tienen mejor pago por su trabajo. Y si alguien puede prevalecer contra el que está solo, dos lo resistirán. Un cordel de tres hilos no se rompe fácilmente.»',
      citaBiblica: 'Eclesiastés 4:9, 12 (NBLA)',
      invitacionReal: {
        titulo: '🌟 Bienvenida a la Aventura, Susi',
        texto: 'Una Nueva Jerusalén llena de color, música y velocidad te espera. ¡Toma el volante y disfruta esta travesía!'
      },
      prologo: 'Comienza el recorrido frente a las puertas de perla (Apocalipsis 21:21). Inspirados por la gran nube de testigos de la Escritura (Hebreos 12:1), mantenemos los ojos puestos en Jesús y avanzamos con constancia hasta la meta.',
      cartaAmor: '«Mi amada Susi: este juego nació como un regalo para celebrar nuestro primer año de matrimonio. Gracias a Dios por caminar juntos con Cristo como nuestro fundamento.» — Efraín',
      oracionCapitulo: '«Señor Jesús, ayúdanos a correr cada día con los ojos puestos en Ti y con gratitud por Tu gracia. Amén.»',
      epilogoVictoria: '¡Excelente comienzo! Has cruzado las avenidas de oro en el podio. Más adelante te esperan unos acantilados dorados y una gran cascada azul muy especial...',
      rivalLider: 'Moisés',
      fraseRival: '«No teman; estén firmes y vean la salvación que el Señor hará hoy por ustedes.» (Éxodo 14:13, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🌸', texto: '¡Arrancamos con todo!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta hacia la meta!' }
      }
    },
    {
      id: 'cap_lienzo',
      numero: 2,
      titulo: 'Los Peñascos de Agua Viva · El Lienzo de Susi',
      subtitulo: 'Riscos dorados, hierba fresca y la cascada inspirada en la pintura de Susi',
      pistaId: 'penascos_agua_viva',
      nombrePista: '2. Peñascos de Agua Viva (Lienzo de Susi)',
      vueltas: 4,
      tipoMision: 'CLASICA',
      puestoObjetivo: 2,
      descObjetivo: 'Llega en el Top 2 (1º o 2º Lugar)',
      premioMonedas: 200,
      insignia: '🎨 Pintora de Aguas Vivas (Lienzo de Susi)',
      icono: '🎨',
      versiculoClave: '«Partió las rocas en el desierto, y les dio agua tan abundante como las profundidades del océano; hizo salir corrientes de la peña, e hizo descender aguas como ríos.»',
      citaBiblica: 'Salmos 78:15-16 (NBLA)',
      prologo: 'Esta pista recrea en 3D los riscos dorados y la cascada azul pintados por Susi. Como en el desierto Dios partió la roca para dar agua a Su pueblo, toda belleza y provisión apuntan a Cristo, la Roca que nos sustenta (1 Corintios 10:4).',
      cartaAmor: '«Susi: ver cuánto disfrutas pintar me inspiró a llevar tu cuadro de los peñascos y la cascada a esta pista 3D. ¡Disfruta correr dentro de tu propio dibujo!» — Efraín',
      oracionCapitulo: '«Señor Creador, gracias por la belleza de Tu creación y por los talentos artísticos que nos concedes para Tu gloria. Amén.»',
      epilogoVictoria: '¡Gran carrera entre los Peñascos de Agua Viva! Corriente abajo, estas aguas desembocan en el sereno Río de Agua de Vida.',
      rivalLider: 'Reina Ester',
      fraseRival: '«El Señor es mi roca, mi baluarte y mi libertador; Mi Dios, mi roca en quien me refugio.» (Salmos 18:2, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🎨', texto: '¡Mira la pintura hecha pista 3D!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta por la cascada!' }
      }
    },
    {
      id: 'cap_2',
      numero: 3,
      titulo: 'El Río de Agua de Vida',
      subtitulo: 'Renueva tus fuerzas en el gozo del Señor',
      pistaId: 'rio_vida',
      nombrePista: '3. Río de Agua de Vida (Bosques y Cascadas)',
      vueltas: 4,
      tipoMision: 'CLASICA',
      puestoObjetivo: 2,
      descObjetivo: 'Llega en el Top 2 (1º o 2º Lugar)',
      premioMonedas: 260,
      insignia: '🌊 Amor sobre las Aguas de Vida',
      icono: '🕊️',
      versiculoClave: '«Después el ángel me mostró un río de agua de vida, resplandeciente como cristal, que salía del trono de Dios y del Cordero.»',
      citaBiblica: 'Apocalipsis 22:1 (NBLA)',
      prologo: 'Entre bosques y cascadas recordamos que solo Cristo es la fuente de agua viva que satisface verdaderamente el alma (Juan 7:37-38). Toma cada curva con dominio propio y avanza con el gozo del Señor como tu fuerza.',
      cartaAmor: '«Susi: gracias a Dios por tu paciencia y compañerismo. Cuando el hogar se edifica sobre Cristo, ninguna dificultad logra apagar el amor que Él sostiene.» — Efraín',
      oracionCapitulo: '«Padre celestial, satisface nuestra alma en Cristo para que vivamos con paz, paciencia y alegría verdadera. Amén.»',
      epilogoVictoria: '¡Victoria sobre las curvas del Río de Vida! Antes de subir al Monte Sión, te espera una prueba especial de precisión con monedas y poderes.',
      rivalLider: 'Rey David',
      fraseRival: '«El Señor es mi pastor, nada me faltará. Junto a aguas de reposo me conduce.» (Salmos 23:1-2, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🌸', texto: '¡A disfrutar las curvas del río!' },
        mitad: { speaker: 'Susi', avatar: '🌸', texto: '¡Vamos a mitad del camino!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta hacia la meta!' }
      }
    },
    {
      id: 'cap_extra',
      numero: 4,
      titulo: 'Prueba Especial: Monedas y Poderes',
      subtitulo: 'Capítulo extra · Atención, dominio propio y estrategia en pista',
      pistaId: 'calles_oro',
      nombrePista: '1. Calles de Oro (Prueba Especial)',
      vueltas: 3,
      tipoMision: 'MONEDAS_PODERES',
      metaMonedas: 18,
      metaPoderes: 5,
      puestoObjetivo: 4,
      descObjetivo: 'Reúne 18 monedas, usa 5 poderes y termina en Top 4',
      premioMonedas: 280,
      insignia: '🪙 Explorador de Monedas y Poderes',
      icono: '🪙',
      versiculoClave: '«Lámpara es a mis pies Tu palabra, y luz para mi camino.»',
      citaBiblica: 'Salmos 119:105 (NBLA)',
      prologo: 'Antes de la cumbre final, toca demostrar observación y templanza: recoge al menos 18 monedas, aprovecha 5 poderes con buen criterio y cruza la meta en el Top 4.',
      cartaAmor: '«Así como aquí conviene fijarse en cada detalle del camino, demos siempre gracias a Dios por las pequeñas alegrías de cada día.» — Efraín',
      oracionCapitulo: '«Señor, guíanos hoy con la luz de Tu Palabra para obrar con sabiduría y gratitud. Amén.»',
      epilogoVictoria: '¡Prueba especial superada! Has combinado estrategia, precisión y velocidad. Ahora sí: frente a ti se alzan las Cumbres del Monte Sión.',
      rivalLider: 'Reina Ester',
      fraseRival: '«Estén siempre gozosos. Oren sin cesar. Den gracias en todo, porque esta es la voluntad de Dios para ustedes en Cristo Jesús.» (1 Tesalonicenses 5:16-18, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🪙', texto: '¡A juntar monedas y poderes!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta de la prueba!' }
      }
    },
    {
      id: 'cap_3',
      numero: 5,
      titulo: 'La Cumbre del Monte Sión',
      subtitulo: 'La etapa final · Con los ojos en el supremo llamamiento en Cristo',
      pistaId: 'monte_sion',
      nombrePista: '4. Cumbres del Monte Sión (Jardines Colgantes)',
      vueltas: 5,
      tipoMision: 'CLASICA',
      puestoObjetivo: 1,
      descObjetivo: '¡Conquista el 1º Lugar Absoluto!',
      premioMonedas: 500,
      insignia: '👑 Fin de la Jornada · Monte Sión',
      icono: '🏆',
      versiculoClave: '«He peleado la buena batalla, he terminado la carrera, he guardado la fe. En el futuro me está reservada la corona de justicia que el Señor, el Juez justo, me entregará en aquel día; y no solo a mí, sino también a todos los que aman Su venida.»',
      citaBiblica: '2 Timoteo 4:7-8 (NBLA)',
      prologo: 'Llegas a la etapa final. En Efesios 5, la Escritura enseña que el matrimonio cristiano es una parábola pasajera que apunta al amor infinito de Cristo por Su Iglesia. Corre esta última pista con gozo, recordando que la corona incorruptible no se gana por mérito propio, sino por la gracia de Jesús.',
      cartaAmor: '«¡Feliz 1.er Aniversario, mi amada Susi (21/11/2026)! Doy gracias a Dios por este primer año juntos. Que nuestro matrimonio refleje siempre la gracia de Cristo, corriendo juntos la vida hasta el día en que lo veamos cara a cara. ¡Te amo!» — Efraín',
      oracionCapitulo: '«Señor Jesús, Tú eres nuestro tesoro supremo y nuestra meta eterna. Que nuestra vida y nuestro hogar te den gloria siempre. Amén.»',
      epilogoVictoria: '¡Temporada 1 conquistada en el Monte Sión! Has completado los cinco capítulos clásicos de la Gran Jornada. Ahora se abre la Temporada 2 rumbo a la Autopista de los Cielos y los Mundos Especiales.',
      rivalLider: 'Apóstol Pablo',
      fraseRival: '«Prosigo hacia la meta para obtener el premio del supremo llamamiento de Dios en Cristo Jesús.» (Filipenses 3:14, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🌸', texto: '¡A darlo todo en la cumbre!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta de la Temporada 1!' }
      }
    },
    {
      id: 'cap_6',
      numero: 6,
      temporada: 2,
      titulo: 'Temporada 2 · Alas sobre las Nubes',
      subtitulo: 'Vuelo prolongado entre 12 anillos aéreos y acción sobre los cielos',
      pistaId: 'autopista_cielos',
      nombrePista: '5. Autopista de los Cielos (Vuelo y Disparos)',
      vueltas: 4,
      tipoMision: 'CLASICA',
      puestoObjetivo: 2,
      descObjetivo: 'Llega en el Top 2 (1º o 2º Lugar)',
      premioMonedas: 320,
      insignia: '✈️ Piloto de las Alturas (T2 · Cap. 6)',
      icono: '✈️',
      versiculoClave: '«Pero los que esperan en el Señor renovarán sus fuerzas. Se remontarán con alas como las águilas, correrán y no se cansarán, caminarán y no se fatigarán.»',
      citaBiblica: 'Isaías 40:31 (NBLA)',
      prologo: 'Comienza la Temporada 2 por encima de las nubes. Aprovecha las 3 rampas de vuelo jet y los anillos celestes, recordando que nuestra verdadera fuerza nunca viene de autosuficiencia, sino de esperar con fe en el Señor.',
      cartaAmor: '«Susi: así como esta pista se eleva sobre las nubes, le pido a Dios que nos dé siempre perspectiva eterna para mirar cada reto desde Su fidelidad.» — Efraín',
      oracionCapitulo: '«Señor todopoderoso, renueva hoy nuestras fuerzas para caminar en obediencia y gozo descansando en Tus promesas. Amén.»',
      epilogoVictoria: '¡Vuelo magistral sobre la Autopista de los Cielos! En el horizonte azul ya se distinguen las islas flotantes del Planeta Azul.',
      rivalLider: 'Arcángel Gabriel',
      fraseRival: '«Porque ninguna cosa será imposible para Dios.» (Lucas 1:37, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '✈️', texto: '¡Arranca la Temporada 2 en los cielos!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta entre los anillos!' }
      }
    },
    {
      id: 'cap_7',
      numero: 7,
      temporada: 2,
      titulo: 'Temporada 2 · Horizontes del Planeta Azul',
      subtitulo: 'Viaducto costero rojo y blanco, islas con palmeras y planeta anillado',
      pistaId: 'islas_planeta_azul',
      nombrePista: '6. Islas del Planeta Azul (Pista de Susi)',
      vueltas: 4,
      tipoMision: 'CLASICA',
      puestoObjetivo: 2,
      descObjetivo: 'Llega en el Top 2 (1º o 2º Lugar)',
      premioMonedas: 360,
      insignia: '🪐 Navegante del Planeta Azul (T2 · Cap. 7)',
      icono: '🪐',
      versiculoClave: '«Los cielos proclaman la gloria de Dios, y el firmamento anuncia la obra de Sus manos.»',
      citaBiblica: 'Salmos 19:1 (NBLA)',
      prologo: 'Inspirada en una pintura de Susi, esta pista recorre un viaducto sobre un mar de nubes frente a un planeta azul anillado. Toda belleza creada —real o imaginada— es un eco pequeño de la gloria infinita de nuestro Creador.',
      cartaAmor: '«Susi: ver tus islas, palmeras y ese planeta azul convertidos en circuito me llena de alegría. ¡Disfruta cada curva del viaducto!» — Efraín',
      oracionCapitulo: '«Padre Creador, al contemplar los cielos y el mar te alabamos por Tu sabiduría y hermosura infinitas. Amén.»',
      epilogoVictoria: '¡Gran triunfo sobre el viaducto del Planeta Azul! Un portal estelar se abre ahora hacia el cuento de Cristales del Alba.',
      rivalLider: 'Noé',
      fraseRival: '«Establezco Mi pacto con ustedes... He puesto Mi arco en las nubes.» (Génesis 9:11, 13, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🪐', texto: '¡Mira el planeta azul sobre las olas!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta por las islas!' }
      }
    },
    {
      id: 'cap_8',
      numero: 8,
      temporada: 2,
      titulo: 'Temporada 2 · Senderos de Cristales del Alba',
      subtitulo: 'Prueba combinada por Buris Lao, Norewes y Bismen (Trillion Moments)',
      pistaId: 'cristales_alba',
      nombrePista: '7. Cristales del Alba (Trillion Moments · Susi)',
      vueltas: 4,
      tipoMision: 'MONEDAS_PODERES',
      puestoObjetivo: 3,
      metaMonedas: 20,
      metaPoderes: 5,
      descObjetivo: 'Reúne 20 monedas, activa 5 poderes y llega Top 3',
      premioMonedas: 420,
      insignia: '💠 Explorador del Alba (T2 · Cap. 8)',
      icono: '💠',
      versiculoClave: '«Si tomo las alas del alba, y si habito en lo más remoto del mar, aun allí me guiará Tu mano, y me asirá Tu diestra.»',
      citaBiblica: 'Salmos 139:9-10 (NBLA)',
      prologo: 'Los seis dibujos de Susi cobran vida entre la Puerta Dimensional, la Cruz del valle, la Casa-Árbol y el Galeón Volador. Demuestra pericia reuniendo 20 monedas y usando 5 poderes mientras llegas en el podio.',
      cartaAmor: '«Susi: traer a 3D tus seis dibujos de Trillion Moments es un homenaje a tu creatividad. Que nunca dejemos de maravillarnos por el cuidado de Dios.» — Efraín',
      oracionCapitulo: '«Señor, gracias porque en cualquier camino o estación de la vida Tu mano fiel nos sostiene y nos guía. Amén.»',
      epilogoVictoria: '¡Prueba de Cristales del Alba superada con maestría! Solo resta el gran final de Temporada 2 en la soñada Finca del Amor.',
      rivalLider: 'Capitán del Alba',
      fraseRival: '«Lámpara es a mis pies Tu palabra, y luz para mi camino.» (Salmos 119:105, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '💠', texto: '¡Monedas y poderes rumbo a Norewes!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta bajo las lunas gemelas!' }
      }
    },
    {
      id: 'cap_9',
      numero: 9,
      temporada: 2,
      titulo: 'Temporada 2 · Cosecha de Gratitud (Gran Final)',
      subtitulo: 'La Finca del Amor · Mi Especial Tesoro · Cierre de las Dos Temporadas',
      pistaId: 'finca_sueno',
      nombrePista: '8. Finca del Amor · Mi Especial Tesoro (Bonus)',
      vueltas: 4,
      tipoMision: 'CLASICA',
      puestoObjetivo: 1,
      descObjetivo: '¡Conquista el 1º Lugar Absoluto!',
      premioMonedas: 650,
      insignia: '🍉 Corona de Temporada 2 · Finca del Amor',
      icono: '🍉',
      versiculoClave: '«Entren por Sus puertas con acción de gracias, y a Sus atrios con alabanza. Denle gracias, bendigan Su nombre. Porque el Señor es bueno; para siempre es Su misericordia.»',
      citaBiblica: 'Salmos 100:4-5 (NBLA)',
      prologo: 'Has llegado al capítulo final de las dos temporadas entre huertas de sandías, girasoles, el molino azul y el granero rojo. Corre con el corazón rebosante de gratitud por la bondad de Dios y conquista el primer lugar.',
      cartaAmor: '«Mi amada Susi: nuestra casa soñada en el campo, las sandías de tu tarjeta y cada día a tu lado son regalos inmerecidos del Señor. ¡Gracias por este primer año, mi especial tesoro!» — Efraín',
      oracionCapitulo: '«Padre bueno, toda buena dádiva desciende de Ti. Recibe nuestra gratitud y haz de nuestra vida una cosecha para la gloria de Cristo. Amén.»',
      epilogoVictoria: '¡Temporada 2 conquistada en la Finca del Amor! Has completado los 9 capítulos clásicos y ahora se abre la Temporada 3: Travesías Extendidas y Contemplativas para saborear cada mundo con calma.',
      rivalLider: 'Rey Melquisedec',
      fraseRival: '«Bendito sea el Dios Altísimo, creador del cielo y de la tierra.» (Génesis 14:19-20, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🍉', texto: '¡Gran final de Temporada 2 en la Finca!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta hacia la Temporada 3!' }
      }
    },
    {
      id: 'cap_10',
      numero: 10,
      temporada: 3,
      titulo: 'Temporada 3 · Gran Travesía en la Finca del Amor',
      subtitulo: '8 vueltas contemplativas sin ataques explosivos · Explora cada rincón de nuestro mejor mundo',
      pistaId: 'finca_sueno',
      nombrePista: '8. Finca del Amor · Travesía Escénica (8 v.)',
      vueltas: 8,
      modoTranquilo: true,
      sinCazador: true,
      tipoMision: 'CLASICA',
      puestoObjetivo: 4,
      descObjetivo: 'Completa las 8 vueltas en Top 4 (Modo Contemplativo · Sin explosiones)',
      premioMonedas: 550,
      insignia: '🌻 Peregrino Contemplativo (T3 · Cap. 10)',
      icono: '🌻',
      versiculoClave: '«¡Cuán numerosas son Tus obras, oh Señor! Con sabiduría las has hecho todas; llena está la tierra de Tus posesiones.»',
      citaBiblica: 'Salmos 104:24 (NBLA)',
      prologo: 'Bienvenido a la Temporada 3. Esta carrera larga de 8 vueltas baja el ritmo de combate —sin proyectiles ni trampas explosivas— para que contemples con paz la Casa Soñada, la casita de paja, el molino azul, las huertas de sandías y girasoles y el ciclo completo del día hasta la noche estrellada.',
      cartaAmor: '«Mi amada Susi: quise que tuvieras un recorrido largo y sin prisas por nuestra Finca del Amor para mirar cada flor, cada sandía y agradecer juntos a Dios por Su fidelidad.» — Efraín',
      oracionCapitulo: '«Señor Creador, enséñanos a detenernos con gratitud para contemplar Tu bondad en las obras de Tus manos. Amén.»',
      epilogoVictoria: '¡Qué hermosa travesía de 8 vueltas por la Finca del Amor! Ahora el camino contemplativo nos lleva a las tierras estelares de Cristales del Alba.',
      rivalLider: 'Rut',
      fraseRival: '«El Señor te recompensará por tu obra, y tu remuneración será completa de parte del Señor.» (Rut 2:12, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🌻', texto: '¡Sin prisas ni explosiones: a disfrutar la Finca!' },
        mitad: { speaker: 'Susi', avatar: '🍉', texto: '¡Mitad de la travesía! Mira cómo cambia la luz del cielo.' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta bajo las estrellas de la Finca!' }
      }
    },
    {
      id: 'cap_11',
      numero: 11,
      temporada: 3,
      titulo: 'Temporada 3 · Expedición Panorámica del Alba',
      subtitulo: '7 vueltas serenas por Buris Lao, Norewes y Bismen sin trampas explosivas',
      pistaId: 'cristales_alba',
      nombrePista: '7. Cristales del Alba · Expedición Larga (7 v.)',
      vueltas: 7,
      modoTranquilo: true,
      sinCazador: true,
      tipoMision: 'MONEDAS_PASEO',
      metaMonedas: 30,
      puestoObjetivo: 4,
      descObjetivo: 'Reúne 30 monedas y termina en Top 4 (7 vueltas · Sin explosiones)',
      premioMonedas: 600,
      insignia: '✨ Cronista del Alba (T3 · Cap. 11)',
      icono: '✨',
      versiculoClave: '«Cuando veo Tus cielos, obra de Tus dedos, la luna y las estrellas que Tú has establecido, digo: ¿Qué es el hombre para que de él te acuerdes?»',
      citaBiblica: 'Salmos 8:3-4 (NBLA)',
      prologo: 'Una expedición larga y pacífica de 7 vueltas por los seis monumentos de Cristales del Alba. Sin ataques agresivos, disfruta cada puente de madera, la Puerta Dimensional, la Cruz del valle, la Casa-Árbol, la Ciudadela y el Galeón Volador mientras reúnes 30 monedas.',
      cartaAmor: '«Susi: caminar despacio por los mundos que nacieron de tus dibujos de Trillion Moments es un regalo para el alma. ¡Gracias por tu imaginación y tu fe!» — Efraín',
      oracionCapitulo: '«Padre celestial, maravillados por Tu grandeza y cuidado, te damos gloria por el regalo de la salvación en Cristo. Amén.»',
      epilogoVictoria: '¡Expedición del Alba completada con serenidad y maestría! El siguiente desafío eleva el vuelo sobre las Islas del Planeta Azul.',
      rivalLider: 'Capitán del Alba',
      fraseRival: '«Alzaré mis ojos a los montes; ¿de dónde vendrá mi ayuda? Mi ayuda viene del Señor.» (Salmos 121:1-2, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '✨', texto: '¡7 vueltas serenas para admirar cada monumento del Alba!' },
        mitad: { speaker: 'Susi', avatar: '💠', texto: '¡Mitad de la expedición por Norewes y Bismen!' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta bajo las lunas gemelas!' }
      }
    },
    {
      id: 'cap_12',
      numero: 12,
      temporada: 3,
      titulo: 'Temporada 3 · Resistencia sobre el Planeta Azul',
      subtitulo: '6 vueltas de gran fondo por el viaducto costero, palmeras y vuelos largos',
      pistaId: 'islas_planeta_azul',
      nombrePista: '6. Islas del Planeta Azul · Gran Fondo (6 v.)',
      vueltas: 6,
      tipoMision: 'CLASICA',
      puestoObjetivo: 2,
      descObjetivo: 'Llega en el Top 2 (1º o 2º Lugar) en 6 vueltas',
      premioMonedas: 680,
      insignia: '🌊 Navegante de Fondo (T3 · Cap. 12)',
      icono: '🌊',
      versiculoClave: '«En el glorioso esplendor de Tu majestad, y en Tus obras maravillosas meditaré.»',
      citaBiblica: 'Salmos 145:5 (NBLA)',
      prologo: 'Retomamos la emoción competitiva en una prueba de resistencia de 6 vueltas sobre el mar de nubes y las islas flotantes del Planeta Azul. Domina las rampas aéreas, encadena turbos y alcanza el Top 2.',
      cartaAmor: '«Susi: la perseverancia compartida hace más dulce cada meta. ¡Que Dios renueve nuestras fuerzas en cada etapa de la vida!» — Efraín',
      oracionCapitulo: '«Señor fiel, danos constancia, dominio propio y alegría en cada carrera que pones delante de nosotros. Amén.»',
      epilogoVictoria: '¡Extraordinaria prueba de fondo en el Planeta Azul! Solo queda el Gran Maratón Real de las Tres Temporadas en las Calles de Oro.',
      rivalLider: 'Profeta Elías',
      fraseRival: '«Pero los que esperan en el Señor renovarán sus fuerzas.» (Isaías 40:31, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '🪐', texto: '¡6 vueltas de resistencia sobre las nubes azules!' },
        mitad: { speaker: 'Susi', avatar: '✈️', texto: '¡Mitad del gran fondo! Aprovecha cada rampa.' },
        vuelta3: { speaker: 'Susi', avatar: '🌸', texto: '¡Última vuelta hacia la gran final!' }
      }
    },
    {
      id: 'cap_13',
      numero: 13,
      temporada: 3,
      titulo: 'Temporada 3 · Maratón Real de la Nueva Jerusalén',
      subtitulo: '6 vueltas épicas de coronación · Gran Final de las Tres Temporadas',
      pistaId: 'calles_oro',
      nombrePista: '1. Calles de Oro · Gran Maratón Real (6 v.)',
      vueltas: 6,
      tipoMision: 'CLASICA',
      puestoObjetivo: 1,
      descObjetivo: '¡Conquista el 1º Lugar Absoluto en 6 vueltas!',
      premioMonedas: 900,
      insignia: '👑 Corona de las Tres Temporadas (13/13)',
      icono: '👑',
      versiculoClave: '«El tabernáculo de Dios está entre los hombres, y Él habitará entre ellos y ellos serán Su pueblo, y Dios mismo estará entre ellos.»',
      citaBiblica: 'Apocalipsis 21:3 (NBLA)',
      prologo: 'Regresamos a donde todo comenzó —las Calles de Oro de la Nueva Jerusalén— para un Maratón Real de 6 vueltas. Toda belleza, aventura y victoria de estas tres temporadas nos recuerda nuestra mayor esperanza: vivir para siempre en la presencia gozosa de Dios por medio de Jesucristo.',
      cartaAmor: '«Mi amada Susi: desde la primera vuelta hasta esta gran coronación de las tres temporadas, doy gracias a Dios por caminar contigo con la mirada puesta en Cristo. ¡Soli Deo Gloria!» — Efraín',
      oracionCapitulo: '«Señor Jesús, Alfa y Omega, recibe toda la honra, la gloria y la gratitud de nuestra vida hoy y por la eternidad. Amén.»',
      epilogoVictoria: '¡CAMPEÓN DE LAS TRES TEMPORADAS (13/13)! Has conquistado cada capítulo, cada mundo y cada travesía contemplativa de Bless Kart. ¡A Dios sea toda la gloria por siempre!',
      rivalLider: 'Apóstol Pablo',
      fraseRival: '«A Él sea la gloria por los siglos de los siglos. Amén.» (Gálatas 1:5, NBLA)',
      susurros: {
        inicio: { speaker: 'Susi', avatar: '👑', texto: '¡Gran Maratón Final de las Tres Temporadas!' },
        mitad: { speaker: 'Susi', avatar: '✨', texto: '¡Mitad del maratón real! Mantén el ritmo.' },
        vuelta3: { speaker: 'Susi', avatar: '🏆', texto: '¡Última vuelta de toda la gran aventura!' }
      }
    }
  ];

  var DEDICATORIA_ANIVERSARIO = {
    titulo: '💝 1.er Aniversario de Bodas (21/11/2026)',
    subtitulo: 'Un regalo de Efraín G.B. para su amada esposa Susi',
    versiculo: '«El que halla esposa halla algo bueno y alcanza el favor del Señor.» — Proverbios 18:22 (NBLA)',
    mensaje: 'Mi amada Susi:\n\nEste videojuego fue creado con todo mi cariño como un regalo para ti en nuestro primer año de matrimonio. Cada pista, cada versículo y cada detalle fueron hechos pensando en tu sonrisa y agradeciendo a Dios por concederme caminar esta vida a tu lado.\n\nEl matrimonio cristiano es una gracia que Dios nos da para reflejar el amor fiel de Cristo por Su Iglesia (Efesios 5): apoyarnos en cada curva, perdonarnos pronto y mantener siempre los ojos puestos en Jesús, nuestro verdadero Tesoro.\n\nGracias por tu ternura, tu alegría y tu fe. Oro que el Señor nos guarde y nos permita amarnos, honrarnos y servirle juntos todos los días que Él nos conceda.\n\nCon todo mi amor,\nTu esposo,\nEfraín G.B. 💖'
  };

  var Story = {
    capitulos: CAPITULOS,
    dedicatoria: DEDICATORIA_ANIVERSARIO,
    els: {},
    callbackIniciar: null,
    callbackContinuarEpilogo: null,
    capituloCronicaActivo: 1,
    capituloEnCarrera: null,

    _inicializado: false,

    inicializar: function () {
      if (this._inicializado) return;
      this._inicializado = true;

      this.els = {
        modalPrologo: document.getElementById('modal-prologo-historia'),
        prologoNumCap: document.getElementById('prologo-num-cap'),
        prologoTitulo: document.getElementById('prologo-titulo'),
        prologoPista: document.getElementById('prologo-pista'),
        prologoObjetivoBadge: document.getElementById('prologo-objetivo-badge'),
        prologoBadgeTranquilo: document.getElementById('prologo-badge-tranquilo'),
        prologoInvitacionBloque: document.getElementById('prologo-invitacion-bloque'),
        prologoInvitacionTitulo: document.getElementById('prologo-invitacion-titulo'),
        prologoInvitacionTexto: document.getElementById('prologo-invitacion-texto'),
        prologoVersiculo: document.getElementById('prologo-versiculo'),
        prologoCita: document.getElementById('prologo-cita'),
        prologoTexto: document.getElementById('prologo-texto'),
        prologoAmorBloque: document.getElementById('prologo-amor-bloque'),
        prologoCartaAmor: document.getElementById('prologo-carta-amor'),
        prologoOracion: document.getElementById('prologo-oracion'),
        prologoRivalTexto: document.getElementById('prologo-rival-texto'),
        btnIniciarCarreraCapitulo: document.getElementById('btn-iniciar-carrera-capitulo'),
        btnCerrarPrologo: document.getElementById('btn-cerrar-prologo'),

        modalEpilogo: document.getElementById('modal-epilogo-historia'),
        epilogoInsignia: document.getElementById('epilogo-insignia'),
        epilogoTitulo: document.getElementById('epilogo-titulo'),
        epilogoTexto: document.getElementById('epilogo-texto'),
        epilogoAmorAniversario: document.getElementById('epilogo-amor-aniversario'),
        epilogoCartaAniversario: document.getElementById('epilogo-carta-aniversario'),
        epilogoPremio: document.getElementById('epilogo-premio'),
        epilogoSiguienteAviso: document.getElementById('epilogo-siguiente-aviso'),
        btnContinuarEpilogo: document.getElementById('btn-continuar-epilogo'),

        barraHistoriaRelleno: document.getElementById('barra-historia-relleno'),
        textoProgresoHistoria: document.getElementById('texto-progreso-historia'),

        // Modal de Crónicas y Biblioteca de la Historia
        modalCronicas: document.getElementById('modal-cronicas-historia'),
        btnAbrirCronicas: document.getElementById('btn-abrir-cronicas'),
        btnCerrarCronicas: document.getElementById('btn-cerrar-cronicas'),
        btnJugarDesdeCronicas: document.getElementById('btn-jugar-desde-cronicas'),
        cronicasContenido: document.getElementById('cronicas-contenido-capitulo'),
        tabCronica1: document.getElementById('tab-cronica-1'),
        tabCronica2: document.getElementById('tab-cronica-2'),
        tabCronica3: document.getElementById('tab-cronica-3'),
        tabCronica4: document.getElementById('tab-cronica-4'),
        tabCronica5: document.getElementById('tab-cronica-5'),
        tabCronica6: document.getElementById('tab-cronica-6'),
        tabCronica7: document.getElementById('tab-cronica-7'),
        tabCronica8: document.getElementById('tab-cronica-8'),
        tabCronica9: document.getElementById('tab-cronica-9'),
        tabCronica10: document.getElementById('tab-cronica-10'),
        tabCronica11: document.getElementById('tab-cronica-11'),
        tabCronica12: document.getElementById('tab-cronica-12'),
        tabCronica13: document.getElementById('tab-cronica-13'),
        tabCronicaAniv: document.getElementById('tab-cronica-aniversario')
      };

      var self = this;
      if (this.els.btnCerrarPrologo) {
        this.els.btnCerrarPrologo.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.cerrarPrologo();
        });
      }

      if (this.els.btnIniciarCarreraCapitulo) {
        this.els.btnIniciarCarreraCapitulo.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          var cb = self.callbackIniciar;
          self.cerrarPrologo();
          if (cb) cb();
        });
      }

      if (this.els.btnContinuarEpilogo) {
        this.els.btnContinuarEpilogo.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          var cb = self.callbackContinuarEpilogo;
          self.cerrarEpilogo();
          if (cb) cb();
        });
      }

      if (this.els.btnCerrarCronicas) {
        this.els.btnCerrarCronicas.addEventListener('click', function () {
          if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          self.cerrarCronicas();
        });
      }

      if (this.els.btnJugarDesdeCronicas) {
        this.els.btnJugarDesdeCronicas.addEventListener('click', function () {
          var capNum = self.capituloCronicaActivo;
          if (typeof capNum === 'number' && !self.esCapituloDesbloqueado(capNum)) {
            return;
          }
          if (window.CK.Audio) {
            window.CK.Audio.iniciarEnInteraccion();
            if (window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
          }
          self.cerrarCronicas();
          if (typeof capNum === 'number') {
            self.capituloEnCarrera = capNum;
            window.CK.Storage.setHistoriaModoActivo(true);
            var cap = self.obtenerCapitulo(capNum);
            // Marcar prólogo como visto ya que el jugador acaba de abrirlo en Crónicas (evita reabrir prólogo al pulsar Volver a Jugar)
            var vistosC = window.CK.Storage.perfil.historiaPrologosVistos || [];
            if (cap && cap.id && vistosC.indexOf(cap.id) === -1) {
              vistosC.push(cap.id);
              window.CK.Storage.perfil.historiaPrologosVistos = vistosC;
              window.CK.Storage.guardar();
            }
            window.CK.Storage.setPista(cap.pistaId);
            if (window.CK.HUD) window.CK.HUD.actualizarMenuInfo();
            window.CK.Game.iniciarPartida();
          } else {
            // Pestaña aniversario: carrera conmemorativa con Rut (Susi) en Calles de Oro sin alterar el avance de capítulos
            self.capituloEnCarrera = 'aniversario';
            window.CK.Storage.setHistoriaModoActivo(true);
            window.CK.Storage.desbloquear('rut');
            window.CK.Storage.seleccionarPersonaje('rut');
            window.CK.Storage.setPista('calles_oro');
            if (window.CK.HUD) window.CK.HUD.actualizarMenuInfo();
            window.CK.Game.iniciarPartida();
          }
        });
      }

      var tabs = [
        { el: this.els.tabCronica1, id: 1 },
        { el: this.els.tabCronica2, id: 2 },
        { el: this.els.tabCronica3, id: 3 },
        { el: this.els.tabCronica4, id: 4 },
        { el: this.els.tabCronica5, id: 5 },
        { el: this.els.tabCronica6, id: 6 },
        { el: this.els.tabCronica7, id: 7 },
        { el: this.els.tabCronica8, id: 8 },
        { el: this.els.tabCronica9, id: 9 },
        { el: this.els.tabCronica10, id: 10 },
        { el: this.els.tabCronica11, id: 11 },
        { el: this.els.tabCronica12, id: 12 },
        { el: this.els.tabCronica13, id: 13 },
        { el: this.els.tabCronicaAniv, id: 'aniversario' }
      ];

      for (var t = 0; t < tabs.length; t++) {
        (function (item) {
          if (item.el) {
            item.el.addEventListener('click', function () {
              if (window.CK.Audio && window.CK.Audio.sfxClickUI) window.CK.Audio.sfxClickUI();
              self.renderizarCronicas(item.id);
            });
          }
        })(tabs[t]);
      }
    },

    obtenerCapitulo: function (idONumero) {
      for (var i = 0; i < this.capitulos.length; i++) {
        var cap = this.capitulos[i];
        if (cap.id === idONumero || cap.numero === idONumero) {
          return cap;
        }
      }
      return this.capitulos[0];
    },

    obtenerCapituloActual: function () {
      var perfil = window.CK.Storage.perfil;
      var num = perfil.historiaCapituloActual || 1;
      return this.obtenerCapitulo(num);
    },

    obtenerCapituloEnJuego: function () {
      if (typeof this.capituloEnCarrera === 'number') {
        return this.obtenerCapitulo(this.capituloEnCarrera);
      }
      return this.obtenerCapituloActual();
    },

    esCapituloDesbloqueado: function (numero) {
      if (numero <= 1) return true;
      var perfil = window.CK.Storage.perfil;
      var actual = perfil.historiaCapituloActual || 1;
      if (numero <= actual) return true;
      var comp = perfil.historiaCapitulosCompletados || [];
      var capActual = this.capitulos[numero - 1];
      var capPrevio = this.capitulos[numero - 2];
      return (capActual && comp.indexOf(capActual.id) !== -1) || (capPrevio && comp.indexOf(capPrevio.id) !== -1);
    },

    esHistoriaCompletada: function () {
      var perfil = window.CK.Storage.perfil;
      var comp = perfil.historiaCapitulosCompletados || [];
      return comp.indexOf('cap_13') !== -1;
    },

    obtenerProgreso: function () {
      var perfil = window.CK.Storage.perfil;
      var comp = perfil.historiaCapitulosCompletados || [];
      var completados = comp.length;
      var total = this.capitulos.length;
      var pct = Math.min(100, Math.round((completados / total) * 100));

      var estadoTexto = '';
      if (this.esHistoriaCompletada()) {
        estadoTexto = '👑 ¡Tres Temporadas Completadas! (13/13 · 100%)';
      } else {
        var capAct = this.obtenerCapituloActual();
        var prefTemp = capAct.temporada === 3 ? 'T3 · ' : (capAct.temporada === 2 ? 'T2 · ' : 'T1 · ');
        estadoTexto = prefTemp + 'Capítulo ' + capAct.numero + ' de ' + total + ' · ' + capAct.nombrePista.split(' (')[0];
      }

      return {
        porcentaje: pct,
        completados: completados,
        total: total,
        texto: estadoTexto
      };
    },

    calcularProgresoPorcentaje: function () {
      return this.obtenerProgreso().porcentaje;
    },

    mostrarPrologo: function (capitulo, onComenzar) {
      if (!this.els.modalPrologo) this.inicializar();
      var cap = capitulo || this.obtenerCapituloActual();
      this.callbackIniciar = onComenzar || null;

      if (this.els.prologoNumCap) this.els.prologoNumCap.textContent = 'CAPÍTULO ' + cap.numero + ' DE ' + this.capitulos.length;
      if (this.els.prologoTitulo) this.els.prologoTitulo.textContent = cap.titulo;
      if (this.els.prologoPista) this.els.prologoPista.textContent = '🗺️ Circuito: ' + cap.nombrePista;
      if (this.els.prologoObjetivoBadge) this.els.prologoObjetivoBadge.textContent = '🎯 Misión de Victoria: ' + cap.descObjetivo;
      if (this.els.prologoBadgeTranquilo) {
        if (cap.modoTranquilo) {
          this.els.prologoBadgeTranquilo.textContent = '🌿 Travesía Contemplativa · ' + (cap.vueltas || 7) + ' vueltas · Sin proyectiles ni trampas explosivas';
          this.els.prologoBadgeTranquilo.classList.remove('oculto');
        } else {
          this.els.prologoBadgeTranquilo.classList.add('oculto');
        }
      }
      var esSusi = !!(window.CK.esEdicionRegaloSusi && window.CK.esEdicionRegaloSusi());
      var nomJug = (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '';
      if (this.els.prologoInvitacionBloque) {
        if (cap.invitacionReal) {
          if (this.els.prologoInvitacionTitulo) {
            this.els.prologoInvitacionTitulo.textContent = esSusi
              ? cap.invitacionReal.titulo
              : (nomJug ? ('🌟 Bienvenido a la Gran Jornada, ' + nomJug) : '🌟 Bienvenido a la Gran Jornada');
          }
          if (this.els.prologoInvitacionTexto) {
            this.els.prologoInvitacionTexto.textContent = cap.invitacionReal.texto;
          }
          this.els.prologoInvitacionBloque.classList.remove('oculto');
        } else {
          this.els.prologoInvitacionBloque.classList.add('oculto');
        }
      }
      if (this.els.prologoVersiculo) this.els.prologoVersiculo.textContent = cap.versiculoClave;
      if (this.els.prologoCita) this.els.prologoCita.textContent = '— ' + cap.citaBiblica;
      if (this.els.prologoTexto) this.els.prologoTexto.textContent = cap.prologo;
      if (this.els.prologoCartaAmor) this.els.prologoCartaAmor.textContent = cap.cartaAmor || '';
      if (this.els.prologoAmorBloque) {
        this.els.prologoAmorBloque.classList.toggle('oculto', !(esSusi && cap.cartaAmor));
      }
      if (this.els.prologoOracion) this.els.prologoOracion.textContent = cap.oracionCapitulo;
      if (this.els.prologoRivalTexto) {
        this.els.prologoRivalTexto.innerHTML = '<strong>' + escaparHTMLStory(cap.rivalLider) + ':</strong> <em>' + escaparHTMLStory(cap.fraseRival) + '</em>';
      }

      if (this.els.modalPrologo) {
        this.els.modalPrologo.classList.remove('oculto');
        if (window.CK.Audio && window.CK.Audio.sfxDevocional) {
          window.CK.Audio.sfxDevocional();
        }
      }
    },

    cerrarPrologo: function () {
      if (this.els.modalPrologo) {
        this.els.modalPrologo.classList.add('oculto');
      }
    },

    mostrarEpilogo: function (resultado, onContinuar) {
      if (!this.els.modalEpilogo) this.inicializar();
      var cap = resultado.capitulo;
      this.callbackContinuarEpilogo = onContinuar || null;

      if (this.els.epilogoInsignia) this.els.epilogoInsignia.textContent = cap.insignia;
      if (this.els.epilogoTitulo) {
        this.els.epilogoTitulo.textContent = resultado.historiaCompletada
          ? '👑 ¡Tres Temporadas Completadas!'
          : (cap.id === 'cap_9'
            ? '🌟 ¡Temporada 2 Completada!'
            : (cap.id === 'cap_3'
              ? '👑 ¡Temporada 1 Completada en Monte Sión!'
              : ('¡Capítulo ' + cap.numero + ' Completado!')));
      }
      if (this.els.epilogoTexto) this.els.epilogoTexto.textContent = cap.epilogoVictoria;

      // Ceremonia especial de amor en la coronación de Temporada 1, 2 o 3 (solo en Edición Regalo ?para=susi)
      var esSusiEpi = !!(window.CK.esEdicionRegaloSusi && window.CK.esEdicionRegaloSusi());
      if (this.els.epilogoAmorAniversario) {
        if ((resultado.historiaCompletada || cap.id === 'cap_3' || cap.id === 'cap_9') && esSusiEpi) {
          if (this.els.epilogoCartaAniversario) {
            this.els.epilogoCartaAniversario.textContent = this.dedicatoria.mensaje;
          }
          this.els.epilogoAmorAniversario.classList.remove('oculto');
        } else {
          this.els.epilogoAmorAniversario.classList.add('oculto');
        }
      }

      if (this.els.epilogoPremio) {
        this.els.epilogoPremio.textContent = resultado.esNuevoDesbloqueo
          ? ('+' + cap.premioMonedas + ' Monedas de recompensa')
          : '✓ Capítulo ya completado anteriormente (rejugado con victoria)';
      }
      if (this.els.epilogoSiguienteAviso) {
        if (resultado.historiaCompletada) {
          this.els.epilogoSiguienteAviso.textContent = '👑 Has completado los 13 capítulos de las Tres Temporadas. ¡A Dios sea toda la gloria!';
        } else if (cap.id === 'cap_9' && resultado.siguienteCapitulo) {
          this.els.epilogoSiguienteAviso.textContent = '🌻 ¡Temporada 3 Desbloqueada! Capítulo 10 — ' + resultado.siguienteCapitulo.nombrePista;
        } else if (cap.id === 'cap_3' && resultado.siguienteCapitulo) {
          this.els.epilogoSiguienteAviso.textContent = '🚀 ¡Temporada 2 Desbloqueada! Capítulo 6 — ' + resultado.siguienteCapitulo.nombrePista;
        } else if (!resultado.esNuevoDesbloqueo) {
          var progresoCap = (window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.historiaCapituloActual) || cap.numero;
          this.els.epilogoSiguienteAviso.textContent = '✨ Tu progreso en la historia continúa en el Capítulo ' + progresoCap + '.';
        } else if (resultado.siguienteCapitulo) {
          this.els.epilogoSiguienteAviso.textContent = '✨ Siguiente Etapa Desbloqueada: Capítulo ' + resultado.siguienteCapitulo.numero + ' — ' + resultado.siguienteCapitulo.nombrePista;
        }
      }

      if (this.els.modalEpilogo) {
        this.els.modalEpilogo.classList.remove('oculto');
        if (window.CK.Audio && window.CK.Audio.sfxBendicion) {
          window.CK.Audio.sfxBendicion();
        }
      }
    },

    cerrarEpilogo: function () {
      if (this.els.modalEpilogo) {
        this.els.modalEpilogo.classList.add('oculto');
      }
    },

    evaluarFinDeCarrera: function (posicion, tiempo, idPista, estadisticas) {
      var perfil = window.CK.Storage.perfil;
      if (!perfil.historiaModoActivo || this.capituloEnCarrera === 'aniversario') {
        return { esModoHistoria: false };
      }

      var capActual = this.obtenerCapituloEnJuego();
      if (idPista !== capActual.pistaId) {
        return { esModoHistoria: true, pistaCoincide: false, cumplido: false, capitulo: capActual };
      }

      var stats = estadisticas || {};
      var monedas = stats.monedas || 0;
      var poderes = stats.poderes || 0;
      var cumplioObjetivo = (posicion <= capActual.puestoObjetivo);
      var detalleFaltante = '';

      if (capActual.tipoMision === 'MONEDAS_PODERES') {
        var metaM = capActual.metaMonedas || 18;
        var metaP = capActual.metaPoderes || 5;
        cumplioObjetivo = (posicion <= capActual.puestoObjetivo) && (monedas >= metaM) && (poderes >= metaP);
        if (!cumplioObjetivo) {
          detalleFaltante = 'Monedas: ' + monedas + '/' + metaM + ' · Poderes: ' + poderes + '/' + metaP + ' · Puesto: ' + posicion + 'º (Meta: Top ' + capActual.puestoObjetivo + ')';
        }
      } else if (capActual.tipoMision === 'MONEDAS_PASEO') {
        var metaMP = capActual.metaMonedas || 30;
        cumplioObjetivo = (posicion <= capActual.puestoObjetivo) && (monedas >= metaMP);
        if (!cumplioObjetivo) {
          detalleFaltante = 'Monedas: ' + monedas + '/' + metaMP + ' · Puesto: ' + posicion + 'º (Meta: Top ' + capActual.puestoObjetivo + ')';
        }
      }

      if (!cumplioObjetivo) {
        return {
          esModoHistoria: true,
          pistaCoincide: true,
          cumplido: false,
          capitulo: capActual,
          posicion: posicion,
          objetivo: capActual.puestoObjetivo,
          detalleFaltante: detalleFaltante
        };
      }

      var sigNum = Math.min(this.capitulos.length, capActual.numero + 1);
      var sigCap = (sigNum > capActual.numero) ? this.obtenerCapitulo(sigNum) : null;
      var resComp = window.CK.Storage.completarCapituloHistoria(
        capActual.id,
        sigNum,
        capActual.insignia,
        capActual.premioMonedas
      );

      var historiaFin = (capActual.numero === this.capitulos.length);

      return {
        esModoHistoria: true,
        pistaCoincide: true,
        cumplido: true,
        capitulo: capActual,
        siguienteCapitulo: sigCap,
        esNuevoDesbloqueo: resComp.esNuevo,
        historiaCompletada: historiaFin,
        premio: capActual.premioMonedas
      };
    },

    // -------------------------------------------------------------
    // SUSURROS EN CARRERA (DIALOGOS DINAMICOS NO INTRUSIVOS)
    // -------------------------------------------------------------
    obtenerCapituloPorPista: function (idPista) {
      var capJuego = this.obtenerCapituloEnJuego ? this.obtenerCapituloEnJuego() : this.obtenerCapituloActual();
      var pista = idPista || (window.CK.Storage && window.CK.Storage.perfil && window.CK.Storage.perfil.pistaSeleccionada);
      if (capJuego && (!pista || capJuego.pistaId === pista)) {
        return capJuego;
      }
      if (pista) {
        for (var i = 0; i < this.capitulos.length; i++) {
          if (this.capitulos[i].pistaId === pista) {
            return this.capitulos[i];
          }
        }
      }
      return capJuego || this.obtenerCapituloActual();
    },

    _resolverLocutorSusurro: function (s) {
      var esSusi = !!(window.CK.esEdicionRegaloSusi && window.CK.esEdicionRegaloSusi());
      if (!esSusi && s && s.speaker === 'Susi') {
        return { avatar: '✨', speaker: 'Guía', texto: s.texto };
      }
      return s;
    },

    onInicioCarrera: function (idPista) {
      if (!window.CK.Storage || !window.CK.Storage.perfil.historiaModoActivo) return;
      var cap = this.obtenerCapituloPorPista(idPista);
      if (cap && cap.susurros && cap.susurros.inicio) {
        var s = this._resolverLocutorSusurro(cap.susurros.inicio);
        if (window.CK.HUD && window.CK.HUD.mostrarSusurroHistoria) {
          setTimeout(function () {
            if (window.CK.Game && window.CK.Game.estado !== 'CARRERA') return;
            window.CK.HUD.mostrarSusurroHistoria(s.avatar, s.speaker, s.texto, 'estilo-rosa');
          }, 800);
        }
      }
    },

    onCambioVuelta: function (vuelta, maxVueltas, posRank) {
      if (!window.CK.Storage || !window.CK.Storage.perfil.historiaModoActivo) return;
      var pista = (window.CK.Game && window.CK.Game.idPistaActual) || undefined;
      var cap = this.obtenerCapituloPorPista(pista);
      if (!cap || !cap.susurros) return;

      var total = maxVueltas || cap.vueltas || 3;
      var mitadVuelta = Math.ceil(total / 2);

      if (vuelta === total && cap.susurros.vuelta3) {
        var sf = this._resolverLocutorSusurro(cap.susurros.vuelta3);
        if (window.CK.HUD && window.CK.HUD.mostrarSusurroHistoria) {
          window.CK.HUD.mostrarSusurroHistoria(sf.avatar, sf.speaker, sf.texto, 'estilo-rosa');
        }
      } else if (vuelta === mitadVuelta && vuelta > 1 && vuelta < total) {
        var sm = this._resolverLocutorSusurro(cap.susurros.mitad || cap.susurros.vuelta2);
        if (sm && window.CK.HUD && window.CK.HUD.mostrarSusurroHistoria) {
          window.CK.HUD.mostrarSusurroHistoria(sm.avatar, sm.speaker, sm.texto, 'estilo-oro');
        }
      }
    },

    onTomaPrimerPuesto: function () {
      if (!window.CK.Storage || !window.CK.Storage.perfil.historiaModoActivo) return;
      var pista = (window.CK.Game && window.CK.Game.idPistaActual) || undefined;
      var cap = this.obtenerCapituloPorPista(pista);
      if (cap && cap.susurros && cap.susurros.primerLugar) {
        var sp = this._resolverLocutorSusurro(cap.susurros.primerLugar);
        if (window.CK.HUD && window.CK.HUD.mostrarSusurroHistoria) {
          window.CK.HUD.mostrarSusurroHistoria(sp.avatar, sp.speaker, sp.texto, 'estilo-rosa');
        }
      }
    },

    // -------------------------------------------------------------
    // CRÓNICAS DEL PEREGRINO & PACTO DE AMOR (BIBLIOTECA MODAL)
    // -------------------------------------------------------------
    abrirCronicas: function (numCapitulo) {
      if (!this._inicializado) this.inicializar();
      var capInicial = numCapitulo || (this.esHistoriaCompletada() ? 'aniversario' : this.obtenerCapituloActual().numero);
      this.renderizarCronicas(capInicial);
      if (this.els.modalCronicas) {
        this.els.modalCronicas.classList.remove('oculto');
        if (window.CK.Audio && window.CK.Audio.sfxDevocional) {
          window.CK.Audio.sfxDevocional();
        }
      }
    },

    cerrarCronicas: function () {
      if (this.els.modalCronicas) {
        this.els.modalCronicas.classList.add('oculto');
        if (window.CK.Audio && window.CK.Audio.sfxMoneda) {
          window.CK.Audio.sfxMoneda();
        }
      }
    },

    renderizarCronicas: function (capIdONumero) {
      this.capituloCronicaActivo = capIdONumero;
      var tabs = [
        this.els.tabCronica1, this.els.tabCronica2, this.els.tabCronica3, this.els.tabCronica4, this.els.tabCronica5,
        this.els.tabCronica6, this.els.tabCronica7, this.els.tabCronica8, this.els.tabCronica9,
        this.els.tabCronica10, this.els.tabCronica11, this.els.tabCronica12, this.els.tabCronica13, this.els.tabCronicaAniv
      ];
      for (var t = 0; t < tabs.length; t++) {
        if (tabs[t]) {
          var val = tabs[t].getAttribute('data-cap');
          var esActivo = (val === String(capIdONumero));
          tabs[t].classList.toggle('activo', esActivo);
        }
      }

      var cont = this.els.cronicasContenido;
      if (!cont) return;

      if (capIdONumero === 'aniversario') {
        var aniv = this.dedicatoria;
        cont.innerHTML =
          '<h3 class="cronica-titulo-cap">' + escaparHTMLStory(aniv.titulo) + '</h3>' +
          '<p class="cronica-subtitulo-cap">' + escaparHTMLStory(aniv.subtitulo) + '</p>' +
          '<blockquote class="caja-versiculo" style="margin: 0.8rem 0; border-left-color: #ec4899;">' +
            '<p>' + escaparHTMLStory(aniv.versiculo) + '</p>' +
          '</blockquote>' +
          '<div class="cronica-seccion-bloque">' +
            '<h4>💌 Carta Perpetua de Amor:</h4>' +
            '<p style="white-space: pre-line; line-height: 1.6; font-style: italic; color: #fdf2f8;">' + escaparHTMLStory(aniv.mensaje) + '</p>' +
          '</div>';
        if (this.els.btnJugarDesdeCronicas) {
          this.els.btnJugarDesdeCronicas.disabled = false;
          this.els.btnJugarDesdeCronicas.textContent = '💝 Correr con Rut (Susi) en Calles de Oro';
        }
        return;
      }

      var cap = this.obtenerCapitulo(capIdONumero);
      var desb = this.esCapituloDesbloqueado(cap.numero);
      var completado = (window.CK.Storage.perfil.historiaCapitulosCompletados || []).indexOf(cap.id) !== -1;
      var esSusiCron = !!(window.CK.esEdicionRegaloSusi && window.CK.esEdicionRegaloSusi());
      var nomJugCron = (window.CK.Storage && window.CK.Storage.getNombreJugador) ? window.CK.Storage.getNombreJugador() : '';

      var htmlInvitacion = cap.invitacionReal
        ? ('<div class="prologo-invitacion-emperatriz">' +
             '<strong class="invitacion-emperatriz-titulo">' +
               escaparHTMLStory(esSusiCron ? cap.invitacionReal.titulo : (nomJugCron ? ('🌟 Bienvenido a la Gran Jornada, ' + nomJugCron) : '🌟 Bienvenido a la Gran Jornada')) +
             '</strong>' +
             '<p class="invitacion-emperatriz-texto">' + escaparHTMLStory(cap.invitacionReal.texto) + '</p>' +
           '</div>')
        : '';

      var htmlBadgeTranquilo = cap.modoTranquilo
        ? ('<div style="margin: 0.35rem 0 0.55rem;"><span class="prologo-badge-tranquilo">🌿 Travesía Contemplativa · ' + escaparHTMLStory(cap.vueltas || 7) + ' vueltas · Sin ataques explosivos</span></div>')
        : '';

      var htmlNotaAmor = (esSusiCron && cap.cartaAmor)
        ? ('<div class="prologo-amor-bloque" style="margin: 0.8rem 0;">' +
             '<div class="amor-cabecera"><span>💌</span><strong>Nota de Efraín:</strong></div>' +
             '<p class="texto-carta-amor">' + escaparHTMLStory(cap.cartaAmor) + '</p>' +
           '</div>')
        : '';

      var html =
        '<div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 0.4rem;">' +
          '<div>' +
            '<span class="insignia-superior">CAPÍTULO ' + escaparHTMLStory(cap.numero) + ' · ' + (completado ? '✓ CONQUISTADO' : (desb ? '🔓 DESBLOQUEADO' : '🔒 POR ALCANZAR')) + '</span>' +
            '<h3 class="cronica-titulo-cap">' + escaparHTMLStory(cap.titulo) + '</h3>' +
            '<p class="cronica-subtitulo-cap">' + escaparHTMLStory(cap.subtitulo) + '</p>' +
          '</div>' +
          '<span style="font-size: 2rem;">' + escaparHTMLStory(cap.icono) + '</span>' +
        '</div>' +
        htmlBadgeTranquilo +
        htmlInvitacion +
        '<blockquote class="caja-versiculo" style="margin: 0.6rem 0;">' +
          '<p>' + escaparHTMLStory(cap.versiculoClave) + '</p>' +
          '<cite>— ' + escaparHTMLStory(cap.citaBiblica) + '</cite>' +
        '</blockquote>' +
        '<div class="cronica-seccion-bloque">' +
          '<h4>📖 La Travesía del Peregrino:</h4>' +
          '<p>' + escaparHTMLStory(cap.prologo) + '</p>' +
        '</div>' +
        htmlNotaAmor +
        '<div class="oracion-capitulo-bloque">' +
          '<strong>🙏 Oración de la Jornada:</strong>' +
          '<p class="texto-oracion-cap">' + escaparHTMLStory(cap.oracionCapitulo) + '</p>' +
        '</div>';

      cont.innerHTML = html;

      if (this.els.btnJugarDesdeCronicas) {
        this.els.btnJugarDesdeCronicas.disabled = !desb;
        this.els.btnJugarDesdeCronicas.textContent = desb
          ? ('⚡ Correr Capítulo ' + cap.numero + ' (' + cap.nombrePista.split(' (')[0] + ')')
          : ('🔒 Completa el Capítulo ' + (cap.numero - 1) + ' para desbloquear');
      }
    },

    actualizarHUDMenu: function () {
      var prog = this.obtenerProgreso();
      var perfil = window.CK.Storage.perfil;
      var modoHistoria = !!perfil.historiaModoActivo;

      if (this.els.textoProgresoHistoria) {
        this.els.textoProgresoHistoria.textContent = prog.texto;
      }
      if (this.els.barraHistoriaRelleno) {
        this.els.barraHistoriaRelleno.style.width = prog.porcentaje + '%';
      }
    }
  };

  window.CK.Story = Story;
})();
