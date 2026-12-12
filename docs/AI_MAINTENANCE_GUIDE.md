# Guía de Mantenimiento para Agentes de IA y Desarrolladores — Bless Kart

Este documento concentra **invariantes críticos**, **lecciones aprendidas** y el **protocolo de verificación** para cualquier desarrollador o inteligencia artificial que modifique este repositorio.

---

## 1. Invariantes que NUNCA se Deben Romper

1. **Compatibilidad 100% `file://`:**
   - No introducir `import`/`export` (ES Modules), `fetch()` de archivos locales ni Web Workers externos.
   - Mantener cada script encapsulado en `(function () { 'use strict'; ... window.CK.Modulo = ...; })();`.
2. **CSP estricta en `index.html`:**
   - No añadir `<script>` inline ni atributos `onclick="..."`, `onchange="..."`, `style` con `url(http...)`.
   - Enlazar eventos exclusivamente desde JS (`addEventListener`).
   - Escapar toda cadena interpolada en `innerHTML` con `escaparHTML()` / `escaparHTMLStory()`.
3. **Bandera `userData = { shared: true }` en Three.js:**
   - Toda geometría, material o textura almacenada en `compartidos` (`track.js`, `items.js`), `recursosCompartidos` (`skybox.js`) o `kartShared` (`player.js`) **debe** tener `userData = { shared: true }`. Si falta, `disposeObject()` la destruirá al salir de la primera carrera y la segunda carrera fallará o se verá negra.
4. **Caché de recursos en `index.html`:**
   - Siempre que modifiques `style.css` o cualquier `js/**/*.js`, incrementa su parámetro `?v=` en `index.html` para evitar problemas de caché en navegadores locales y GitHub Pages.
5. **Aislamiento del Fantasma 3D y del Modo Foto:**
   - `fantasmaMesh` **nunca** debe añadirse a `this.todosCompetidores` (para no alterar posiciones, Lock-On, rebases ni colisiones) y siempre debe liberarse en `limpiarFantasma()`.
   - `estado === 'FOTO'` **solo** puede entrarse desde `PAUSA` y debe restaurar exactamente posición, foco y FOV de la cámara al volver a `PAUSA`.
6. **Privacidad y limpieza de repositorio público:**
   - No incluir rutas locales absolutas (`C:\...`, `file:///...`), correos personales, tokens ni archivos internos del entorno (`.gitignore` excluye `AGENTS.md` y `*backup*.json`).
7. **Tono del proyecto:**
   - Conservar un tono cálido, respetuoso, familiar y edificante en toda la interfaz, nombres de poderes, cartas y textos.

---

## 2. Trampas Conocidas y Convenciones del Código (Conocimiento Institucional)

| Área | Trampa / Detalle sutil | Regla correcta |
|:-----|:-----------------------|:---------------|
| **Bloques `s === 4` en `track.js`** | `construirChunk()` ejecuta decoración lateral en `if (s === 2 \|\| s === 6)`. Colocar monumentos `if (s === 4)` *dentro* de ese `if` los convierte en código muerto. | Todo monumento central de chunk (`s === 4`: puente elevado, montañas, 6 dibujos del Alba, 6 rincones de la Finca) debe vivir en el bloque `if (s === 4)` **fuera** de `if (s === 2 \|\| s === 6)`. |
| **Orientación lateral en `track.js`** | `_tmpVecC` apunta hacia la **derecha** de la pista (`-tan.z, 0, tan.x`). Un prop con frente en local **`+Z`** ubicado a la **izquierda** (`-_tmpVecC`) necesita `rotation.y = yawHito - Math.PI / 2` para mirar hacia la pista; a la **derecha** (`+_tmpVecC`), `yawHito + Math.PI / 2`. | Verifica siempre con el producto de matriz `rotateY` que la fachada/puerta/aspas queden orientadas hacia la calzada y el fondo hacia afuera. |
| **Variables scratch en `track.js`** | El bucle de segmentos en `crearChunk()` usa la variable `t` (no `tSeg`) y los vectores scratch declarados al inicio son `_tmpVecA`, `_tmpVecB`, `_tmpVecC`, `_tmpVecD`. | Verifica siempre las declaraciones superiores del módulo antes de usar vectores temporales nuevos. |
| **Cascadas / planos 3D en `track.js`** | `waterfallMatSusi` no usa `THREE.DoubleSide`. Un `PlaneGeometry` sería invisible desde uno de los dos sentidos de marcha. | Usar `BoxGeometry` delgado (ej. `2.8 × 26 × 0.9`) o activar `side: THREE.DoubleSide`. |
| **Animación de islas flotantes (`track.js`)** | El tipo de animable `'cristal'` rota `mesh.rotation.y += delta * 1.4`. Usarlo en islas con cascada las hace girar como trompos. | Usar `tipo: 'isla'` (oscilación suave en Y sin rotación). |
| **Orden de variables en `player.js`** | En `actualizarFisicaKart()`, `input.acelerar` viene del parámetro `input` (no `acelerando`), mientras que `dirGiro` se declara más abajo (después de calcular `velMax`). | Si agregas lógica antes de `velMax`, calcula el giro desde `input.izq / input.der / input.giroContinuo` en vez de referenciar `dirGiro` antes de su inicialización. |
| **Métodos de pausa en `game.js`** | No existe `alternarPausa()`; los métodos son `pausarPartida()` y `reanudarPartida()`. Además `KeyP` ya pausa/reanuda, por lo que **Modo Foto** usa **`KeyF`**. | Comprueba `estado === 'CARRERA'` / `'PAUSA'` / `'FOTO'` explícitamente antes de alternar. |
| **Parrilla de Gran Premio (`game.js` / `ai-rival.js`)** | Sin rivales fijos, cada carrera sortea 6 rivales distintos y fragmenta la tabla de puntos. | Pasa `granPremio.rivalesIds` como 6.º parámetro a `AIRivals.inicializar()` y guarda `carreraPuntuada` para impedir puntuación doble al reiniciar desde Pausa. |
| **Overlays `position: fixed` en `style.css`** | Un hijo con `position: fixed` (como `.celeb-confeti`) dentro de un padre con `transform: translateX(-50%)` queda recortado al ancho del padre. | Mantener `transform: none; left: 0; width: 100vw;` en `#hud.modo-celebracion .hud-celebracion`. |
| **Ediciones parciales con herramientas** | En archivos grandes como `track.js` o `hud.js`, patrones cortos pueden repetirse en varias funciones. | Incluir siempre 3–5 líneas de contexto único alrededor del objetivo al editar. |
| **Elementos lejanos de horizonte (`skybox.js`)** | Objetos grandes a `> 350 m` (como el Planeta Azul de Susi) se lavan con `scene.fog`. | Marcar sus materiales con `fog: false`. |

---

## 3. Verificación Estática Antes de Publicar o Hacer Commit

Si trabajas en Windows sin Node.js instalado, ejecuta este chequeo en PowerShell desde la raíz del proyecto para validar **balance sintáctico exacto (`{}=0, ()=0, []=0`)** en todos los archivos `.js` y `.css` propios:

```powershell
$base = (Get-Location).Path
$files = Get-ChildItem -Path $base -Recurse -File -Include *.js,*.css | Where-Object { $_.Name -ne 'three.min.js' }
foreach ($f in $files) {
  $txt = Get-Content $f.FullName -Raw -Encoding UTF8
  if ($f.Extension -eq '.js') {
    $clean = [regex]::Replace($txt, '/\*[\s\S]*?\*/|//[^\r\n]*|"(?:\\.|[^"\\])*"|''(?:\\.|[^''\\])*''|/(?:\\.|[^/\r\n])+/[gimsuy]*', '')
  } else {
    $clean = [regex]::Replace($txt, '/\*[\s\S]*?\*/|"(?:\\.|[^"\\])*"|''(?:\\.|[^''\\])*''', '')
  }
  $b = ([regex]::Matches($clean, '\{').Count) - ([regex]::Matches($clean, '\}').Count)
  $r = ([regex]::Matches($clean, '\(').Count) - ([regex]::Matches($clean, '\)').Count)
  $s = ([regex]::Matches($clean, '\[').Count) - ([regex]::Matches($clean, '\]').Count)
  if ($b -ne 0 -or $r -ne 0 -or $s -ne 0) { Write-Error "$($f.Name) DESBALANCEADO -> {}:$b ():$r []:$s" }
}
Write-Output "Balance sintáctico verificado en $($files.Count) archivos."
```

> **Nota sobre regex en JS:** Al verificar delimitadores con PowerShell, recuerda eliminar también literales de expresión regular (`/[^/\r\n]+/[gimsuy]*`) junto con comentarios y cadenas para que expresiones como `/'/g` en `escaparHTML()` no falseen el conteo.

---

## 4. Checklist de Prueba Manual en Navegador

1. Abrir `index.html` mediante doble clic (`file://`) con la consola DevTools (`F12`) abierta: **0 errores y 0 violaciones CSP**.
2. Comprobar que la tarjeta de bienvenida de aniversario se muestre en perfil limpio y permita abrir la carta o ir a las pistas pintadas por Susi.
3. Probar cambio entre las **6 pistas** en *Carrera Libre*, verificar la franja de **Don Espiritual** en menú y pulsar **👁️ Vista 3D**.
4. Correr en **Islas del Planeta Azul** (ver señales Chevron en curvas, planeta azul, islas y cañones gemelos en la meta) y probar al menos 1 disparo de Honda de David, 1 derrape Mini-Turbo, 1 rebase y 1 parcial S1/S2.
5. Abrir **Pausa → 📸 Modo Foto 360°** (`F`), orbitar con ratón/flechas, probar `💍 Firma: SÍ/NO`, guardar 1 **Postal PNG** y volver a Pausa confirmando que la cámara vuelve exacta.
6. Completar 2 vueltas para verificar grabación y aparición del **👻 Fantasma 3D** (y su tiempo en la Vitrina de Trofeos), y probar 2 carreras seguidas en **👑 Gran Premio** confirmando acumulación de puntos y tabla Top 4.
7. Reiniciar y cambiar de pista varias veces para confirmar que **no desaparecen texturas ni materiales compartidos**.
