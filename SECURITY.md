# Política de Seguridad — Bless Kart

## Modelo de Seguridad y Privacidad

**Bless Kart — La Nueva Jerusalén** está diseñado bajo principios de mínima superficie de ataque y privacidad total por diseño:

- **100% Offline / Sin Backend:** No existe servidor, base de datos remota, telemetría ni rastreo de usuarios.
- **Content Security Policy (CSP) estricta:** `index.html` define `default-src 'self' file:`, `script-src 'self' file:`, `connect-src 'self'` (solo para el Service Worker PWA del mismo origen), `object-src 'none'`, `base-uri 'none'` y `form-action 'none'`.
- **Almacenamiento Local Seguro:** El progreso se guarda únicamente en `localStorage` del navegador del usuario con validación estricta de esquema (`js/storage.js`).
- **Respaldos Firmados:** Los archivos de respaldo exportados incluyen firma de integridad (`HMAC-SHA256` cuando `crypto.subtle` está disponible, con respaldo de checksum determinista bajo `file://`).

## Cómo Reportar una Vulnerabilidad

Si descubres un problema de seguridad (por ejemplo, un posible vector XSS, evasión de sanitización de perfil importado o debilidad en la CSP):

1. **No publiques detalles explotables en un Issue abierto.**
2. Utiliza la pestaña **Security → Advisories → Report a vulnerability** de este repositorio en GitHub (si está habilitada) o escribe directamente al autor (`efraingbtech@gmail.com`).
3. Incluye pasos claros para reproducir el problema y, si es posible, una propuesta de mitigación.

Revisaremos el reporte a la brevedad para publicar una corrección y acreditar el hallazgo si así lo deseas.
