import type { Producto } from '../types';

type Cantidades = Map<string, number>;

function clave(usuarioId?: number) {
  return `sonido-vivo-carrito-${usuarioId ?? 'visitante'}`;
}

export function leerCarrito(usuarioId?: number): Cantidades {
  const cantidades: Cantidades = new Map();
  try {
    const datos: unknown = JSON.parse(localStorage.getItem(clave(usuarioId)) ?? '[]');
    if (Array.isArray(datos)) {
      for (const par of datos) {
        if (!Array.isArray(par)) continue;
        const [codigo, cantidad] = par;
        if (typeof codigo === 'string' && Number.isSafeInteger(cantidad) && cantidad > 0) {
          cantidades.set(codigo, cantidad);
        }
      }
    }
  } catch {
    // El navegador puede bloquear el almacenamiento o contener JSON dañado.
  }
  return cantidades;
}

export function guardarCarrito(cantidades: Cantidades, usuarioId?: number) {
  try {
    if (cantidades.size) localStorage.setItem(clave(usuarioId), JSON.stringify([...cantidades]));
    else localStorage.removeItem(clave(usuarioId));
    return true;
  } catch {
    return false;
  }
}

export function resolverCarrito(cantidades: Cantidades, productos: Producto[]) {
  return [...cantidades].flatMap(([codigo, cantidad]) => {
    const producto = productos.find(p => p.Codigo === codigo);
    if (!producto || producto.Stock < 1) return [];
    return [{ producto, cantidad: Math.min(cantidad, producto.Stock) }];
  });
}
