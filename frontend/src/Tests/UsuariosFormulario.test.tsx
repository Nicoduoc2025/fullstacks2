import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { abrirComoAdministrador } from './montarAplicacion';

function escribir(etiqueta: string, valor: string) {
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
}

function guardar() {
  fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
}

async function editarCliente() {
  await abrirComoAdministrador('Usuarios');
  const fila = (await screen.findByText('cliente@gmail.com')).closest('tr')!;
  fireEvent.click(within(fila).getByRole('button', { name: 'Editar' }));
  return fila;
}

test('crea un vendedor y muestra la cuenta devuelta por el servidor', async () => {
  await abrirComoAdministrador('Usuarios');
  const datos = { nombreUsuario: 'Camila', correo: 'camila@example.cl', rol: 'VENDEDOR', estado: 'Activo' };
  const peticion = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: 4, ...datos }));
  fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }));
  escribir('Nombre de usuario', ' Camila ');
  escribir('Correo electrónico', datos.correo);
  escribir('Rol', datos.rol);
  escribir('Contraseña', 'prueba123');
  guardar();
  expect(await screen.findByText(datos.correo)).toBeInTheDocument();
  expect(peticion).toHaveBeenCalledWith(expect.stringMatching(/\/api\/usuarios$/), expect.objectContaining({ method: 'POST' }));
  expect(JSON.parse(String(peticion.mock.calls[0][1]?.body))).toEqual({ ...datos, contrasena: 'prueba123' });
  expect(screen.queryByLabelText('Contraseña')).toBeNull();
});

test('edita los datos sin enviar una contraseña vacía', async () => {
  const fila = await editarCliente();
  const datos = { nombreUsuario: 'Ana', correo: 'ana@example.cl', rol: 'VENDEDOR', estado: 'Inactivo' };
  const peticion = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: 3, ...datos }));
  expect(screen.getByLabelText('Nueva contraseña')).toHaveValue('');
  escribir('Nombre de usuario', datos.nombreUsuario);
  escribir('Correo electrónico', datos.correo);
  escribir('Rol', datos.rol);
  escribir('Estado', datos.estado);
  guardar();
  expect(await within(fila).findByText(datos.correo)).toBeInTheDocument();
  expect(within(fila).getByText('Inactivo')).toBeInTheDocument();
  expect(peticion).toHaveBeenCalledWith(expect.stringMatching(/\/api\/usuarios\/3$/), expect.objectContaining({ method: 'PUT' }));
  expect(JSON.parse(String(peticion.mock.calls[0][1]?.body))).toEqual(datos);
});

test('permite cambiar la contraseña sin mostrarla en la tabla', async () => {
  await editarCliente();
  const peticion = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({
    id: 3, nombreUsuario: 'cliente_demo', correo: 'cliente@gmail.com', rol: 'CLIENTE', estado: 'Activo',
  }));
  escribir('Nueva contraseña', 'nueva123');
  guardar();
  expect(await screen.findByRole('status')).toHaveTextContent('actualizado');
  expect(JSON.parse(String(peticion.mock.calls[0][1]?.body)).contrasena).toBe('nueva123');
  expect(screen.queryByText('nueva123')).toBeNull();
});

test('conserva el formulario al rechazar un correo duplicado y permite cancelar', async () => {
  const fila = await editarCliente();
  const mensaje = 'Ya existe un usuario con ese correo.';
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ error: 'Conflict' }, { status: 409 }));
  escribir('Correo electrónico', 'admin@sonidovivo.cl');
  guardar();
  expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
  expect(screen.getByLabelText('Correo electrónico')).toHaveValue('admin@sonidovivo.cl');
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(within(fila).getByText('cliente@gmail.com')).toBeInTheDocument();
});
