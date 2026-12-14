import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OPEN_GRAPH_BASE } from '@/app/sitio';
import { urlsPublicas } from '@/infrastructure/cloudinary/urls';
import { tiendaCache } from '@/servidor/cache';
import { BotonAgregar } from '@/ui/tienda/BotonAgregar';
import { Compartir } from '@/ui/tienda/Compartir';
import { Disponibilidad } from '@/ui/tienda/Disponibilidad';
import { fondoProducto } from '@/ui/tienda/fondo';
import { Galeria } from '@/ui/tienda/Galeria';
import { MarcarOrigen } from '@/ui/tienda/MarcarOrigen';
import { Recomendados } from '@/ui/tienda/Recomendados';
import { aTarjeta } from '@/ui/tienda/tarjeta';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ origen?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const datos = await tiendaCache.producto(slug);
  if (!datos) return { title: 'Producto' };
  const { producto: p, revista } = datos;
  const img = urlsPublicas.imagen(p.imagenes[0], 1200);
  const descripcion = p.descripcion ?? `${p.nombre} de ${revista.nombre}. Pídelo por WhatsApp.`;
  // Vista previa al compartir el enlace por WhatsApp o redes (Open Graph).
  return {
    title: `${p.nombre} · ${revista.nombre}`,
    description: descripcion,
    openGraph: { ...OPEN_GRAPH_BASE, title: p.nombre, description: descripcion, ...(img ? { images: [{ url: img, width: 1200, height: 1200, alt: p.nombre }] } : {}) },
  };
}

export default async function PaginaProducto({ params, searchParams }: Props) {
  const { slug } = await params;
  const { origen } = await searchParams;
  const [datos, recomendados, revistas, todas] = await Promise.all([
    tiendaCache.producto(slug),
    tiendaCache.recomendados(slug, 1),
    tiendaCache.revistas(),
    tiendaCache.categorias(),
  ]);
  if (!datos) notFound();
  const { producto: p, revista, campana, categorias } = datos;

  const fotos = p.imagenes
    .map((m) => ({ grande: urlsPublicas.imagen(m, 900), mini: urlsPublicas.imagen(m, 160) }))
    .filter((f): f is { grande: string; mini: string } => !!f.grande && !!f.mini);
  const video = urlsPublicas.video(p.video, 720);
  const esSalud = p.pasosPreparacion.length > 0 || !!p.advertencias;
  // `?? false` cubre revistas guardadas antes de que existiera el campo.
  const avisoMedico = esSalud || (revista.avisoSalud ?? false);
  const diasEntrega = revista.diasEntrega;
  // Migas y título de recomendaciones: la subcategoría más específica y su madre.
  const sub = categorias.find((c) => c.padreId) ?? categorias[0] ?? null;
  const madre = sub?.padreId ? todas.find((c) => c.id === sub.padreId) ?? null : null;
  const iniciales = recomendados.items.map((x) => aTarjeta(x, revistas));

  return (
    <div className="ficha-pagina">
      <MarcarOrigen origen={origen} />
      <nav className="migas" aria-label="Estás en">
        <Link href="/">Inicio</Link>
        {madre && <><span aria-hidden="true">/</span><Link href={`/categoria/${madre.slug}`}>{madre.nombre}</Link></>}
        {sub && <><span aria-hidden="true">/</span><Link href={`/categoria/${sub.slug}`}>{sub.nombre}</Link></>}
        <span aria-hidden="true">/</span><span aria-current="page">{p.nombre}</span>
      </nav>

      <article className="ficha">
        <div className="ficha-galeria">
          <Galeria fotos={fotos} nombre={p.nombre} fondo={fondoProducto(p.color)} etiqueta={p.etiqueta} />
          {video && !esSalud && (
            <video className="video-preparacion" src={video} controls muted playsInline preload="metadata" style={{ marginTop: 12 }} />
          )}
        </div>

        <div className="ficha-info">
          <div className="ficha-marcas">
            <Link href={`/revista/${revista.slug}`} className="pastilla-marca" style={{ '--marca': revista.color } as React.CSSProperties}><i aria-hidden="true" />{revista.nombre}</Link>
            {categorias.map((c) => <Link key={c.id} href={`/categoria/${c.slug}`} className="chip">{c.nombre}</Link>)}
          </div>
          {p.linea && <p className="sobretitulo">{p.linea}</p>}
          <h1 className="ficha-nombre">{p.nombre}</h1>

          <div className="ficha-datos">
            <div className="ficha-codigo">
              <span>Código {revista.nombre}{campana ? ` · Campaña ${campana.codigo}` : ''}</span>
              <b>{p.codigo}</b>
            </div>
            <div className={`ficha-disp disp-${p.disponibilidad}`}>
              <i aria-hidden="true" />
              <div>
                <b>{p.disponibilidad === 'vitrina' ? 'Disponible en el local' : p.disponibilidad === 'pedido' ? 'Por pedido' : 'Agotado'}</b>
                <span>{p.disponibilidad === 'vitrina' ? 'Lo puedes recoger hoy' : p.disponibilidad === 'pedido' ? `Llega en unos ${diasEntrega} días` : 'Pronto vuelve'}</span>
              </div>
            </div>
            {p.contenido && (
              <div className="ficha-contenido"><span>Contenido</span><b>{p.contenido}</b></div>
            )}
          </div>

          {p.descripcion && <p className="ficha-descripcion">{p.descripcion}</p>}
          {p.caracteristicas.length > 0 && (
            <ul className="lista-check">{p.caracteristicas.map((c) => <li key={c}>{c}</li>)}</ul>
          )}

          <div className="ficha-compra">
            <BotonAgregar
              item={{
                productoId: p.id,
                slug: p.slug,
                nombre: p.nombre,
                codigo: p.codigo,
                revistaId: revista.id,
                revistaNombre: revista.nombre,
                imagen: fotos[0]?.mini ?? null,
                disponibilidad: p.disponibilidad,
              }}
            />
            <ul className="garantias">
              <li><span aria-hidden="true">💬</span>Lo pides por WhatsApp</li>
              <li><span aria-hidden="true">📖</span>Precio del catálogo vigente</li>
              <li><span aria-hidden="true">📍</span>{p.disponibilidad === 'vitrina' ? 'Recógelo en el local' : 'Te avisamos cuando llegue'}</li>
            </ul>
          </div>
          {avisoMedico && (
            <p className="aviso aviso-salud">La información es la del empaque. Este producto no reemplaza el consejo ni el tratamiento médico.</p>
          )}

          {esSalud && (
            <section className="tarjeta" style={{ marginTop: 18 }}>
              <h2>Modo de preparación</h2>
              {video && <video className="video-preparacion" src={video} controls muted playsInline preload="metadata" style={{ marginBottom: 12 }} />}
              {p.pasosPreparacion.length > 0 && <ol className="lista-puntos">{p.pasosPreparacion.map((s, i) => <li key={i}>{s}</li>)}</ol>}
              {p.advertencias && <p className="aviso pequeno"><b>Advertencias:</b> {p.advertencias}</p>}
            </section>
          )}

          <p className="fila" style={{ marginTop: 18 }}>
            <Compartir titulo={p.nombre} url={`/producto/${p.slug}`} />
            {revista.enlaceCatalogo && (
              <a className="btn btn-chico" href={revista.enlaceCatalogo} target="_blank" rel="noopener noreferrer">Catálogo {revista.nombre}{p.paginaCatalogo ? ` (pág. ${p.paginaCatalogo})` : ''}</a>
            )}
          </p>
        </div>
      </article>

      {iniciales.length > 0 && (
        <section className="recomendados" aria-labelledby="titulo-recomendados">
          <header className="encabezado-seccion">
            <div>
              <p className="sobretitulo">{sub ? `Más en ${sub.nombre}` : 'Más para ti'} · de todas las revistas</p>
              <h2 id="titulo-recomendados">Te puede encantar</h2>
            </div>
            {sub && <Link href={`/categoria/${sub.slug}`} className="enlace-flecha">Ver {sub.nombre} <span aria-hidden="true">→</span></Link>}
          </header>
          <Recomendados slug={p.slug} iniciales={iniciales} hayMasInicial={recomendados.hayMas} />
        </section>
      )}
    </div>
  );
}
