# Arquitectura del Sistema — Bless Kart (`La Nueva Jerusalén`)

Esta guía documenta la arquitectura completa del proyecto para **ingenieros humanos** y **agentes de IA** que necesiten comprender, depurar o extender el juego sin romper sus invariantes.

---

## 1. Filosofía Técnica y Restricciones Fundamentales

| Restricción | Motivo | Implicación en el código |
|:------------|:-------|:-------------------------|
| **100% `file://` y GitHub Pages** | Cualquier persona puede jugar haciendo doble clic en `index.html` sin instalar Node.js ni servidores | Sin ES Modules (`import`/`export`), sin bundler, scripts IIFE en orden estricto bajo `window.CK` |
| **Cero peticiones externas** | Privacidad absoluta y funcionamiento offline total (PC, Android e iOS PWA) | CSP `connect-src 'self'; worker-src 'self'; manifest-src 'self';`; `lib/three.min.js` local; Service Worker `sw.js` solo en HTTPS/localhost; texturas en Canvas 2D y audio en Web Audio API |
| **60 FPS en equipos modestos** | Accesibilidad familiar en PCs portátiles y móviles | Object pooling, streaming por chunks, cero `new THREE.Vector3()` en hot paths, caché DOM en HUD |
| **Seguridad por defecto** | Prevención de XSS y manipulación de guardados | CSP estricta sin scripts/eventos inline (`onclick`), `escaparHTML()`, sanitización en `Storage`, firma `HMAC-SHA256` |

---

## 2. Orden Estricto de Carga y Grafo de Dependencias

Todos los módulos se adjuntan a `window.CK` siguiendo el orden exacto de [`index.html`](../index.html):

```mermaid
flowchart TD
    THREE["lib/three.min.js (r128)"]
    CFG["1. js/config.js (CK.CONFIG)"]
    STR["2. js/storage.js (CK.Storage)"]
    AUD["3. js/audio.js (CK.Audio)"]
    SKY["4. js/world/skybox.js (CK.Skybox)"]
    BIO["4b. js/world/biomes/*.js (CK.TrackBiomes)"]
    TRK["5. js/world/track.js (CK.Track)"]
    ITM["6. js/entities/items.js (CK.Items)"]
    PLY["7. js/entities/player.js (CK.Player)"]
    AIR["8. js/entities/ai-rival.js (CK.AIRivals)"]
    HUD["9. js/ui/hud.js (CK.HUD)"]
    STY["10. js/story.js (CK.Story)"]
    GAM["11. js/game.js (CK.Game)"]

    THREE --> SKY & BIO & TRK & ITM & PLY & AIR & GAM
    BIO --> TRK
    CFG --> STR & TRK & ITM & PLY & AIR & HUD & STY & GAM
    STR --> AUD & HUD & STY & GAM
    SKY & TRK & ITM & PLY & AIR & HUD & STY & AUD --> GAM
```

> **Regla de oro:** Si agregas un módulo o dependencia nueva, respeta este DAG unidireccional. Ningún módulo inferior debe requerir que `CK.Game` ya esté inicializado en tiempo de carga (solo en tiempo de ejecución con comprobación `if (window.CK.Game)`).

---

## 3. Máquina de Estados de `CK.Game`

```mermaid
stateDiagram-v2
    [*] --> MENU: DOMContentLoaded -> Game.inicializar()
    MENU --> CUENTA_REGRESIVA: Iniciar Carrera / Gran Premio / Capítulo
    CUENTA_REGRESIVA --> CARRERA: Semáforo 3-2-1-¡YA!
    CARRERA --> PAUSA: Esc / P / Start / visibilitychange
    PAUSA --> FOTO: Botón Modo Foto / Tecla F
    FOTO --> PAUSA: Esc / F / Botón Volver (restaura cámara exacta)
    PAUSA --> CARRERA: Reanudar
    PAUSA --> MENU: Salir al Menú (limpia Gran Premio activo)
    CARRERA --> CELEBRACION: Meta alcanzada / Tiempo límite
    CELEBRACION --> RESULTADOS: Fin del giro triunfal (o Espacio/Enter)
    RESULTADOS --> CUENTA_REGRESIVA: Volver a jugar / Siguiente carrera GP / Probar Historia
    RESULTADOS --> MENU: Volver al Menú
```

- **`MENU`:** la cámara recorre suavemente la spline del circuito seleccionado; **👁️ Vista 3D** oculta el panel del menú para vista panorámica. En la primera visita (`!dedicatoriaVista`), se muestra el sobre conmemorativo `#pantalla-bienvenida-regalo`.
- **`CUENTA_REGRESIVA`:** barrido cinematográfico de cámara en parrilla + semáforo arcade de 3 luces con ventana de **Salida Turbo**.
- **`FOTO`:** subestado 100% no destructivo accesible desde `PAUSA`. Congela por completo el mundo físico, guarda posición/lookAt/FOV en vectores scratch (`_fotoCamPosGuardada`, `_fotoLookAtGuardado`), activa órbita libre 360° + exportación PNG y restaura la cámara exacta al regresar a `PAUSA`.
- **`CELEBRACION`:** piloto automático triunfal con cámara orbital 360°, **salvas de los cañones gemelos de Meta (`Track.canonesMetaPos`)**, fuegos artificiales 3D, fanfarria y confeti; el HUD entra en clase `.modo-celebracion`.

---

## 4. Mapa de Responsabilidades por Módulo

| Archivo | Namespace | Rol principal | Puntos clave de mantenimiento |
|:--------|:----------|:--------------|:------------------------------|
| `js/config.js` | `CK.CONFIG` | Catálogo inmutable (`deepFreeze`) de física, calidad, **9 pistas**, **20 corredores**, **9 reliquias**, medallas de tiempo, **30 preguntas bíblicas**, modos (`CLASICA`, `GRAN_PREMIO`, `MONEDAS`, `PODERES`), tabla `PUNTOS_GRAN_PREMIO`, Reto del Día 21, ítems y devocionales | Fuente única de verdad para IDs de pistas, personajes, trivia y recompensas |
| `js/storage.js` | `CK.Storage` | Persistencia en `localStorage` (con fallback en memoria), validación de esquema, récords por pista/vueltas, mezclador (`volMusica`/`volSfx`), fantasmas 3D (`celestial_kart_fantasmas_v1`), reliquias, Reto del Día 21 (`ultimoMesReto21`), devocional diario, trofeos y respaldo firmado `HMAC-SHA256` | Toda pista nueva debe existir en `victoriasPistas`; los fantasmas se guardan en clave separada para no inflar el respaldo firmado |
| `js/audio.js` | `CK.Audio` | Sintetizador Web Audio API: bus con compresor, reverb estéreo, mezclador independiente `musicGain`/`sfxGain`, **4 temas BGM procedurales por bioma**, gancho `conectarFuenteRadio()` para futura Emisora IA, motor anti-fatiga en crucero, desbloqueo iOS Safari y catálogo completo de SFX | Nunca falla si `AudioContext` está bloqueado o `'interrupted'` en iOS; desbloquea en el primer toque |
| `js/world/skybox.js` | `CK.Skybox` | Cielo shader evolutivo (`uTema 0..6`, `uDayProgress 0..1`), Mar de Cristal / praderas, acrópolis lejana, aves, partículas atmosféricas por bioma, Planeta Azul de Susi y Lunas Gemelas del Alba | `recursosCompartidos` llevan `userData = { shared: true }`; objetos de horizonte lejano usan `fog: false` |
| `js/world/track.js` | `CK.Track` | Spline `CatmullRomCurve3`, streaming dinámico de chunks, **8 temas/biomas** (incl. *Cristales del Alba* y *Finca del Amor*), texturas Canvas 2D, **arcos de meta temáticos**, fauna pacífica animada, molino giratorio, boost pads, rampas, anillos aéreos, señales Chevron y cañones de meta (`canonesMetaPos`) | Ver convención de `_tmpVecC`, `s === 4` fuera de `if (s === 2 \|\| s === 6)` y `shared: true` en [`AI_MAINTENANCE_GUIDE.md`](AI_MAINTENANCE_GUIDE.md) |
| `js/entities/items.js` | `CK.Items` | Cajas, monedas, **8 reliquias 3D esculpidas únicas**, pools de ondas 3D, nubes de tormenta, proyectiles con cometa, zarzales de espinos, chispas y mira 3D de Lock-On | Reutiliza `ondasPool` (10 slots) para Shofar, fogonazos, impactos, rebases, despegues y cañones |
| `js/entities/player.js` | `CK.Player` | Fábrica de **6 arquetipos de vehículos 3D** (incl. `GALEON_ESTELAR`), **sombra de contacto suave** bajo cada kart, controles teclado/táctil/**Gamepad API + dual-rumble**, derrapes duales, Overdrive, Smart Steering 3D, vuelo Jet 360° y animación de cabeza/suspensión | `actualizarFisicaKart` es compartida por jugador y rivales IA |
| `js/entities/ai-rival.js` | `CK.AIRivals` | 7 rivales sobre spline, parámetro opcional `idsRivalesFijos` (parrilla constante en Gran Premio), DDA anti-frustración y anti-aburrimiento, e Interceptor de Faraón | Evita atacar al jugador si está atrasado en dificultad Adaptativa |
| `js/ui/hud.js` | `CK.HUD` | Menú con franja de Habilidad en Pista, tarjetas de 8 pistas agrupadas por IP (`1–5` / `6–8`), Reto del Día 21, Galería con filtros y acceso a **Showroom 3D**, Vitrina con récords/medallas/reliquias, **Pregunta Relámpago Bíblica**, **Mapa del Evangelio**, tabla de Gran Premio y HUD cacheado | Usa `this.cache` para evitar escrituras DOM redundantes en cada frame |
| `js/story.js` | `CK.Story` | 5 capítulos concisos y cristocéntricos, metas por capítulo, notas de aniversario y susurros discretos en carrera | Toda plantilla HTML pasa por `escaparHTMLStory()` |
| `js/game.js` | `CK.Game` | Escena Three.js, renderer, PWA Service Worker (solo HTTPS/localhost), **Showroom 3D de corredores**, **Gran Premio (8 pistas)**, **Modo Foto 360°**, **Postal de Récord compartible**, **Fantasma 3D**, cámara ground-effect + retrovisor, parciales S1/S2, rebufo, esquives perfectos y celebración | Limpia `_shakeOffsetX/Y` antes de interpolar cámara; dispone mallas del fantasma y showroom al salir |

---

## 5. Persistencia en `localStorage`

El juego usa **dos claves independientes** para mantener los respaldos firmados compactos y seguros:

1. **`celestial_kart_v1`** *(perfil principal, respaldable con firma `HMAC-SHA256`)*:
   - Monedas, récords por circuito/vueltas (`recordsPorCircuito`), corredor seleccionado y desbloqueados, pista y modo de *Carrera Libre* (`CLASICA`, `GRAN_PREMIO`, `MONEDAS`, `PODERES`), preferencias (`dificultad`, `autoAcelerar`, `sensibilidad`, `asistenciaGiro`, `calidad`, `mute`, `volMusica`, `volSfx`, `mostrarFantasma`, `dedicatoriaVista`), campaña de Historia, racha diaria y vitrina de trofeos/insignias.
2. **`celestial_kart_fantasmas_v1`** *(grabaciones locales de Mejor Vuelta por circuito)*:
   - Mapa `{ [idPista]: { tiempo, piloto, muestras: [[x, y, z, rot], ...] } }` muestreado a `5 Hz` (~4 KB por pista, ~24 KB total en las 6 pistas), validado con `try/catch` para tolerar modo incógnito o cuotas restringidas.

---

## 6. Gestión de Memoria y Rendimiento

1. **Recursos compartidos (`userData = { shared: true }`):**
   - `Track.disposeObject()` y `Player` solo liberan geometrías/materiales/texturas sin la bandera `shared: true`.
   - **Nunca** olvides marcar `userData = { shared: true }` al crear un recurso nuevo en `compartidos` (`track.js`, `items.js`) o `recursosCompartidos` (`skybox.js`).
2. **Limpieza explícita del Fantasma 3D:**
   - `Game.limpiarFantasma()` recorre `fantasmaMesh`, dispone geometrías y materiales dedicados (`fantasmaMat`, `fantasmaHaloMat`) y lo retira de `this.scene` en cada `limpiarEntidadesPartida()`.
3. **Object Pooling en `CK.Items`:**
   - Proyectiles (`10` o `20`), ondas (`10`), nubes (`8`), zarzas (`12` o `16`) y chispas (`maxParticulasPool`) se crean una vez en `Items.inicializar()` y se reciclan alternando `activa` y `.visible`.
4. **Cero asignaciones en hot paths:**
   - Vectores scratch (`_tmpVecA..D`, `_camDesiredPos`, `_fotoCamPosGuardada`, `_fotoLookAtGuardado`, `_fotoTarget`, `_dueloGapScratch`, `_flancoScratch`, `_tramoInfoScratch`, `_scratchRuedaI/D`) evitan pausas del Garbage Collector durante la carrera.
5. **Caché de DOM en `CK.HUD`:**
   - `actualizarHUDCarrera()` compara cada valor contra `this.cache.*` antes de tocar `textContent`, `className` o `style`. El minimapa se repinta con throttle de `45 ms` sobre un `offscreenCanvas` pre-renderizado por pista.

---

## 7. Seguridad y Privacidad

- **CSP en `index.html`:** bloquea scripts inline, objetos embebidos, `base-uri`, envío de formularios y cualquier conexión externa (`connect-src 'self'` limitado al mismo origen para el Service Worker PWA). Permite `img-src 'self' file: data: blob:` para la exportación local de postales PNG del Modo Foto.
- **Saneamiento de almacenamiento:** `Storage.validarPerfil()` valida tipos, rangos (`enteroSeguro`), listas blancas de pistas/personajes/modos y límites de tamaño para impedir corrupción o inyección al importar respaldos.
- **Integridad de respaldos:** los respaldos `.json` se firman con `HMAC-SHA256` (Web Crypto API) con fallback determinista cuando `crypto.subtle` no está disponible bajo `file://`.
