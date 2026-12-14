import type { Disponibilidad, Producto } from '@/domain/catalogo/producto';
import type { Revista } from '@/domain/catalogo/revista';
import { urlsPublicas } from '@/infrastructure/cloudinary/urls';

/**
 * Lo justo para pintar una tarjeta de producto (y agregarlo al pedido desde ella).
 * Es liviano a propósito: viaja en el JSON del scroll infinito de recomendaciones.
 */
export interface DatosTarjeta {
  id: string;
  slug: string;
  nombre: string;
  codigo: string;
  contenido: string | null;
  linea: string | null;
  etiqueta: string | null;
  color: string;
  disponibilidad: Disponibilidad;
  imagen: string | null;
  mini: string | null;
  revista: { id: string; nombre: string; color: string };
}

type RevistaMin = Pick<Revista, 'id' | 'nombre' | 'color'>;

export function aTarjeta(p: Producto, revistas: Map<string, RevistaMin> | RevistaMin[]): DatosTarjeta {
  const mapa = Array.isArray(revistas) ? new Map(revistas.map((r) => [r.id, r])) : revistas;
  const r = mapa.get(p.revistaId);
  return {
    id: p.id,
    slug: p.slug,
    nombre: p.nombre,
    codigo: p.codigo,
    contenido: p.contenido,
    linea: p.linea,
    etiqueta: p.etiqueta,
    color: p.color,
    disponibilidad: p.disponibilidad,
    imagen: urlsPublicas.imagen(p.imagenes[0], 500) ?? urlsPublicas.posterVideo(p.video, 500),
    mini: urlsPublicas.imagen(p.imagenes[0], 160),
    revista: { id: p.revistaId, nombre: r?.nombre ?? '', color: r?.color ?? '#999999' },
  };
}
