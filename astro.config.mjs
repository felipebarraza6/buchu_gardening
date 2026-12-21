// @ts-check
import { defineConfig } from 'astro/config';

// Sitio estático. Todas las rutas de la página son relativas, así que el
// build funciona igual en la raíz de un dominio o en
// https://felipebarraza6.github.io/buchu-jardineria-landing/
export default defineConfig({
  site: 'https://felipebarraza6.github.io',
  base: '/buchu-jardineria-landing',
  output: 'static',
});
