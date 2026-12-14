import Link from 'next/link';
import { enlaceWhatsapp, mensajeCarrito, numeroWhatsapp } from '@/domain/pedidos/mensajeWhatsapp';
import { casos } from '@/servidor/contenedor';

/**
 * Inicio del panel. Los pedidos de la tienda ya no se guardan aquí: llegan directo al
 * WhatsApp de la dueña. Por eso el inicio muestra a qué número llegan (y permite probarlo)
 * en vez de contadores de pedidos que siempre estarían en cero.
 */
export default async function Inicio({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { d } = casos();
  const [config, productos, revistas] = await Promise.all([
    d.configuracion.obtener(),
    d.productos.buscar({}, 1, 1),
    d.revistas.listar(),
  ]);
  const numero = numeroWhatsapp(config.whatsapp);
  const ejemplo = mensajeCarrito({
    encabezado: config.encabezadoPedido,
    lineas: [{ nombre: 'Producto de prueba', revistaNombre: revistas[0]?.nombre ?? 'Revista', codigo: '12345', cantidad: 1, enLocal: true }],
    cliente: { nombre: 'Prueba desde el panel' },
  });

  return (
    <div className="pila">
      <h1>Inicio</h1>
      {error === 'permiso' && <p className="aviso aviso-error">Esa sección es solo para administradores.</p>}

      <section className={numero ? 'tarjeta pila' : 'aviso aviso-error pila'}>
        <h2 style={{ margin: 0 }}>Pedidos por WhatsApp</h2>
        {numero ? (
          <>
            <p style={{ margin: 0 }}>
              Cuando un cliente pulsa <b>Enviar pedido por WhatsApp</b> en el carrito, se le abre WhatsApp con el chat a <b>+{numero}</b> y
              los productos ya escritos. El pedido <b>no se guarda en el panel</b>: lo atiendes en el chat.
            </p>
            <div className="fila">
              <a className="btn btn-wa btn-chico" href={enlaceWhatsapp(numero, ejemplo)} target="_blank" rel="noopener noreferrer">Probar: abrir un pedido de ejemplo</a>
              <Link className="btn btn-chico" href="/admin/configuracion">Cambiar número</Link>
            </div>
          </>
        ) : (
          <>
            <p style={{ margin: 0 }}>
              <b>Falta el número de WhatsApp.</b> Sin él, el botón del carrito no puede abrir tu chat y el cliente solo ve el mensaje para copiarlo.
            </p>
            <div className="fila"><Link className="btn btn-primario btn-chico" href="/admin/configuracion">Configurar WhatsApp</Link></div>
          </>
        )}
      </section>

      <div className="indicadores">
        <Link className="indicador" href="/admin/productos"><b>{productos.total}</b>Productos</Link>
        <Link className="indicador" href="/admin/revistas"><b>{revistas.length}</b>Revistas</Link>
      </div>

      {!revistas.length && (
        <div className="aviso">
          <b>Primeros pasos:</b> 1) crea las <Link className="realce" href="/admin/revistas">revistas</Link>, 2) revisa las <Link className="realce" href="/admin/categorias">categorías</Link>, 3) agrega <Link className="realce" href="/admin/productos/nuevo">productos</Link> o impórtalos desde un <Link className="realce" href="/admin/importar">CSV</Link>, 4) configura el número de WhatsApp en <Link className="realce" href="/admin/configuracion">Configuración</Link>.
        </div>
      )}
    </div>
  );
}
