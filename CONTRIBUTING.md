# Guía de Contribución — Bless Kart

¡Gracias por tu interés en mejorar **Bless Kart — La Nueva Jerusalén**!

> 📚 Antes de realizar cambios grandes, revisa la documentación técnica en [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/GAMEPLAY_SYSTEMS.md`](docs/GAMEPLAY_SYSTEMS.md) y [`docs/AI_MAINTENANCE_GUIDE.md`](docs/AI_MAINTENANCE_GUIDE.md).

## Principios de Arquitectura del Proyecto

Para conservar la simplicidad y accesibilidad del juego, toda contribución debe respetar estas reglas:

1. **100% Frontend Offline (`file://` y GitHub Pages):**
   - El juego debe abrirse haciendo doble clic en `index.html` sin compiladores, bundlers ni servidores.
   - No utilices ES Modules (`import`/`export`) que fallen bajo `file://`; todo el código se organiza bajo el espacio de nombres global `window.CK` cargado en orden estricto en `index.html`.
2. **Cero dependencias externas en tiempo de ejecución:**
   - No agregues CDNs, fuentes externas, scripts de analítica ni peticiones externas (`connect-src 'self'` en la CSP de `index.html`, exclusivamente para caché PWA local del Service Worker).
   - Los gráficos, texturas y audio son 100% procedurales (Three.js r128 local en `lib/three.min.js` + Canvas 2D + Web Audio API).
3. **Gestión de memoria en Three.js:**
   - Toda geometría, material o textura compartida entre carreras debe marcarse con `userData = { shared: true }` para evitar que `disposeObject()` la destruya al reiniciar o cambiar de pista.
   - Evita crear `new THREE.Vector3()` o allocaciones innecesarias dentro del bucle principal (`requestAnimationFrame`).
4. **Seguridad y CSP estricta:**
   - Nunca agregues `<script>` en línea ni manejadores `onclick="..."` en HTML; enlaza eventos con `addEventListener`.
   - Escapa cualquier texto dinámico antes de insertarlo en `innerHTML` (o usa `textContent`).
5. **Tono y espíritu del proyecto:**
   - Mantén un tono edificante, respetuoso y familiar en todos los textos, pistas y personajes.

## Cómo contribuir

1. Haz un **Fork** del repositorio y crea una rama descriptiva (`git checkout -b mejora/mi-aporte`).
2. Prueba tus cambios abriendo `index.html` directamente en tu navegador (y verificando la consola de DevTools sin errores).
3. Si modificas `style.css` o algún archivo `.js`, incrementa el parámetro de caché `?v=` correspondiente en `index.html`.
4. Abre un **Pull Request** explicando claramente qué mejora aporta y cómo probarla.

## Licencia de las contribuciones

Al enviar un Pull Request, aceptas que tus aportes queden cubiertos bajo los términos del archivo [LICENSE](LICENSE).
