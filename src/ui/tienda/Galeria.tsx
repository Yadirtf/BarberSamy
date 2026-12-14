'use client';

import { useState } from 'react';

export function Galeria({ fotos, nombre, fondo, etiqueta }: { fotos: { grande: string; mini: string }[]; nombre: string; fondo: React.CSSProperties; etiqueta?: string | null }) {
  const [i, setI] = useState(0);
  const sello = etiqueta ? <span className="galeria-etiqueta">{etiqueta}</span> : null;
  if (!fotos.length) {
    return (
      <div className="galeria-principal" style={fondo}>
        {sello}
        <span className="sin-foto" aria-hidden="true">{nombre.slice(0, 1)}</span>
      </div>
    );
  }
  return (
    <div>
      <div className="galeria-principal" style={fondo}>
        {sello}
        <img key={fotos[i].grande} src={fotos[i].grande} alt={nombre} width={900} height={900} />
      </div>
      {fotos.length > 1 && (
        <div className="galeria-miniaturas">
          {fotos.map((f, k) => (
            <button key={f.mini} type="button" className={k === i ? 'activo' : ''} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`} aria-pressed={k === i}>
              <img src={f.mini} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
