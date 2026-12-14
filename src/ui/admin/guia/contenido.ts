/**
 * Textos del modo guiado del panel, escritos para alguien que no usa mucho la tecnología:
 * frases cortas, una acción por paso y sin palabras técnicas.
 *
 * Cada pantalla tiene:
 * - `resumen`: para qué sirve, en una o dos frases.
 * - `recorrido`: pasos del recorrido guiado. `donde` es el valor de `data-guia` del elemento
 *   que se ilumina (si no está en pantalla, el paso se salta solo).
 * - `preguntas`: "¿Cómo hago...?" con la respuesta paso a paso.
 */
export type PasoRecorrido = { donde: string; titulo: string; texto: string };
export type Pregunta = { pregunta: string; pasos: string[] };
export type AyudaPantalla = { titulo: string; resumen: string; recorrido: PasoRecorrido[]; preguntas: Pregunta[] };

const MENU: PasoRecorrido = {
  donde: 'menu',
  titulo: 'El menú',
  texto: 'Aquí están todas las secciones del panel. Toca una para ir a ella. La que está resaltada es donde estás ahora.',
};
const BOTON_AYUDA: PasoRecorrido = {
  donde: 'boton-ayuda',
  titulo: 'Siempre puedes pedir ayuda',
  texto: 'Si te pierdes, toca este botón. Te explica la pantalla en la que estás y puedes repetir este recorrido cuando quieras.',
};

export const AYUDA: Record<string, AyudaPantalla> = {
  '/admin': {
    titulo: 'Inicio',
    resumen: 'Es la portada del panel. Desde aquí llegas rápido a lo que más se usa: mostrar productos, el televisor y las fotos.',
    recorrido: [
      { donde: 'bienvenida', titulo: '¡Hola! Este es tu panel', texto: 'Aquí manejas lo que ven tus clientes en la tienda virtual y en el televisor del local. Te muestro lo más importante en pocos pasos.' },
      { donde: 'tareas', titulo: 'Atajos', texto: 'Estos botones grandes te llevan directo a lo que más vas a hacer. Toca el que necesites.' },
      { donde: 'whatsapp', titulo: 'Tus pedidos llegan a WhatsApp', texto: 'Cuando un cliente hace un pedido en la tienda, te llega a este número de WhatsApp. Puedes probarlo con el botón verde.' },
      MENU,
      BOTON_AYUDA,
    ],
    preguntas: [
      { pregunta: '¿Dónde veo los pedidos?', pasos: ['Los pedidos de la tienda llegan a tu WhatsApp, no al panel.', 'Abre WhatsApp y busca el chat del cliente: el pedido ya viene escrito con los códigos.'] },
      { pregunta: '¿Cómo veo la tienda como la ven mis clientes?', pasos: ['En el menú, toca “Ver tienda ↗”.', 'Se abre en otra pestaña. Para volver al panel, cierra esa pestaña.'] },
    ],
  },
  '/admin/productos': {
    titulo: 'Productos',
    resumen: 'Aquí están todos los productos de todas las revistas. Puedes buscarlos, decidir cuáles se ven en la tienda y en el televisor, y cambiarlos.',
    recorrido: [
      { donde: 'filtros', titulo: 'Buscar y filtrar', texto: 'Escribe el nombre o el código, o elige una revista o una categoría. Luego toca “Filtrar”. La lista de abajo muestra solo esos productos.' },
      { donde: 'sin-foto', titulo: 'Productos sin foto', texto: 'Este botón muestra solo los productos que todavía no tienen foto cargada (el número dice cuántos faltan). Se combina con la revista o la búsqueda que tengas puestas. Tócalo otra vez para quitarlo.' },
      { donde: 'masivo', titulo: 'Mostrar u ocultar muchos a la vez', texto: 'Estos botones cambian TODOS los productos de la lista que estás viendo (según el filtro). Antes de cambiar te dice cuántos son y te pide confirmar. Si te equivocas, aparece “Deshacer”.' },
      { donde: 'tabla', titulo: 'Uno por uno', texto: 'En las columnas Tienda y TV, toca “Sí” o “No” para mostrar u ocultar un solo producto. Fucsia = se muestra. Blanco = oculto.' },
      { donde: 'nuevo', titulo: 'Agregar un producto', texto: 'Si un producto no está en la lista, créalo aquí.' },
      BOTON_AYUDA,
    ],
    preguntas: [
      { pregunta: '¿Cómo oculto todos los productos de una revista?', pasos: ['En “Revista”, elige la revista.', 'Toca “Filtrar”.', 'En “Cambiar todos los de esta lista”, toca “Ocultar” de la tienda (o del TV).', 'Confirma. Si fue un error, toca “Deshacer”.'] },
      { pregunta: '¿Los botones de muchos a la vez cambian algo que no estoy viendo?', pasos: ['No. Solo cambian los productos que cumplen el filtro que tienes puesto.', 'Y solo el interruptor que elegiste: si cambias la tienda, el televisor queda igual, y al revés.'] },
      { pregunta: '¿Qué pasa si oculto un producto de la tienda?', pasos: ['Deja de verse en la tienda virtual, pero no se borra.', 'Puedes volver a mostrarlo cuando quieras tocando “No” para que pase a “Sí”.'] },
      { pregunta: '¿Cómo cambio la foto o el nombre de un producto?', pasos: ['Toca el nombre del producto (en fucsia).', 'Cambia lo que necesites.', 'Toca “Guardar” al final de la página.'] },
    ],
  },
  '/admin/tv': {
    titulo: 'Televisor',
    resumen: 'Aquí decides qué revistas y qué productos salen en el televisor del local, en qué orden y si se mezclan.',
    recorrido: [
      { donde: 'tv-revistas', titulo: 'Revistas que salen en el TV', texto: 'Cada fila es una revista. Las flechas ▲ ▼ cambian el orden. “Quitar” la saca del televisor (no borra nada).' },
      { donde: 'tv-masivo', titulo: 'Todos o ninguno', texto: '“Mostrar todos” pone en el TV todos los productos de esa revista. “Ocultar todos” los quita. Se guarda al instante.' },
      { donde: 'tv-mezcla', titulo: 'Mezclar', texto: 'Elige si el televisor muestra todo en orden o mezclado. Con la mezcla, cada vuelta sale distinta.' },
      { donde: 'tv-guardar', titulo: 'Guardar', texto: 'Después de cambiar el orden, la mezcla o los tiempos, toca este botón. El TV se actualiza solo en unos minutos.' },
      BOTON_AYUDA,
    ],
    preguntas: [
      { pregunta: '¿Por qué una revista dice “0 en el TV”?', pasos: ['Ningún producto de esa revista está marcado para el televisor.', 'Toca “Mostrar todos” en esa revista, o márcalos uno por uno en Productos (columna TV).'] },
      { pregunta: '¿Un producto no sale en el TV aunque está marcado?', pasos: ['El televisor solo muestra productos que tienen foto o video.', 'Agrégale una foto en Productos o en Fotos.'] },
      { pregunta: '¿Cuándo se ve el cambio en el TV?', pasos: ['El televisor revisa cada pocos minutos.', 'Si tienes prisa, apaga y prende la página del TV.'] },
    ],
  },
  '/admin/revistas': {
    titulo: 'Revistas',
    resumen: 'Cada marca de venta por catálogo (Avon, Yanbal, Ésika…) es una revista. Aquí cambias su nombre, color, logo y campaña vigente.',
    recorrido: [MENU, BOTON_AYUDA],
    preguntas: [
      { pregunta: '¿Cómo cambio la campaña de una revista?', pasos: ['Toca el nombre de la revista.', 'En “Campañas”, crea la nueva y márcala como vigente.'] },
      { pregunta: '¿Qué pasa si desactivo una revista?', pasos: ['Sus productos dejan de verse en la tienda y en el TV.', 'No se borra nada: actívala de nuevo cuando quieras.'] },
    ],
  },
  '/admin/categorias': {
    titulo: 'Categorías',
    resumen: 'Son los grupos de la tienda (Perfumes, Maquillaje, Cuidado de la piel…). Sirven para que el cliente encuentre más rápido.',
    recorrido: [MENU, BOTON_AYUDA],
    preguntas: [{ pregunta: '¿Cómo agrego una categoría?', pasos: ['Escribe el nombre en “Nueva categoría”.', 'Si va dentro de otra, elígela en “Dentro de”.', 'Toca “Guardar”.'] }],
  },
  '/admin/fotos': {
    titulo: 'Fotos',
    resumen: 'Aquí subes muchas fotos de una vez (el nombre del archivo es el código del producto) o recortas fotos del catálogo en PDF.',
    recorrido: [MENU, BOTON_AYUDA],
    preguntas: [
      { pregunta: '¿Cómo subo muchas fotos de una vez?', pasos: ['Elige la revista.', 'En “Subir fotos en lote”, elige las fotos. Cada archivo debe llamarse con el código, por ejemplo 12345.png.', 'Espera a que termine: cada foto se pone en su producto.'] },
    ],
  },
  '/admin/importar': {
    titulo: 'Importar y exportar',
    resumen: 'Para cargar o actualizar muchos productos con un archivo de Excel (CSV), o descargar todos los productos.',
    recorrido: [MENU, BOTON_AYUDA],
    preguntas: [{ pregunta: '¿La tienda no muestra algo que cargué?', pasos: ['Toca “Actualizar la tienda ahora” en esta pantalla.', 'Recarga la tienda.'] }],
  },
  '/admin/configuracion': {
    titulo: 'Configuración',
    resumen: 'Datos del negocio: nombre, número de WhatsApp para pedidos, formas de pago, entrega y tu contraseña.',
    recorrido: [MENU, BOTON_AYUDA],
    preguntas: [
      { pregunta: '¿Cómo cambio el número donde llegan los pedidos?', pasos: ['En “Negocio y WhatsApp”, escribe el celular con el 57 adelante, por ejemplo 573001234567.', 'Toca “Guardar”.', 'Prueba desde Inicio con el botón verde.'] },
      { pregunta: '¿Cómo cambio mi contraseña?', pasos: ['Baja hasta “Cambiar mi contraseña”.', 'Escribe la actual y la nueva.', 'Toca “Cambiar”.'] },
    ],
  },
  '/admin/pedidos': {
    titulo: 'Pedidos anteriores',
    resumen: 'Pedidos guardados antes de que los pedidos pasaran directo a WhatsApp. Los nuevos llegan a tu WhatsApp.',
    recorrido: [MENU, BOTON_AYUDA],
    preguntas: [],
  },
};

const GENERAL: AyudaPantalla = {
  titulo: 'Esta pantalla',
  resumen: 'Llena los datos y toca el botón fucsia para guardar. Si algo falta, el panel te avisa en rojo.',
  recorrido: [MENU, BOTON_AYUDA],
  preguntas: [],
};

/** Ayuda de la pantalla actual: busca la ruta más parecida (ej. /admin/productos/123 → Productos). */
export function ayudaPara(ruta: string): AyudaPantalla {
  if (AYUDA[ruta]) return AYUDA[ruta];
  const base = Object.keys(AYUDA).filter((k) => k !== '/admin' && ruta.startsWith(k)).sort((a, b) => b.length - a.length)[0];
  if (base === '/admin/productos') {
    return {
      ...AYUDA[base],
      titulo: 'Ficha del producto',
      resumen: 'Aquí cambias los datos de un producto: nombre, fotos, si se ve en la tienda y en el TV. Al terminar, toca “Guardar” al final.',
      recorrido: [MENU, BOTON_AYUDA],
    };
  }
  return base ? AYUDA[base] : GENERAL;
}
