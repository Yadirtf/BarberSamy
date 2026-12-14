import { numeroWhatsapp } from './pedidos/mensajeWhatsapp';
import { z } from 'zod';

/** Modo de animación del televisor. "auto" mide los cuadros por segundo y baja a liviano si hace falta. */
export const MODOS_LIVIANO = ['auto', 'siempre', 'nunca'] as const;

/**
 * Cómo se arma cada vuelta del televisor. El TV vuelve a barajar en cada vuelta,
 * así que con cualquier modo distinto de "orden" nunca se repite la misma secuencia.
 * - orden: revistas y productos en el orden del panel (con portada de cada revista).
 * - revistas: las revistas salen en distinto orden cada vuelta; sus productos, en orden.
 * - productos: revistas en orden, pero sus productos barajados.
 * - intercalado: un producto de cada revista por turno (Avon, Yanbal, Ésika, Avon...).
 * - todo: todos los productos de todas las revistas mezclados al azar.
 */
export const MODOS_MEZCLA = ['orden', 'revistas', 'productos', 'intercalado', 'todo'] as const;
export type ModoMezcla = (typeof MODOS_MEZCLA)[number];

/** Configuración general del negocio. Es un único documento. */
export interface Configuracion {
  negocio: string;
  eslogan: string;
  /** Número con indicativo, sin + ni espacios: 573001234567 */
  whatsapp: string;
  encabezadoPedido: string;
  mensajeMarcaTV: string;
  /** Cómo se entregan los pedidos (en el local, domicilio, zonas). Se muestra en el carrito. */
  infoEntrega: string;
  /** Medios de pago que acepta el local. Se muestran en el carrito y en la portada. */
  mediosPago: string[];
  tv: AjustesTV;
}

export interface AjustesTV {
  /** Revistas que salen en el TV, en el orden en que salen. */
  revistaIds: string[];
  segundosPorProducto: number;
  segundosPortada: number;
  /** Cada cuántos productos aparece la pantalla del local (0 = nunca). */
  mostrarMarcaCada: number;
  /** Tope de productos por revista en cada vuelta; el resto rota en las siguientes (0 = sin tope). */
  maxPorRevista: number;
  modoLiviano: (typeof MODOS_LIVIANO)[number];
  ajustePantalla: number;
  mezcla: ModoMezcla;
}

export const CONFIGURACION_INICIAL: Configuracion = {
  negocio: 'SALA DE BELLEZA SAMY',
  eslogan: 'Tu Barbero de Confianza',
  whatsapp: '',
  encabezadoPedido: 'Hola! Quiero hacer este pedido:',
  mensajeMarcaTV: 'Todos estos productos los puedes pedir <b>aquí mismo</b>. Pregúntale a tu barbero.',
  infoEntrega: 'Recógelo en el local o pregúntanos por domicilio.',
  mediosPago: ['Efectivo'],
  tv: {
    revistaIds: [],
    segundosPorProducto: 11,
    segundosPortada: 5,
    mostrarMarcaCada: 6,
    maxPorRevista: 12,
    modoLiviano: 'auto',
    ajustePantalla: 1,
    mezcla: 'orden',
  },
};

export const datosConfiguracionSchema = z.object({
  negocio: z.string().trim().min(1).max(40),
  eslogan: z.string().trim().max(80).default(''),
  whatsapp: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!/[0-9]/.test(v)) return '';
      const n = numeroWhatsapp(v);
      if (!n) ctx.addIssue({ code: 'custom', message: 'Número incompleto: escribe el celular con indicativo, ej. 573001234567' });
      return n;
    }),
  encabezadoPedido: z.string().trim().max(200).default(''),
  mensajeMarcaTV: z.string().trim().max(300).default(''),
  infoEntrega: z.string().trim().max(200).default(''),
  /** Llega como lista o como texto separado por comas desde el formulario. */
  mediosPago: z
    .union([z.array(z.string()), z.string()])
    .default([])
    .transform((v) => (Array.isArray(v) ? v : v.split(',')).map((x) => x.trim()).filter(Boolean).slice(0, 10))
    .pipe(z.array(z.string().max(30))),
});

export const ajustesTVSchema = z.object({
  revistaIds: z.array(z.string().min(1)).max(100),
  segundosPorProducto: z.coerce.number().int().min(4).max(60),
  segundosPortada: z.coerce.number().int().min(2).max(30),
  mostrarMarcaCada: z.coerce.number().int().min(0).max(100),
  maxPorRevista: z.coerce.number().int().min(0).max(500),
  modoLiviano: z.enum(MODOS_LIVIANO),
  ajustePantalla: z.coerce.number().min(0.8).max(1),
  mezcla: z.enum(MODOS_MEZCLA).default('orden'),
});
