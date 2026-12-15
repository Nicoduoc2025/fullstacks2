import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import Ayuda from '../pages/Help';
import { soporteApi, type Solicitud } from '../services/soporteApi';
import type { Rol } from '../types';

const solicitud: Solicitud = {
  id: 7, tipo: 'CONSULTA', asunto: 'Duda sobre mi pedido',
  fechaCreacion: '2026-12-08T15:00:00Z', estado: 'ABIERTO',
};

function abrir(rol?: Rol) {
  render(<MemoryRouter><Ayuda sesion={rol ? {
    id: 1, rol, correo: 'demo@example.com', nombreUsuario: 'Demo', estado: 'Activo',
  } : null} /></MemoryRouter>);
}

test('la ayuda pública ofrece iniciar sesión para enviar una solicitud', () => {
  abrir();
  expect(screen.getByRole('heading', { name: 'Ayuda y contacto' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/login');
  expect(screen.queryByRole('button', { name: 'Enviar solicitud' })).not.toBeInTheDocument();
});

test('valida los campos, crea la solicitud y muestra su número en el historial', async () => {
  vi.spyOn(soporteApi, 'propias').mockResolvedValue([]);
  const crear = vi.spyOn(soporteApi, 'crear').mockResolvedValue(solicitud);
  abrir('CLIENTE');
  await screen.findByRole('region', { name: 'Mis solicitudes' });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Selecciona un tipo de solicitud. Ingresa el asunto. Ingresa el mensaje.');
  expect(crear).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('Tipo de solicitud'), { target: { value: 'CONSULTA' } });
  fireEvent.change(screen.getByLabelText('Asunto'), { target: { value: solicitud.asunto } });
  fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Detalle de la consulta' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
  expect(await screen.findByText(/Tu solicitud fue enviada correctamente/)).toHaveTextContent('#7');
  expect(within(screen.getByRole('region', { name: 'Mis solicitudes' })).getByText(solicitud.asunto)).toBeInTheDocument();
  expect(crear).toHaveBeenCalledWith({ tipo: 'CONSULTA', asunto: solicitud.asunto, mensaje: 'Detalle de la consulta' });
  expect(screen.queryByRole('region', { name: 'Gestión de solicitudes' })).not.toBeInTheDocument();
});

test.each(['ADMIN', 'VENDEDOR'] as const)('%s puede abrir y gestionar la solicitud', async (rol) => {
  const detalle = { ...solicitud, usuarioId: 2, mensaje: 'Detalle de la consulta' };
  vi.spyOn(soporteApi, 'propias').mockResolvedValue([]);
  vi.spyOn(soporteApi, 'todas').mockResolvedValue([solicitud]);
  vi.spyOn(soporteApi, 'detalle').mockResolvedValue(detalle);
  const cambio = vi.spyOn(soporteApi, 'cambiarEstado').mockResolvedValue({ ...detalle, estado: 'RESUELTO' });
  abrir(rol);

  const gestion = within(await screen.findByRole('region', { name: 'Gestión de solicitudes' }));
  fireEvent.click(gestion.getByRole('button', { name: 'Detalles' }));
  expect(await gestion.findByText(detalle.mensaje)).toBeInTheDocument();
  fireEvent.change(gestion.getByLabelText('Cambiar estado'), { target: { value: 'RESUELTO' } });
  await waitFor(() => expect(gestion.getByText('Estado:', { exact: false })).toHaveTextContent('Resuelto'));
  expect(cambio).toHaveBeenCalledWith(7, 'RESUELTO');
  fireEvent.change(gestion.getByLabelText('Filtrar por estado'), { target: { value: 'ABIERTO' } });
  expect(gestion.getByText('No hay solicitudes para mostrar.')).toBeInTheDocument();
});
