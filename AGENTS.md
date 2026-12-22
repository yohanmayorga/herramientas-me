# Reglas Permanentes del Agente (AGENTS.md)

Este documento define las reglas obligatorias y permanentes que cualquier agente debe seguir **en cada conversación y en cada iteración** dentro de este proyecto (**Herramientas M&E · OIM Venezuela**).

---

## 1. Enlace directo al servidor de prueba (`http://127.0.0.1:5500`)

Cada vez que modifiques código de la aplicación (`index.html`, `css/**`, `js/**`):

1. **No inicies, reinicies ni mates ningún servidor en la terminal**: El usuario mantiene encendido su servidor local manualmente en `http://127.0.0.1:5500`. No ejecutes comandos para iniciar, reiniciar, verificar ni detener servidores.
2. **Incluye siempre los enlaces directos al final de tu respuesta**: Cierra **siempre** tu respuesta con los enlaces directos usando `http://127.0.0.1:5500/#/...` hacia las secciones modificadas para que el usuario pueda recargar y probar:
   - **Inicio / Portada**: `http://127.0.0.1:5500/#/inicio`
   - **Proyectos**: `http://127.0.0.1:5500/#/proyectos`
   - **Repositorio de tableros**: `http://127.0.0.1:5500/#/tableros`
   - **Depurador IMS**: `http://127.0.0.1:5500/#/depurador-ims` (o `#/depurador-ims/unico`, `#/depurador-ims/multiple`, `#/depurador-ims/guia`)
   - **Enlaces de API**: `http://127.0.0.1:5500/#/apis`

---

## 2. Actualización obligatoria de `APP_VERSION` (Cache-Busting)

Cada vez que modifiques cualquier archivo de la aplicación (`index.html`, `css/**`, `js/**`), debes **incrementar automáticamente la constante centralizada `window.APP_VERSION`** en `index.html`:

1. **Ubicación**: `index.html`, dentro del `<script>` inicial en `<head>` (`window.APP_VERSION='...'`).
2. **Formato**: Usa `YYYY.MM.DD.N` (por ejemplo, `'2026.11.17.1'` -> `'2026.11.17.2'`, o actualiza la fecha si cambia el día).
3. **Cargas dinámicas**: Si agregas nuevas hojas de estilo, scripts o cargas dinámicas en el router (`js/plataforma/navegacion.js`) u otro módulo, usa siempre el helper global `window.withAppVersion(url)` para anexar `?v=...`.

