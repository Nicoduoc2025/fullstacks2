import { useState, type FormEvent } from 'react';
import type { Usuario } from '../types';
import { usuariosApi } from '../services/api';
import Boton from '../components/atoms/Button';

interface PropiedadesUsuarios {
  usuarios: Usuario[];
  alGuardar: (usuario: Usuario) => void;
  alCambiarEstado: (id: number) => Promise<void>;
}

export default function Usuarios({ usuarios, alGuardar, alCambiarEstado }: PropiedadesUsuarios) {
  const [formulario, mostrarFormulario] = useState<Usuario | 'nuevo' | null>(null);
  const [guardando, establecerGuardando] = useState(false);
  const [error, establecerError] = useState('');
  const [mensaje, establecerMensaje] = useState('');
  const actual = formulario === 'nuevo' ? null : formulario;

  function abrir(usuario: Usuario | 'nuevo' | null) {
    establecerError('');
    establecerMensaje('');
    mostrarFormulario(usuario);
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (guardando) return;
    const campos = new FormData(evento.currentTarget);
    const contrasena = String(campos.get('contrasena') ?? '');
    const datos = {
      nombreUsuario: String(campos.get('nombreUsuario')).trim(),
      correo: String(campos.get('correo')).trim(),
      rol: campos.get('rol') as Usuario['rol'],
      estado: campos.get('estado') as Usuario['estado'],
    };
    if (!datos.nombreUsuario) {
      establecerError('Escribe un nombre de usuario.');
      return;
    }
    if ((!actual || contrasena) && (!contrasena.trim() || contrasena.length < 6)) {
      establecerError('La contraseña debe tener al menos 6 caracteres y no puede contener solo espacios.');
      return;
    }
    establecerGuardando(true);
    establecerError('');
    try {
      const usuario = actual
        ? await usuariosApi.actualizar(actual.id, contrasena ? { ...datos, contrasena } : datos)
        : await usuariosApi.crear({ ...datos, contrasena });
      alGuardar(usuario);
      mostrarFormulario(null);
      establecerMensaje(`Usuario ${usuario.nombreUsuario} ${actual ? 'actualizado' : 'creado'} correctamente.`);
    } catch (causa) {
      establecerError(causa instanceof Error ? causa.message : 'No se pudo guardar el usuario.');
    } finally {
      establecerGuardando(false);
    }
  }

  return (
    <main className="pagina">
      <section className="encabezado-pagina">
        <span className="etiqueta-superior">SOLO ADMINISTRADOR · MICROSERVICIO DE USUARIOS</span>
        <h1>Gestión de usuarios</h1>
        <p>Crea cuentas, asigna roles y administra el acceso de los usuarios.</p>
        {!formulario && <Boton onClick={() => abrir('nuevo')}>Crear usuario</Boton>}
        {mensaje && <p role="status">{mensaje}</p>}
      </section>

      {formulario && (
        <form className="formulario-inventario row g-3" onSubmit={guardar}>
          <h2 className="col-12">{actual ? 'Editar usuario' : 'Nuevo usuario'}</h2>
          <div className="col-12 col-md-6">
            <label htmlFor="nombre-usuario">Nombre de usuario</label>
            <input className="form-control" id="nombre-usuario" name="nombreUsuario" required
              maxLength={80} defaultValue={actual?.nombreUsuario} autoFocus />
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="correo-usuario">Correo electrónico</label>
            <input className="form-control" id="correo-usuario" name="correo" type="email" required
              maxLength={120} defaultValue={actual?.correo} />
          </div>
          <div className="col-12 col-md-6">
            <label htmlFor="clave-usuario">{actual ? 'Nueva contraseña' : 'Contraseña'}</label>
            <input className="form-control" id="clave-usuario" name="contrasena" type="password"
              required={!actual} minLength={6} maxLength={72} autoComplete="new-password" aria-describedby="ayuda-clave" />
            <small id="ayuda-clave">De 6 a 72 caracteres.{actual && ' Déjala en blanco para conservar la actual.'}</small>
          </div>
          <div className="col-6 col-md-3">
            <label htmlFor="rol-usuario">Rol</label>
            <select className="form-control" id="rol-usuario" name="rol" defaultValue={actual?.rol ?? 'CLIENTE'}>
              <option value="CLIENTE">Cliente</option>
              <option value="VENDEDOR">Vendedor</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </div>
          <div className="col-6 col-md-3">
            <label htmlFor="estado-usuario">Estado</label>
            <select className="form-control" id="estado-usuario" name="estado" defaultValue={actual?.estado ?? 'Activo'}>
              <option>Activo</option>
              <option>Inactivo</option>
            </select>
          </div>
          {error && <p className="alert alert-danger" role="alert">{error}</p>}
          <div className="col-12 d-flex gap-2 flex-wrap">
            <Boton type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar cambios'}</Boton>
            <Boton type="button" className="secundario" disabled={guardando} onClick={() => abrir(null)}>Cancelar</Boton>
          </div>
        </form>
      )}

      <div className="contenedor-tabla">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((usuario) => (
              <tr key={usuario.id}>
                <td>{usuario.id}</td>
                <td>{usuario.nombreUsuario}</td>
                <td>{usuario.correo}</td>
                <td><span className="etiqueta-rol">{usuario.rol}</span></td>
                <td className={usuario.estado === 'Activo' ? 'estado-disponible' : 'estado-agotado'}>
                  {usuario.estado}
                </td>
                <td>
                  <div className="d-flex gap-2">
                    <Boton className="pequeno" disabled={!!formulario} onClick={() => abrir(usuario)}>Editar</Boton>
                    <Boton className="pequeno secundario" disabled={!!formulario} onClick={() => void alCambiarEstado(usuario.id)}>
                      {usuario.estado === 'Activo' ? 'Desactivar' : 'Activar'}
                    </Boton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
