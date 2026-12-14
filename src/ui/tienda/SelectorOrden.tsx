'use client';

import { useRouter } from 'next/navigation';
import { useId } from 'react';

/** "Ordenar por". Cada opción ya trae su enlace armado en el servidor (con los filtros actuales). */
export function SelectorOrden({ actual, opciones }: { actual: string; opciones: { valor: string; etiqueta: string; href: string }[] }) {
  const router = useRouter();
  const id = useId();
  return (
    <div className="selector-orden">
      <label htmlFor={id}>Ordenar</label>
      <select
        id={id}
        value={actual}
        onChange={(e) => {
          const o = opciones.find((x) => x.valor === e.target.value);
          if (o) router.push(o.href, { scroll: false });
        }}
      >
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
      </select>
    </div>
  );
}
