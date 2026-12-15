import { useEffect, useState } from 'react';
import Boton from '../atoms/Button';
import {
  estadosSoporte, soporteApi, tiposSoporte, type DetalleSolicitud, type EstadoSoporte, type Solicitud,
} from '../../services/soporteApi';

export default function SolicitudesSoporte({ solicitudes, gestion = false, alCambiarEstado }: {
  solicitudes: Solicitud[];
  gestion?: boolean;
  alCambiarEstado: (solicitud: Solicitud) => void;
}) {
  const [filtro, establecerFiltro] = useState('');
  const [seleccion, establecerSeleccion] = useState<number | null>(null);
  const [detalle, establecerDetalle] = useState<DetalleSolicitud | null>(null);
  const [guardando, establecerGuardando] = useState(false);
  const [error, establecerError] = useState('');

  useEffect(() => {
    if (seleccion === null) return;
    let vigente = true;
    soporteApi.detalle(seleccion)
      .then((datos) => { if (vigente) establecerDetalle(datos); })
      .catch((fallo: unknown) => {
        if (vigente) establecerError(fallo instanceof Error ? fallo.message : 'No se pudo abrir la solicitud.');
      });
    return () => { vigente = false; };
  }, [seleccion]);

  function abrir(id: number | null) {
    establecerSeleccion(id);
    establecerDetalle(null);
    establecerError('');
  }

  async function cambiarEstado(solicitud: DetalleSolicitud, nuevoEstado: EstadoSoporte) {
    establecerGuardando(true);
    establecerError('');
    try {
      const actualizada = await soporteApi.cambiarEstado(solicitud.id, nuevoEstado);
      establecerDetalle(actualizada);
      alCambiarEstado(actualizada);
      if (filtro && actualizada.estado !== filtro) abrir(null);
    } catch (fallo) {
      establecerError(fallo instanceof Error ? fallo.message : 'No se pudo cambiar el estado.');
    } finally {
      establecerGuardando(false);
    }
  }

  const visibles = filtro ? solicitudes.filter(({ estado }) => estado === filtro) : solicitudes;

  return (
    <div className="soporte-solicitudes">
      {gestion && (
        <label>Filtrar por estado
          <select value={filtro} disabled={guardando} onChange={(evento) => {
            establecerFiltro(evento.target.value);
            abrir(null);
          }}>
            <option value="">Todos los estados</option>
            {Object.entries(estadosSoporte).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select>
        </label>
      )}
      {error && <p className="error-login" role="alert">{error}</p>}
      {!visibles.length && <p className="texto-secundario">No hay solicitudes para mostrar.</p>}
      {visibles.map((solicitud) => (
        <article key={solicitud.id} className="soporte-solicitud">
          <small>#{solicitud.id} · {tiposSoporte[solicitud.tipo]} · {new Date(solicitud.fechaCreacion).toLocaleString('es-CL')}</small>
          <h3>{solicitud.asunto}</h3>
          <p>Estado: <strong>{estadosSoporte[solicitud.estado]}</strong></p>
          {gestion && (
            <Boton type="button" className="secundario" disabled={guardando} aria-expanded={seleccion === solicitud.id}
              onClick={() => abrir(seleccion === solicitud.id ? null : solicitud.id)}>
              Detalles
            </Boton>
          )}
          {seleccion === solicitud.id && !detalle && !error && <p role="status">Cargando detalle…</p>}
          {seleccion === solicitud.id && detalle && (
            <div className="soporte-detalle">
              <small>Usuario #{detalle.usuarioId}</small>
              <p>{detalle.mensaje}</p>
              <label>Cambiar estado
                <select value={detalle.estado} disabled={guardando}
                  onChange={(evento) => void cambiarEstado(detalle, evento.target.value as EstadoSoporte)}>
                  {Object.entries(estadosSoporte).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
                </select>
              </label>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
