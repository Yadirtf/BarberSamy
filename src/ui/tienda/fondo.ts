/** Halo de color detrás de la foto del producto (el mismo recurso visual de la vitrina del TV). */
export function fondoProducto(color: string): React.CSSProperties {
  const h = /^#[0-9a-f]{6}$/i.test(color) ? color : '#d81b60';
  return { background: `radial-gradient(60% 55% at 50% 55%, ${h}40, ${h}0d 70%, transparent), radial-gradient(120% 90% at 50% 0%, #ffffff, #f6f0e8)` };
}
