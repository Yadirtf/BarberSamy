import type { Metadata } from 'next';
import { casos } from '@/servidor/contenedor';
import { urlsPublicas } from '@/infrastructure/cloudinary/urls';
import { Consejo } from '@/ui/admin/guia/Guia';
import { AjustesTelevisor } from './AjustesTelevisor';

export const metadata: Metadata = { title: 'Televisor' };

export default async function Televisor() {
  const { d } = casos();
  const [config, revistas, totales, enTV] = await Promise.all([
    d.configuracion.obtener(),
    d.revistas.listar(),
    d.productos.contarPor({}, 'revistaId'),
    d.productos.contarPor({ soloVisiblesTV: true }, 'revistaId'),
  ]);
  // Solo se cargan los productos marcados para el TV (no todo el catálogo).
  const productos = await Promise.all(revistas.map((r) => (enTV[r.id] ? d.productos.buscar({ revistaId: r.id, soloVisiblesTV: true }, 1, 2000, 'tv').then((x) => x.items) : [])));
  return (
    <div className="pila" style={{ maxWidth: 980 }}>
      <header className="encabezado-panel">
        <div>
          <h1>Televisor</h1>
          <p className="bajada">Elige qué revistas salen en el TV del local, en qué orden y si se mezclan.</p>
        </div>
        <div className="fila">
          <a className="btn btn-chico" href="/tv" target="_blank" rel="noopener">▶ Ver el TV ↗</a>
          <a className="btn btn-chico" href="/tv/diagnostico" target="_blank" rel="noopener">Diagnóstico ↗</a>
        </div>
      </header>
      <Consejo>Cada revista abre con su portada y sigue con sus productos marcados para el TV. Usa “Mostrar todos” para poner de una vez todos los productos de una revista. Los productos sin foto no salen en el TV.</Consejo>
      <AjustesTelevisor
        ajustes={config.tv}
        revistas={revistas.map((r, i) => ({
          id: r.id,
          nombre: r.nombre,
          color: r.color,
          activa: r.activa,
          total: totales[r.id] ?? 0,
          productos: productos[i].map((p) => ({
            id: p.id,
            nombre: p.nombre,
            codigo: p.codigo,
            vitrina: p.disponibilidad === 'vitrina',
            tieneMedio: p.imagenes.length > 0 || !!p.video,
            miniatura: urlsPublicas.imagen(p.imagenes[0], 80) ?? urlsPublicas.posterVideo(p.video, 80),
          })),
        }))}
      />
    </div>
  );
}
