'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { accionDeshacerMasivo, accionVisibilidadMasiva, type FiltroMasivo } from '@/app/admin/acciones';

type Campo = 'visibleTienda' | 'visibleTV';
type Pendiente = { campo: Campo; valor: boolean };
type Hecho = { campo: Campo; valor: boolean; cambiados: number; lote: string; deshecho?: number };

const LUGAR: Record<Campo, string> = { visibleTienda: 'la tienda', visibleTV: 'el televisor' };
const n = (x: number) => x.toLocaleString('es-CO');

/**
 * "Cambiar todos los de esta lista": muestra u oculta, en la tienda o en el TV, exactamente los
 * productos del filtro actual. Pide confirmar con el número y deja deshacer.
 */
export function CambioMasivo({ filtro, total, alcance, compacto = false }: { filtro: FiltroMasivo; total: number; alcance: string; compacto?: boolean }) {
  const router = useRouter();
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [hecho, setHecho] = useState<Hecho | null>(null);
  const [error, setError] = useState('');
  const [ocupado, empezar] = useTransition();

  const aplicar = (p: Pendiente) => empezar(async () => {
    setError('');
    const r = await accionVisibilidadMasiva(filtro, p.campo, p.valor);
    setPendiente(null);
    if (!r.ok) { setError(r.mensaje); return; }
    setHecho({ ...p, cambiados: r.cambiados, lote: r.lote });
    router.refresh();
  });
  const deshacer = () => empezar(async () => {
    if (!hecho) return;
    const r = await accionDeshacerMasivo(hecho.campo, hecho.valor, hecho.lote);
    if (!r.ok) { setError(r.mensaje); return; }
    setHecho({ ...hecho, deshecho: r.cambiados });
    router.refresh();
  });

  const boton = (campo: Campo, valor: boolean) => (
    <button type="button" className={`btn btn-chico ${valor ? 'btn-mostrar' : 'btn-ocultar'}`} disabled={ocupado || !total}
      onClick={() => { setHecho(null); setPendiente({ campo, valor }); }}>
      {valor ? '👁 Mostrar todos' : '🚫 Ocultar todos'}
    </button>
  );

  return (
    <section className={compacto ? 'masivo' : 'tarjeta masivo'} data-guia="masivo" aria-labelledby="masivo-titulo">
      <div className="masivo-cabeza">
        <h2 id="masivo-titulo">Cambiar todos los de esta lista</h2>
        <p className="masivo-alcance">Afecta a <b>{n(total)} productos</b>: {alcance}</p>
      </div>

      {pendiente ? (
        <div className="masivo-confirmar" role="alertdialog" aria-live="assertive">
          <p>
            ¿Seguro? Vas a <b>{pendiente.valor ? 'MOSTRAR' : 'OCULTAR'}</b> en <b>{LUGAR[pendiente.campo]}</b> los {n(total)} productos de esta lista
            ({alcance}). {pendiente.campo === 'visibleTienda' ? 'El televisor' : 'La tienda'} no cambia.
          </p>
          <div className="fila">
            <button type="button" className="btn btn-primario btn-chico" disabled={ocupado} onClick={() => aplicar(pendiente)}>{ocupado ? 'Cambiando…' : 'Sí, cambiar'}</button>
            <button type="button" className="btn btn-chico" disabled={ocupado} onClick={() => setPendiente(null)}>No, cancelar</button>
          </div>
        </div>
      ) : (
        <div className="masivo-grupos">
          <div className="masivo-grupo"><span>🛍 En la tienda</span>{boton('visibleTienda', true)}{boton('visibleTienda', false)}</div>
          <div className="masivo-grupo"><span>📺 En el televisor</span>{boton('visibleTV', true)}{boton('visibleTV', false)}</div>
        </div>
      )}

      {hecho && (
        <p className={`aviso ${hecho.deshecho === undefined ? 'aviso-ok' : ''} fila entre`} role="status" style={{ margin: 0 }}>
          {hecho.deshecho === undefined
            ? <span>Listo: {hecho.cambiados ? `${n(hecho.cambiados)} productos ahora ${hecho.valor ? 'se muestran' : 'están ocultos'} en ${LUGAR[hecho.campo]}.` : `No hubo nada que cambiar: ya ${hecho.valor ? 'se mostraban' : 'estaban ocultos'}.`}</span>
            : <span>Deshecho: {n(hecho.deshecho)} productos volvieron a como estaban.</span>}
          {hecho.deshecho === undefined && hecho.cambiados > 0 && <button type="button" className="btn btn-chico" disabled={ocupado} onClick={deshacer}>↩ Deshacer</button>}
        </p>
      )}
      {error && <p className="aviso aviso-error" role="alert" style={{ margin: 0 }}>{error}</p>}
    </section>
  );
}
