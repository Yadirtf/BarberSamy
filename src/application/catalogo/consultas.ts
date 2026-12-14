import type { Categoria } from '@/domain/catalogo/categoria';
import type { Disponibilidad, Producto } from '@/domain/catalogo/producto';
import { baseRecomendacion, semillaDelDia } from '@/domain/catalogo/recomendacion';
import type { Revista } from '@/domain/catalogo/revista';
import type { Dependencias, FiltroProductos, Pagina } from '../puertos';

type D = Pick<Dependencias, 'productos' | 'revistas' | 'categorias' | 'campanas' | 'reloj'>;

export const POR_PAGINA_TIENDA = 24;
export const POR_PAGINA_RECOMENDADOS = 12;
/** Tope de páginas de recomendaciones (12 × 40 = 480 productos): suficiente para "infinito". */
export const MAX_PAGINAS_RECOMENDADOS = 40;

export const ORDENES_TIENDA = ['destacados', 'recientes', 'nombre'] as const;
export type OrdenTienda = (typeof ORDENES_TIENDA)[number];
export const ETIQUETA_ORDEN: Record<OrdenTienda, string> = { destacados: 'Destacados', recientes: 'Lo más nuevo', nombre: 'Nombre (A-Z)' };

export interface FiltroTienda {
  revista?: string;
  categoria?: string;
  disponibilidad?: Disponibilidad;
  texto?: string;
  pagina?: number;
  /** Por defecto "destacados". */
  orden?: OrdenTienda;
}

/** Cantidades para los filtros: cada grupo cuenta con los demás filtros puestos, pero sin el suyo. */
export interface FacetasTienda {
  revistas: Record<string, number>;
  /** Por id de categoría; una madre suma sus subcategorías. */
  categorias: Record<string, number>;
  disponibilidad: Record<string, number>;
}

export interface ResultadoTienda extends Pagina<Producto> {
  revista: Revista | null;
  categoria: Categoria | null;
}

/** Consultas de solo lectura para la tienda pública. Nunca devuelven productos ocultos ni de revistas inactivas. */
export function consultasTienda(d: D) {
  async function revistasActivas(): Promise<Revista[]> {
    return d.revistas.listar({ soloActivas: true });
  }

  /** Traduce el filtro de la tienda (slugs) al de los repositorios (ids). Null si pide algo que no existe. */
  async function resolver(f: FiltroTienda) {
    const [activas, categorias] = await Promise.all([revistasActivas(), d.categorias.listar()]);
    const revista = f.revista ? activas.find((r) => r.slug === f.revista) ?? null : null;
    const categoria = f.categoria ? categorias.find((c) => c.slug === f.categoria) ?? null : null;
    const valido = !((f.revista && !revista) || (f.categoria && !categoria));
    const filtro: FiltroProductos = {
      soloVisiblesTienda: true,
      revistaIdsActivas: activas.map((r) => r.id),
      revistaId: revista?.id,
      // Una categoría madre incluye a sus subcategorías.
      categoriaIds: categoria ? [categoria.id, ...categorias.filter((c) => c.padreId === categoria.id).map((c) => c.id)] : undefined,
      disponibilidad: f.disponibilidad,
      texto: f.texto?.trim() || undefined,
    };
    return { valido, filtro, revista, categoria, categorias };
  }

  async function buscar(f: FiltroTienda): Promise<ResultadoTienda> {
    const { valido, filtro, revista, categoria } = await resolver(f);
    const pagina = Math.max(1, Math.floor(f.pagina ?? 1));
    if (!valido) return { items: [], total: 0, pagina, porPagina: POR_PAGINA_TIENDA, revista, categoria };
    // Los destacados se mezclan distinto cada día para que la vitrina no muestre siempre lo mismo.
    const res = await d.productos.buscar(filtro, pagina, POR_PAGINA_TIENDA, f.orden ?? 'destacados', semillaDelDia(d.reloj.ahora()));
    return { ...res, revista, categoria };
  }

  async function facetas(f: FiltroTienda): Promise<FacetasTienda> {
    const { valido, filtro, categorias } = await resolver(f);
    if (!valido) return { revistas: {}, categorias: {}, disponibilidad: {} };
    const [porRevista, porCategoria, porDisp] = await Promise.all([
      d.productos.contarPor({ ...filtro, revistaId: undefined }, 'revistaId'),
      d.productos.contarPor({ ...filtro, categoriaIds: undefined }, 'categoriaIds'),
      d.productos.contarPor({ ...filtro, disponibilidad: undefined }, 'disponibilidad'),
    ]);
    // Una madre cuenta los productos suyos y los de sus hijas (un producto con dos hijas cuenta dos veces: es un aproximado).
    const cats: Record<string, number> = { ...porCategoria };
    for (const c of categorias) {
      if (c.padreId && porCategoria[c.id]) cats[c.padreId] = (cats[c.padreId] ?? 0) + porCategoria[c.id];
    }
    return { revistas: porRevista, categorias: cats, disponibilidad: porDisp };
  }

  /**
   * "Te puede encantar": productos parecidos al de la ficha, de todas las revistas,
   * sin importar si están en el local o por pedido (los agotados van al final).
   */
  async function recomendados(slug: string, pagina = 1) {
    const p = await d.productos.porSlug(slug);
    const porPagina = POR_PAGINA_RECOMENDADOS;
    const numero = Math.min(MAX_PAGINAS_RECOMENDADOS, Math.max(1, Math.floor(pagina)));
    if (!p || !p.visibleTienda) return { items: [], total: 0, pagina: numero, porPagina, hayMas: false };
    const [activas, categorias] = await Promise.all([revistasActivas(), d.categorias.listar()]);
    const res = await d.productos.recomendados(
      baseRecomendacion(p, categorias),
      { soloVisiblesTienda: true, revistaIdsActivas: activas.map((r) => r.id) },
      numero,
      porPagina,
    );
    const hayMas = numero < MAX_PAGINAS_RECOMENDADOS && numero * porPagina < res.total;
    return { ...res, hayMas };
  }

  async function producto(slug: string) {
    const p = await d.productos.porSlug(slug);
    if (!p || !p.visibleTienda) return null;
    const revista = await d.revistas.porId(p.revistaId);
    if (!revista || !revista.activa) return null;
    const [categorias, campana] = await Promise.all([
      d.categorias.listar(),
      p.campanaId ? d.campanas.porId(p.campanaId) : Promise.resolve(null),
    ]);
    return { producto: p, revista, campana, categorias: categorias.filter((c) => p.categoriaIds.includes(c.id)) };
  }

  /** Verifica el carrito: devuelve el estado actual de cada producto para avisar al cliente si alguno salió. */
  async function verificarCarrito(ids: string[]) {
    const productos = await d.productos.porIds(ids.slice(0, 100));
    const activas = new Set((await revistasActivas()).map((r) => r.id));
    return productos.map((p) => ({
      id: p.id,
      disponible: p.visibleTienda && p.disponibilidad !== 'agotado' && activas.has(p.revistaId),
      disponibilidad: p.disponibilidad,
      nombre: p.nombre,
    }));
  }

  return { revistasActivas, buscar, facetas, recomendados, producto, verificarCarrito };
}
