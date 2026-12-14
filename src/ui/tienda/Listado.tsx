import Link from 'next/link';
import { ETIQUETA_ORDEN, type FiltroTienda, ORDENES_TIENDA, type OrdenTienda } from '@/application/catalogo/consultas';
import { tiendaCache } from '@/servidor/cache';
import { CajonFiltros } from './CajonFiltros';
import { Paginacion } from './Paginacion';
import { SelectorOrden } from './SelectorOrden';
import { TarjetaProducto } from './TarjetaProducto';
import { aTarjeta } from './tarjeta';

type Fijo = { revista?: boolean; categoria?: boolean };

/**
 * Catálogo filtrable de la tienda. Los filtros viven en la URL (?revista=yanbal&cat=labios&disp=vitrina&orden=nombre)
 * para que la clienta pueda compartir un enlace ya filtrado por WhatsApp, y el botón "atrás" funcione.
 * En computador los filtros van en una columna fija a la izquierda; en el celular, en un panel que sube desde abajo.
 * Cada opción muestra cuántos productos hay con los demás filtros puestos, y las que darían 0 no se ofrecen.
 */
export async function Listado({ filtro: pedido, titulo, fijo = {} }: { filtro: FiltroTienda; titulo?: string; fijo?: Fijo }) {
  const [revistas, categorias] = await Promise.all([tiendaCache.revistas(), tiendaCache.categorias()]);
  // Un enlace viejo con una revista o categoría que ya no existe no debe dejar la lista vacía
  // con un filtro que no se ve: se ignora. (En /revista/x y /categoria/x la página ya dio 404.)
  const filtro: FiltroTienda = {
    ...pedido,
    revista: fijo.revista || revistas.some((r) => r.slug === pedido.revista) ? pedido.revista : undefined,
    categoria: fijo.categoria || categorias.some((c) => c.slug === pedido.categoria) ? pedido.categoria : undefined,
  };
  const [res, facetas] = await Promise.all([tiendaCache.buscar(filtro), tiendaCache.facetas(filtro)]);
  const mapaRevistas = new Map(revistas.map((r) => [r.id, r]));
  const raices = categorias.filter((c) => !c.padreId);
  const raizActiva = res.categoria ? (res.categoria.padreId ?? res.categoria.id) : null;
  const madre = raizActiva ? categorias.find((c) => c.id === raizActiva) ?? null : null;
  const subcategorias = raizActiva ? categorias.filter((c) => c.padreId === raizActiva) : [];
  const orden: OrdenTienda = filtro.orden ?? 'destacados';

  const base = fijo.revista ? `/revista/${filtro.revista}` : fijo.categoria ? `/categoria/${filtro.categoria}` : '/productos';
  /** Arma el enlace con los filtros actuales + `cambios`. Cambiar cualquier filtro vuelve a la página 1. */
  const url = (cambios: Partial<FiltroTienda>, ruta = base) => {
    const f = { ...filtro, pagina: undefined, ...cambios };
    const p = new URLSearchParams();
    if (f.revista && !(fijo.revista && ruta === base)) p.set('revista', f.revista);
    if (f.categoria && !(fijo.categoria && ruta.startsWith('/categoria/'))) p.set('cat', f.categoria);
    if (f.disponibilidad) p.set('disp', f.disponibilidad);
    if (f.texto) p.set('q', f.texto);
    if (f.orden && f.orden !== 'destacados') p.set('orden', f.orden);
    if (f.pagina && f.pagina > 1) p.set('pagina', String(f.pagina));
    const qs = p.toString();
    return qs ? `${ruta}?${qs}` : ruta;
  };
  /** Tocar un filtro ya elegido lo quita. */
  const alternar = <K extends 'revista' | 'disponibilidad'>(k: K, v: FiltroTienda[K]) => url({ [k]: filtro[k] === v ? undefined : v });
  /** Enlace de una categoría: en /categoria/x se navega a la página de la otra categoría. */
  const urlCategoria = (slug: string | undefined) => (fijo.categoria && slug ? url({ categoria: slug }, `/categoria/${slug}`) : url({ categoria: slug }));

  // Filtros que el cliente puso (los de la página fija no se pueden quitar desde aquí).
  const activos: { texto: string; quitar: string }[] = [];
  if (filtro.texto) activos.push({ texto: `“${filtro.texto}”`, quitar: url({ texto: undefined }) });
  if (res.revista && !fijo.revista) activos.push({ texto: res.revista.nombre, quitar: url({ revista: undefined }) });
  if (res.categoria && !fijo.categoria) activos.push({ texto: res.categoria.nombre, quitar: url({ categoria: undefined }) });
  if (filtro.disponibilidad) activos.push({ texto: filtro.disponibilidad === 'vitrina' ? 'En el local' : 'Por pedido', quitar: url({ disponibilidad: undefined }) });
  const limpiar = url({ texto: undefined, revista: undefined, categoria: fijo.categoria ? filtro.categoria : undefined, disponibilidad: undefined });

  const lugar = res.revista?.nombre || res.categoria?.nombre;
  const encabezado = titulo ?? (filtro.texto ? `Resultados para “${filtro.texto}”` : lugar || 'Todo el catálogo');
  const subtitulo = filtro.texto && lugar && (fijo.revista || fijo.categoria) ? `en ${lugar}` : fijo.revista ? 'Todos los productos de la revista' : madre && res.categoria?.padreId ? madre.nombre : 'De todas las revistas';
  const fueraDeRango = !res.items.length && res.total > 0;
  const n = (x: number | undefined) => (x ? x.toLocaleString('es-CO') : '0');

  const totalDisp = Object.values(facetas.disponibilidad).reduce((a, b) => a + b, 0) - (facetas.disponibilidad.agotado ?? 0);
  const revistasConProductos = revistas.filter((r) => facetas.revistas[r.id] || filtro.revista === r.slug);
  // Igual que en la lista de categorías: no se ofrecen tipos que con los demás filtros darían 0.
  const subsConProductos = subcategorias.filter((s) => facetas.categorias[s.id] || filtro.categoria === s.slug);

  const panel = (
    <>
      <div className="filtro-grupo">
        <h3>Disponibilidad</h3>
        <div className="segmentado" role="group" aria-label="Disponibilidad">
          <Link className={!filtro.disponibilidad ? 'activo' : ''} href={url({ disponibilidad: undefined })} aria-current={!filtro.disponibilidad || undefined}>Todo</Link>
          <Link className={filtro.disponibilidad === 'vitrina' ? 'activo' : ''} href={alternar('disponibilidad', 'vitrina')} aria-current={filtro.disponibilidad === 'vitrina' || undefined}>
            <i className="punto-vivo" aria-hidden="true" />En el local <small>{n(facetas.disponibilidad.vitrina)}</small>
          </Link>
          <Link className={filtro.disponibilidad === 'pedido' ? 'activo' : ''} href={alternar('disponibilidad', 'pedido')} aria-current={filtro.disponibilidad === 'pedido' || undefined}>
            Por pedido <small>{n(facetas.disponibilidad.pedido)}</small>
          </Link>
        </div>
        {totalDisp > 0 && !facetas.disponibilidad.vitrina && filtro.disponibilidad !== 'vitrina' && (
          <p className="filtro-nota">Ninguno de estos está en el local hoy: te lo pedimos a la revista.</p>
        )}
      </div>

      {!fijo.categoria ? (
        <div className="filtro-grupo">
          <h3>Categorías</h3>
          <ul className="filtro-lista">
            <li><Link className={!filtro.categoria ? 'activo' : ''} href={url({ categoria: undefined })}><span>Todas</span></Link></li>
            {raices.map((c) => {
              const abierta = raizActiva === c.id;
              const cuenta = facetas.categorias[c.id] ?? 0;
              if (!cuenta && !abierta) return null;
              const subs = categorias.filter((s) => s.padreId === c.id && (facetas.categorias[s.id] || filtro.categoria === s.slug));
              return (
                <li key={c.id}>
                  <Link
                    className={abierta && filtro.categoria === c.slug ? 'activo' : abierta ? 'abierta' : ''}
                    href={abierta && filtro.categoria === c.slug ? url({ categoria: undefined }) : url({ categoria: c.slug })}
                    aria-current={filtro.categoria === c.slug || undefined}
                  >
                    <span><em aria-hidden="true">{c.icono}</em>{c.nombre}</span><small>{n(cuenta)}</small>
                  </Link>
                  {abierta && subs.length > 0 && (
                    <ul>
                      {subs.map((s) => (
                        <li key={s.id}>
                          <Link className={filtro.categoria === s.slug ? 'activo' : ''} href={filtro.categoria === s.slug ? url({ categoria: c.slug }) : url({ categoria: s.slug })} aria-current={filtro.categoria === s.slug || undefined}>
                            <span>{s.nombre}</span><small>{n(facetas.categorias[s.id])}</small>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        madre && subsConProductos.length > 0 && (
          <div className="filtro-grupo">
            <h3>{madre.nombre}</h3>
            <ul className="filtro-lista">
              <li>
                <Link className={filtro.categoria === madre.slug ? 'activo' : ''} href={urlCategoria(madre.slug)} aria-current={filtro.categoria === madre.slug || undefined}>
                  <span><em aria-hidden="true">{madre.icono}</em>Todo {madre.nombre}</span><small>{n(facetas.categorias[madre.id])}</small>
                </Link>
              </li>
              {subsConProductos.map((s) => (
                <li key={s.id}>
                  <Link className={filtro.categoria === s.slug ? 'activo' : ''} href={urlCategoria(s.slug)} aria-current={filtro.categoria === s.slug || undefined}>
                    <span>{s.nombre}</span><small>{n(facetas.categorias[s.id])}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )
      )}

      {!fijo.revista && (
        <div className="filtro-grupo">
          <h3>Revistas</h3>
          <ul className="filtro-lista filtro-revistas">
            <li><Link className={!filtro.revista ? 'activo' : ''} href={url({ revista: undefined })}><span>Todas</span></Link></li>
            {revistasConProductos.map((r) => (
              <li key={r.id}>
                <Link className={filtro.revista === r.slug ? 'activo' : ''} href={alternar('revista', r.slug)} aria-current={filtro.revista === r.slug || undefined} style={{ '--marca': r.color } as React.CSSProperties}>
                  <span><i className="punto-marca" aria-hidden="true" />{r.nombre}</span><small>{n(facetas.revistas[r.id])}</small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {activos.length > 0 && <Link href={limpiar} className="btn btn-bloque btn-chico filtro-limpiar">Quitar todos los filtros</Link>}
    </>
  );

  return (
    <div className="catalogo">
      <header className="catalogo-cabecera">
        <nav className="migas" aria-label="Estás en">
          <Link href="/">Inicio</Link>
          {fijo.revista && <><span aria-hidden="true">/</span><Link href="/productos">Revistas</Link></>}
          {madre && res.categoria?.padreId && <><span aria-hidden="true">/</span><Link href={urlCategoria(madre.slug)}>{madre.nombre}</Link></>}
          <span aria-hidden="true">/</span><span aria-current="page">{lugar ?? 'Catálogo'}</span>
        </nav>
        <div className="catalogo-titulo">
          <div>
            <p className="sobretitulo">{subtitulo}</p>
            <h1>{encabezado}</h1>
          </div>
          <p className="catalogo-total"><b>{n(res.total)}</b> {res.total === 1 ? 'producto' : 'productos'}</p>
        </div>
        {fijo.revista && res.revista?.enlaceCatalogo && (
          <p className="aviso aviso-elegante">
            ¿No encuentras algo? <a href={res.revista.enlaceCatalogo} target="_blank" rel="noopener noreferrer" className="realce">Mira el catálogo completo de {res.revista.nombre}</a> y pídelo por código desde tu <Link href="/carrito" className="realce">pedido</Link>.
          </p>
        )}
        {!fijo.categoria && (
          <div className="atajos" aria-label="Categorías">
            {raices.filter((c) => (facetas.categorias[c.id] ?? 0) > 0 || raizActiva === c.id).sort((a, b) => Number(b.id === raizActiva) - Number(a.id === raizActiva)).map((c) => (
              <Link key={c.id} href={raizActiva === c.id ? url({ categoria: undefined }) : url({ categoria: c.slug })} className={`atajo${raizActiva === c.id ? ' activo' : ''}`} aria-current={raizActiva === c.id || undefined}>
                <span aria-hidden="true">{c.icono}</span>{c.nombre}
              </Link>
            ))}
          </div>
        )}
        {subsConProductos.length > 0 && madre && (
          <div className="atajos atajos-sub" aria-label={`Tipos de ${madre.nombre}`}>
            <Link className={`atajo atajo-chico${filtro.categoria === madre.slug ? ' activo' : ''}`} href={urlCategoria(madre.slug)}>Todo {madre.nombre}</Link>
            {subsConProductos.map((s) => (
              <Link key={s.id} className={`atajo atajo-chico${filtro.categoria === s.slug ? ' activo' : ''}`} href={filtro.categoria === s.slug ? urlCategoria(madre.slug) : urlCategoria(s.slug)} aria-current={filtro.categoria === s.slug || undefined}>{s.nombre}</Link>
            ))}
          </div>
        )}
      </header>

      <CajonFiltros panel={panel} activos={activos.length} total={res.total}>
        {activos.length > 0 && (
          <div className="filtros-activos" aria-label="Filtros aplicados">
            {activos.map((a) => (
              <Link key={a.texto} className="chip chip-quitar" href={a.quitar} aria-label={`Quitar filtro ${a.texto}`}>{a.texto} <span aria-hidden="true">✕</span></Link>
            ))}
            {activos.length > 1 && <Link className="enlace-limpiar" href={limpiar}>Limpiar todo</Link>}
          </div>
        )}
        <div className="catalogo-barra">
          <SelectorOrden actual={orden} opciones={ORDENES_TIENDA.map((o) => ({ valor: o, etiqueta: ETIQUETA_ORDEN[o], href: url({ orden: o }) }))} />
        </div>

        {res.items.length ? (
          <div className="rejilla-productos">
            {res.items.map((p, i) => <TarjetaProducto key={p.id} p={aTarjeta(p, mapaRevistas)} prioridad={i < 4} />)}
          </div>
        ) : fueraDeRango ? (
          <div className="vacio">
            <p>Esta página ya no tiene productos.</p>
            <Link href={url({ pagina: 1 })} className="btn btn-primario">Ir a la primera página</Link>
          </div>
        ) : (
          <div className="vacio pila">
            <span className="vacio-icono" aria-hidden="true">✦</span>
            <p style={{ margin: 0 }}>
              <b>{filtro.texto ? `No encontramos “${filtro.texto}”` : 'No hay productos con estos filtros'}</b>
              {lugar && (fijo.revista || fijo.categoria) ? ` en ${lugar}` : ''}.
            </p>
            {filtro.texto && <p className="pequeno" style={{ margin: 0 }}>Revisa cómo está escrito o prueba con el código de la revista.</p>}
            <div className="fila" style={{ justifyContent: 'center' }}>
              {filtro.texto && (activos.length > 1 || fijo.revista || fijo.categoria) && (
                <Link href={`/productos?${new URLSearchParams({ q: filtro.texto })}`} className="btn btn-primario">Buscar en toda la tienda</Link>
              )}
              {activos.length > 0 && <Link href={limpiar} className="btn">{activos.length > 1 ? 'Quitar filtros' : filtro.texto ? 'Quitar búsqueda' : 'Quitar filtro'}</Link>}
              {!activos.length && <Link href="/productos" className="btn btn-primario">Ver todos los productos</Link>}
            </div>
            <p className="pequeno" style={{ margin: 0 }}>Si tienes el código de la revista, puedes <Link href="/carrito#por-codigo" className="realce">pedirlo por código</Link>.</p>
          </div>
        )}
        <Paginacion pagina={res.pagina} total={res.total} porPagina={res.porPagina} href={(p) => url({ pagina: p })} />
      </CajonFiltros>
    </div>
  );
}

/** Ninguna búsqueda llega a tantas páginas; más allá se muestra "Esta página ya no tiene productos". */
const MAX_PAGINA = 10_000;

/** Lee los filtros de los parámetros de la URL. */
export function filtroDesdeParams(sp: Record<string, string | string[] | undefined>): FiltroTienda {
  const uno = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) || undefined;
  const disp = uno('disp');
  const orden = uno('orden');
  return {
    revista: uno('revista'),
    categoria: uno('cat'),
    disponibilidad: disp === 'vitrina' || disp === 'pedido' ? disp : undefined,
    texto: uno('q')?.trim().slice(0, 80) || undefined,
    // Con tope: un número gigante (?pagina=99999999999999999999) rompía el salto en Mongo.
    pagina: Math.min(MAX_PAGINA, Math.max(1, parseInt(uno('pagina') ?? '1', 10) || 1)),
    orden: (ORDENES_TIENDA as readonly string[]).includes(orden ?? '') && orden !== 'destacados' ? (orden as OrdenTienda) : undefined,
  };
}
