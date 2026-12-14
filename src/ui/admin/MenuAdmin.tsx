'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Íconos de línea (24×24) para que cada sección se reconozca sin leer. */
const ICONOS: Record<string, React.ReactNode> = {
  inicio: <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5h4v5" />,
  productos: <><path d="M9 3h6v3l2 2v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8l2-2z" /><path d="M9 6h6M7 12h10" /></>,
  revistas: <><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z" /><path d="M12 6v13.5" /></>,
  categorias: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  fotos: <><rect x="3" y="6" width="18" height="14" rx="2" /><circle cx="12" cy="13" r="3.5" /><path d="M8 6l1.5-2h5L16 6" /></>,
  importar: <><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
  tv: <><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M8 21h8M12 17v4" /></>,
  configuracion: <><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" /></>,
  pedidos: <><rect x="5" y="3.5" width="14" height="17" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  tienda: <><path d="M4 9h16l-1 11H5z" /><path d="M9 9V7a3 3 0 0 1 6 0v2" /></>,
};

function Icono({ nombre }: { nombre: string }) {
  return (
    <svg className="menu-icono" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONOS[nombre]}
    </svg>
  );
}

const GRUPOS = [
  {
    titulo: 'Lo del día a día',
    enlaces: [
      { href: '/admin', texto: 'Inicio', icono: 'inicio', exacto: true },
      { href: '/admin/productos', texto: 'Productos', icono: 'productos' },
      { href: '/admin/tv', texto: 'Televisor', icono: 'tv' },
      { href: '/admin/fotos', texto: 'Fotos', icono: 'fotos' },
    ],
  },
  {
    titulo: 'Catálogo',
    enlaces: [
      { href: '/admin/revistas', texto: 'Revistas', icono: 'revistas' },
      { href: '/admin/categorias', texto: 'Categorías', icono: 'categorias' },
      { href: '/admin/importar', texto: 'Importar / exportar', icono: 'importar' },
    ],
  },
  {
    titulo: 'Ajustes',
    enlaces: [
      { href: '/admin/configuracion', texto: 'Configuración', icono: 'configuracion' },
      { href: '/admin/pedidos', texto: 'Pedidos anteriores', icono: 'pedidos' },
    ],
  },
];

export function MenuAdmin() {
  const ruta = usePathname();
  return (
    <nav aria-label="Panel" className="menu-panel" data-guia="menu">
      {GRUPOS.map((g) => (
        <div key={g.titulo} className="menu-grupo">
          <p className="menu-grupo-titulo">{g.titulo}</p>
          {g.enlaces.map((e) => {
            const activo = e.exacto ? ruta === e.href : ruta.startsWith(e.href);
            return (
              <Link key={e.href} href={e.href} className={activo ? 'activo' : ''} aria-current={activo ? 'page' : undefined}>
                <Icono nombre={e.icono} />{e.texto}
              </Link>
            );
          })}
        </div>
      ))}
      <div className="menu-grupo menu-externos">
        <a href="/" target="_blank" rel="noopener"><Icono nombre="tienda" />Ver tienda ↗</a>
        <a href="/tv" target="_blank" rel="noopener"><Icono nombre="tv" />Ver TV ↗</a>
      </div>
    </nav>
  );
}
