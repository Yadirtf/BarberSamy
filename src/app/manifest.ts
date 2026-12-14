import type { MetadataRoute } from 'next';
import { NOMBRE_TIENDA } from './sitio';

/** Permite "Agregar a la pantalla de inicio" la tienda en el celular. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: NOMBRE_TIENDA,
    short_name: 'Samy Belleza',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf7f2',
    theme_color: '#141014',
    icons: [
      { src: '/marca/icono-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/marca/icono-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/marca/logo.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
