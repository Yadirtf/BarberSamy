import type { Document, Filter, Sort } from 'mongodb';
import type { Producto } from '@/domain/catalogo/producto';
import { AFINIDAD, type BaseRecomendacion } from '@/domain/catalogo/recomendacion';
import { normalizarBusqueda } from '@/domain/shared/texto';
import type { FiltroProductos, OrdenProductos, ProductoRepositorio } from '@/application/puertos';
import { COLECCIONES } from '../colecciones';
import { aDoc, deDoc, type Doc, escaparRegex } from '../mapeo';
import { coleccion, type ObtenerDb } from './base';

/**
 * En Mongo el producto lleva además `_busqueda`: nombre, línea, código y descripción sin tildes
 * ni mayúsculas, para que el buscador encuentre "esika" en "Ésika" y códigos parciales.
 * Es un dato derivado de la infraestructura; el dominio no lo ve.
 */
type DocProducto = Doc<Producto> & { _busqueda: string };
/**
 * `_lote_visibleTienda` / `_lote_visibleTV`: marca del último cambio masivo (para "Deshacer").
 * Guardar el producto a mano lo reemplaza entero y borra la marca: así deshacer nunca pisa
 * un cambio que la dueña hizo después.
 */
const EXTRAS = ['_busqueda', '_lote_visibleTienda', '_lote_visibleTV'];

function aDocProducto(p: Producto): DocProducto {
  return { ...aDoc(p), _busqueda: normalizarBusqueda([p.nombre, p.linea, p.codigo, p.descripcion, p.contenido].filter(Boolean).join(' ')) };
}
const deDocProducto = (d: DocProducto | null) => deDoc<Producto>(d, EXTRAS);

const ORDENES: Record<Exclude<OrdenProductos, 'destacados'>, Sort> = {
  recientes: { creadoEn: -1, _id: 1 },
  nombre: { nombre: 1, _id: 1 },
  tv: { ordenTV: 1, nombre: 1 },
};

function consulta(f: FiltroProductos): Filter<DocProducto> {
  const q: Filter<DocProducto> = {};
  if (f.revistaId) q.revistaId = f.revistaId;
  else if (f.revistaIdsActivas) q.revistaId = { $in: f.revistaIdsActivas };
  if (f.categoriaIds?.length) q.categoriaIds = { $in: f.categoriaIds };
  if (f.disponibilidad) q.disponibilidad = f.disponibilidad;
  if (f.soloVisiblesTienda) q.visibleTienda = true;
  if (f.soloVisiblesTV) q.visibleTV = true;
  if (f.foto === 'sin') q.imagenes = { $not: { $elemMatch: { tipo: 'imagen' } } };
  else if (f.foto === 'con') q.imagenes = { $elemMatch: { tipo: 'imagen' } };
  if (f.texto) {
    const palabras = normalizarBusqueda(f.texto).split(/\s+/).filter(Boolean).slice(0, 6);
    if (palabras.length) q.$and = palabras.map((p) => ({ _busqueda: { $regex: escaparRegex(p) } }));
  }
  return q;
}

/**
 * Orden "destacados" en Mongo, el mismo de `ordenarDestacados` del dominio:
 * nivel (afinidad) ↓, agotados al final, con foto primero y luego el 1.º de cada revista,
 * el 2.º de cada revista... ($setWindowFields numera dentro de cada revista).
 * Dentro de cada revista van primero los del local y luego un orden mezclado y estable
 * (hash del id + `semilla`), para que la misma página siempre traiga lo mismo.
 */
function etapasDestacados(nivel: Document | number, semilla: string): Document[] {
  // $documentNumber exige una sola clave de orden: local primero (+1e10) y luego el hash (0..1e9).
  const hash = { $abs: { $mod: [{ $toHashedIndexKey: { $concat: [{ $toString: '$_id' }, semilla] } }, 1_000_000_000] } };
  return [
    {
      $addFields: {
        _nivel: nivel,
        _ago: { $cond: [{ $eq: ['$disponibilidad', 'agotado'] }, 1, 0] },
        _foto: { $cond: [{ $gt: [{ $size: { $filter: { input: { $ifNull: ['$imagenes', []] }, cond: { $eq: ['$$this.tipo', 'imagen'] } } } }, 0] }, 1, 0] },
        _mezcla: { $add: [{ $cond: [{ $eq: ['$disponibilidad', 'vitrina'] }, 0, 10_000_000_000] }, hash] },
      },
    },
    {
      $setWindowFields: {
        partitionBy: { n: '$_nivel', a: '$_ago', f: '$_foto', r: '$revistaId' },
        sortBy: { _mezcla: 1 },
        output: { _rango: { $documentNumber: {} } },
      },
    },
    { $sort: { _nivel: -1, _ago: 1, _foto: -1, _rango: 1, revistaId: 1, _id: 1 } },
  ];
}

const SIN_EXTRAS = { $project: { _busqueda: 0, _nivel: 0, _ago: 0, _foto: 0, _mezcla: 0, _rango: 0 } };

export function repositorioProductos(db: ObtenerDb): ProductoRepositorio {
  const col = coleccion<DocProducto>(db, COLECCIONES.productos);
  const lista = (docs: DocProducto[]) => docs.map((d) => deDocProducto(d)!);

  return {
    async buscar(f, pagina, porPagina, orden = 'recientes', semilla = '') {
      const q = consulta(f);
      const c = await col();
      const saltar = (pagina - 1) * porPagina;
      const items =
        orden === 'destacados'
          ? c.aggregate<DocProducto>([{ $match: q }, ...etapasDestacados(0, semilla), { $skip: saltar }, { $limit: porPagina }, SIN_EXTRAS], { allowDiskUse: true }).toArray()
          : c.find(q, { projection: { _busqueda: 0 } }).sort(ORDENES[orden]).skip(saltar).limit(porPagina).toArray();
      const [docs, total] = await Promise.all([items, c.countDocuments(q)]);
      return { items: lista(docs as DocProducto[]), total, pagina, porPagina };
    },
    async contarPor(f, campo) {
      const etapas: Document[] = [{ $match: consulta(f) }];
      if (campo === 'categoriaIds') etapas.push({ $unwind: '$categoriaIds' });
      etapas.push({ $group: { _id: `$${campo}`, n: { $sum: 1 } } });
      const filas = await (await col()).aggregate<{ _id: string; n: number }>(etapas).toArray();
      return Object.fromEntries(filas.filter((x) => x._id != null).map((x) => [String(x._id), x.n]));
    },
    async recomendados(base: BaseRecomendacion, f, pagina, porPagina) {
      const q: Filter<DocProducto> = { ...consulta(f), _id: { $ne: base.excluirId } };
      const enCats = (ids: string[]) => (ids.length ? { $gt: [{ $size: { $setIntersection: [{ $ifNull: ['$categoriaIds', []] }, ids] } }, 0] } : false);
      const tipo = base.tipo ? { $eq: [{ $indexOfCP: ['$_busqueda', base.tipo] }, 0] } : false;
      const nivel = {
        $switch: {
          branches: [
            { case: { $and: [enCats(base.categoriaIds), tipo] }, then: AFINIDAD.tipoYSub },
            { case: enCats(base.categoriaIds), then: AFINIDAD.sub },
            { case: enCats(base.familiaIds), then: AFINIDAD.familia },
            { case: tipo, then: AFINIDAD.tipo },
          ],
          default: AFINIDAD.resto,
        },
      };
      const c = await col();
      const [docs, total] = await Promise.all([
        c.aggregate<DocProducto>([{ $match: q }, ...etapasDestacados(nivel, base.semilla), { $skip: (pagina - 1) * porPagina }, { $limit: porPagina }, SIN_EXTRAS], { allowDiskUse: true }).toArray(),
        c.countDocuments(q),
      ]);
      return { items: lista(docs), total, pagina, porPagina };
    },
    async porId(id) { return deDocProducto(await (await col()).findOne({ _id: id })); },
    async porSlug(slug) { return deDocProducto(await (await col()).findOne({ slug })); },
    async porIds(ids) { return ids.length ? lista(await (await col()).find({ _id: { $in: ids } }).toArray()) : []; },
    async porCodigo(revistaId, codigo) {
      // Sin distinguir mayúsculas: "ab12" y "AB12" son el mismo código.
      return deDocProducto(await (await col()).findOne({ revistaId, codigo: { $regex: `^${escaparRegex(codigo.trim())}$`, $options: 'i' } }));
    },
    async porCodigos(revistaId, codigos) {
      return codigos.length ? lista(await (await col()).find({ revistaId, codigo: { $in: codigos } }).toArray()) : [];
    },
    async listarPorRevista(revistaId) { return lista(await (await col()).find({ revistaId }).sort(ORDENES.tv).toArray()); },
    async resumenPorRevista(revistaId) {
      const docs = await (await col())
        .find({ revistaId }, { projection: { codigo: 1, nombre: 1, paginaCatalogo: 1, visibleTienda: 1, 'imagenes.tipo': 1 } })
        .toArray();
      return docs.map((x) => ({
        id: String(x._id),
        codigo: String(x.codigo),
        nombre: String(x.nombre),
        pagina: typeof x.paginaCatalogo === 'number' ? x.paginaCatalogo : null,
        fotos: Array.isArray(x.imagenes) ? x.imagenes.filter((m: { tipo?: string }) => m?.tipo === 'imagen').length : 0,
        visibleTienda: x.visibleTienda !== false,
      }));
    },
    async existeSlug(slug, excluirId) {
      return (await (await col()).countDocuments({ slug, ...(excluirId && { _id: { $ne: excluirId } }) }, { limit: 1 })) > 0;
    },
    async guardar(p) { await (await col()).replaceOne({ _id: p.id }, aDocProducto(p), { upsert: true }); },
    async guardarVarios(ps) {
      if (!ps.length) return;
      const c = await col();
      for (let i = 0; i < ps.length; i += 500) {
        await c.bulkWrite(ps.slice(i, i + 500).map((p) => ({ replaceOne: { filter: { _id: p.id }, replacement: aDocProducto(p), upsert: true } })), { ordered: false });
      }
    },
    async eliminar(id) { await (await col()).deleteOne({ _id: id }); },
    async actualizarOrdenTV(ids) {
      if (!ids.length) return;
      await (await col()).bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { ordenTV: i } } } })));
    },
    async ocultar(ids) {
      if (!ids.length) return 0;
      const r = await (await col()).updateMany({ _id: { $in: ids } }, { $set: { visibleTienda: false, visibleTV: false, actualizadoEn: new Date() } });
      return r.modifiedCount;
    },
    async cambiarVisibilidadMasiva(f, campo, valor, lote) {
      const q = { $and: [consulta(f), { [campo]: { $ne: valor } }] } as Filter<DocProducto>;
      const r = await (await col()).updateMany(q, { $set: { [campo]: valor, [`_lote_${campo}`]: lote, actualizadoEn: new Date() } });
      return r.modifiedCount;
    },
    async deshacerLoteVisibilidad(campo, valor, lote) {
      const marca = `_lote_${campo}`;
      const q = { [marca]: lote, [campo]: valor } as Filter<DocProducto>;
      const r = await (await col()).updateMany(q, { $set: { [campo]: !valor, actualizadoEn: new Date() }, $unset: { [marca]: '' } });
      return r.modifiedCount;
    },
    async contarPorRevista(revistaId) { return (await col()).countDocuments({ revistaId }); },
    async contarPorCategoria(categoriaId) { return (await col()).countDocuments({ categoriaIds: categoriaId }); },
    async contarPorCampana(campanaId) { return (await col()).countDocuments({ campanaId }); },
    async todos() { return lista(await (await col()).find({}).sort({ revistaId: 1, ordenTV: 1 }).toArray()); },
  };
}
