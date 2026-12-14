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
  const [config, productos, enTienda, enTV, revistas] = await Promise.all([
    d.configuracion.obtener(),
    d.productos.buscar({}, 1, 1),
    d.productos.buscar({ soloVisiblesTienda: true }, 1, 1),
    d.productos.buscar({ soloVisiblesTV: true }, 1, 1),
    d.revistas.listar(),
  ]);
  const numero = numeroWhatsapp(config.whatsapp);
  const ejemplo = mensajeCarrito({
    encabezado: config.encabezadoPedido,
    lineas: [{ nombre: 'Producto de prueba', revistaNombre: revistas[0]?.nombre ?? 'Revista', codigo: '12345', cantidad: 1, enLocal: true }],
    cliente: { nombre: 'Prueba desde el panel' },
  });

  const hora = Number(new Intl.DateTimeFormat('es-CO', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Bogota' }).format(new Date()));
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="pila">
      {error === 'permiso' && <p className="aviso aviso-error">Esa sección es solo para administradores.</p>}

      <section className="bienvenida" data-guia="bienvenida">
        <img className="bienvenida-marco" src="/marca/monograma-oscuro.svg" alt="" />
        <p className="sobretitulo sobretitulo-oro">{config.negocio}</p>
        <h1>{saludo}, <em>qué gusto verte</em></h1>
        <p>Desde aquí manejas lo que ven tus clientes en la tienda virtual y en el televisor del local. ¿Qué quieres hacer hoy?</p>
        <div className="fila">
          <a className="btn btn-oro" href="/" target="_blank" rel="noopener">Ver mi tienda ↗</a>
          <a className="btn btn-contorno-claro" href="/tv" target="_blank" rel="noopener">Ver el televisor ↗</a>
        </div>
      </section>

      <div className="tareas" data-guia="tareas">
        <Link className="tarea" href="/admin/productos">
          <span className="tarea-icono" aria-hidden="true">🛍</span>
          <b>Mostrar u ocultar productos</b>
          <small>Elige qué se ve en la tienda y en el TV, uno por uno o todos a la vez.</small>
        </Link>
        <Link className="tarea" href="/admin/tv">
          <span className="tarea-icono" aria-hidden="true">📺</span>
          <b>Cambiar lo que sale en el TV</b>
          <small>Orden de las revistas, mezclar al azar y tiempos.</small>
        </Link>
        <Link className="tarea" href="/admin/fotos">
          <span className="tarea-icono" aria-hidden="true">📷</span>
          <b>Poner fotos</b>
          <small>Sube muchas fotos de una vez o recórtalas del catálogo.</small>
        </Link>
        <Link className="tarea" href="/admin/productos/nuevo">
          <span className="tarea-icono" aria-hidden="true">＋</span>
          <b>Agregar un producto</b>
          <small>Para algo que llegó y no está en la lista.</small>
        </Link>
      </div>

      <section className={numero ? 'tarjeta pila' : 'aviso aviso-error pila'} data-guia="whatsapp">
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
        <Link className="indicador" href="/admin/productos"><b>{productos.total.toLocaleString('es-CO')}</b>Productos</Link>
        <Link className="indicador" href="/admin/productos"><b>{enTienda.total.toLocaleString('es-CO')}</b>Se ven en la tienda</Link>
        <Link className="indicador" href="/admin/tv"><b>{enTV.total.toLocaleString('es-CO')}</b>Salen en el TV</Link>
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
