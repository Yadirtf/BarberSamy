'use client';

import { useEffect, useState } from 'react';
import { carrito, useCarrito } from './carrito';
import type { DatosTarjeta } from './tarjeta';

/** Botón redondo de la tarjeta: agrega 1 unidad al pedido sin entrar a la ficha. */
export function AgregarRapido({ p }: { p: DatosTarjeta }) {
  const enPedido = useCarrito().items.find((i) => i.tipo === 'producto' && i.productoId === p.id);
  const [recien, setRecien] = useState(false);
  useEffect(() => {
    if (!recien) return;
    const t = setTimeout(() => setRecien(false), 1400);
    return () => clearTimeout(t);
  }, [recien]);

  if (p.disponibilidad === 'agotado') return null;
  return (
    <button
      type="button"
      className={`agregar-rapido${recien ? ' listo' : ''}${enPedido ? ' en-pedido' : ''}`}
      aria-label={enPedido ? `Agregar otra unidad de ${p.nombre} (tienes ${enPedido.cantidad})` : `Agregar ${p.nombre} al pedido`}
      title={enPedido ? `Tienes ${enPedido.cantidad} en tu pedido` : 'Agregar al pedido'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        carrito.agregar({
          tipo: 'producto',
          productoId: p.id,
          slug: p.slug,
          nombre: p.nombre,
          codigo: p.codigo,
          revistaId: p.revista.id,
          revistaNombre: p.revista.nombre,
          imagen: p.mini,
          disponibilidad: p.disponibilidad,
          cantidad: 1,
        });
        setRecien(true);
      }}
    >
      {recien ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      )}
      {enPedido && !recien && <span className="agregar-rapido-n">{enPedido.cantidad}</span>}
    </button>
  );
}
