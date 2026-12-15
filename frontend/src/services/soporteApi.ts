import { solicitar } from './api';

export const tiposSoporte = { CONSULTA: 'Consulta', SUGERENCIA: 'Sugerencia', RECLAMO: 'Reclamo' };
export const estadosSoporte = {
  ABIERTO: 'Abierto', EN_REVISION: 'En revisión', RESUELTO: 'Resuelto', CERRADO: 'Cerrado',
};

export type EstadoSoporte = keyof typeof estadosSoporte;
export type NuevaSolicitud = { tipo: keyof typeof tiposSoporte; asunto: string; mensaje: string };
export type Solicitud = Pick<NuevaSolicitud, 'tipo' | 'asunto'> & {
  id: number;
  fechaCreacion: string;
  estado: EstadoSoporte;
};
export type DetalleSolicitud = Solicitud & { usuarioId: number; mensaje: string };

const ruta = '/api/soporte/solicitudes';
export const soporteApi = {
  crear: (datos: NuevaSolicitud) => solicitar<Solicitud>(ruta, {
    method: 'POST', body: JSON.stringify(datos),
  }),
  propias: () => solicitar<Solicitud[]>(`${ruta}/mias`),
  todas: () => solicitar<Solicitud[]>(ruta),
  detalle: (id: number) => solicitar<DetalleSolicitud>(`${ruta}/${id}`),
  cambiarEstado: (id: number, estado: EstadoSoporte) => solicitar<DetalleSolicitud>(`${ruta}/${id}/estado`, {
    method: 'PATCH', body: JSON.stringify({ estado }),
  }),
};
