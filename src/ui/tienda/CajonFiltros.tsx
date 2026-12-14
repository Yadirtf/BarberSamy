'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/**
 * Columna de filtros. En computador es una barra lateral fija; en el celular se abre como
 * un panel desde abajo con el botón "Filtros". Se cierra sola al elegir un filtro (cambia la URL),
 * con la ✕, tocando fuera, con la tecla Escape o si la pantalla pasa a tamaño computador.
 */
export function CajonFiltros({ panel, activos, total, children }: { panel: React.ReactNode; activos: number; total: number; children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const ruta = usePathname();
  const params = useSearchParams().toString();
  const cerrar = useRef<HTMLButtonElement>(null);

  useEffect(() => { setAbierto(false); }, [ruta, params]);
  useEffect(() => {
    if (!abierto) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cerrar.current?.focus();
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', tecla);
    // Si la pantalla pasa a tamaño computador (girar la tablet), el panel vuelve a ser columna: se cierra
    // para no dejar la página sin poder desplazarse. 980px es el mismo corte del CSS.
    const escritorio = window.matchMedia('(min-width: 980px)');
    const alCambiar = () => { if (escritorio.matches) setAbierto(false); };
    escritorio.addEventListener('change', alCambiar);
    return () => { document.body.style.overflow = previo; window.removeEventListener('keydown', tecla); escritorio.removeEventListener('change', alCambiar); };
  }, [abierto]);

  return (
    <div className="catalogo-cuerpo">
      <div className={`filtros-fondo${abierto ? ' visible' : ''}`} onClick={() => setAbierto(false)} aria-hidden="true" />
      <aside className={`filtros-panel${abierto ? ' abierto' : ''}`} aria-label="Filtros" id="panel-filtros">
        <div className="filtros-panel-cabecera">
          <b>Filtrar</b>
          <button ref={cerrar} type="button" className="btn btn-icono btn-chico" onClick={() => setAbierto(false)} aria-label="Cerrar filtros">✕</button>
        </div>
        <div className="filtros-panel-cuerpo">{panel}</div>
        <div className="filtros-panel-pie">
          <button type="button" className="btn btn-primario btn-bloque" onClick={() => setAbierto(false)}>
            Ver {total.toLocaleString('es-CO')} {total === 1 ? 'producto' : 'productos'}
          </button>
        </div>
      </aside>
      <div className="catalogo-resultados">
        <button type="button" className="boton-filtros" onClick={() => setAbierto(true)} aria-expanded={abierto} aria-controls="panel-filtros">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
          Filtros{activos > 0 && <span className="boton-filtros-n">{activos}</span>}
        </button>
        {children}
      </div>
    </div>
  );
}
