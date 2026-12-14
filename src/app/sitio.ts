import type { Metadata } from 'next';

/** Nombre público de la tienda: pestaña del navegador, vista previa de WhatsApp y "Agregar a inicio". */
export const NOMBRE_TIENDA = 'Tienda - Sala de Belleza Samy';
export const NOMBRE_CORTO = 'Sala de Belleza Samy';

/** Dirección pública. Si no se configuró en la compilación, se usa la de Cloudflare. */
export const URL_SITIO = process.env.NEXT_PUBLIC_SITE_URL || 'https://tienda-samy.mocoa.workers.dev';

export const DESCRIPCION_TIENDA =
  'Más de 3.800 productos de belleza, cuidado personal y bienestar de tus revistas favoritas. Arma tu pedido y envíalo por WhatsApp en segundos.';

/**
 * Imagen grande (1200x630) que WhatsApp, Facebook e Instagram muestran al pegar el enlace.
 * Si se cambia la imagen, cambiar también ?v= para que WhatsApp no use la copia vieja.
 */
export const VISTA_PREVIA = {
  url: '/marca/vista-previa.jpg?v=1',
  width: 1200,
  height: 630,
  type: 'image/jpeg',
  alt: 'Sala de Belleza Samy: tienda virtual de belleza, cuidado personal y bienestar',
};

/** Base de Open Graph para todas las páginas; cada página puede cambiar título, texto o imagen. */
export const OPEN_GRAPH_BASE = {
  type: 'website',
  locale: 'es_CO',
  siteName: NOMBRE_TIENDA,
  images: [VISTA_PREVIA],
} satisfies Metadata['openGraph'];
