# Sistemas de Jugabilidad y Guías de Extensión — Bless Kart

Referencia técnica detallada de las mecánicas centrales de conducción, combate, Gran Premio, Fantasma 3D, Modo Foto, Gamepad, rebases, dificultad adaptativa y guías paso a paso para añadir nuevo contenido.

---

## 1. Conducción, Derrape, Vuelo y Velocidad en Recta (`js/entities/player.js`, `js/game.js`)

### 1.1 Fórmula de Velocidad Punta
La velocidad máxima efectiva (`velMax`) de cada corredor combina multiplicadores multiplicativos limpios:

```text
velMax = VELOCIDAD_MAX
       × stats.velocidad
       × multPoder        (Turbo 1.55 / Carro Fuego 1.68 / Piloto Auto 1.68 / Alas·Jet 1.82)
       × factorTerreno    (1.0 en calzada; progresivo en arcén; 0.94 con don de Moisés)
       × multDonVel       (dones pasivos de personaje)
       × multMonedas      (hasta +10% con 10 monedas en carrera)
       × multCadena       (encadenamiento de boosts)
       × multOverdrive    (hasta +9% en recta limpia)
       × factorVelocidadIA
```

### 1.2 Parrilla Cinematográfica y Salida Turbo
- Durante `CUENTA_REGRESIVA`, la cámara ejecuta un barrido orbital desde 3/4 lateral hacia la parte trasera del kart mientras `#hud-semaforo` enciende sus 3 luces (`3 → 2 → 1 → ¡YA!`).
- Pulsar el botón de poder (`Espacio` / toque central / `X`) al encender la 3.ª luz marca `salidaTurboLista = true` (onda dorada + destello en semáforo) y dispara la **Salida Turbo** al arrancar.

### 1.3 Overdrive de Recta Limpia (`rectaOverdrive`)
- **Condición:** acelerar sin frenar, sobre calzada (`!enArcen`), sin derrapar ni volar, con giro suave (`|giroRecta| < 0.26`) y velocidad superior al `84%` de `VELOCIDAD_MAX`.
- **Progresión:** tras `1.2 s` en recta limpia, `rectaOverdrive` sube de `0 → 1` en los siguientes `1.2 s`, aportando hasta **`+9%` de velocidad punta**, llamas de crucero en el escape, inclinación aerodinámica del morro (`pitchAero`), badge `⚡ OVERDRIVE` en el velocímetro y apertura de viento/FOV.

### 1.4 Derrape de 3 Niveles (Chispas Duales y Barra Continua)
- Mantener `Shift`/`E`, `🌀 DERRAPE` táctil o `RB`/`LB` en Gamepad girando por encima de velocidad mínima activa el salto inicial (*hop*), el ángulo visual de derrape (*drift slip angle*), **emisión dual de chispas en ambas ruedas traseras** (`_scratchRuedaI`/`D`) y la **barra continua de carga** `#hud-drift-barra`:
  - **Nivel 1 (`⚡ MINI` — Celeste):** impulso corto al soltar.
  - **Nivel 2 (`✨ SUPER` — Dorado):** impulso medio + chispas doradas.
  - **Nivel 3 (`🔥 ULTRA` — Púrpura):** impulso largo + suma al contador histórico de la insignia *Rayo de Fe*.

### 1.5 Vuelo Jet y Acrobacia Aérea 360°
- Al tomar una rampa de vuelo se lanza una onda 3D de despegue y aparece `#hud-vuelo-badge` indicando el combo de anillos aéreos y el aviso de acrobacia.
- Pulsar acción en el aire (sin ítem cargado) ejecuta una **Acrobacia 360°** (`ejecutarAcrobaciaAerea()`): giro visual completo, chispas + onda 3D y turbo extra al aterrizar.

### 1.6 Cámara Dinámica, Retrovisor y Tiempos Parciales S1/S2
- **Ground-Effect en recta (`game.js`):** por encima de `118 km/h` en recta, la cámara baja hasta `-0.62 m` acercándose al asfalto, alarga `lookAhead (+2.8 m)` y aplica micro-vibración aerodinámica fina (`≤ 0.052`) sobre `134 km/h`.
- **Retrovisor instantáneo:** mantener `B`/`C`, botón táctil `👁️` o `B` en Gamepad invierte la cámara para revisar perseguidores y proyectiles traseros.
- **Parciales de Sector (S1 en `t = 0.33`, S2 en `t = 0.66`):** comparan tu parcial de vuelta actual contra tu mejor parcial previo y muestran el delta (`⏱️ S1 -0.8s ⚡` en verde/celeste o `+0.4s` en ámbar).

---

## 2. Modos de Carrera, Gran Premio y Fantasma 3D

### 2.1 Modo Gran Premio (`GRAN_PREMIO` — 6 Circuitos Seguidos)
- Seleccionable en *Carrera Libre* (`Clásica → Gran Premio → Monedas → Poderes`).
- Recorre automáticamente los 6 circuitos en orden (`calles_oro → penascos_agua_viva → rio_vida → monte_sion → autopista_cielos → islas_planeta_azul`).
- **Parrilla consistente:** `Game.granPremio.rivalesIds` captura los 6 rivales (más el Carro Cazador) de la Carrera 1 y los pasa a `AIRivals.inicializar(..., idsRivalesFijos)` en las carreras 2 a 6 para que el campeonato enfrente siempre a los mismos 8 corredores.
- **Puntuación oficial (`CONFIG.RECOMPENSAS.PUNTOS_GRAN_PREMIO`):** `[15, 12, 10, 8, 6, 4, 2, 1]`. Reiniciar desde Pausa repite la pista actual sin duplicar puntos (`carreraPuntuada`).
- **Premiación final (tras Carrera 6/6):** bono extra de monedas (`+120 🪙` al 1.º general, `+70 🪙` al 2.º, `+40 🪙` al 3.º) y desbloqueo de la insignia **`🏆 Campeón del Gran Premio`** al quedar 1.º general.

### 2.2 Fantasma 3D Celestial de tu Mejor Vuelta (`js/game.js`, `js/storage.js`)
- **Grabación automática:** registra muestras `[x, y, z, rot]` cada `0.20 s` (`5 Hz`) durante cada vuelta; al completar una vuelta más rápida que el registro guardado para esa pista, la guarda en `celestial_kart_fantasmas_v1` y actualiza el fantasma en vivo desde la siguiente vuelta.
- **Reproducción sin colisiones:** `fantasmaMesh` (kart holográfico cian translúcido con `AdditiveBlending` y aro dorado flotante) se interpola linealmente a 60 FPS en posición y ángulo más corto; nunca entra en `todosCompetidores`, por lo que jamás afecta física, Lock-On, rebases ni clasificación.
- **Visibilidad:** aparece también como punto cian brillante en el minimapa, como icono `👻` en las tarjetas de circuitos de *Carrera Libre* y como tiempo de vuelta en las Copas de la Vitrina de Trofeos. Se puede activar/desactivar con **`👻 Fantasma: SÍ/NO`** en Opciones.

### 2.3 Invitación Orgánica al Modo Historia y Ritmo Rápido
- Para jugadores que descubren el juego mediante partidas breves de *Carrera Libre*, al completar **≥ 2 carreras** sin haber terminado todavía el Capítulo 1 (y fuera de un Gran Premio), Resultados muestra `#res-invitacion-historia` con un botón de acceso directo al Capítulo 1.
- Pulsar **`Enter`** en Resultados dispara de inmediato la revancha o la siguiente carrera del Gran Premio.

### 2.4 Modo Foto Celestial 360° (`FOTO` desde Pausa)
- Congela por completo el circuito y permite orbitar 360° alrededor del kart (arrastre con ratón/táctil o flechas/WASD) y hacer zoom (`rueda` o `➕`/`➖`).
- Exporta una **Postal PNG** local (`bless-kart-<pista>.png`) mediante un `<canvas>` 2D fuera de pantalla, con banda dedicatoria opcional (`💍 Firma: SÍ/NO`), flash fotográfico y sonido procedural `sfxFotoCamara()`.

---

## 3. Controles Universales: Teclado, Táctil y Gamepad API (`js/entities/player.js`)

- **Gamepad API (`leerGamepad()`):** lee automáticamente el primer mando conectado en `navigator.getGamepads()` con zona muerta (`0.14`) en stick izquierdo, soporte D-Pad, aceleración/freno en gatillos `RT`/`LT`, derrape en `RB`/`LB`, poder en `X`/`Y`, retrovisor en `B`, pausa en `Start` y respuesta táctil `vibrationActuator.playEffect('dual-rumble', ...)` coordinada con `navigator.vibrate()` en móviles mediante `Player.vibrar()`.
- **Interfaz táctil inteligente:** incluye botón dedicado `🌀 DERRAPE`, retrovisor `👁️`, auto-ocultado del pedal `GAS` cuando `autoAcelerar` está activo y aviso descartable de orientación horizontal en teléfonos en vertical.

---

## 4. Sistema de Combate y Poderes (`js/entities/items.js`, `js/ui/hud.js`)

### 4.1 Ciclo Completo: Obtener → Apuntar → Disparar → Acertar
1. **Obtener (Cajas):** 3 categorías (`VELOCIDAD` dorada, `TACTICO` azul, `SORPRESA` púrpura) con sorteo ponderado por puesto y anti-repetición. Al recoger, `#hud-item-slot` ejecuta una **mini-ruleta de ~248 ms** que **nunca bloquea el disparo**.
   - **Disparo Doble (`×2`):** romper una segunda caja mientras llevas `HONDA_DAVID` carga `disparoDobleListo = true` y enciende el badge dorado **`×2`**.
   - **Sobrecarga:** romper otra caja con cualquier otro ítem lleno entrega `+2 🪙` y un turbo breve (`0.65 s`).
2. **Apuntar (Lock-On 3D):** llevando `HONDA_DAVID`, `Items` escanea rivales delante (`diffT < 0.14`, o `0.18` en *Autopista de los Cielos*), dibuja `reticleGroup` 3D (celeste a media distancia, dorado acelerado en rango óptimo `< 0.068`), emite `Audio.sfxLockOn(esCerca)` y muestra `#hud-lock-badge`.
3. **Disparar:** `dispararHondaDavid()` lanza 1 o 2 proyectiles con **cola de cometa 3D**, guiado suave (*soft-homing*), `sfxDisparoHonda(esDoble)`, onda de fogonazo 3D y micro-retroceso de cámara.
4. **Acertar:** quiebra escudos con `sfxEscudoRoto()`, o aplica impacto directo con onda 3D, **hitmarker central** (`#hud-hitmarker`), nombre del rival, **racha de puntería** (ventana `15 s`) y **Adrenalina de Acierto** (`+0.55 s` micro-turbo).

### 4.2 Catálogo de los 9 Poderes

| ID | Nombre | Tipo | Efecto clave |
|:---|:-------|:-----|:-------------|
| `TURBO` | ⚡ Ráfaga Veloz | Velocidad | Impulso rápido clásico |
| `ALAS_AGUILA` | 🦅 Alas de Águila | Velocidad | Supervelocidad + planeo inmune al pasto |
| `CARRO_FUEGO` | 🔥 Carro de Fuego | Velocidad/Ofensivo | Velocidad ígnea + aparta rivales al contacto |
| `PILOTO_AUTO` | 🧭 Guía Automática | Remontada | Piloto automático por el centro de la spline + invulnerabilidad |
| `HONDA_DAVID` | 🎯 Honda de David | Disparo frontal | Proyectil cometa con lock-on, soft-homing y soporte `×2` |
| `TRUMPET_ONDA` | 📯 Shofar | Área / Contragolpe | Onda expansiva que frena rivales y **desintegra proyectiles/trampas cercanas** |
| `ESCUDO` | 🛡️ Escudo de Fe | Defensa | Absorbe 1 impacto (`8.5 s`, parpadea últimos `2 s`) |
| `ZARZA_ARDIENTE` | 🌿 Zarzal de Espinos | Trampa trasera | Trampa espinosa dejada atrás + mini-impulso |
| `COLUMNA_NUBE` | ☁️ Nube de Tormenta | Trampa trasera | Nube de tormenta atrás + impulso breve |

---

## 5. Rebufo (Slipstream) y Experiencia de Rebase (`js/game.js`)

- **Rebufo:** seguir detrás de un rival (`diffT 0.002..0.022`, `diffLat < 3.5 m`) durante `1.05 s` muestra **`💨 REBUFO XX%`** en el velocímetro, enciende líneas de viento y detona un turbo de adelantamiento.
- **Alerta Rueda a Rueda:** al ir emparejado con un rival (`±11.5 m` longitudinal, `≤ 10.5 m` lateral), se encienden `#hud-lado-izq` (`◀ RIVAL`) o `#hud-lado-der` (`RIVAL ▶`), pasando a rojo-naranja al rozarse (`≤ 4.6 m`).
- **Al completar el rebase** (cooldown `0.85 s`, ventana de racha `5.5 s`): identifica al rival superado, distingue **Liderato**, **Doble/Triple Rebase**, **Rebase Rasante** (`< 5.5 m`) o rebase normal, emite `sfxRebase()` Doppler + onda 3D de aire + leve vaivén en el rival adelantado.

---

## 6. Dificultad Dinámica Adaptativa (DDA) (`js/entities/ai-rival.js`)

- **Adaptativa (predeterminada):** regula suavemente la velocidad de los líderes, abre carril y modera ataques si el jugador se retrasa; activa presión con rebufo si el jugador escapa solo en 1.º.
- **Desafiante:** ritmo alto sin concesiones.
- **Relajada:** rivales más suaves y sin hostilidad, ideal para disfrutar los circuitos con calma.

---

## 7. Guías Rápidas de Extensión

### Cómo añadir una nueva pista (7.ª pista)
1. **`js/config.js`:** añadir objeto en `PISTAS_CATALOGO` con `id`, `nombre`, `subtitulo`, `semilla`, `radioX`, `radioZ`, `ondulacionY`, `vueltas`, `tema`, `fogColor`. *(El Modo Gran Premio lee `PISTAS_CATALOGO` dinámicamente, así que la incluirá automáticamente).*
2. **`js/storage.js`:** añadir `<id>: 0` en `victoriasPistas` dentro de `crearPerfilPorDefecto()`, `validarPerfil()` y `registrarEstadisticaCarrera()`, más insignia opcional en 1.er lugar.
3. **`js/world/skybox.js`:** manejar el nuevo `tema` en `setTemaPista()` (y añadir props de horizonte con `userData = { shared: true }` si aplica, limpiándolos en `limpiar()`).
4. **`js/world/track.js`:** añadir textura de calzada en `crearTexturaCalzadaPorTema()`, bioma en `obtenerBiomaEnT()`, ancho de arcén en `obtenerAnchoArcenEnT()`, curva en `inicializar()`, y decoración en `construirChunk()`.
5. **`index.html`:** añadir `<option value="<id>">` en `#select-pista`, actualizar `0/N` en `#badge-trofeos-menu` y subir `?v=`.
6. **`js/ui/hud.js`:** añadir tarjeta en `renderizarTarjetasPistasMenu()`, añadir `<id>` en `pistasIds` (`copasGanadas + '/N'`), y sumar copa + insignia en `renderizarTrofeos()`.

### Cómo añadir un nuevo corredor
1. **`js/config.js`:** añadir entrada en `PERSONAJES` con `id`, `nombre`, `titulo`, `precio`, `color`, `emissive`, `estiloVehiculo`, `rasgoAvatar`, `stats`, `donEspiritual` y `historia`/`cita`.
2. **`js/storage.js`:** `esPersonajeValido()` lee dinámicamente `CK.CONFIG.PERSONAJES`, por lo que queda soportado de inmediato.
3. **`js/entities/player.js`:** si introduce un nuevo `efecto` de `donEspiritual`, implementar su modificador en `actualizarFisicaKart()` o en `items.js`.
