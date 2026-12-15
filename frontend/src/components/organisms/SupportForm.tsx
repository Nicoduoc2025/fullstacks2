import { useState, type FormEvent } from 'react';
import Boton from '../atoms/Button';
import { soporteApi, tiposSoporte, type NuevaSolicitud, type Solicitud } from '../../services/soporteApi';

export default function FormularioSoporte({ alCrear }: { alCrear: (solicitud: Solicitud) => void }) {
  const [error, establecerError] = useState('');
  const [confirmacion, establecerConfirmacion] = useState<number | null>(null);
  const [enviando, establecerEnviando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const tipo = String(datos.get('tipo'));
    const asunto = String(datos.get('asunto')).trim();
    const mensaje = String(datos.get('mensaje')).trim();
    establecerConfirmacion(null);

    const tipoValido = Object.prototype.hasOwnProperty.call(tiposSoporte, tipo);
    if (!tipoValido || !asunto || !mensaje) {
      establecerError([
        !tipoValido && 'Selecciona un tipo de solicitud.',
        !asunto && 'Ingresa el asunto.',
        !mensaje && 'Ingresa el mensaje.',
      ].filter(Boolean).join(' '));
      return;
    }

    establecerError('');
    establecerEnviando(true);
    try {
      const solicitud = await soporteApi.crear({ tipo: tipo as NuevaSolicitud['tipo'], asunto, mensaje });
      establecerConfirmacion(solicitud.id);
      formulario.reset();
      alCrear(solicitud);
    } catch (fallo) {
      establecerError(fallo instanceof Error ? fallo.message : 'No pudimos enviar la solicitud.');
    } finally {
      establecerEnviando(false);
    }
  }

  return (
    <form className="soporte-formulario" onSubmit={enviar} noValidate>
      <fieldset disabled={enviando}>
        <legend>Enviar una solicitud</legend>
        <label>Tipo de solicitud
          <select name="tipo" defaultValue="" required>
            <option value="">Selecciona un tipo</option>
            {Object.entries(tiposSoporte).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select>
        </label>
        <label>Asunto<input name="asunto" maxLength={160} required /></label>
        <label>Mensaje<textarea name="mensaje" rows={5} maxLength={3000} required /></label>
        <Boton type="submit">{enviando ? 'Enviando…' : 'Enviar solicitud'}</Boton>
      </fieldset>
      {error && <p className="error-login" role="alert">{error}</p>}
      {confirmacion !== null && (
        <p role="status">Tu solicitud fue enviada correctamente. Número de solicitud: <strong>#{confirmacion}</strong>.</p>
      )}
    </form>
  );
}
