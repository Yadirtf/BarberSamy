import Link from 'next/link';

/** Paginación numerada: 1 … 4 5 [6] 7 8 … 20, con anterior y siguiente. */
export function Paginacion({ pagina, total, porPagina, href }: { pagina: number; total: number; porPagina: number; href: (p: number) => string }) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  if (paginas <= 1) return null;
  const numeros: (number | '…')[] = [];
  for (let i = 1; i <= paginas; i++) {
    if (i === 1 || i === paginas || Math.abs(i - pagina) <= 1) numeros.push(i);
    else if (numeros[numeros.length - 1] !== '…') numeros.push('…');
  }
  return (
    <nav className="paginacion" aria-label="Páginas">
      {pagina > 1 ? <Link className="paginacion-flecha" href={href(Math.min(pagina - 1, paginas))} aria-label="Página anterior">←</Link> : <span className="paginacion-flecha inactiva" aria-hidden="true">←</span>}
      {numeros.map((x, i) =>
        x === '…' ? <span key={`e${i}`} className="paginacion-puntos">…</span> : (
          <Link key={x} href={href(x)} className={x === pagina ? 'activa' : ''} aria-current={x === pagina ? 'page' : undefined}>{x}</Link>
        ),
      )}
      {pagina < paginas ? <Link className="paginacion-flecha" href={href(pagina + 1)} aria-label="Página siguiente">→</Link> : <span className="paginacion-flecha inactiva" aria-hidden="true">→</span>}
    </nav>
  );
}
