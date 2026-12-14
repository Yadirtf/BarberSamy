import Link from 'next/link';
import { AgregarRapido } from './AgregarRapido';
import type { DatosTarjeta } from './tarjeta';

const DISP: Record<DatosTarjeta['disponibilidad'], string> = { vitrina: 'En el local', pedido: 'Por pedido', agotado: 'Agotado' };

/** Tarjeta de producto. Sirve en el servidor y en el navegador (scroll infinito). */
export function TarjetaProducto({ p, prioridad = false }: { p: DatosTarjeta; prioridad?: boolean }) {
  const color = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#d81b60';
  return (
    <article className={`tarjeta-producto${p.disponibilidad === 'agotado' ? ' agotado' : ''}`} style={{ '--tono': color, '--marca': p.revista.color } as React.CSSProperties}>
      <Link href={`/producto/${p.slug}`} className="tarjeta-producto-enlace" aria-label={`${p.nombre}, ${p.revista.nombre}, código ${p.codigo}`}>
        <div className="tarjeta-producto-foto">
          {p.imagen ? (
            <img src={p.imagen} alt="" loading={prioridad ? 'eager' : 'lazy'} decoding="async" width={500} height={500} />
          ) : (
            <span className="tarjeta-producto-sin-foto" aria-hidden="true">
              <b>{p.nombre.slice(0, 1)}</b>
              <small>{p.revista.nombre}</small>
            </span>
          )}
          <span className="tarjeta-producto-marca"><i aria-hidden="true" />{p.revista.nombre}</span>
          {p.etiqueta && <span className="tarjeta-producto-etiqueta">{p.etiqueta}</span>}
          <span className={`tarjeta-producto-disp disp-${p.disponibilidad}`}><i aria-hidden="true" />{DISP[p.disponibilidad]}</span>
        </div>
        <div className="tarjeta-producto-cuerpo">
          {p.linea && <span className="tarjeta-producto-linea">{p.linea}</span>}
          <h3 className="tarjeta-producto-nombre">{p.nombre}</h3>
          <span className="tarjeta-producto-codigo">
            <span>Cód. <b>{p.codigo}</b></span>
            {p.contenido && <span>{p.contenido}</span>}
          </span>
        </div>
      </Link>
      <AgregarRapido p={p} />
    </article>
  );
}
