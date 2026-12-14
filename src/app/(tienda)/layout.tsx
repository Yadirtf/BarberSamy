import Link from 'next/link';
import { tiendaCache } from '@/servidor/cache';
import { BotonCarrito } from '@/ui/tienda/BotonCarrito';
import { Buscador } from '@/ui/tienda/Buscador';
import { enlaceWhatsapp } from '@/domain/pedidos/mensajeWhatsapp';

/**
 * Las páginas de la tienda se arman en cada visita, pero los datos salen de la caché
 * (KV en Cloudflare): así no hace falta base de datos al compilar y Mongo casi no se consulta.
 */
export const dynamic = 'force-dynamic';

export default async function LayoutTienda({ children }: { children: React.ReactNode }) {
  const [config, categorias, revistas] = await Promise.all([tiendaCache.configuracion(), tiendaCache.categorias(), tiendaCache.revistas()]);
  const raices = categorias.filter((c) => !c.padreId);
  return (
    <div className="tienda">
      <div className="anuncio">
        <div className="contenedor">
          <span>✦ Arma tu pedido y envíalo por WhatsApp</span>
          <span className="solo-escritorio">✦ Te confirmamos precio y disponibilidad con el catálogo vigente</span>
        </div>
      </div>
      <header className="cabecera">
        <div className="contenedor">
          <div className="cabecera-fila">
            <Link href="/" className="marca" aria-label={`${config.negocio}, inicio`}>
              <img src="/marca/monograma.svg" alt="" width={46} height={42} />
              <span className="marca-texto">
                <b>{config.negocio}</b>
                {config.eslogan && <small>{config.eslogan}</small>}
              </span>
            </Link>
            <div className="cabecera-buscador solo-escritorio"><Buscador /></div>
            <BotonCarrito />
          </div>
          <div className="cabecera-buscador-movil"><Buscador /></div>
        </div>
        <nav className="menu-categorias" aria-label="Categorías">
          <div className="contenedor">
            <Link href="/productos">Todo</Link>
            {raices.map((c) => <Link key={c.id} href={`/categoria/${c.slug}`}>{c.nombre}</Link>)}
            <Link href="/productos?disp=vitrina" className="menu-destacado"><i className="punto-vivo" aria-hidden="true" />En el local</Link>
          </div>
        </nav>
      </header>
      <main className="contenedor">{children}</main>
      <footer className="pie">
        <div className="contenedor pie-rejilla">
          <div className="pie-marca">
            <img src="/marca/logo-oscuro.svg" alt={config.negocio} width={120} height={120} />
            <p>{config.eslogan}</p>
          </div>
          <div>
            <h4>Categorías</h4>
            <ul>{raices.map((c) => <li key={c.id}><Link href={`/categoria/${c.slug}`}>{c.nombre}</Link></li>)}</ul>
          </div>
          <div>
            <h4>Revistas</h4>
            <ul className="pie-revistas">{revistas.map((r) => <li key={r.id}><Link href={`/revista/${r.slug}`}>{r.nombre}</Link></li>)}</ul>
          </div>
          <div>
            <h4>¿Cómo pedir?</h4>
            <ol className="pie-pasos">
              <li>Agrega productos a tu pedido.</li>
              <li>Envíalo por WhatsApp con un botón.</li>
              <li>Te confirmamos precio y entrega.</li>
            </ol>
            {config.whatsapp && (
              <a className="btn btn-wa btn-chico" href={enlaceWhatsapp(config.whatsapp)} target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a>
            )}
          </div>
        </div>
        <div className="contenedor pie-legal">© {config.negocio}</div>
      </footer>
    </div>
  );
}
