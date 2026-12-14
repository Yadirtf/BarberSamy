'use client';

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ayudaPara, type PasoRecorrido } from './contenido';

/**
 * Modo guiado del panel.
 * - Botón "¿Ayuda?" fijo abajo a la derecha: explica la pantalla actual con preguntas frecuentes.
 * - Recorrido guiado: ilumina cada parte de la pantalla y la explica en un globo, paso a paso.
 * - Consejos (<Consejo>): cajitas con pistas dentro de cada pantalla; se ven solo con el modo guiado.
 * El modo guiado viene encendido la primera vez y la preferencia se guarda en este navegador.
 */
const CLAVE_MODO = 'panel:modo-guiado';
const CLAVE_VISTOS = 'panel:recorridos-vistos';

type Ctx = { guiado: boolean; cambiarGuiado: (v: boolean) => void; abrirAyuda: () => void; empezarRecorrido: () => void };
const ContextoGuia = createContext<Ctx>({ guiado: false, cambiarGuiado: () => {}, abrirAyuda: () => {}, empezarRecorrido: () => {} });
export const useGuia = () => useContext(ContextoGuia);

function leer(clave: string): string | null { try { return localStorage.getItem(clave); } catch { return null; } }
function guardar(clave: string, v: string) { try { localStorage.setItem(clave, v); } catch { /* modo privado */ } }

/** Busca el elemento visible marcado con data-guia="…". */
function buscar(donde: string): HTMLElement | null {
  const nodos = document.querySelectorAll<HTMLElement>(`[data-guia="${donde}"]`);
  for (const n of nodos) if (n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden') return n;
  return null;
}

export function GuiaProvider({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  const ayuda = useMemo(() => ayudaPara(ruta), [ruta]);
  const [guiado, setGuiado] = useState(false);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [pasos, setPasos] = useState<PasoRecorrido[] | null>(null);

  useEffect(() => { setGuiado(leer(CLAVE_MODO) !== '0'); }, []);

  const cambiarGuiado = useCallback((v: boolean) => { setGuiado(v); guardar(CLAVE_MODO, v ? '1' : '0'); }, []);
  const empezarRecorrido = useCallback(() => {
    setPanelAbierto(false);
    const visibles = ayuda.recorrido.filter((p) => buscar(p.donde));
    if (visibles.length) setPasos(visibles);
  }, [ayuda]);

  // Primera visita a una pantalla con recorrido propio y modo guiado encendido: arranca solo.
  useEffect(() => {
    if (leer(CLAVE_MODO) === '0' || ayuda.recorrido.length < 3) return;
    const vistos: string[] = JSON.parse(leer(CLAVE_VISTOS) || '[]');
    if (vistos.includes(ayuda.titulo)) return;
    const t = setTimeout(() => {
      const visibles = ayuda.recorrido.filter((p) => buscar(p.donde));
      if (!visibles.length) return;
      guardar(CLAVE_VISTOS, JSON.stringify([...vistos, ayuda.titulo]));
      setPasos(visibles);
    }, 700);
    return () => clearTimeout(t);
  }, [ayuda]);

  useEffect(() => { setPanelAbierto(false); setPasos(null); }, [ruta]);

  const ctx = useMemo(() => ({ guiado, cambiarGuiado, abrirAyuda: () => setPanelAbierto(true), empezarRecorrido }), [guiado, cambiarGuiado, empezarRecorrido]);

  return (
    <ContextoGuia.Provider value={ctx}>
      {children}
      <button type="button" className="guia-boton" data-guia="boton-ayuda" onClick={() => setPanelAbierto(true)} aria-haspopup="dialog">
        <span aria-hidden="true">?</span> Ayuda
      </button>
      {panelAbierto && <PanelAyuda alCerrar={() => setPanelAbierto(false)} />}
      {pasos && <Recorrido pasos={pasos} alTerminar={() => setPasos(null)} />}
    </ContextoGuia.Provider>
  );
}

/** Pista dentro de una pantalla. Solo se ve con el modo guiado encendido. */
export function Consejo({ children, titulo = 'Consejo' }: { children: React.ReactNode; titulo?: string }) {
  const { guiado } = useGuia();
  if (!guiado) return null;
  return (
    <aside className="consejo" role="note">
      <span className="consejo-icono" aria-hidden="true">✦</span>
      <div><b>{titulo}</b> {children}</div>
    </aside>
  );
}

/** Interruptor del modo guiado (va en el menú). */
export function InterruptorGuiado() {
  const { guiado, cambiarGuiado } = useGuia();
  return (
    <label className="interruptor-guiado">
      <input type="checkbox" checked={guiado} onChange={(e) => cambiarGuiado(e.target.checked)} />
      <span className="interruptor-pista" aria-hidden="true"><span /></span>
      Modo guiado
    </label>
  );
}

function PanelAyuda({ alCerrar }: { alCerrar: () => void }) {
  const ruta = usePathname();
  const ayuda = ayudaPara(ruta);
  const { guiado, cambiarGuiado, empezarRecorrido } = useGuia();
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') alCerrar(); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [alCerrar]);

  return (
    <div className="guia-fondo" onClick={alCerrar}>
      <section className="guia-panel" role="dialog" aria-modal="true" aria-labelledby="guia-titulo" onClick={(e) => e.stopPropagation()}>
        <header className="guia-panel-cabeza">
          <div>
            <p className="sobretitulo">Ayuda · {ayuda.titulo}</p>
            <h2 id="guia-titulo">¿En qué te ayudo?</h2>
          </div>
          <button type="button" className="btn btn-icono" onClick={alCerrar} aria-label="Cerrar ayuda">✕</button>
        </header>
        <p className="guia-resumen">{ayuda.resumen}</p>
        <button type="button" className="btn btn-primario btn-bloque" onClick={empezarRecorrido}>▶ Muéstrame esta pantalla paso a paso</button>

        {ayuda.preguntas.length > 0 && (
          <>
            <h3 className="guia-subtitulo">Preguntas frecuentes</h3>
            <div className="guia-preguntas">
              {ayuda.preguntas.map((p) => (
                <details key={p.pregunta}>
                  <summary>{p.pregunta}</summary>
                  <ol>{p.pasos.map((x) => <li key={x}>{x}</li>)}</ol>
                </details>
              ))}
            </div>
          </>
        )}

        <div className="guia-pie">
          <label className="check">
            <input type="checkbox" checked={guiado} onChange={(e) => cambiarGuiado(e.target.checked)} />
            Mostrar consejos en cada pantalla (modo guiado)
          </label>
          <p className="ayuda">¿Algo no funciona? Escríbele a quien te instaló el panel y cuéntale en qué pantalla estabas.</p>
        </div>
      </section>
    </div>
  );
}

type Caja = { top: number; left: number; width: number; height: number };

function Recorrido({ pasos, alTerminar }: { pasos: PasoRecorrido[]; alTerminar: () => void }) {
  const [i, setI] = useState(0);
  const [caja, setCaja] = useState<Caja | null>(null);
  const paso = pasos[i];
  const ultimo = i === pasos.length - 1;

  const medir = useCallback(() => {
    const el = buscar(paso.donde);
    if (!el) { setCaja(null); return; }
    const r = el.getBoundingClientRect();
    const m = 8;
    setCaja({ top: r.top - m, left: r.left - m, width: r.width + m * 2, height: r.height + m * 2 });
  }, [paso]);

  useLayoutEffect(() => {
    const el = buscar(paso.donde);
    if (el) {
      const r = el.getBoundingClientRect();
      const cabe = r.top >= 0 && r.bottom <= window.innerHeight;
      if (!cabe) el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? 'start' : 'center', behavior: 'smooth' });
    }
    medir();
    const t = setTimeout(medir, 450);
    window.addEventListener('resize', medir);
    window.addEventListener('scroll', medir, true);
    return () => { clearTimeout(t); window.removeEventListener('resize', medir); window.removeEventListener('scroll', medir, true); };
  }, [paso, medir]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') alTerminar();
      if (e.key === 'ArrowRight' && !ultimo) setI((x) => x + 1);
      if (e.key === 'ArrowLeft' && i > 0) setI((x) => x - 1);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [alTerminar, ultimo, i]);

  // El globo va debajo del elemento si hay sitio; si no, encima. En celular, abajo fijo.
  const estiloGlobo: React.CSSProperties = {};
  if (caja && typeof window !== 'undefined' && window.innerWidth >= 700) {
    const ancho = 360;
    const left = Math.min(Math.max(12, caja.left), window.innerWidth - ancho - 12);
    const abajo = window.innerHeight - (caja.top + caja.height);
    if (abajo > 230) Object.assign(estiloGlobo, { top: caja.top + caja.height + 12, left });
    else if (caja.top > 230) Object.assign(estiloGlobo, { bottom: window.innerHeight - caja.top + 12, left });
    else Object.assign(estiloGlobo, { bottom: 24, left });
  }

  return (
    <div className="recorrido" role="dialog" aria-modal="true" aria-live="polite" aria-label="Recorrido guiado">
      {caja
        ? <div className="recorrido-foco" style={caja} />
        : <div className="recorrido-velo" />}
      <div className={`recorrido-globo ${Object.keys(estiloGlobo).length ? '' : 'recorrido-globo-abajo'}`} style={estiloGlobo}>
        <p className="recorrido-cuenta">Paso {i + 1} de {pasos.length}</p>
        <h3>{paso.titulo}</h3>
        <p>{paso.texto}</p>
        <div className="recorrido-botones">
          <button type="button" className="btn btn-chico recorrido-salir" onClick={alTerminar}>Salir</button>
          <span className="fila" style={{ gap: 6 }}>
            {i > 0 && <button type="button" className="btn btn-chico" onClick={() => setI(i - 1)}>← Atrás</button>}
            <button type="button" className="btn btn-chico btn-primario" onClick={() => (ultimo ? alTerminar() : setI(i + 1))} autoFocus>
              {ultimo ? '¡Entendido!' : 'Siguiente →'}
            </button>
          </span>
        </div>
        <div className="recorrido-puntos" aria-hidden="true">{pasos.map((_, k) => <span key={k} className={k === i ? 'activo' : ''} />)}</div>
      </div>
    </div>
  );
}
