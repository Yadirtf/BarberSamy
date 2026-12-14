import type { Metadata, Viewport } from 'next';
import { DESCRIPCION_TIENDA, NOMBRE_CORTO, NOMBRE_TIENDA, OPEN_GRAPH_BASE, URL_SITIO, VISTA_PREVIA } from './sitio';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(URL_SITIO),
  title: { default: NOMBRE_TIENDA, template: `%s · ${NOMBRE_CORTO}` },
  description: DESCRIPCION_TIENDA,
  applicationName: NOMBRE_TIENDA,
  manifest: '/manifest.webmanifest',
  icons: { icon: '/marca/logo.svg', apple: '/marca/icono-192.png' },
  // Vista previa al pegar el enlace en WhatsApp, Facebook o Instagram: banner grande con la marca.
  openGraph: { ...OPEN_GRAPH_BASE, url: '/', title: NOMBRE_TIENDA, description: DESCRIPCION_TIENDA },
  twitter: { card: 'summary_large_image', title: NOMBRE_TIENDA, description: DESCRIPCION_TIENDA, images: [VISTA_PREVIA.url] },
};

export const viewport: Viewport = { themeColor: '#141014', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
