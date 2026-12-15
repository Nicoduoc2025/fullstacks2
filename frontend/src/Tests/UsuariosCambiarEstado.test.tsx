import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { abrirComoAdministrador } from './montarAplicacion';
import { usuariosIniciales } from '../data/Usuarios';

import { usuariosApi } from '../services/api';
test('lista usuarios y permite desactivar y volver a activar una cuenta', async () => {
  await abrirComoAdministrador('Usuarios'); expect(screen.getAllByRole('row')).toHaveLength(usuariosIniciales.length + 1);
  for (const u of usuariosIniciales) expect(screen.getByText(u.correo)).toBeInTheDocument();
  let cuentas = usuariosIniciales;
  const cambiar = vi.spyOn(usuariosApi, 'cambiarEstado').mockImplementation(async (id, estado) => {
    cuentas = cuentas.map(u => u.id === id ? { ...u, estado } : u);
    return cuentas.find(u => u.id === id)!;
  });
  vi.mocked(usuariosApi.listar).mockImplementation(async () => cuentas);
  const row = screen.getByText('cliente@gmail.com').closest('tr')!;
  fireEvent.click(within(row).getByRole('button', { name: 'Desactivar' }));
  expect(await within(row).findByText('Inactivo')).toBeInTheDocument();
  fireEvent.click(within(row).getByRole('button', { name: 'Activar' }));
  expect(cambiar).toHaveBeenLastCalledWith(3, 'Activo');
  expect(await within(row).findByText('Activo')).toBeInTheDocument();
});
