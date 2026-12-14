'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { accionDeshacerMasivo, accionGuardarTV, accionVisibilidadMasiva } from '@/app/admin/acciones';
import type { AjustesTV, ModoMezcla } from '@/domain/configuracion';
import { BotonEnviar, Mensaje } from '@/ui/admin/Formulario';

type ProductoTV = { id: string; nombre: string; codigo: string; vitrina: boolean; tieneMedio: boolean; miniatura: string | null };
type RevistaTV = { id: string; nombre: string; color: string; activa: boolean; total: number; productos: ProductoTV[] };

function mover<T>(arr: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const c = [...arr];
  [c[i], c[j]] = [c[j], c[i]];
  return c;
}

/** Las 5 formas de armar cada vuelta del TV (el TV baraja de nuevo en cada vuelta). */
const MEZCLAS: { valor: ModoMezcla; icono: string; titulo: string; texto: string; muestra: (string | 'P')[] }[] = [
  { valor: 'orden', icono: '☰', titulo: 'En orden', texto: 'Revista por revista, en el orden de la lista, con su portada.', muestra: ['P', 'a', 'a', 'a', 'P', 'b', 'b', 'b'] },
  { valor: 'revistas', icono: '⇅', titulo: 'Revistas al azar', texto: 'Cada vuelta las revistas salen en distinto orden. Sus productos, en orden.', muestra: ['P', 'b', 'b', 'b', 'P', 'a', 'a', 'a'] },
  { valor: 'productos', icono: '⤨', titulo: 'Productos al azar', texto: 'Revistas en orden, pero sus productos salen mezclados cada vez.', muestra: ['P', 'a', 'a', 'a', 'P', 'b', 'b', 'b'] },
  { valor: 'intercalado', icono: '⇄', titulo: 'Intercalar revistas', texto: 'Un producto de cada revista por turno: Avon, Yanbal, Ésika, Avon…', muestra: ['a', 'b', 'c', 'a', 'b', 'c', 'a', 'b'] },
  { valor: 'todo', icono: '✦', titulo: 'Todo mezclado', texto: 'Todos los productos de todas las revistas, al azar. Cada pantalla dice de qué revista es.', muestra: ['b', 'a', 'a', 'c', 'b', 'c', 'a', 'b'] },
];
const COLORES_MUESTRA: Record<string, string> = { a: '#d81b60', b: '#c49a3c', c: '#2a9d8f' };

type Ultimo = { revistaId: string; valor: boolean; lote: string; cambiados: number; deshecho?: number };

/** Ordenar con botones ▲▼ en lugar de arrastrar: funciona igual de bien en el celular. */
export function AjustesTelevisor({ ajustes, revistas }: { ajustes: AjustesTV; revistas: RevistaTV[] }) {
  const router = useRouter();
  const [estado, accion] = useActionState(accionGuardarTV, null);
  const [a, setA] = useState({ ...ajustes, mezcla: ajustes.mezcla ?? 'orden', revistaIds: ajustes.revistaIds.filter((id) => revistas.some((r) => r.id === id)) });
  const [orden, setOrden] = useState<Record<string, string[]>>(() => Object.fromEntries(revistas.map((r) => [r.id, r.productos.map((p) => p.id)])));
  const [cambiados, setCambiados] = useState<Set<string>>(new Set());
  const [confirmar, setConfirmar] = useState<{ revistaId: string; valor: boolean } | null>(null);
  const [ultimo, setUltimo] = useState<Ultimo | null>(null);
  const [error, setError] = useState('');
  const [ocupado, empezar] = useTransition();
  const porId = new Map(revistas.map((r) => [r.id, r]));
  const fuera = revistas.filter((r) => !a.revistaIds.includes(r.id));

  // Tras "Mostrar / Ocultar todos" llegan productos nuevos: se respeta el orden que ya había
  // (aunque no esté guardado) y los nuevos van al final.
  useEffect(() => {
    setOrden((o) => Object.fromEntries(revistas.map((r) => {
      const ids = r.productos.map((p) => p.id);
      const antes = (o[r.id] ?? []).filter((id) => ids.includes(id));
      return [r.id, [...antes, ...ids.filter((id) => !antes.includes(id))]];
    })));
  }, [revistas]);

  const ordenar = (revistaId: string, i: number, d: number) => {
    setOrden((o) => ({ ...o, [revistaId]: mover(o[revistaId], i, d) }));
    setCambiados((s) => new Set(s).add(revistaId));
  };
  const masivo = (revistaId: string, valor: boolean) => empezar(async () => {
    setError('');
    const r = await accionVisibilidadMasiva({ revistaId }, 'visibleTV', valor);
    setConfirmar(null);
    if (!r.ok) { setError(r.mensaje); return; }
    setUltimo({ revistaId, valor, lote: r.lote, cambiados: r.cambiados });
    router.refresh();
  });
  const deshacer = () => empezar(async () => {
    if (!ultimo) return;
    const r = await accionDeshacerMasivo('visibleTV', ultimo.valor, ultimo.lote);
    if (!r.ok) { setError(r.mensaje); return; }
    setUltimo({ ...ultimo, deshecho: r.cambiados });
    router.refresh();
  });

  const ordenProductos = Object.fromEntries([...cambiados].filter((id) => orden[id]?.length).map((id) => [id, orden[id]]));
  const datos = { ajustes: a, ordenProductos };
  const conMedio = (id: string) => porId.get(id)?.productos.filter((p) => p.tieneMedio).length ?? 0;
  const totalProductos = a.revistaIds.reduce((s, id) => s + conMedio(id), 0);
  const porVuelta = a.revistaIds.reduce((s, id) => s + (a.maxPorRevista ? Math.min(conMedio(id), a.maxPorRevista) : conMedio(id)), 0);
  const portadas = a.mezcla === 'intercalado' || a.mezcla === 'todo' ? 0 : a.revistaIds.length;
  const minutos = Math.round(((porVuelta * a.segundosPorProducto) + portadas * a.segundosPortada) / 60);

  return (
    <form action={accion} className="pila">
      <input type="hidden" name="datos" value={JSON.stringify(datos)} />

      <section className="tarjeta" data-guia="tv-revistas">
        <div className="masivo-cabeza" style={{ marginBottom: 12 }}>
          <h2>Revistas en el TV</h2>
          <p className="masivo-alcance"><b>{totalProductos.toLocaleString('es-CO')}</b> productos con foto · cada vuelta dura unos <b>{minutos} min</b></p>
        </div>
        <ul className="orden-lista">
          {a.revistaIds.map((id, i) => {
            const r = porId.get(id)!;
            const n = r.productos.length;
            const pide = confirmar?.revistaId === id ? confirmar : null;
            return (
              <li key={id} className="tv-revista">
                <span className="tv-revista-punto" style={{ background: r.color }} />
                <div className="tv-revista-cuerpo">
                  <div className="tv-revista-fila">
                    <details className="nombre-revista">
                      <summary style={{ cursor: 'pointer' }}>
                        <b>{r.nombre}</b>{' '}
                        <span className="tv-contador">
                          <span className="barra-medida" aria-hidden="true"><span style={{ width: `${r.total ? Math.round((n / r.total) * 100) : 0}%` }} /></span>
                          {n} de {r.total} en el TV{!r.activa && ' · revista inactiva'}
                        </span>
                      </summary>
                      <ul className="orden-lista" style={{ marginTop: 8 }}>
                        {(orden[id] ?? []).map((pid, k) => {
                          const p = r.productos.find((x) => x.id === pid);
                          if (!p) return null;
                          return (
                            <li key={pid}>
                              {p.miniatura ? <img className="mini-foto" src={p.miniatura} alt="" loading="lazy" /> : <span className="mini-foto" />}
                              <span className="nombre">{p.nombre} <span className="suave pequeno">· {p.codigo}{p.vitrina ? ' · vitrina' : ''}{!p.tieneMedio ? ' · sin foto: no sale' : ''}</span></span>
                              <button type="button" className="btn btn-chico" onClick={() => ordenar(id, k, -1)} aria-label="Subir producto">▲</button>
                              <button type="button" className="btn btn-chico" onClick={() => ordenar(id, k, 1)} aria-label="Bajar producto">▼</button>
                            </li>
                          );
                        })}
                        {!n && <li className="suave">Ningún producto de esta revista está en el TV. Toca “Mostrar todos”.</li>}
                      </ul>
                    </details>
                    <span className="fila" style={{ gap: 6 }}>
                      <button type="button" className="btn btn-chico btn-icono" onClick={() => setA({ ...a, revistaIds: mover(a.revistaIds, i, -1) })} aria-label={`Subir ${r.nombre}`}>▲</button>
                      <button type="button" className="btn btn-chico btn-icono" onClick={() => setA({ ...a, revistaIds: mover(a.revistaIds, i, 1) })} aria-label={`Bajar ${r.nombre}`}>▼</button>
                      <button type="button" className="btn btn-chico btn-peligro" onClick={() => setA({ ...a, revistaIds: a.revistaIds.filter((x) => x !== id) })}>Quitar del TV</button>
                    </span>
                  </div>
                  {pide ? (
                    <div className="masivo-confirmar">
                      <p>¿{pide.valor ? 'Mostrar' : 'Ocultar'} en el TV <b>todos</b> los productos de {r.nombre}{pide.valor ? ` (${r.total})` : ` (${n})`}? La tienda no cambia.</p>
                      <div className="fila">
                        <button type="button" className="btn btn-primario btn-chico" disabled={ocupado} onClick={() => masivo(id, pide.valor)}>{ocupado ? 'Cambiando…' : 'Sí, cambiar'}</button>
                        <button type="button" className="btn btn-chico" disabled={ocupado} onClick={() => setConfirmar(null)}>No</button>
                      </div>
                    </div>
                  ) : (
                    <div className="tv-acciones-revista" data-guia={i === 0 ? 'tv-masivo' : undefined}>
                      <button type="button" className="btn btn-chico btn-mostrar" disabled={ocupado || n === r.total} onClick={() => setConfirmar({ revistaId: id, valor: true })}>👁 Mostrar todos</button>
                      <button type="button" className="btn btn-chico btn-ocultar" disabled={ocupado || !n} onClick={() => setConfirmar({ revistaId: id, valor: false })}>🚫 Ocultar todos</button>
                    </div>
                  )}
                  {ultimo?.revistaId === id && (
                    <p className={`aviso ${ultimo.deshecho === undefined ? 'aviso-ok' : ''} fila entre`} role="status" style={{ margin: 0 }}>
                      <span>
                        {ultimo.deshecho === undefined
                          ? `Listo: ${ultimo.cambiados} productos de ${r.nombre} ${ultimo.valor ? 'ahora salen' : 'ya no salen'} en el TV.`
                          : `Deshecho: ${ultimo.deshecho} productos volvieron a como estaban.`}
                      </span>
                      {ultimo.deshecho === undefined && ultimo.cambiados > 0 && <button type="button" className="btn btn-chico" disabled={ocupado} onClick={deshacer}>↩ Deshacer</button>}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {error && <p className="aviso aviso-error" role="alert">{error}</p>}
        {fuera.length > 0 && (
          <div className="fila" style={{ marginTop: 10 }}>
            <span className="suave pequeno">No salen en el TV:</span>
            {fuera.map((r) => <button key={r.id} type="button" className="btn btn-chico" onClick={() => setA({ ...a, revistaIds: [...a.revistaIds, r.id] })}>+ {r.nombre}</button>)}
          </div>
        )}
        <p className="ayuda">“Mostrar todos / Ocultar todos” se guarda al instante. El orden y “Quitar del TV” se guardan con el botón de abajo.</p>
      </section>

      <section className="tarjeta" data-guia="tv-mezcla">
        <h2>¿Cómo se mezclan?</h2>
        <p className="suave" style={{ marginTop: -4 }}>Con cualquier mezcla, el TV baraja de nuevo en cada vuelta: nunca sale dos veces la misma secuencia.</p>
        <div className="opciones-mezcla" role="radiogroup" aria-label="Forma de mezclar">
          {MEZCLAS.map((m) => (
            <label key={m.valor} className="opcion-mezcla">
              <input type="radio" name="mezcla-tv" value={m.valor} checked={a.mezcla === m.valor} onChange={() => setA({ ...a, mezcla: m.valor })} />
              <span className="opcion-mezcla-icono" aria-hidden="true">{m.icono}</span>
              <span>
                <b>{m.titulo}</b>
                <small>{m.texto}</small>
                <span className="mezcla-muestra" aria-hidden="true">
                  {m.muestra.map((x, k) => <i key={k} className={x === 'P' ? 'muestra-portada' : ''} style={{ background: x === 'P' ? '#141014' : COLORES_MUESTRA[x] }} />)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="tarjeta">
        <h2>Tiempos y rendimiento</h2>
        <div className="rejilla-2">
          <div className="campo"><label htmlFor="seg">Segundos por producto</label><input id="seg" type="number" min={4} max={60} value={a.segundosPorProducto} onChange={(e) => setA({ ...a, segundosPorProducto: Number(e.target.value) })} /></div>
          <div className="campo"><label htmlFor="port">Segundos de portada por revista</label><input id="port" type="number" min={2} max={30} value={a.segundosPortada} onChange={(e) => setA({ ...a, segundosPortada: Number(e.target.value) })} /></div>
          <div className="campo">
            <label htmlFor="max">Máximo de productos por revista en cada vuelta</label>
            <input id="max" type="number" min={0} max={500} value={a.maxPorRevista} onChange={(e) => setA({ ...a, maxPorRevista: Number(e.target.value) })} />
            <p className="ayuda">El resto rota en las vueltas siguientes. Los de vitrina salen siempre. 0 = todos.</p>
          </div>
          <div className="campo"><label htmlFor="marca">Pantalla del local cada N productos (0 = nunca)</label><input id="marca" type="number" min={0} max={100} value={a.mostrarMarcaCada} onChange={(e) => setA({ ...a, mostrarMarcaCada: Number(e.target.value) })} /></div>
          <div className="campo">
            <label htmlFor="liv">Modo liviano</label>
            <select id="liv" value={a.modoLiviano} onChange={(e) => setA({ ...a, modoLiviano: e.target.value as AjustesTV['modoLiviano'] })}>
              <option value="auto">Automático (mide el TV y decide)</option>
              <option value="siempre">Siempre liviano (TV básico)</option>
              <option value="nunca">Nunca (animaciones completas)</option>
            </select>
          </div>
          <div className="campo">
            <label htmlFor="aj">Ajuste de pantalla</label>
            <select id="aj" value={a.ajustePantalla} onChange={(e) => setA({ ...a, ajustePantalla: Number(e.target.value) })}>
              <option value={1}>100% (normal)</option>
              <option value={0.97}>97%</option>
              <option value={0.95}>95% (si el TV corta los bordes)</option>
              <option value={0.9}>90%</option>
            </select>
          </div>
        </div>
      </section>

      <Mensaje estado={estado} />
      <div className="barra-inferior" data-guia="tv-guardar"><BotonEnviar clase="btn btn-primario btn-bloque">Guardar televisor</BotonEnviar></div>
    </form>
  );
}
