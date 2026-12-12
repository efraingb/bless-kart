# Audio Procedural y Motor de Renderizado 3D — Bless Kart

Documentación técnica de los subsistemas audiovisuales 100% procedurales (`js/audio.js`, `js/world/skybox.js`, `js/world/track.js`, exportación de postales en `js/game.js`).

---

## 1. Sintetizador Web Audio API (`js/audio.js`)

Todo el audio del juego se genera matemáticamente en tiempo real sin ningún archivo `.mp3`, `.ogg` ni `.wav`.

### 1.1 Grafo de Señal y Mezclador Independiente

```mermaid
flowchart LR
    OSC["Motor (4 Osciladores)"] --> MF["Lowpass Filter"] --> MG["motorGain"] --> SFX
    TURB["Turbina (Sine)"] --> TG["motorTurbineGain"] --> SFX
    WIND["Noise Loop (Viento)"] --> WF["Bandpass 420-1950Hz"] --> WG["motorWindGain"] --> SFX
    FX["SFX (Notas + Ruido)"] --> SFX["sfxGain (volSfx 0-100%)"]
    FX -. "conEco=true" .-> SPAT["Reverb Estéreo (Delay L 180ms / R 260ms + Lowpass 1850Hz)"]
    SPAT --> COMP
    BGM["Secuenciador BGM"] --> MUS["musicGain (volMusica 0-100%)"] --> COMP
    SFX --> COMP["DynamicsCompressorNode"]
    COMP --> MASTER["masterGain (Mute global)"] --> OUT["ctx.destination"]
```

- **Mezclador independiente (`setVolumenMusica(pct)`, `setVolumenSfx(pct)`):** los deslizadores en *⚙️ Opciones* y en *⏸️ Pausa* ajustan independientemente `musicGain` y `sfxGain` (persistidos como `volMusica` y `volSfx` en `CK.Storage`), sincronizados en tiempo real entre ambas pantallas.
- **Identidad musical por bioma y gancho de Emisora de Radio IA:** `iniciarMusica(tema, pistaTema)` adapta el secuenciador procedural en 4 estilos (`HEROICA`, `SERENA`, `ALBA`, `FINCA`), y `conectarFuenteRadio(mediaElement)` / `desconectarFuenteRadio()` dejan el bus `musicGain` preparado para enrutar canciones externas `.mp3`/`.opus` en la Fase 3 (ver [`ROADMAP_AND_STUDIO_SPEC.md`](ROADMAP_AND_STUDIO_SPEC.md)).
- **Compatibilidad iOS Safari / Android:** desbloqueo con buffer silencioso de 1 muestra en el primer toque (`touchend`/`pointerdown`) y reanudación automática cuando `ctx.state !== 'running'` (incluyendo el estado `'interrupted'` de iOS).

### 1.2 Capas del Motor Anti-Fatiga (`actualizarMotor(velNorm, turboActivo, vientoExtra)`)
1. **Fundamental (`sawtooth`):** rugido cálido con filtro lowpass suave (`Q: 0.72`) y **Cruise Ducking dinámico** (`factorCrucero` ~44% más sereno al mantener velocidad constante para evitar fatiga auditiva en carreras largas).
2. **Sub-grave (`triangle`, 0.5×):** cuerpo cálido del chasis.
3. **Armónico (`triangle`, 2.0×, +5 cents):** batimiento orgánico.
4. **Turbina (`sine`):** tono cálido (`460–860 Hz`), activa solo en Boost/Overdrive.
5. **Viento aerodinámico (`noiseBuffer` en loop + `bandpass`):** brisa suave que despierta en alta velocidad, Overdrive y Rebufo.

### 1.3 Catálogo de Efectos de Sonido (SFX)

| Método | Uso |
|:-------|:----|
| `sfxClickUI()` | Interacciones en menús, filtros y controles |
| `sfxCuenta(esYa)` | Semáforo y cuenta regresiva `3-2-1-¡YA!` |
| `sfxSalidaTurbo()` | Arranque turbo en la línea de salida |
| `sfxMoneda()` / `sfxBendicion()` / `sfxDevocional()` | Monedas, desbloqueos, Campeón de Gran Premio y devocional diario |
| `sfxCajaItem()` | Recoger caja de poder |
| `sfxTurbo()` / `sfxAlasAguila()` / `sfxCarroFuego()` / `sfxEscudo()` / `sfxPilotoAuto()` / `sfxColumnaNube()` | Activación de poderes |
| `sfxShofar()` | Onda expansiva del Shofar (serie armónica Bb3) |
| `sfxDisparoHonda(esDoble)` | Disparo veloz de Honda de David (con doble armónico si `×2`) |
| `sfxLockOn(esCerca)` | Doble micro-bip de radar al fijar rival |
| `sfxImpactoAcierto(racha)` | Golpe seco + campanilla ascendente por racha |
| `sfxEscudoRoto()` | Destello cristalino al quebrar un escudo rival |
| `sfxRebase(esLiderato, racha, fueRasante)` | Ráfaga Doppler lateral + acorde por racha/liderato |
| `sfxCargaMiniTurbo(tier)` / `sfxMiniTurbo(tier)` | Carga y descarga de derrape (niveles 1–3) |
| `sfxSaltoRampa()` / `sfxAnilloAereo(combo)` | Despegue, acrobacia 360° y combo de anillos en vuelo Jet |
| `sfxFotoCamara()` | Obturador mecánico nítido + destello cristalino al guardar Postal PNG |
| `sfxChoque()` / `sfxDerrape()` / `sfxContraVia()` | Colisión física, agarre y alerta de sentido contrario |
| `sfxVuelta()` / `sfxUltimaVuelta()` / `sfxVictoria()` / `sfxFanfarriaTriunfal()` / `sfxFuegoArtificial()` | Progreso de vuelta y celebración final con cañones de meta |

---

## 2. Motor de Renderizado 3D (Three.js r128)

### 2.1 Shaders Evolutivos (`js/world/skybox.js`)
- **Esfera de cielo (`skyMat`):** `ShaderMaterial` con `uTime`, `uDayProgress (0→1)` y `uTema`:
  - `uTema = 0`: *Calles de Oro* (dorado, azul celestial y auroras).
  - `uTema = 1`: *Río de Agua de Vida* (turquesa acuarela y esmeralda).
  - `uTema = 2`: *Cumbres del Monte Sión* (rosa óleo, lavanda y púrpura).
  - `uTema = 3`: *Lienzo de Susi* y *Planeta Azul* (cielo celeste acuarela luminoso).
  - `uTema = 4`: *Autopista de los Cielos* (azul eléctrico de gran altura con nubes doradas).
  - `uTema = 5`: *Cristales del Alba (Trillion Moments)* (oro rosado, lavanda e índigo estelar + Lunas Gemelas con cráteres).
  - `uTema = 6`: *Finca del Amor · Mi Especial Tesoro* (cielo soleado celeste pastel, nubes crema y horizonte de colinas verdes).
- **Planeta Azul de Susi (`planetaAzulGroup` + `nubesHorizonteSusiGroup`):**
  - Visible exclusivamente cuando `temaActual === 'PLANETA_SUSI'` (momento en que `ciudadGroup` se oculta para mantener limpio el horizonte).
  - Textura procedural pintada a mano (`crearTexturaPlanetaAzul`) y materiales con **`fog: false`** para que jamás se lave con la niebla.

### 2.2 Streaming por Chunks, Texturas Canvas 2D y Props Especiales (`js/world/track.js`)
- Cada circuito se genera desde 36 puntos de control suavizados en una `CatmullRomCurve3` cerrada y se subdivide en `totalChunks` (`longitudTotal / LARGO_CHUNK`).
- Solo se mantienen en escena los chunks cercanos al `progresoT` del jugador (`actualizarStreaming`), liberando las mallas no compartidas con `disposeObject()`.
- Todas las texturas de calzada, jardín, cascada, riscos, mar de nubes y **señales viales Chevron (`chevronTex`)** se pintan una sola vez en `<canvas>` y se marcan `userData = { shared: true }`.
- **Cañones Gemelos de Meta:** montados en el `chunkIndex === 0` (`arcoGroup`) flanqueando el arco de `META` con bocas precalculadas en `Track.canonesMetaPos` para disparar salvas de chispas multicolor y ondas expansivas 3D al cruzar la meta.
- **Señales Chevron de Curva (`PLANETA_SUSI`):** colocadas automáticamente en el borde exterior de curvas cerradas (`|dCh| > 0.13`) apuntando hacia el interior de la curva para máxima legibilidad arcade.

### 2.3 Fantasma Holográfico y Exportación de Postales PNG (`js/game.js`)
- **Fantasma 3D:** malla ligera con `THREE.MeshBasicMaterial` + `transparent: true` + `depthWrite: false` + `blending: THREE.AdditiveBlending` (costo casi nulo en GPU) y aro dorado animado.
- **Postales PNG (`capturarFotoPostal()`):** invoca `renderer.render(scene, camera)` de forma síncrona justo antes de copiar `renderer.domElement` a un `<canvas>` 2D auxiliar (sin requerir `preserveDrawingBuffer: true`, ahorrando memoria y ancho de banda GPU durante la carrera), dibuja opcionalmente el marco tipográfico de aniversario y dispara una descarga `data:image/png` 100% local.

### 2.4 Perfiles de Calidad (`CK.CONFIG.CALIDAD`)
- **`ALTA`:** sombras direccionales `PCFSoftShadowMap`, pixelRatio hasta `2`, mayor densidad de partículas y chunks visibles (`8` adelante / `3` atrás).
- **`BAJA`:** sin sombras costosas, `pixelRatioMax: 1.25`, menor pool de partículas (`28`) y radio de streaming compacto (`5` / `2`) para móviles.
- **`auto`:** detecta heurísticamente pantalla táctil compacta (`min(w, h) < 768`) para elegir `BAJA` o `ALTA` automáticamente.
