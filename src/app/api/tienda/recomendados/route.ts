import { NextResponse } from 'next/server';
import { tiendaCache } from '@/servidor/cache';
import { errorJson } from '@/servidor/respuestas';
import { aTarjeta } from '@/ui/tienda/tarjeta';

/**
 * Páginas siguientes de "Te puede encantar" (scroll infinito de la ficha de producto).
 * GET /api/tienda/recomendados?slug=labial-x&pagina=2 → { items, hayMas }
 */
export async function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams;
    const slug = (q.get('slug') ?? '').slice(0, 120);
    const pagina = Math.max(1, parseInt(q.get('pagina') ?? '1', 10) || 1);
    if (!slug) return NextResponse.json({ items: [], hayMas: false });
    const [res, revistas] = await Promise.all([tiendaCache.recomendados(slug, pagina), tiendaCache.revistas()]);
    return NextResponse.json(
      { items: res.items.map((p) => aTarjeta(p, revistas)), hayMas: res.hayMas, pagina: res.pagina },
      { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=600' } },
    );
  } catch (e) {
    return errorJson(e);
  }
}
