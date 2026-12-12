# BLESS KART — La Nueva Jerusalén

[![100% Offline](https://img.shields.io/badge/Offline-100%25%20file%3A%2F%2F-38bdf8)](#cómo-jugar)
[![Zero Dependencies](https://img.shields.io/badge/Build-Sin%20Node%20ni%20Bundler-10b981)](#estructura-del-proyecto)
[![Three.js r128](https://img.shields.io/badge/3D-Three.js%20r128%20(MIT)-facc15)](THIRD_PARTY_NOTICES.md)
[![Gamepad & Touch](https://img.shields.io/badge/Controles-Teclado%20%C2%B7%20T%C3%A1ctil%20%C2%B7%20Gamepad-f472b6)](#controles)
[![License: Source-Available](https://img.shields.io/badge/Licencia-Source--Available%20(%E2%89%A4%20%2410k%2Fa%C3%B1o%20gratis)-a855f7)](LICENSE)

Juego de carreras arcade **3D** de temática celestial y cristiana ambientado en **La Nueva Jerusalén**, de la marca **Bless**.  
Diseñado para disfrutarse tanto en **partidas rápidas de 2 minutos** (mientras esperas en una fila, con revancha instantánea) como en **sesiones largas de campeonato, historia y récords**.

**Creado por Efraín G.B.** — 100% frontend, sin servidor, sin dependencias externas en ejecución y listo tanto para **doble clic local (`file://`)** como para **GitHub Pages**.

---

## 💍 Dedicatoria Especial de 1.er Aniversario

> *«El que halla esposa halla algo bueno y alcanza el favor del Señor.»* — Proverbios 18:22 (NBLA)  
> *«Las muchas aguas no podrán extinguir el amor, ni los ríos lo apagarán.»* — Cantares 8:7 (NBLA)

Este videojuego es un regalo de amor creado por **Efraín G.B.** para su amada esposa **Susi**, celebrando su **1.er aniversario de matrimonio (21 de noviembre de 2026)**.

- En la **edición de regalo (`?para=susi`)**, se abre el sobre conmemorativo de aniversario; en el enlace público estándar los jugadores entran directo al menú familiar (manteniendo el botón **💝 Dedicatoria** siempre accesible).
- Incluye **cuatro circuitos 3D diseñados directamente a partir de pinturas, dibujos y detalles reales hechos a mano por Susi**: *2. Peñascos de Agua Viva (Lienzo de Susi)*, *6. Islas del Planeta Azul (Pista de Susi)*, *7. Cristales del Alba (Trillion Moments)* (sus 6 dibujos a lápiz del cuento) y *8. Finca del Amor · Mi Especial Tesoro (Bonus)* (su casa soñada en el campo + tarjeta de 1.er aniversario con sandías, casita de paja, molino giratorio y *«First year, amadísimo · Mi especial tesoro · Te amo · SER»*).
- Desde **Pausa → 📸 Modo Foto 360°**, se pueden guardar **postales PNG** con dedicatoria opcional (*«Para Susi · 1.er Aniversario 💍»*).

---

## 🚀 Cómo Jugar

### Opción 1: Local sin instalación ni servidor (`file://`)
1. Descarga o clona este repositorio.
2. Haz **doble clic en [`index.html`](index.html)** para abrirlo en cualquier navegador moderno (Chrome, Edge, Firefox, Brave o Safari).
3. ¡Listo! No requiere Node.js, compilación ni conexión a internet (`lib/three.min.js` está incluido localmente y el audio se sintetiza en tiempo real).

### Opción 2: Jugar en línea o publicar gratis con GitHub Pages
Este repositorio ya incluye `.nojekyll` y el flujo automático [`.github/workflows/pages.yml`](.github/workflows/pages.yml):
1. Sube el proyecto a GitHub en la rama `main` (o haz **Fork** de `efraingb/bless-kart`).
2. Ve a **Settings → Pages → Build and deployment → Source** y elige **GitHub Actions**.
3. En menos de 1 minuto el juego quedará jugable e instalable como **PWA offline** desde `https://<tu-usuario>.github.io/<tu-repo>/`.

---

## 🔁 Cómo Replicar o Adaptar este Proyecto (Sin Servidor)

¿Quieres crear tu propia versión para tu **familia, iglesia, ministerio o escuela**? No necesitas instalar Node.js, compiladores ni saber programación avanzada:

1. **Haz un Fork (o copia los archivos)** en tu cuenta de GitHub como repositorio **Public** (manteniendo `.nojekyll` y `.github/workflows/pages.yml`).
2. **Activa GitHub Pages** en **Settings → Pages → Source: GitHub Actions** para tener tu propia URL pública (`https://<tu-usuario>.github.io/<tu-repo>/`) compatible con PC, Android e iOS.
3. **Personaliza fácilmente lo que necesites** (opcional):
   - **Pistas, nombres, corredores, trivias y devocionales:** edita [`js/config.js`](js/config.js).
   - **Capítulos e historia:** edita [`js/story.js`](js/story.js) y [`js/copa-navidad.js`](js/copa-navidad.js).
   - **Nombre e íconos de app instalable:** edita [`manifest.webmanifest`](manifest.webmanifest) y los archivos en `assets/`.
   - **Caché al actualizar archivos:** cada vez que cambies estilos o scripts, sube el número `?v=` en [`index.html`](index.html) y `CACHE_NAME` en [`sw.js`](sw.js).
4. **Respeta las reglas de la licencia (`LICENSE 4(d)`):** conserva `LICENSE` y `THIRD_PARTY_NOTICES.md`, e **indica tus cambios**, retirando o reemplazando las cartas/dedicatorias personales a Susi y evitando usar la marca *"Bless Kart"* como si fuera oficial.

---

## 🗺️ Los 9 Circuitos Celestiales

| # | Circuito | Vueltas base | Reliquia oculta | Destacado visual y de carrera |
|:-:|:---------|:------------:|:---------------:|:------------------------------|
| 1 | 🏛️ **Calles de Oro** | 3 | 💎 Perla de las Doce Puertas | Avenidas doradas, palacios de jaspe, puertas de perla y cañones de meta |
| 2 | 🎨 **Peñascos de Agua Viva *(Lienzo de Susi)*** | 4 | 🎨 Pincel Dorado de Susi | Riscos tierra y oro, hierba esmeralda y gran cascada azul cerúleo |
| 3 | 🌊 **Río de Agua de Vida *(Panorámica)*** | 4 | 🌿 Hoja del Árbol de la Vida | Avenida muy ancha (34 m) de enfoque contemplativo junto al río cristalino, vista abierta al valle, flechas guía en pista y señales 3D de curva |
| 4 | ⛰️ **Cumbres del Monte Sión** | 5 | 🔥 Antorcha de Sión | Puentes suspendidos entre nubes rosadas, antorchas doradas y vuelo panorámico |
| 5 | ✈️ **Autopista de los Cielos** | 4 | ⭐ Estrella del Alba | 3 rampas largas de vuelo jet, 12 anillos aéreos y lluvia de poderes de disparo |
| 6 | 🪐 **Islas del Planeta Azul *(Pista de Susi)*** | 4 | 🪐 Anillo del Planeta Azul | Viaducto rojo y blanco sobre mar de nubes azules, señales viales Chevron en curvas, islas con palmeras, túnel de roca, puente elevado y planeta azul anillado |
| 7 | 💠 **Cristales del Alba *(Trillion Moments · Susi)*** | 4 | 💠 Cristal del Alba | Los 6 dibujos reales de Susi: Puerta Dimensional, la Cruz del valle y picos gemelos, Casa-Árbol con puerta redonda, Ciudadela del Risco, Galeón Volador, Lunas Gemelas y poste `BURIS LAO / NOREWES / BISMEN` |
| 8 | 🍉 **Finca del Amor · Mi Especial Tesoro *(Bonus)*** | 4 | 🍉 Sandía Dorada del Tesoro | Casa soñada de campo con porche, casita de paja elevada de las sandías con escalera y los dos personajes comiendo sandía, molino giratorio de 4 aspas azules + casita roja, huertas gigantes de sandías y girasoles, granero rojo con silo y huerto frutal, y arco *«First year, amadísimo · Te amo · SER»* |
| 9 | 🎄🌟 **Sendero de la Estrella *(Familiar · Móvil)*** | 3 | 🌟 Estrella Dorada de Belén | Puente cálido de madera del Edén, nubes festivas con regalos, espiral 360° alrededor del Gran Árbol navideño y base de la **Copa Navidad en Familia** |

> **Tip:** En el menú principal, elige cualquier pista en el carrusel y toca **👁️ Vista 3D** para recorrer el circuito en pantalla completa antes de correr.

---

## ✨ Características Principales

### Modos de Juego y Progresión
- **📖 Modo Historia — Temporadas 1, 2 y 3 (13 Capítulos):** campaña progresiva cubriendo los circuitos principales (Cap. 1–5 en *La Nueva Jerusalén*, Cap. 6–9 en *Autopista de los Cielos* y *Colección Especial · Trillion Moments*, y **Cap. 10–13 en Temporada 3: Grandes Travesías**, incluyendo recorridos largos y tranquilos sin combate explosivo para disfrutar *Finca del Amor* y *Cristales del Alba*), con prólogos cristocéntricos, epílogos, Crónicas, **nombre de corredor personalizable** y separación automática entre **Edición Pública Familiar** y **Edición Regalo (`?para=susi`)**.
- **🎄 Copa Navidad en Familia (Relevos & Árbol 3D):** modo cooperativo familiar por relevos sobre *9. Sendero de la Estrella* donde cada participante corre su turno y hace crecer el Árbol de Navidad.
- **👑 Modo Gran Premio (8 Pistas seguidas):** campeonato en *Carrera Libre* que recorre los 8 circuitos principales en orden acumulando puntos (`15-12-10-8-6-4-2-1`) contra la misma parrilla de 7 rivales, con tabla Top 4 entre carreras, bonos de podio general (`+120 / +70 / +40 🪙`) e insignia exclusiva **`👑 Campeón del Gran Premio`**.
- **💎 9 Reliquias 3D Esculpidas & 16 Atajos Secretos:** cada pista esconde una reliquia 3D con silueta única (visible en el minimapa como diamante `◆`) y **2 atajos de riesgo/recompensa** en los 8 circuitos principales señalizados con balizas esmeralda (`+5 🪙` + súper-turbo `2.6s`).
- **💍 Reto Mensual del Día 21:** evento especial que aparece exclusivamente los **días 21 de cada mes** (en honor al 21 de noviembre); terminar en el Top 3 ese día otorga **`+350 🪙`** y la insignia **`💍 Fieles Cada Día 21`**.
- **🏁 Carrera Libre y Desafíos:** elige *Carrera Clásica*, *Gran Premio*, *Desafío de Monedas* o *Desafío de Poderes*, configura vueltas (`Auto / 3 / 4 / 5`) y pulsa `Enter` en Resultados para revancha instantánea.
- **👻 Fantasma 3D Celestial de tu Mejor Vuelta:** graba automáticamente tu vuelta más rápida en cada circuito y proyecta un holograma translúcido sin colisiones (visible también en el minimapa, tarjetas de circuitos y Vitrina de Trofeos), activable o desactivable desde Opciones.
- **👑 20 Corredores con Habilidades en Pista + 👁️ Showroom 3D + ✨ Taller Cosmético:** 19 corredores inspirados en la Escritura (hasta **👑 Rey Melquisedec · `7,500 🪙`**) + el invitado **`🧭 Capitán del Alba (Trillion Moments)`**, con **Showroom 3D interactivo 360°** (arrastre, zoom, barras de stats y selección/desbloqueo directo) y cosméticos (estelas de derrape, cláxones musicales con tecla `H` y estilos de fuegos artificiales en meta).
- **🏆 Vitrina de Trofeos, Medallas de Tiempo, Trivia Bíblica y Códice:** Copas de Circuito con **Medallas de Tiempo (`🥇 Oro / 🥈 Plata / 🥉 Bronce`)**, insignia **`⏱️ Maestro del Cronómetro`**; **⚡ Pregunta Relámpago Bíblica opcional** (30 preguntas cubriendo los 20 héroes y circuitos, mezcla A/B/C, racha `+35 🪙` e insignia **`📖 Estudiante de las Escrituras`**); **✝️ Mapa del Evangelio en 4 Pasos**, **📖 Glosario Visual Bíblico (10 conceptos)** y **📤 Postal de Récord compartible** (`navigator.share` / PNG `1080×608`).
- **📱 App PWA 100% Offline en PC, Android e iOS:** iconos PNG (`192×192`, `512×512`), portada Open Graph [`assets/og-cover.png`](assets/og-cover.png) (`1200×630`), Service Worker offline (`sw.js`), soporte iOS Safari y **bandas sonoras procedurales por bioma con fraseo A/B + ambiente sutil** (y gancho pre-conectado para futura **Emisora de Radio IA** — ver [`docs/ROADMAP_AND_STUDIO_SPEC.md`](docs/ROADMAP_AND_STUDIO_SPEC.md)).

### Conducción Arcade, Combate y Sensación de Velocidad
- **🚦 Parrilla Cinematográfica y Salida Turbo:** semáforo arcade de 3 luces, barrido de cámara en la parrilla y ventana de **Salida Turbo** al encender la 3.ª luz.
- **🏎️ Derrape de 3 Niveles y Overdrive en Recta Limpia:**
  - Chispas duales en ambas ruedas traseras, barra continua de carga Mini-Turbo (`⚡ Mini`, `✨ Súper`, `🔥 Ultra`) y ángulo visual de derrape (*drift slip angle*).
  - **Overdrive en Recta Limpia** (`+9%` de velocidad punta), cámara *ground-effect* pegada al asfalto, micro-vibración aerodinámica, **rayos cinéticos radiales** y capa continua de viento procedural.
  - **Tiempos Parciales S1/S2 en vivo**, **Rebufo (Slipstream)** con `%` de carga y **Retrovisor instantáneo (`B`/`C` o botón `👁️`)**.
  - **Rebases épicos:** radar lateral **Rueda a Rueda** (`◀ RIVAL` / `RIVAL ▶`), sonido Doppler `sfxRebase()`, **Rebase Rasante**, rachas (`×2`, `×3`), onda de aire 3D y coronación de **Liderato**.
- **✈️ Vuelo Jet con Acrobacias 360°:** despega en rampas con onda 3D, encadena anillos aéreos en combo y realiza un giro 360° en el aire para aterrizar con turbo extra.
- **🎯 Combate con Feedback Instantáneo:** mini-ruleta rápida no bloqueante, **Lock-On 3D + radar sonoro** con Honda de David, badge **`×2` Disparo Doble**, proyectil con cola de cometa 3D, **hitmarker central**, onda de impacto 3D, rachas de puntería y confirmación de **Escudo Roto**.
- **🎉 Cañones Gemelos de Confeti en Meta y 📸 Modo Foto 360°:** al cruzar la meta ambos cañones disparan salvas multicolor 3D; desde Pausa puedes entrar a **Modo Foto 360°** (`F`), orbitar libremente, ajustar zoom y descargar una **postal PNG** 100% offline.

### Audio, Accesibilidad y Seguridad
- **🎵 Audio Procedural con Mezclador Independiente (Web Audio API):** música adaptativa (*Paz en Sión* y *Carrera de Fe* acelerada en última vuelta), motor armónico cuádruple + turbina + viento, obturador fotográfico, compresor maestro y **deslizadores independientes de Música y Efectos** en Menú y Pausa.
- **⚖️ Dificultad Adaptativa (DDA) y Controles Universales:** *Adaptativa / Desafiante / Relajada*, sensibilidad *Suave / Media / Rápida*, *Smart Steering* 3D, soporte nativo para **Gamepad API** (con vibración `dual-rumble`), controles táctiles completos con vibración háptica y soporte para `prefers-reduced-motion`.
- **🔒 Privacidad Local Total:** CSP estricta (`connect-src 'self'; worker-src 'self'; manifest-src 'self'`), cero servidores externos, cero cookies/telemetría y respaldo exportable/importable firmado con **HMAC-SHA256**.

---

## 🎮 Controles

| Acción | Teclado | Táctil (Móvil / Tablet) | Gamepad (Xbox / PS / Switch) |
|:-------|:--------|:------------------------|:-----------------------------|
| **Acelerar** | `W` / `↑` *(o Auto-Acelerar)* | Botón `GAS` *(se oculta si Auto-Acelerar = SÍ)* | `RT` / `A` *(o Auto-Acelerar)* |
| **Frenar / Reversa** | `S` / `↓` | Botón `FRENO` | `LT` |
| **Girar Izquierda / Derecha** | `A` / `D` o `←` / `→` | Zonas laterales o `◀` / `▶` | Stick izquierdo / D-Pad |
| **Derrapar / Salto (Hop)** | `Shift` / `E` | Botón `🌀 DERRAPE` | `RB` / `LB` |
| **Usar Poder / Acrobacia 360°** | `Espacio` / `Enter` | Botón `✨ PODER` o toque central | `X` / `Y` |
| **Mirar hacia atrás** | `B` / `C` *(mantener)* | Botón `👁️` *(mantener)* | `B` |
| **Claxon Musical** | `H` | — | — |
| **Reubicar en pista** | `R` | — | — |
| **Pausar / Silenciar** | `Esc` / `P` · `M` *(mute)* | Botones superiores `⏸` / `🔊` | `Start` / `Options` |
| **Modo Foto 360° *(en Pausa)*** | `F` *(abrir/salir)* · Flechas/Arrastrar · `H` *(ocultar barra)* · `Espacio` *(Postal PNG)* | Botón `📸 Modo Foto 360°` + arrastre táctil | — |
| **Revancha rápida *(Resultados)*** | `Enter` | Botón principal | — |

---

## 📁 Estructura del Proyecto

```text
celestial-kart/
├── index.html                 # Punto de entrada, pantallas, HUD, Modo Foto, Showroom y CSP estricta
├── style.css                  # Estilos celestiales, responsive mobile-first, HUD, Showroom y Taller
├── css/
│   └── copa-navidad.css       # Estilos de la Copa Navidad en Familia (relevos y Árbol 3D)
├── manifest.webmanifest       # Manifiesto PWA instalable (Android / iOS / Desktop)
├── sw.js                      # Service Worker offline (28 activos precacheados)
├── .nojekyll                  # Evita procesamiento Jekyll en GitHub Pages
├── .github/workflows/
│   └── pages.yml              # Despliegue automático gratuito a GitHub Pages en cada push a main
├── assets/
│   ├── logo.svg               # Logotipo vectorial Bless Kart
│   ├── favicon.svg            # Icono vectorial del navegador
│   ├── icon-192.png           # Icono PWA 192×192
│   ├── icon-512.png           # Icono PWA 512×512
│   └── og-cover.png           # Portada Open Graph / redes 1200×630
├── lib/
│   └── three.min.js           # Three.js r128 (MIT, empaquetado localmente)
├── js/
│   ├── config.js              # Catálogo: 9 pistas, 20 corredores, 30 trivias, glosario, atajos y cosméticos
│   ├── storage.js             # Persistencia, validación, fantasmas 3D, trivia, cosméticos y respaldo HMAC
│   ├── audio.js               # Sintetizador Web Audio API (bandas por bioma A/B, ambiente, cláxones y Radio IA)
│   ├── story.js               # Campaña de 13 capítulos (Temporadas 1, 2 y 3) y Crónicas
│   ├── copa-navidad.js        # Copa Navidad en Familia (relevos cooperativos y Árbol 3D)
│   ├── game.js                # Bucle principal, Gran Premio, Showroom 3D, Modo Foto 360°, Postal PNG y Fantasma
│   ├── entities/
│   │   ├── player.js          # Física arcade, sombra contacto, protecciones, derrapes y vuelo jet
│   │   ├── ai-rival.js        # IA de rivales, parrilla fija para GP y equilibrio DDA
│   │   └── items.js           # Cajas, proyectiles, lock-on, 9 reliquias 3D esculpidas, ondas y trampas
│   ├── ui/
│   │   └── hud.js             # Menú, Galería + Taller Cosmético, Trivia, Glosario, Trofeos y HUD cacheado
│   └── world/
│       ├── skybox.js          # Cielo shader evolutivo, mar de cristal y Planeta Azul de Susi
│       ├── track.js           # Spline 3D, streaming, arcos de meta temáticos, rampa de vuelo y señales de curva
│       └── biomes/
│           ├── track-planeta.js  # Bioma 6: Islas del Planeta Azul (Pista de Susi)
│           ├── track-alba.js     # Bioma 7: Cristales del Alba (Trillion Moments · 6 dibujos de Susi)
│           ├── track-finca.js    # Bioma 8 Bonus: Finca del Amor · Mi Especial Tesoro
│           └── track-estrella.js # Bioma 9 Familiar: Sendero de la Estrella & Árbol Navideño
├── LICENSE                    # Licencia Source-Available (gratis hasta 10,000 USD/año; réplicas públicas deben retirar dedicatoria personal)
├── THIRD_PARTY_NOTICES.md     # Avisos de Three.js (MIT) y citas bíblicas (NBLA)
├── CONTRIBUTING.md            # Guía para contribuidores
├── SECURITY.md                # Política de seguridad y privacidad
└── docs/
    ├── ARCHITECTURE.md           # Arquitectura, grafo de módulos (incl. biomes/), estados y memoria
    ├── GAMEPLAY_SYSTEMS.md       # Física, Gran Premio, Fantasma 3D, combate, rebases y extensiones
    ├── AUDIO_AND_RENDERING.md    # Sintetizador Web Audio API, mezclador, shaders y postales PNG
    ├── AI_MAINTENANCE_GUIDE.md   # Invariantes, trampas conocidas y checklist para humanos e IA
    └── ROADMAP_AND_STUDIO_SPEC.md# Masterplan multidisciplinario y arquitectura Radio IA
```

---

## 📚 Documentación Técnica Completa

Pensada tanto para desarrolladores humanos como para asistentes de IA que den mantenimiento al proyecto:

- 🧭 **[Masterplan de Estudio y Hoja de Ruta (`docs/ROADMAP_AND_STUDIO_SPEC.md`)](docs/ROADMAP_AND_STUDIO_SPEC.md)** — Carta editorial/teológica, arquitectura de IP, los 13 puntos completados y diseño completo de la Fase 3 (Emisora de Radio IA).

- 🏛️ **[Arquitectura del Sistema (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md)** — Orden de carga `window.CK`, máquina de estados (incluyendo `FOTO`), mapa de módulos, object pooling, claves de `localStorage` y seguridad.
- 🏎️ **[Sistemas de Jugabilidad y Extensión (`docs/GAMEPLAY_SYSTEMS.md`)](docs/GAMEPLAY_SYSTEMS.md)** — Física, Overdrive, derrape, vuelo 360°, combate/Lock-On, Gran Premio, Fantasma 3D, Gamepad API, rebases, DDA y guía paso a paso para agregar pistas o corredores.
- 🎵 **[Audio Procedural y Renderizado 3D (`docs/AUDIO_AND_RENDERING.md`)](docs/AUDIO_AND_RENDERING.md)** — Grafo Web Audio API con mezclador independiente, catálogo completo de SFX, shaders GLSL evolutivos, señales Chevron, cañones de meta y exportación PNG del Modo Foto.
- 🤖 **[Guía de Mantenimiento para Humanos e IA (`docs/AI_MAINTENANCE_GUIDE.md`)](docs/AI_MAINTENANCE_GUIDE.md)** — Invariantes críticos, lecciones aprendidas, trampas conocidas y scripts de verificación estática.

---

## 📜 Licencia y Avisos de Terceros

- **Código propio (`LICENSE`):** Modelo **Source-Available con Umbral Comercial** ([ver `LICENSE`](LICENSE)).
  - **Gratis** para jugar, estudiar, hacer *fork*, replicar, adaptar y publicar para uso personal, familiar, educativo, eclesiástico/ministerial, sin fines de lucro o comercial pequeño hasta **USD $10,000 anuales en ingresos brutos**.
  - **Réplicas públicas:** conservar `LICENSE` y `THIRD_PARTY_NOTICES.md`, indicar modificaciones visibles, retirar o sustituir las cartas/dedicatorias personales a Susi y no presentar derivados externos con la marca *"Bless Kart"* sin permiso escrito.
  - **Licencia comercial requerida** si los ingresos brutos anuales relacionados superan **USD $10,000**.
- **Terceros (`THIRD_PARTY_NOTICES.md`):** Incluye `lib/three.min.js` (Three.js r128 bajo **Licencia MIT**) y citas bíblicas de la **Nueva Biblia de las Américas (NBLA)**. Consulta [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) para los avisos íntegros.
