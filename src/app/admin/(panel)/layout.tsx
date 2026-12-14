import type { Metadata } from 'next';
import Link from 'next/link';
import { requerirSesion } from '@/servidor/sesion';
import { accionSalir } from '../acciones';
import { MenuAdmin } from '@/ui/admin/MenuAdmin';
import { GuiaProvider, InterruptorGuiado } from '@/ui/admin/guia/Guia';

export const metadata: Metadata = { title: { default: 'Panel', template: '%s · Panel' }, robots: { index: false } };
export const dynamic = 'force-dynamic';

/** El panel usa la misma identidad que la tienda (tinta, marfil y oro, fucsia en las acciones). */
export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  const sesion = await requerirSesion();
  const nombre = sesion.nombre || sesion.email;
  return (
    <div className="admin">
      <GuiaProvider>
        <aside className="admin-menu">
          <div className="admin-menu-cabeza">
            <Link href="/admin" className="admin-marca" aria-label="Inicio del panel">
              <img src="/marca/monograma-oscuro.svg" alt="" width={40} height={36} />
              <span><b>Samy</b><small>Panel de la tienda</small></span>
            </Link>
            <form action={accionSalir} className="admin-salir-movil"><button className="btn btn-chico btn-contorno-claro" type="submit">Salir</button></form>
          </div>
          <MenuAdmin />
          <div className="admin-menu-pie">
            <InterruptorGuiado />
            <div className="admin-usuario">
              <span className="admin-avatar" aria-hidden="true">{nombre.slice(0, 1).toUpperCase()}</span>
              <span className="admin-usuario-nombre">{nombre}</span>
              <form action={accionSalir}><button className="btn btn-chico btn-contorno-claro" type="submit">Salir</button></form>
            </div>
          </div>
        </aside>
        <main className="admin-contenido">{children}</main>
      </GuiaProvider>
    </div>
  );
}
