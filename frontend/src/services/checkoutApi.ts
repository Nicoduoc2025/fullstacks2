import { solicitar } from './api';

export const despachos = {
  RETIRO: { nombre: 'Retiro en tienda', costo: 0 },
  STARKEN: { nombre: 'Starken', costo: 4990 },
  CHILEXPRESS: { nombre: 'Chilexpress', costo: 5990 },
};

export const metodosPago = {
  TARJETA_SIMULADA: 'Tarjeta',
  DEBITO_SIMULADO: 'Tarjeta de débito',
  CREDITO_SIMULADO: 'Tarjeta de crédito',
  TRANSFERENCIA_SIMULADA: 'Transferencia bancaria',
};

export const estadosPago = {
  PENDIENTE: 'Pendiente',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
};

export type Despacho = keyof typeof despachos;
export type MetodoPago = keyof typeof metodosPago;
export type EstadoPago = keyof typeof estadosPago;

export type Entrega = {
  receptor: string;
  telefono: string;
  region?: string | null;
  comuna?: string | null;
  direccion?: string | null;
  observaciones?: string | null;
};

export type SolicitudCheckout = {
  intento: string;
  items: { productoCodigo: string; cantidad: number }[];
  subtotal: number;
  despacho: Despacho;
  entrega: Entrega;
  metodoPago: MetodoPago;
};

export type ResultadoCheckout = {
  codigoPedido: string | null;
  transaccion: string;
  subtotal: number;
  costoDespacho: number;
  total: number;
  despacho: Despacho;
  entrega: Entrega;
  metodoPago: MetodoPago;
  estadoPago: EstadoPago;
};

export function procesarCheckout(solicitud: SolicitudCheckout): Promise<ResultadoCheckout> {
  return solicitar('/api/pedidos/checkout', {
    method: 'POST',
    body: JSON.stringify(solicitud),
  });
}
