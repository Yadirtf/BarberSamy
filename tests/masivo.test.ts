import { beforeEach, describe, expect, it } from 'vitest';
import { casosProductos } from '@/application/catalogo/productos';
import { casosRevistas } from '@/application/catalogo/revistas';
import { casosConfiguracion } from '@/application/configuracion';
import { casosTV } from '@/application/tv/playlist';
import { dependenciasEnMemoria } from './memoria';

type Deps = ReturnType<typeof dependenciasEnMemoria>;

async function preparar(d: Deps) {
  const revistas = casosRevistas(d);
  const productos = casosProductos(d);
  const avon = await revistas.crear({ nombre: 'Avon' });
  const yanbal = await revistas.crear({ nombre: 'Yanbal' });
  const a1 = await productos.crear({ revistaId: avon.id, codigo: 'A1', nombre: 'Labial rojo' });
  const a2 = await productos.crear({ revistaId: avon.id, codigo: 'A2', nombre: 'Labial rosa', visibleTV: true });
  const a3 = await productos.crear({ revistaId: avon.id, codigo: 'A3', nombre: 'Crema' });
  const y1 = await productos.crear({ revistaId: yanbal.id, codigo: 'Y1', nombre: 'Labial nude' });
  return { avon, yanbal, a1, a2, a3, y1, productos };
}

const ver = (d: Deps, id: string) => d._t.productos.get(id)!;

describe('mostrar / ocultar en bloque', () => {
  let d: Deps;
  beforeEach(() => { d = dependenciasEnMemoria(); });

  it('cambia solo los productos del filtro y solo el interruptor elegido', async () => {
    const { avon, a1, a2, a3, y1, productos } = await preparar(d);
    const r = await productos.visibilidadMasiva({ revistaId: avon.id }, 'visibleTV', true);
    expect(r.cambiados).toBe(2); // a2 ya estaba en el TV: no es parte del lote
    expect([a1, a2, a3].map((p) => ver(d, p.id).visibleTV)).toEqual([true, true, true]);
    expect(ver(d, y1.id).visibleTV).toBe(false);
    // La tienda no se toca
    expect([a1, a2, a3, y1].every((p) => ver(d, p.id).visibleTienda)).toBe(true);
  });

  it('respeta la búsqueda de texto (todo el catálogo si no hay filtro)', async () => {
    const { a1, a2, a3, y1, productos } = await preparar(d);
    const r = await productos.visibilidadMasiva({ texto: 'labial' }, 'visibleTienda', false);
    expect(r.cambiados).toBe(3);
    expect(ver(d, a3.id).visibleTienda).toBe(true);
    expect([a1, a2, y1].some((p) => ver(d, p.id).visibleTienda)).toBe(false);
    const todo = await productos.visibilidadMasiva({}, 'visibleTienda', true);
    expect(todo.cambiados).toBe(3);
  });

  it('deshacer devuelve solo los del lote y no pisa cambios hechos después a mano', async () => {
    const { avon, a1, a2, a3, productos } = await preparar(d);
    const r = await productos.visibilidadMasiva({ revistaId: avon.id }, 'visibleTV', true);
    // Después, la dueña apaga a1 y lo vuelve a prender a mano: ya no es del lote
    await productos.cambiarVisibilidad(a1.id, { visibleTV: false });
    await productos.cambiarVisibilidad(a1.id, { visibleTV: true });
    const n = await productos.deshacerVisibilidad('visibleTV', true, r.lote);
    expect(n).toBe(1); // solo a3
    expect(ver(d, a1.id).visibleTV).toBe(true);
    expect(ver(d, a2.id).visibleTV).toBe(true); // ya estaba antes del lote
    expect(ver(d, a3.id).visibleTV).toBe(false);
  });

  it('un lote de la tienda y otro del TV no se pisan al deshacer', async () => {
    const { avon, a1, productos } = await preparar(d);
    const tv = await productos.visibilidadMasiva({ revistaId: avon.id }, 'visibleTV', true);
    const tienda = await productos.visibilidadMasiva({ revistaId: avon.id }, 'visibleTienda', false);
    await productos.deshacerVisibilidad('visibleTienda', false, tienda.lote);
    expect(ver(d, a1.id).visibleTienda).toBe(true);
    expect(ver(d, a1.id).visibleTV).toBe(true);
    await productos.deshacerVisibilidad('visibleTV', true, tv.lote);
    expect(ver(d, a1.id).visibleTV).toBe(false);
  });

  it('filtra por "sin foto" / "con foto" y el cambio en bloque respeta ese filtro', async () => {
    const { avon, a1, a2, a3, y1, productos } = await preparar(d);
    await productos.agregarFotoPorCodigo(avon.id, 'A1', { proveedor: 'url', ref: 'https://x/a1.jpg', tipo: 'imagen' });
    // Un video no cuenta como foto
    d._t.productos.set(a2.id, { ...ver(d, a2.id), imagenes: [{ proveedor: 'url', ref: 'https://x/a2.mp4', tipo: 'video' }] });
    const sin = await d.productos.buscar({ foto: 'sin' }, 1, 50);
    expect(sin.items.map((p) => p.codigo).sort()).toEqual(['A2', 'A3', 'Y1']);
    const con = await d.productos.buscar({ revistaId: avon.id, foto: 'con' }, 1, 50);
    expect(con.items.map((p) => p.codigo)).toEqual(['A1']);
    const r = await productos.visibilidadMasiva({ revistaId: avon.id, foto: 'sin' }, 'visibleTienda', false);
    expect(r.cambiados).toBe(2);
    expect([a1, a2, a3, y1].map((p) => ver(d, p.id).visibleTienda)).toEqual([true, false, false, true]);
  });
});

describe('mezcla del televisor', () => {
  it('se guarda, viaja en la playlist y por defecto es "orden"', async () => {
    const d = dependenciasEnMemoria();
    const config = casosConfiguracion(d);
    const tv = casosTV(d);
    expect((await tv.playlist('https://x.co')).ajustes.mezcla).toBe('orden');
    const actual = (await d.configuracion.obtener()).tv;
    await config.guardarTV({ ...actual, mezcla: 'intercalado' });
    expect((await tv.playlist('https://x.co')).ajustes.mezcla).toBe('intercalado');
    await expect(config.guardarTV({ ...actual, mezcla: 'loco' })).rejects.toThrow();
  });
});
