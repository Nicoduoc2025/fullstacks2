import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, PackageCheck } from 'lucide-react';
import FormularioSoporte from '../components/organisms/SupportForm';
import SolicitudesSoporte from '../components/organisms/SupportRequests';
import { soporteApi, type Solicitud } from '../services/soporteApi';
import type { Sesion } from '../types';
import './support.css';

export default function Ayuda({ sesion }: { sesion: Sesion | null }) {
  const [propias, establecerPropias] = useState<Solicitud[]>([]);
  const [todas, establecerTodas] = useState<Solicitud[]>([]);
  const [cargando, establecerCargando] = useState(!!sesion);
  const [error, establecerError] = useState('');
  const puedeGestionar = sesion?.rol === 'ADMIN' || sesion?.rol === 'VENDEDOR';

  useEffect(() => {
    if (!sesion) return;
    let vigente = true;
    Promise.all([soporteApi.propias(), puedeGestionar ? soporteApi.todas() : Promise.resolve([])])
      .then(([mias, gestion]) => {
        if (!vigente) return;
        establecerPropias((actuales) => [...actuales, ...mias.filter(({ id }) => !actuales.some((s) => s.id === id))]);
        establecerTodas((actuales) => [...actuales, ...gestion.filter(({ id }) => !actuales.some((s) => s.id === id))]);
      })
      .catch((fallo: unknown) => {
        if (vigente) establecerError(fallo instanceof Error ? fallo.message : 'No se pudieron cargar las solicitudes.');
      })
      .finally(() => { if (vigente) establecerCargando(false); });
    return () => { vigente = false; };
  }, [sesion?.id, puedeGestionar]);

  function agregar(solicitud: Solicitud) {
    establecerPropias((actuales) => [solicitud, ...actuales.filter(({ id }) => id !== solicitud.id)]);
    if (puedeGestionar) establecerTodas((actuales) => [solicitud, ...actuales.filter(({ id }) => id !== solicitud.id)]);
  }

  function actualizar(solicitud: Solicitud) {
    const actualizarLista = (actuales: Solicitud[]) => actuales.map((actual) => actual.id === solicitud.id ? solicitud : actual);
    establecerPropias(actualizarLista);
    establecerTodas(actualizarLista);
  }

  return (
    <main className="pagina">
      <section className="encabezado-pagina">
        <h1>Ayuda y contacto</h1>
        <p>Envía consultas, sugerencias o reclamos y revisa el estado de tus solicitudes.</p>
      </section>
      {sesion ? (
        <>
          <section className="tarjeta-tienda">
            <FormularioSoporte alCrear={agregar} />
          </section>
          {error && <p className="error-login" role="alert">{error}</p>}
          {cargando && <p role="status">Cargando solicitudes…</p>}
          {!cargando && (
            <>
              <section className="soporte-historial" aria-label="Mis solicitudes">
                <h2>Mis solicitudes</h2>
                <SolicitudesSoporte solicitudes={propias} alCambiarEstado={actualizar} />
              </section>
              {puedeGestionar && (
                <section className="soporte-historial" aria-label="Gestión de solicitudes">
                  <h2>Gestión de solicitudes</h2>
                  <SolicitudesSoporte solicitudes={todas} gestion alCambiarEstado={actualizar} />
                </section>
              )}
            </>
          )}
        </>
      ) : (
        <section className="tarjeta-tienda soporte-historial">
          <h2>Envía una solicitud</h2>
          <p>Inicia sesión para enviar una solicitud y consultar las anteriores.</p>
          <Link to="/login" className="boton">Iniciar sesión</Link>
        </section>
      )}
      <div className="cuadricula-tienda">
        <article className="tarjeta-tienda">
          <PackageCheck aria-hidden="true" />
          <h2>Consultas sobre un pedido</h2>
          <p>Revisa el estado, el código y los detalles de tu compra.</p>
          <Link to={sesion ? '/pedidos' : '/login'}>
            {sesion ? 'Ir a Mis pedidos' : 'Iniciar sesión para ver mis pedidos'}
          </Link>
        </article>
        <article className="tarjeta-tienda">
          <MapPin aria-hidden="true" />
          <h2>Contacto de la tienda</h2>
          <p>Consulta el teléfono, los horarios y la ubicación de la tienda en Viña del Mar.</p>
          <Link to="/tienda">Ver datos de la tienda y retiros</Link>
        </article>
      </div>
    </main>
  );
}
