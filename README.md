# Buchu Jardinería · Landing

Landing de **Servicios de jardinería Buchu** (Cobquecura, Buchupureo y alrededores): servicios, cómo trabajan, galería de trabajos, cotizador y contacto por WhatsApp.

Sitio estático hecho con [Astro](https://astro.build).

## Desarrollo

Requiere Node 18.20 o superior (el deploy usa Node 22).

```bash
npm install
npm run dev       # servidor local con recarga: http://localhost:4321/buchu-jardineria-landing/
npm run build     # genera el sitio en dist/
npm run preview   # sirve dist/ para revisarlo
```

## Estructura

```
src/pages/index.astro     Página: <head>, estilos y scripts, y monta la landing
src/landing/template.html HTML de la landing (los {{ ... }} los calcula la lógica)
src/landing/logic.js      Clase Component: escenas, jardín animado, galería, cotizador
public/css/fonts.css      @font-face de Fraunces e Inter
public/css/styles.css     Estilos, incluidos los ajustes para celular
public/js/dc-runtime.js   Runtime que monta la plantilla con React (generado, no editar)
public/js/resources.js    Indica al runtime que use React desde public/vendor/
public/vendor/            React 18.3.1 y ReactDOM 18.3.1 (UMD, producción)
public/assets/fotos/      Fotos de trabajos de la galería
public/assets/texturas/   Texturas de fondo, tierra y pasto
public/assets/fonts/      Fuentes woff2 y su licencia (OFL)
```

`template.html` y `logic.js` se insertan tal cual en la página (con `set:html`), para que Astro no interprete las llaves `{{ }}` de la plantilla. `logic.js` no es un módulo suelto: define la clase `Component` que usa el runtime.

## Editar

- Textos y estructura: `src/landing/template.html`.
- Comportamiento: `src/landing/logic.js`.
- Fotos de la galería: la lista `P` en `renderVals()` de `logic.js`, que apunta a `assets/fotos/`.
- Todas las rutas son relativas, así que el sitio funciona igual en la raíz de un dominio o bajo `/buchu-jardineria-landing/`.

## Publicar en GitHub Pages

El workflow `.github/workflows/pages.yml` construye con Astro y publica `dist/` en cada push a `main`.

1. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Haz push a `main` (o corre el workflow a mano en **Actions**).
3. El sitio queda en `https://felipebarraza6.github.io/buchu-jardineria-landing/`.

Si cambias el nombre del repo o usas un dominio propio, ajusta `base` y `site` en `astro.config.mjs`.

## Origen

Se armó a partir de la exportación en un solo archivo `Buchu Jardinería - Landing.html`, separando HTML, estilos, scripts, fuentes e imágenes sin cambiar el diseño.
