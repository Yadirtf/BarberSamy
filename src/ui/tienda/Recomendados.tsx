'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TarjetaProducto } from './TarjetaProducto';
import type { DatosTarjeta } from './tarjeta';

/**
 * "Te puede encantar": parte con la primera página que ya trae el servidor y va pidiendo
 * más a /api/tienda/recomendados a medida que el cliente baja (IntersectionObserver),
 * sin botones. Si una carga falla, deja un botón para reintentar.
 */
export function Recomendados({ slug, iniciales, hayMasInicial }: { slug: string; iniciales: DatosTarjeta[]; hayMasInicial: boolean }) {
  const [items, setItems] = useState(iniciales);
  const [pagina, setPagina] = useState(1);
  const [hayMas, setHayMas] = useState(hayMasInicial);
  const [estado, setEstado] = useState<'listo' | 'cargando' | 'error'>('listo');
  const centinela = useRef<HTMLDivElement>(null);
  const ocupado = useRef(false);

  // Al pasar de un producto a otro (navegación del cliente) se reinicia la lista.
  useEffect(() => {
    setItems(iniciales);
    setPagina(1);
    setHayMas(hayMasInicial);
    setEstado('listo');
  }, [slug, iniciales, hayMasInicial]);

  const cargar = useCallback(async () => {
    if (ocupado.current || !hayMas) return;
    ocupado.current = true;
    setEstado('cargando');
    try {
      const r = await fetch(`/api/tienda/recomendados?${new URLSearchParams({ slug, pagina: String(pagina + 1) })}`);
      if (!r.ok) throw new Error(String(r.status));
      const datos = (await r.json()) as { items: DatosTarjeta[]; hayMas: boolean };
      setItems((prev) => {
        const vistos = new Set(prev.map((p) => p.id));
        return [...prev, ...datos.items.filter((p) => !vistos.has(p.id))];
      });
      setPagina((p) => p + 1);
      setHayMas(datos.hayMas && datos.items.length > 0);
      setEstado('listo');
    } catch {
      setEstado('error');
    } finally {
      ocupado.current = false;
    }
  }, [slug, pagina, hayMas]);

  useEffect(() => {
    const el = centinela.current;
    if (!el || !hayMas || estado === 'error') return;
    const obs = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) void cargar(); }, { rootMargin: '900px 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [cargar, hayMas, estado]);

  if (!items.length) return null;
  return (
    <>
      <div className="rejilla-productos">
        {items.map((p) => <TarjetaProducto key={p.id} p={p} />)}
        {estado === 'cargando' && Array.from({ length: 4 }, (_, i) => <div key={`s${i}`} className="tarjeta-esqueleto" aria-hidden="true" />)}
      </div>
      <div ref={centinela} className="recomendados-fin" aria-live="polite">
        {estado === 'error' && (
          <button type="button" className="btn" onClick={() => { setEstado('listo'); void cargar(); }}>No se pudieron cargar más. Reintentar</button>
        )}
        {!hayMas && <p className="suave pequeno">Llegaste al final. <a href="/productos" className="realce">Ver todo el catálogo</a></p>}
      </div>
    </>
  );
}
