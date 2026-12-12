# Masterplan de Estudio, Arquitectura Técnica y Hoja de Ruta — Bless Kart

Documento rector de **diseño multidisciplinario, criterio teológico y arquitectura técnica** para evolucionar *Bless Kart — La Nueva Jerusalén* desde su sólida base actual (8 circuitos, 20 corredores, PWA 100% offline para PC/Android/iOS) hacia una franquicia familiar cristiana pulida y escalable, **sin romper jamás las invariantes ni la jugabilidad existente**.

---

## 1. Carta Editorial, Teológica y de Propiedad Intelectual (IP)

Definida con el estándar doctrinal de enseñanza bíblica cristocéntrica (referencia pastoral: *Desiring God* / John Piper — reverencia por lo sagrado, centralidad del Evangelio, claridad para padres e hijos y gozo genuino en Dios):

### 1.1 Principios Teológicos Innegociables
1. **Reverencia por lo sagrado:** nunca usar teofanías ni realidades santas como trampas o chistes de carrera (por ello las trampas en pista son `🌿 Zarzal de Espinos` y `☁️ Nube de Tormenta`, nunca la Zarza Ardiente de Éxodo 3 ni la Columna de Nube de Éxodo 13).
2. **Distinción clara entre juego y salvación:** los trofeos del juego son copas temporales (*1 Corintios 9:25*), las habilidades del kart son **`Habilidades en Pista`** (nunca confundidas con los dones del Espíritu de *1 Corintios 12*), y el devocional recompensa el hábito de lectura (`Confirmar Lectura`) sin lenguaje transaccional de "reclamar bendiciones".
3. **Centralidad de Cristo y el Evangelio:** toda reflexión devocional y el **Mapa del Evangelio en 4 Pasos** (*Creación → Caída → Redención en Cristo → Nueva Creación*) anclan el gozo en la obra terminada de Jesús en la cruz, no en moralismo ni esfuerzo propio.
4. **Interpretación lúdica honesta:** el juego imagina de forma libre, respetuosa y alegre carreras amistosas inspiradas en imágenes bíblicas —sin pretender doctrina literal sobre "qué hacen los santos en el cielo"— y lo comunica con transparencia.

### 1.2 Arquitectura de Franquicia / IP (`IP Designer` + `Worldbuilder`)
El proyecto alberga **dos universos complementarios** que deben distinguirse visual y narrativamente para permitir futuras secuelas, libros o juegos:
- **Canon Bíblico — *La Nueva Jerusalén* (Pistas 1–5):** *Calles de Oro*, *Peñascos de Agua Viva*, *Río de Agua de Vida*, *Cumbres del Monte Sión* y *Autopista de los Cielos*.
- **Colección Especial / *Trillion Moments* (Pistas 6–8):** *Islas del Planeta Azul*, *Cristales del Alba (Trillion Moments)* y *Finca del Amor · Mi Especial Tesoro (Bonus)* — nacidas de pinturas, dibujos y recuerdos de Susi.
- **Edición Pública Familiar vs. Edición Regalo (`?para=susi`):** la entrada pública en GitHub Pages prioriza la experiencia universal para familias y jóvenes; el sobre sorpresa de aniversario se abre automáticamente con el enlace dedicado `?para=susi` (o `?susi=1`) y sigue accesible en cualquier momento desde el botón **💝 Dedicatoria** del menú.

---

## 2. Diagnóstico Multidisciplinario del Estudio

| Rol Especialista | Brecha detectada en v52 | Mejora priorizada | Fase |
|:-----------------|:------------------------|:------------------|:----:|
| **Product Owner & Growth** | El sobre personal de Susi bloqueaba la 1.ª visita pública; faltaba `og:image` para WhatsApp/redes y postal compartible de récords | Modo público + `?para=susi`, portada `assets/og-cover.png` (`1200×630`) y botón **📤 Compartir Récord** (`navigator.share` / PNG) | **Fase 1** |
| **Doctor en Teología & Game Writer** | Los niños leían versículos sueltos sin ver el arco completo del Evangelio ni repasar historia bíblica activamente | **⚡ Pregunta Relámpago Bíblica** opcional (`+25 🪙`) en Resultados + **Mapa del Evangelio en 4 Pasos** en el Códice | **Fase 1–2** |
| **Art Director & VisDev** | Sin sombra de contacto los karts "flotan" en calidad baja/móvil; los 8 circuitos compartían el mismo arco de META dorado | **Sombra de contacto suave** bajo cada kart (`shared: true`) + **Arcos de Meta temáticos** por bioma | **Fase 1** |
| **3D Character & Concept Designer** | La Galería de Corredores mostraba solo iconos/emojis en vez de los vehículos 3D reales | **Showroom 3D en vivo** (`👁️ Ver 3D` + rotación de pedestal en la escena activa reutilizando `crearModeloCorredor()`) | **Fase 1** |
| **Prop & Creature Designer** | Las 8 reliquias compartían el mismo octaedro y la Finca carecía de vida animal pacífica | **8 Reliquias 3D esculpidas únicas** (perla, pincel, hoja, antorcha, estrella, planeta anillado, cristal, sandía dorada) + **fauna animada** (mariposas y ovejitas en la Finca) | **Fase 2** |
| **Game Designer & IP Designer** | Faltaba meta de tiempo individual por circuito y separación clara entre pistas bíblicas y colección Susi | **Medallas de Tiempo** (🥉 Bronce / 🥈 Plata / 🥇 Oro) por pista + **agrupación visual Mundo Bíblico / Colección Especial** | **Fase 2** |
| **Sound Designer** | Las 8 pistas compartían la misma música procedural de carrera y no había gancho para canciones IA | **4 temas BGM procedurales por bioma** (Heroico, Sereno, Alba Mística, Finca Campestre) + **API `Audio.setFuenteRadioExterna()`** lista para la Emisora IA | **Fase 2–3** |
| **Lead Engineer & Narrative** | Modo Historia cubre solo 4 pistas; `track.js` crece con cada bioma y hay `<style>` inline en `index.html` | **Temporada 2 de Historia** (Pistas 5–8), atajos de riesgo/recompensa, cosméticos por monedas y refactor modular por bioma | **Fase 4** |

---

## 3. Especificación Técnica por Fases

### Fase 1 — Salto de Calidad Visual, Familiar y de Lanzamiento Público *(Ejecución prioritaria)*

#### 1.1 Edición Pública / Familiar vs. Enlace Especial `?para=susi` *(Punto 1 — Completado integralmente en v54)*
- **Archivos:** `js/config.js` (`CK.esEdicionRegaloSusi()`, `CK.forzarSobreRegalo()`), `js/ui/hud.js` (`aplicarEdicionVisual`, `mostrarBienvenidaRegaloSiCorresponde`), `js/story.js` (`mostrarPrologo`, `mostrarEpilogo`, `_resolverLocutorSusurro`), `js/game.js` (firma de Modo Foto), `index.html`.
- **Implementación técnica:**
  - `CK.esEdicionRegaloSusi()` detecta `?para=susi`, `?susi=1`, `?edicion=susi` o `#para=susi` (compatible con `https://` y `file://`); `CK.forzarSobreRegalo()` detecta `sobre=1` para reabrir el sobre sorpresa en pruebas sin borrar el perfil.
  - **En Edición Pública / Familiar (URL normal):** entra directo al menú limpio sin bloquear con el sobre romántico; muestra cinta familiar bajo el logo (`✨ Carreras Arcade 3D para toda la familia · 💝 Dedicatoria`), saludo universal en Cap. 1 (*«Bienvenido a la Gran Jornada»*), prólogos y epílogo enfocados en la Escritura sin cartas privadas, susurros firmados por `✨ Guía`, y sello familiar en Modo Foto (`La Nueva Jerusalén · 1 Cor 9:24 ✨`). El botón **💝 Dedicatoria** y las 8 pistas siguen 100% accesibles.
  - **En Edición Regalo (`?para=susi` o `#para=susi`):** abre automáticamente el sobre animado de aniversario en 1.ª visita (o siempre con `&sobre=1`), activa la cinta de aniversario bajo el logo, las cartas de Efraín por capítulo, la ceremonia final de aniversario al completar Cap. 5, los susurros de `Susi` y la firma `Para Susi · 1.er Aniversario 💍` en Modo Foto.

#### 1.2 Sombra de Contacto Suave bajo cada Kart
- **Archivos:** `js/entities/player.js` (`asegurarRecursosKart`, `crearModeloCorredor`, `actualizarFisicaKart`).
- **Implementación técnica:**
  - Crear una sola textura radial en `<canvas>` (`64×64`, centro `rgba(5, 8, 22, 0.56)` → borde transparente), `CircleGeometry(2.05, 16)` rotada `-Math.PI / 2` y `MeshBasicMaterial({ map, transparent: true, depthWrite: false })`, todos marcados con **`userData = { shared: true }`**.
  - Adjuntar `sombraContacto` a `grupo` en `y = 0.08` (no dentro de `inclinacionGroup`, para que no rote al cabecear ni al girar 360° en el aire!).
  - En `actualizarFisicaKart()`: al saltar o volar (`corredor.alturaSalto > 0`), desplazar `sombraContacto.position.y = Math.max(0.08 - corredor.alturaSalto, -12)`, reducir escala `1 / (1 + alturaSalto * 0.12)` y atenuar opacidad. Costo GPU: **despreciable (~0 FPS)** incluso en móviles Android/iOS con `sombras: false`.

#### 1.3 Arcos de Meta Temáticos por Circuito
- **Archivos:** `js/world/track.js` (`construirChunk`, bloque `chunkIndex === 0`).
- **Implementación técnica:** seleccionar material de pilares (`colIzq`, `colDer`) y remates superiores según `this.pistaCfg.tema` usando **exclusivamente geometrías y materiales ya marcados `shared: true`**:
  - `FINCA_GRANJA`: pilares de madera (`albaMaderaMat`) + copas verdes (`fincaVerdeClaroMat`) + sandías gigantes a los lados.
  - `CRISTALES_ALBA`: pilares de madera tallada (`albaMaderaMat`) + cristales amatista (`cristalMat`).
  - `BOSQUE_RIO`: pilares esmeralda (`copaVerdeMat`) + remates de perla.
  - `MONTE_SION`: pilares de alabastro (`alabastroMat`) + llamas doradas animadas.
  - `CASCADA_SUSI`: pilares dorados/tierra (`cliffMatSusi`) + orbes turquesa.
  - `PLANETA_SUSI`: mantiene sus orbes naranjas característicos.

#### 1.4 Showroom 3D en Vivo en la Galería de Corredores
- **Archivos:** `js/game.js` (`entrarShowroomCorredor`, `salirShowroomCorredor`, `buclePrincipal`), `js/ui/hud.js` (`renderizarTienda`, `cerrarTienda`), `index.html`, `style.css`.
- **Implementación técnica:**
  - Añadir subestado no destructivo `this.showroom = { activo: false, idActual: null, grupo: null, angulo: 0 }` (solo disponible en `estado === 'MENU'`).
  - Al pulsar **`👁️ Ver en 3D`** en cualquier tarjeta de corredor (desbloqueado o por desbloquear), `Game.entrarShowroomCorredor(id)` coloca un pedestal luminoso + `Player.crearModeloCorredor(personajeCfg)` frente a la cámara del menú, rota el vehículo suavemente en `buclePrincipal` y muestra una barra flotante compacta con nombre, vehículo, habilidad y botón `← Volver a la Galería`.
  - Al cerrar, **dispone cualquier malla no compartida** y retira `showroom.grupo` de `this.scene`, restaurando el recorrido normal del menú sin fugas de memoria.

#### 1.5 «Pregunta Relámpago Bíblica» Opcional (`+25 🪙` / `+35 🪙` en racha) en Resultados *(Punto 2 — Pulido integralmente en v55)*
- **Archivos:** `js/config.js` (`TRIVIA_BIBLICA`: 30 preguntas curadas con cobertura del 100% de los 20 corredores y las 8 pistas + doctrinas clave del Evangelio), `js/storage.js` (`triviaRespondidasIds`, `triviaAciertosTotal`, `triviaRachaActual`, `registrarRespuestaTrivia`), `js/ui/hud.js` (`renderizarTriviaResultado`, `renderizarTrofeos`), `index.html`, `style.css`.
- **Implementación técnica:**
  - Selección inteligente sin repetición: prioriza preguntas aún no dominadas afines a la pista o corredor recién usado, luego cualquier pregunta nueva, evitando repetir la inmediatamente anterior.
  - Mezcla aleatoria Fisher-Yates de las 3 opciones (`A` / `B` / `C`) en cada renderizado para evitar sesgo posicional.
  - 100% opcional (botón `✕` para ocultar y nunca bloquea `Enter` ni *Volver a jugar*). Responder bien suma `+25 🪙` (`+35 🪙` con racha de 3+ aciertos seguidos), actualiza en vivo el total en `#res-monedas` y el aviso de desbloqueo de corredor, y desbloquea la insignia **`📖 Estudiante de las Escrituras`** al dominar 10 preguntas distintas. Responder mal muestra con cariño la respuesta correcta, una nota bíblica breve y su cita NBLA.

#### 1.6 Portada Open Graph (`assets/og-cover.png`) + Postal de Récord Compartible
- **Archivos:** `assets/og-cover.png` (`1200×630`), `index.html` (`og:image`, `twitter:card`), `js/game.js` (`compartirPostalResultado`), `js/ui/hud.js`, `sw.js`.
- **Implementación técnica:**
  - `assets/og-cover.png` se copia automáticamente a GitHub Pages dentro de `assets/` (verificado en `.github/workflows/pages.yml`).
  - Botón **📤 Compartir Récord** en Resultados genera un `<canvas>` `1080×608` 100% offline (fondo celestial, emblema, pista, posición, tiempo, medalla de tiempo, piloto y versículo), intenta `navigator.share({ files })` en Android/iOS y cae limpiamente a descarga PNG en PC.

---

### Fase 2 — Profundidad de Universo, Identidad Musical y Rejugabilidad

#### 2.1 Identidad Musical Procedural por Bioma + Gancho para Emisora de Radio IA
- **Archivos:** `js/audio.js`, `js/game.js`.
- **Implementación técnica:**
  - Extender `Audio.iniciarMusica(tema, pistaTema)` con 4 perfiles de secuenciador en `CARRERA`:
    1. **`HEROICA`** (*Calles de Oro*, *Autopista de los Cielos*, *Monte Sión*): melodía uplifting arcade actual (`128 BPM`).
    2. **`SERENA`** (*Río de Agua de Vida*, *Peñascos de Agua Viva*, *Planeta Azul*): progresión luminosa con timbres de flauta/triángulo y bajo suave (`118 BPM`).
    3. **`ALBA`** (*Cristales del Alba*): arpegio cristalino en modo lidio/mayor con eco espacial (`114 BPM`).
    4. **`FINCA`** (*Finca del Amor*): ritmo campestre alegre con pulso de guitarra acústica simulada (triángulo percusivo + bajo alternado quinta/octava, `122 BPM`).
  - Exponer `Audio.conectarFuenteRadio(mediaElement)` y `Audio.desconectarFuenteRadio()` para que, cuando llegue la **Fase 3 (Emisora de Radio IA)**, las canciones entren directamente por el bus `musicGain → masterCompressor → masterGain`, respetando el mezclador de volumen y el mute sin duplicar lógica.

#### 2.2 Reliquias 3D Esculpidas Únicas por Pista (8 Siluetas)
- **Archivos:** `js/entities/items.js` (`asegurarRecursos`, `crearReliquiaPista`).
- **Implementación técnica:** reemplazar la gema única por un pequeño subgrupo procedural (`shared: true` en todas las geometrías/materiales!) con silueta inconfundible para cada circuito:
  - `calles_oro`: Perla nacarada rodeada de aro dorado.
  - `penascos_agua_viva`: Pincel dorado inclinado con punta turquesa.
  - `rio_vida`: Hoja esmeralda estilizada.
  - `monte_sion`: Antorcha dorada con flama viva.
  - `autopista_cielos`: Estrella de 4 puntas de doble octaedro.
  - `islas_planeta_azul`: Esfera azul con anillo orbital inclinado.
  - `cristales_alba`: Prisma cristalino hexagonal amatista con destello.
  - `finca_sueno`: Sandía dorada-esmeralda con corona de hojas.

#### 2.3 Fauna Pacífica Animada en la Finca (`FINCA_GRANJA`)
- **Archivos:** `js/world/track.js` (`asegurarCompartidos`, `actualizar`, `construirChunk`).
- **Implementación técnica:**
  - **Mariposas animadas (`tipo: 'mariposa'`):** 2 alas pequeñas de colores (`fincaFlorRosaMat` / `fincaGirasolMat`) revoloteando en trayectoria senoidal suave sobre las huertas y sandías.
  - **Ovejitas estilizadas** pastando junto al Granero Rojo (`hitoFinca === 5`), construidas con 3 primitivas compartidas (`shared: true`), fuera de la calzada.

#### 2.4 Mapa del Evangelio en 4 Pasos + Separación Visual de IP + Medallas de Tiempo
- **Archivos:** `js/config.js` (`MEDALLAS_TIEMPO_PISTAS`), `js/ui/hud.js`, `index.html`, `style.css`.
- **Implementación técnica:**
  - En el modal **📖 Pan de Vida**, incorporar el bloque compacto **✝️ El Mensaje en 4 Pasos** (*1. Creación · Génesis 1:1* → *2. Caída · Romanos 3:23* → *3. Redención en Cristo · Romanos 5:8* → *4. Nueva Creación · Apocalipsis 21:4-5*).
  - En *Carrera Libre*, mostrar un encabezado sutil separando **🏛️ La Nueva Jerusalén (1–5)** de **🎨 Colección Especial · Susi & Trillion Moments (6–8)**.
  - Añadir `MEDALLAS_TIEMPO_PISTAS` en `CK.CONFIG` (tiempos objetivo `oro`, `plata`, `bronce` por pista para las vueltas base) y mostrar la medalla ganada (`🥇 Oro` / `🥈 Plata` / `🥉 Bronce`) en Resultados y en cada Copa de la Vitrina de Trofeos.

---

### Fase 3 — Emisora de Radio Celestial (Canciones generadas con IA) *(Preparada para recibir tus archivos de audio)*

Cuando nos entregues tus canciones generadas con IA, esta es la arquitectura exacta lista para implementarse en **~1 sesión limpia**:

1. **Formato y presupuesto de peso (GitHub Pages + Móviles):**
   - Convertir los temas a **MP3 `128 kbps` estéreo** o **Opus/OGG `96 kbps`** (cada canción de ~2.5 min pesa solo `~1.8–2.4 MB`).
   - Guardar en `assets/radio/` (ej. `estacion-1-alba.mp3`, `estacion-2-finca.mp3`, etc.) y declarar un catálogo `CK.CONFIG.RADIO_ESTACIONES`:
     ```js
     RADIO_ESTACIONES: [
       { id: 'procedural', nombre: '🎹 Sintetizador Clásico (Offline)', tipo: 'PROCEDURAL' },
       { id: 'radio_zion', nombre: '📻 Radio Sión FM', tipo: 'AUDIO', pistas: [ { titulo: '...', archivo: 'assets/radio/tema1.mp3' } ] },
       { id: 'radio_alba', nombre: '📻 Frecuencia Alba', tipo: 'AUDIO', pistas: [ ... ] },
       { id: 'silencio_mus', nombre: '🔇 Solo Efectos y Motor', tipo: 'MUTE_MUSICA' }
     ]
     ```
2. **Integración con Web Audio API (`js/audio.js`):**
   - Reproducir mediante un único `HTMLAudioElement` (`crossOrigin = 'anonymous'`, `preload = 'none'`) conectado a `ctx.createMediaElementSource(el)` → **`musicGain`** (usando el gancho `Audio.conectarFuenteRadio()` ya preparado en Fase 2!).
   - Al activar una estación de Radio, el secuenciador procedural (`musicaIntervalId`) se pausa suavemente; si el archivo falla por falta de red o está bloqueado bajo `file://`, **hace fallback automático al sintetizador procedural** sin mostrar errores.
   - Al entrar en Pausa o recibir un susurro/fanfarria, `musicGain` atenúa suavemente (*ducking*) igual que con la música procedural.
3. **Controles en UI y PWA (`js/ui/hud.js`, `sw.js`, `index.html`):**
   - Mini widget de radio en Menú y Pausa (y tecla rápida **`N`** en carrera para cambiar de estación/canción con toast discreto `📻 Radio Sión FM — «Título»`).
   - En `sw.js`, **NO precachear** los `.mp3` en `install` (para que la primera carga en celular sea instantánea); cachearlos bajo demanda (*runtime cache* en `bless-kart-radio-v1`) conforme el jugador los escucha.
   - Mantener `media-src 'self' file: data: blob:` en la CSP (ya compatible desde hoy!).

---

### Fase 4 — Escalamiento de Franquicia y Mantenimiento a Largo Plazo *(Backlog futuro)*

1. **Modo Historia — Temporada 2 (Capítulos 6–9):** extender `js/story.js` para incluir *Autopista de los Cielos*, *Planeta Azul*, *Cristales del Alba* y *Finca del Amor* manteniendo compatibilidad retroactiva con perfiles que ya terminaron el Cap. 5.
2. **Atajos de Riesgo/Recompensa por pista:** pequeños carriles secretos fuera de la calzada donde el talento de Moisés o un turbo ahorrado recortan 1–2 segundos.
3. **Personalización cosmética con monedas:** estelas de derrape (dorada, arcoíris, pétalos, cristal) y cláxones musicales desbloqueables entre `500 🪙` y `3,000 🪙`.
4. **Refactor modular de `track.js` y `style.css`:** dividir los constructores de biomas en `js/world/biomes/*.js` (manteniendo IIFE bajo `window.CK`) y trasladar el bloque `<style>` de compatibilidad de `index.html` hacia `style.css`.

---

## 4. Estado de Implementación en Vivo (Checklist de los 13 Puntos + Radio IA)

| # | Mejora del Estudio | Ola / Fase | Estado actual |
|:-:|:-------------------|:----------:|:--------------|
| **1** | **Edición Pública / Familiar vs. Edición Regalo `?para=susi`** (sobre, cinta, prólogos, epílogo, susurros, Modo Foto) | Ola 1 | ✅ **Pulido integralmente (v54)** |
| **2** | **Pregunta Relámpago Bíblica opcional (`+25 🪙` / `+35 🪙` racha)** tras la carrera (30 preguntas, 100% héroes/pistas, Fisher-Yates, insignia) | Ola 1 | ✅ **Pulido integralmente (v55)** |
| **3** | **Sombra de contacto bajo cada kart + 8 Arcos de Meta temáticos** (gradiente 2 zonas anti z-fighting, huella por silueta, carteles Canvas + remates únicos en las 8 pistas) | Ola 1 | ✅ **Pulido integralmente (v56)** |
| **4** | **Showroom 3D en vivo en Galería de Corredores** (arrastre 360° ratón/táctil, zoom rueda, flechas `◀ ▶`, barras de stats, botón directo Seleccionar/Desbloquear, ruedas animadas y pedestal con halo) | Ola 1 | ✅ **Pulido integralmente (v57)** |
| **5** | **Portada `og:image` (`1200×630`) + Postal de Récord compartible** (metadatos OG/Twitter completos, postal 1080×608 con cielo estrellado, pastillas, ajuste multi-línea, `navigator.share` con URL pública limpia y confirmación visual) | Ola 1 | ✅ **Pulido integralmente (v58)** |
| **6** | **Identidad musical por bioma (5 temas con fraseo A/B + percusión) + ambiente sutil + Radio IA** (`HEROICA`, `CIELOS`, `SERENA`, `ALBA`, `FINCA`, ambiente de río/brisa/pájaros, indicador «Ahora suena» en Pausa, `setDuckingMusica` y `conectarFuenteRadio`) | Ola 2 | ✅ **Pulido integralmente (v59)** + 🔜 Radio IA en Fase 3 |
| **7** | **Fauna pacífica animada en múltiples biomas + 8 Reliquias 3D esculpidas** (gaviotas/palomas con aleteo, luciérnagas en Alba y Finca, mariposas con aleteo, ovejitas y pollitos en Finca + 8 esculturas 3D detalladas `shared: true`) | Ola 2 | ✅ **Pulido integralmente (v60)** |
| **8** | **Mapa del Evangelio en 4 pasos + Glosario Visual Bíblico (Códice)** (4 tarjetas con acentos y cierre cristocéntrico + 10 conceptos bíblicos interactivos con citas NBLA) | Ola 2 | ✅ **Pulido integralmente (v61)** |
| **9** | **Separación estructurada de Franquicia / IP** (`UNIVERSOS_IP` + campo `universo` en los 8 circuitos y en *Capitán del Alba*, badges `📖 Personaje Bíblico` / `✨ Invitado · Trillion Moments` en Galería, Showroom 3D, selector y Vitrina de Trofeos) | Ola 2 | ✅ **Pulido integralmente (v62)** |
| **10** | **Medallas de Tiempo (`🥇/🥈/🥉`) + 16 Atajos 3D de riesgo/recompensa** (2 atajos señalizados con balizas esmeralda por pista `+5 🪙` y súper-turbo `2.6s`, bono `+30 🪙` por Oro, margen al siguiente metal, Meta Oro en selector e insignia `⏱️ Maestro del Cronómetro`) | Ola 2 | ✅ **Pulido integralmente (v63)** |
| **11** | **Modo Historia — Temporada 2 (Capítulos 6–9)** cubriendo *Autopista de los Cielos*, *Planeta Azul*, *Cristales del Alba* y *Finca del Amor*, 100% retrocompatible con perfiles T1, pestañas en Crónicas, stepper T1/T2 e insignia `🌟 Leyenda de las Dos Temporadas` | Ola 3 | ✅ **Completado integralmente (v64)** |
| **12** | **Modularización de `track.js` por bioma + limpieza `<style>` inline + higiene DOM** (`js/world/biomes/track-planeta.js`, `track-alba.js`, `track-finca.js` bajo `CK.TrackBiomes`, `track.js` reducido `-1,052` líneas, `0` `<style>` inline en `index.html` y `0` `getElementById` huérfanos) | Ola 3 | ✅ **Completado integralmente (v65)** |
| **13** | **Personalización cosmética con monedas (`✨ Taller Cosmético`)** (13 cosméticos de `0` a `3,000 🪙`: 5 estelas de derrape en pista, 4 cláxones musicales con tecla `H` y vista previa `🔊`, y 4 estilos de fuegos artificiales en la meta) | Ola 3 | ✅ **Completado integralmente (v66)** |
| **📻** | **Emisora de Radio Celestial con tus canciones IA** (`.mp3`/`.opus`, caché bajo demanda, fallback procedural) | Fase 3 | 🔜 Gancho Web Audio listo en `audio.js`; esperando archivos de audio |
