import Link from 'next/link';
import { elegirSegun, semillaDelDia } from '@/domain/catalogo/recomendacion';
import { urlsPublicas } from '@/infrastructure/cloudinary/urls';
import { tiendaCache } from '@/servidor/cache';
import { TarjetaProducto } from '@/ui/tienda/TarjetaProducto';
import { aTarjeta } from '@/ui/tienda/tarjeta';

export default async function Inicio() {
  const [config, revistas, categorias, vitrina, destacados] = await Promise.all([
    tiendaCache.configuracion(),
    tiendaCache.revistas(),
    tiendaCache.categorias(),
    tiendaCache.buscar({ disponibilidad: 'vitrina' }),
    tiendaCache.buscar({}),
  ]);
  const raices = categorias.filter((c) => !c.padreId);
  // Una foto por categoría para sus mosaicos: se elige entre los destacados con foto y cambia cada día.
  const dia = semillaDelDia(new Date());
  const portadas = await Promise.all(raices.map((c) => tiendaCache.buscar({ categoria: c.slug })));
  const conFoto = destacados.items.filter((p) => p.imagenes.length);
  const collage = conFoto.slice(0, 4).map((p) => ({ slug: p.slug, nombre: p.nombre, img: urlsPublicas.imagen(p.imagenes[0], 600)! }));
  const totalCatalogo = destacados.total;

  return (
    <>
      <section className="portada">
        <svg className="portada-marco" viewBox="0 0 600 600" aria-hidden="true">
          <polygon points="562,328 431,551 168,533 38,256 169,34 432,53" />
          <polygon points="495,120 470,483 100,465 125,101" />
        </svg>
        <div className="portada-texto">
          <p className="sobretitulo sobretitulo-oro">Belleza · Cuidado · Bienestar</p>
          <h1>
            Todas tus revistas, <em>en un solo lugar.</em>
          </h1>
          <p className="portada-bajada">
            Elige entre {totalCatalogo > 100 ? `más de ${(Math.floor(totalCatalogo / 100) * 100).toLocaleString('es-CO')}` : 'todos los'} productos de {revistas.length} revistas, arma tu pedido y envíalo por WhatsApp. Nosotros te confirmamos precio y entrega.
          </p>
          <div className="fila">
            <Link href="/productos" className="btn btn-oro">Explorar el catálogo</Link>
            {vitrina.total > 0 && (
              <Link href="/productos?disp=vitrina" className="btn btn-contorno-claro"><i className="punto-vivo" aria-hidden="true" />Disponible hoy ({vitrina.total})</Link>
            )}
          </div>
          <dl className="portada-cifras">
            <div><dt>Productos</dt><dd>{totalCatalogo.toLocaleString('es-CO')}</dd></div>
            <div><dt>Revistas</dt><dd>{revistas.length}</dd></div>
            <div><dt>Pedido</dt><dd>WhatsApp</dd></div>
          </dl>
        </div>
        {collage.length >= 3 && (
          <div className="portada-collage" aria-hidden="true">
            {collage.map((c, i) => (
              <Link key={c.slug} href={`/producto/${c.slug}`} className={`collage-pieza pieza-${i + 1}`} tabIndex={-1}>
                <img src={c.img} alt="" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <ul className="beneficios">
        <li><span aria-hidden="true">💬</span><b>Pide por WhatsApp</b><small>Sin registrarte</small></li>
        <li><span aria-hidden="true">📖</span><b>{revistas.length} revistas</b><small>Un solo pedido</small></li>
        <li><span aria-hidden="true">💳</span><b>{config.mediosPago.length ? config.mediosPago.slice(0, 2).join(' · ') : 'Paga al recibir'}</b><small>{config.infoEntrega ? 'Entrega coordinada' : 'Fácil y seguro'}</small></li>
      </ul>

      {raices.length > 0 && (
        <section className="seccion">
          <header className="encabezado-seccion">
            <div>
              <p className="sobretitulo">Compra por categoría</p>
              <h2>¿Qué estás buscando hoy?</h2>
            </div>
            <Link href="/productos" className="enlace-flecha">Ver todo <span aria-hidden="true">→</span></Link>
          </header>
          <div className="mosaico-categorias">
            {raices.map((c, i) => {
              const foto = elegirSegun(portadas[i].items.filter((p) => p.imagenes.length), `${dia}:${c.slug}`);
              const img = foto ? urlsPublicas.imagen(foto.imagenes[0], 500) : null;
              if (!portadas[i].total) return null;
              return (
                <Link key={c.id} href={`/categoria/${c.slug}`} className="mosaico" style={{ '--tono': foto?.color ?? '#d81b60' } as React.CSSProperties}>
                  {img ? <img src={img} alt="" loading="lazy" /> : <span className="mosaico-icono" aria-hidden="true">{c.icono}</span>}
                  <span className="mosaico-texto">
                    <b>{c.nombre}</b>
                    <small>{portadas[i].total.toLocaleString('es-CO')} productos</small>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {revistas.length > 0 && (
        <section className="seccion">
          <header className="encabezado-seccion">
            <div>
              <p className="sobretitulo">Nuestras revistas</p>
              <h2>Tus marcas favoritas</h2>
            </div>
          </header>
          <div className="carrusel revistas-carrusel">
            {revistas.map((r) => {
              const logo = urlsPublicas.imagen(r.logo, 200);
              return (
                <Link key={r.id} href={`/revista/${r.slug}`} className="revista-logo" style={{ '--marca': r.color } as React.CSSProperties}>
                  {logo ? <img src={logo} alt="" loading="lazy" /> : <span className="revista-inicial" aria-hidden="true">{r.nombre.slice(0, 1)}</span>}
                  <span>{r.nombre}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {vitrina.items.length > 0 && (
        <section className="seccion seccion-vitrina">
          <header className="encabezado-seccion">
            <div>
              <p className="sobretitulo"><i className="punto-vivo" aria-hidden="true" />Entrega inmediata</p>
              <h2>Disponibles hoy en el local</h2>
            </div>
            <Link href="/productos?disp=vitrina" className="enlace-flecha">Ver los {vitrina.total} <span aria-hidden="true">→</span></Link>
          </header>
          <div className="carrusel carrusel-productos">
            {vitrina.items.slice(0, 12).map((p) => <TarjetaProducto key={p.id} p={aTarjeta(p, revistas)} />)}
          </div>
        </section>
      )}

      <section className="seccion">
        <header className="encabezado-seccion">
          <div>
            <p className="sobretitulo">Selección de todas las revistas</p>
            <h2>Destacados</h2>
          </div>
          <Link href="/productos" className="enlace-flecha">Ver catálogo ({totalCatalogo.toLocaleString('es-CO')}) <span aria-hidden="true">→</span></Link>
        </header>
        {destacados.items.length ? (
          <>
            <div className="rejilla-productos">
              {destacados.items.slice(0, 12).map((p, i) => <TarjetaProducto key={p.id} p={aTarjeta(p, revistas)} prioridad={i < 4} />)}
            </div>
            <p className="centrado"><Link href="/productos" className="btn btn-oscuro">Seguir viendo productos</Link></p>
          </>
        ) : (
          <p className="vacio">Muy pronto verás aquí los productos.</p>
        )}
      </section>
    </>
  );
}
