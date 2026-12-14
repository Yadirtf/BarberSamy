import { describe, expect, it } from 'vitest';
import { casosCategorias } from '@/application/catalogo/categorias';
import { consultasTienda } from '@/application/catalogo/consultas';
import { casosProductos } from '@/application/catalogo/productos';
import { casosRevistas } from '@/application/catalogo/revistas';
import { tipoDeProducto } from '@/domain/catalogo/recomendacion';
import { dependenciasEnMemoria } from './memoria';

describe('tipoDeProducto', () => {
  it('toma la primera palabra que dice qué es', () => {
    expect(tipoDeProducto('Labial Líquido Mate Infini')).toBe('labial');
    expect(tipoDeProducto('Set Perfume Ccori')).toBe('perfume');
    expect(tipoDeProducto('3D Mascara')).toBe('mascara');
    expect(tipoDeProducto('Y25')).toBeNull();
  });
});

describe('recomendaciones de la ficha', () => {
  async function preparar() {
    const d = dependenciasEnMemoria();
    const r = casosRevistas(d);
    const c = casosCategorias(d);
    const p = casosProductos(d);
    const yanbal = await r.crear({ nombre: 'Yanbal', color: '#aa2233' });
    const esika = await r.crear({ nombre: 'Ésika', color: '#cc0066' });
    const avon = await r.crear({ nombre: 'Avon', color: '#7700aa' });
    const maquillaje = await c.crear({ nombre: 'Maquillaje' });
    const labios = await c.crear({ nombre: 'Labios', padreId: maquillaje.id });
    const ojos = await c.crear({ nombre: 'Ojos', padreId: maquillaje.id });
    const perfumeria = await c.crear({ nombre: 'Perfumería' });
    const crear = (revistaId: string, codigo: string, nombre: string, cats: string[], disponibilidad: 'vitrina' | 'pedido' | 'agotado' = 'pedido') =>
      p.crear({ revistaId, codigo, nombre, categoriaIds: cats, disponibilidad });
    const base = await crear(yanbal.id, 'L1', 'Labial Mate Rojo', [labios.id]);
    await crear(yanbal.id, 'L2', 'Labial Brillo', [labios.id]);
    await crear(esika.id, 'L3', 'Labial Cremoso', [labios.id], 'vitrina');
    await crear(avon.id, 'B1', 'Bálsamo Labial', [labios.id]);
    await crear(avon.id, 'L4', 'Labial Agotado', [labios.id], 'agotado');
    await crear(esika.id, 'O1', 'Máscara de Pestañas', [ojos.id]);
    await crear(avon.id, 'X1', 'Labial suelto sin categoría', []);
    await crear(yanbal.id, 'P1', 'Perfume Ccori', [perfumeria.id]);
    return { d, base };
  }

  it('ordena por afinidad sin importar revista ni disponibilidad, y sigue con el resto del catálogo', async () => {
    const { d, base } = await preparar();
    const r = await consultasTienda(d).recomendados(base.slug, 1);
    const nombres = r.items.map((x) => x.nombre);
    expect(nombres).not.toContain('Labial Mate Rojo');
    expect(r.total).toBe(7);
    // Labiales de la misma subcategoría, de todas las revistas, alternando y con el agotado al final de su nivel.
    expect(nombres.slice(0, 2).sort()).toEqual(['Labial Brillo', 'Labial Cremoso']);
    expect(nombres[2]).toBe('Labial Agotado');
    expect(nombres[3]).toBe('Bálsamo Labial');
    expect(nombres[4]).toBe('Máscara de Pestañas');
    expect(nombres[5]).toBe('Labial suelto sin categoría');
    expect(nombres[6]).toBe('Perfume Ccori');
  });

  it('pagina sin repetir y avisa cuando no hay más', async () => {
    const { d, base } = await preparar();
    const t = consultasTienda(d);
    const p1 = await t.recomendados(base.slug, 1);
    expect(p1.hayMas).toBe(false);
    expect(new Set(p1.items.map((x) => x.id)).size).toBe(p1.items.length);
    expect((await t.recomendados('no-existe', 1)).items).toEqual([]);
  });

  it('las facetas cuentan cada grupo sin su propio filtro', async () => {
    const { d } = await preparar();
    const f = await consultasTienda(d).facetas({ categoria: 'labios', disponibilidad: 'vitrina' });
    expect(Object.values(f.revistas).reduce((a, b) => a + b, 0)).toBe(1);
    expect(f.disponibilidad).toEqual({ pedido: 3, vitrina: 1, agotado: 1 });
  });
});

describe('rotación diaria', () => {
  it('la semilla cambia a la medianoche de Colombia', async () => {
    const { semillaDelDia } = await import('@/domain/catalogo/recomendacion');
    expect(semillaDelDia(new Date('2026-12-14T04:59:00Z'))).toBe('2026-12-13');
    expect(semillaDelDia(new Date('2026-12-14T05:00:00Z'))).toBe('2026-12-14');
  });

  it('los destacados se mezclan distinto según el día', async () => {
    const d = dependenciasEnMemoria();
    const r = await casosRevistas(d).crear({ nombre: 'Yanbal', color: '#aa2233' });
    const p = casosProductos(d);
    for (let i = 0; i < 30; i++) await p.crear({ revistaId: r.id, codigo: `C${i}`, nombre: `Producto ${i}` });
    const orden = async (dia: string) => (await d.productos.buscar({}, 1, 30, 'destacados', dia)).items.map((x) => x.codigo).join();
    expect(await orden('2026-12-14')).toBe(await orden('2026-12-14'));
    expect(await orden('2026-12-14')).not.toBe(await orden('2026-12-15'));
  });
});
