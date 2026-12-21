# Buchu Jardinería · Landing

Landing de **Servicios de jardinería Buchu** (Cobquecura, Buchupureo y alrededores): servicios, cómo trabajan, galería de trabajos, cotizador y contacto por WhatsApp.

Sitio estático hecho con [Astro](https://astro.build).

## Desarrollo

Requiere Node 18.20 o superior (el deploy usa Node 22).

```bash
npm install
npm run dev       # servidor local con recarga: http://localhost:4321/buchu_gardening/
npm run build     # genera el sitio en dist/
npm run preview   # sirve dist/ para revisarlo
```

## Estructura

```
.pages.yml                Configuración de Pages CMS (qué se puede editar)
src/data/content.json     Textos, fotos y datos de contacto (lo edita Pages CMS)
src/pages/index.astro     Página: <head>, estilos y scripts; llena la plantilla con el contenido
src/landing/template.html HTML de la landing ({{ ... }} los calcula la lógica, %%...%% vienen del contenido)
src/landing/logic.js      Clase Component: escenas, jardín animado, galería, cotizador
public/css/fonts.css      @font-face de Fraunces e Inter
public/css/styles.css     Estilos, incluidos los ajustes para celular
public/js/dc-runtime.js   Runtime que monta la plantilla con React (generado, no editar)
public/js/resources.js    Indica al runtime que use React desde public/vendor/
public/vendor/            React 18.3.1 y ReactDOM 18.3.1 (UMD, producción)
public/images/trabajos/   Fotos de trabajos (carpeta de medios de Pages CMS)
public/assets/texturas/   Texturas de fondo, tierra y pasto
public/assets/fonts/      Fuentes woff2 y su licencia (OFL)
```

`template.html` y `logic.js` se insertan tal cual en la página (con `set:html`), para que Astro no interprete las llaves `{{ }}` de la plantilla. `logic.js` no es un módulo suelto: define la clase `Component` que usa el runtime.

## Editar el contenido (Pages CMS)

Entra a [app.pagescms.org](https://app.pagescms.org), inicia sesión con GitHub y abre el repo `buchu_gardening`. Ahí se editan, sin tocar código:

- **Datos de contacto:** WhatsApp (todos los botones lo usan), teléfono, zona, Facebook, horario.
- **Portada, Servicios, Cómo trabajamos, Trabajos, Cotización y Cierre:** títulos y textos.
- **Servicios:** cada servicio con su foto, descripción y puntos destacados.
- **Trabajos:** las fotos de la galería, con su descripción, filtros (Costa, Campo, Casas) y tamaño.

Cada guardado hace un commit en `main` y el workflow vuelve a publicar el sitio.

## Editar el código

- Estructura y estilos de la landing: `src/landing/template.html` y `public/css/styles.css`.
- Comportamiento: `src/landing/logic.js`.
- Un texto nuevo editable: agrégalo en `content.json` y en `.pages.yml`, y úsalo en la plantilla como `%%seccion.campo%%`.
- Todas las rutas son relativas, así que el sitio funciona igual en la raíz de un dominio o bajo `/buchu_gardening/`.

## Publicar en GitHub Pages

El workflow `.github/workflows/pages.yml` construye con Astro y publica `dist/` en cada push a `main`.

1. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Haz push a `main` (o corre el workflow a mano en **Actions**).
3. El sitio queda en `https://felipebarraza6.github.io/buchu_gardening/`.

Si cambias el nombre del repo o usas un dominio propio, ajusta `base` y `site` en `astro.config.mjs`.

## Origen

Se armó a partir de la exportación en un solo archivo `Buchu Jardinería - Landing.html`, separando HTML, estilos, scripts, fuentes e imágenes sin cambiar el diseño.
