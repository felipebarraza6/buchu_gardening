# Buchu Jardinería · Landing

Landing de **Servicios de jardinería Buchu** (Cobquecura, Buchupureo y alrededores): servicios, cómo trabajan, galería de trabajos, cotizador y contacto por WhatsApp.

Es un sitio estático: no necesita build ni dependencias.

## Correrlo en local

Desde esta carpeta, con cualquier servidor estático:

```bash
python3 -m http.server 8080
```

Luego abre http://localhost:8080. Abrir `index.html` con doble clic no sirve, porque el navegador bloquea los scripts locales en `file://`.

## Estructura

```
index.html            Página: plantilla del componente y su lógica (script data-dc-script)
css/fonts.css         @font-face de Fraunces e Inter
css/styles.css        Estilos de la página
js/resources.js       Indica al runtime que use React desde vendor/ y no desde el CDN
js/dc-runtime.js      Runtime que monta la plantilla <x-dc> con React (generado, no editar)
vendor/               React 18.3.1 y ReactDOM 18.3.1 (UMD, producción)
assets/fotos/         Fotos de trabajos de la galería
assets/texturas/      Texturas de fondo, tierra y pasto
assets/fonts/         Fuentes woff2 y su licencia (OFL)
```

## Editar

- Textos y estructura: el HTML dentro de `<x-dc>` en `index.html`. Los `{{ ... }}` son valores que calcula la lógica.
- Comportamiento (escenas, cotizador, galería, jardín animado): la clase `Component` en el `<script type="text/x-dc" data-dc-script>` al final de `index.html`.
- Fotos de la galería: la lista `P` dentro de `renderVals()`, que apunta a `assets/fotos/`.

El runtime carga Babel desde cdn.jsdelivr.net solo si hiciera falta compilar JSX; esta página no lo usa.

## Publicar en GitHub Pages

El workflow `.github/workflows/pages.yml` publica el sitio en cada push a `main`.

1. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Haz push a `main` (o corre el workflow a mano en **Actions**).
3. El sitio queda en `https://<usuario>.github.io/buchu-jardineria-landing/`.

GitHub Pages en un repo privado requiere un plan pago (GitHub Pro o superior). Con el plan gratis, el repo tiene que ser público.

## Origen

Se armó a partir de la exportación en un solo archivo `Buchu Jardinería - Landing.html`, separando HTML, estilos, scripts, fuentes e imágenes sin cambiar el diseño ni el comportamiento.
