import type { Categoria } from './categoria';
import type { Producto } from './producto';
import { normalizarBusqueda } from '../shared/texto';

/**
 * Reglas de "Te puede encantar" en la ficha de un producto.
 *
 * Se recomienda por lo que el producto ES (su categoría y su tipo), sin importar la revista,
 * la campaña ni si está en el local: a quien mira un labial le interesan los labiales de todas
 * las marcas. Cada producto del catálogo recibe una afinidad y se muestran de mayor a menor;
 * cuando se acaban los parecidos sigue el resto del catálogo, así el scroll nunca termina en seco.
 *
 *  5  misma subcategoría y mismo tipo ("Labial ..." en Labios)
 *  4  misma subcategoría (o misma categoría si el producto no tiene subcategoría)
 *  3  misma familia: otra subcategoría de la misma categoría madre (Ojos o Rostro para un labial)
 *  2  mismo tipo de producto por el nombre, aunque no tenga categoría ("Perfume ...", "Crema ...")
 *  0  el resto del catálogo
 *
 * Dentro de cada nivel se alternan las revistas (una de cada una) y van primero los que tienen
 * foto y los que están en el local. El orden varía según el producto (semilla), para que dos
 * labiales distintos no recomienden exactamente la misma lista.
 */
export const AFINIDAD = { tipoYSub: 5, sub: 4, familia: 3, tipo: 2, resto: 0 } as const;

export interface BaseRecomendacion {
  /** El producto que se está viendo (no se recomienda a sí mismo). */
  excluirId: string;
  /** Categorías exactas del producto. */
  categoriaIds: string[];
  /** Categorías madre de las del producto y todas sus hijas. */
  familiaIds: string[];
  /** Primera palabra significativa del nombre, normalizada ("labial", "perfume"). Null si no hay. */
  tipo: string | null;
  /** Mezcla el orden dentro de cada nivel; normalmente el id del producto. */
  semilla: string;
}

/** Palabras de relleno que no dicen qué es el producto. */
const VACIAS = new Set(['set', 'kit', 'mini', 'nuevo', 'nueva', 'gran', 'super', 'the', 'de', 'del', 'la', 'el', 'los', 'las', 'para', 'con', 'y', 'en', 'tu', 'mi', 'pack', 'duo', 'trio', 'edicion', 'especial', 'limitada']);

/** "Labial Líquido Mate Infini" → "labial"; "Set Perfume ..." → "perfume". */
export function tipoDeProducto(nombre: string): string | null {
  const palabras = normalizarBusqueda(nombre).split(/[^a-z0-9ñ]+/).filter(Boolean);
  for (const w of palabras.slice(0, 3)) {
    if (w.length >= 4 && !VACIAS.has(w) && !/^\d/.test(w)) return w;
  }
  return null;
}

/** Arma la base de la recomendación de un producto con el árbol de categorías. */
export function baseRecomendacion(p: Producto, categorias: Categoria[]): BaseRecomendacion {
  const propias = categorias.filter((c) => p.categoriaIds.includes(c.id));
  const madres = new Set(propias.map((c) => c.padreId ?? c.id));
  const familiaIds = categorias.filter((c) => madres.has(c.id) || (c.padreId && madres.has(c.padreId))).map((c) => c.id);
  return { excluirId: p.id, categoriaIds: p.categoriaIds, familiaIds, tipo: tipoDeProducto(p.nombre), semilla: p.id };
}

/** Afinidad de un candidato (misma regla que aplica la base de datos). */
export function afinidad(base: BaseRecomendacion, c: Pick<Producto, 'categoriaIds' | 'nombre'>): number {
  const sub = c.categoriaIds.some((id) => base.categoriaIds.includes(id));
  const tipo = !!base.tipo && normalizarBusqueda(c.nombre).startsWith(base.tipo);
  if (sub && tipo) return AFINIDAD.tipoYSub;
  if (sub) return AFINIDAD.sub;
  if (c.categoriaIds.some((id) => base.familiaIds.includes(id))) return AFINIDAD.familia;
  if (tipo) return AFINIDAD.tipo;
  return AFINIDAD.resto;
}

/**
 * Semilla que cambia una vez al día a la medianoche de Colombia (UTC-5): con ella el orden
 * "destacados" y las fotos de las categorías se mezclan distinto cada 24 horas, pero durante
 * el día se mantienen (la paginación no repite ni salta productos).
 */
export function semillaDelDia(fecha: Date): string {
  return new Date(fecha.getTime() - 5 * 3600_000).toISOString().slice(0, 10);
}

/** Elige un elemento de la lista según la semilla (el mismo todo el día, otro al día siguiente). */
export function elegirSegun<T>(items: T[], semilla: string): T | undefined {
  return items.length ? items[hashTexto(semilla) % items.length] : undefined;
}

/** Hash corto y estable (FNV-1a) para mezclar sin aleatoriedad real: la misma página siempre trae lo mismo. */
export function hashTexto(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * Orden "destacados" de la tienda: primero lo que se puede pedir y tiene foto, alternando
 * revistas para que la vitrina no muestre 300 productos seguidos de la misma marca. Dentro de
 * cada revista van primero los del local y luego un orden mezclado estable (`mezcla`).
 * `nivel` permite ordenar antes por afinidad (recomendaciones); en el listado es 0 para todos.
 */
export function ordenarDestacados<T extends Pick<Producto, 'id' | 'revistaId' | 'imagenes' | 'disponibilidad'>>(
  items: T[],
  nivel: (p: T) => number = () => 0,
  mezcla: (p: T) => number = (p) => hashTexto(p.id),
): T[] {
  const clave = (p: T) => ({
    n: nivel(p),
    ago: p.disponibilidad === 'agotado' ? 1 : 0,
    foto: p.imagenes.some((m) => m.tipo === 'imagen') ? 1 : 0,
    vit: p.disponibilidad === 'vitrina' ? 1 : 0,
  });
  const datos = items.map((p) => ({ p, k: clave(p) }));
  // Rango dentro de cada revista y nivel: el 1.º de cada revista, luego el 2.º de cada una, etc.
  const grupos = new Map<string, typeof datos>();
  for (const d of datos) {
    const g = `${d.k.n}|${d.k.ago}|${d.k.foto}|${d.p.revistaId}`;
    if (!grupos.has(g)) grupos.set(g, []);
    grupos.get(g)!.push(d);
  }
  const rango = new Map<T, number>();
  for (const g of grupos.values()) {
    g.sort((a, b) => b.k.vit - a.k.vit || mezcla(a.p) - mezcla(b.p) || a.p.id.localeCompare(b.p.id));
    g.forEach((d, i) => rango.set(d.p, i));
  }
  return datos
    .sort((a, b) => b.k.n - a.k.n || a.k.ago - b.k.ago || b.k.foto - a.k.foto || rango.get(a.p)! - rango.get(b.p)! || a.p.revistaId.localeCompare(b.p.revistaId))
    .map((d) => d.p);
}
