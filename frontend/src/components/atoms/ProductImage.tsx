import { useState } from 'react';
import type { Producto } from '../../types';

type Propiedades = {
  producto: Pick<Producto, 'Codigo' | 'Imagen' | 'Nombre'>;
  className?: string;
};

export default function ImagenProducto({ producto, className }: Propiedades) {
  const ruta = producto.Imagen?.trim().replace(/^\/?(?:public\/)?img\//, '/img/');
  const origen = producto.Codigo === 'GA002' && ruta === '/img/guitarra-ga002.webp'
    ? '/img/Guitarra Acústica Dreadnought.jpg'
    : ruta;
  const [origenFallido, establecerOrigenFallido] = useState<string>();

  if (!origen || origenFallido === origen) {
    return (
      <div className={`imagen-producto-no-disponible ${className ?? ''}`}
        role="img" aria-label={`Imagen no disponible para ${producto.Nombre}`}>
        Imagen no disponible
      </div>
    );
  }

  return <img className={className} src={origen} alt={producto.Nombre}
    onError={() => establecerOrigenFallido(origen)} />;
}
