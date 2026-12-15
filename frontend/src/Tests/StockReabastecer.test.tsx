import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { abrirComoAdministrador } from './montarAplicacion';
import { productosIniciales } from '../data/products';

import { productosApi } from '../services/api';
test('lectura de inventario y reabastecimiento actualizan solo el producto elegido', async () => {
  await abrirComoAdministrador('Inventario');
  expect(screen.getAllByRole('row')).toHaveLength(productosIniciales.length + 1);
  for (const p of productosIniciales) expect(screen.getByText(p.Codigo)).toBeInTheDocument();
  const actualizado = { ...productosIniciales[0], Stock: 9 };
  const reabastecer = vi.spyOn(productosApi, 'reabastecer').mockResolvedValue(actualizado);
  vi.mocked(productosApi.listar).mockResolvedValue([actualizado, ...productosIniciales.slice(1)]);
  const row = screen.getByText('GA001').closest('tr')!;
  expect(within(row).getAllByRole('cell')[4]).toHaveTextContent(/^8$/);
  fireEvent.click(within(row).getByRole('button', { name: '+1' }));
  expect(reabastecer).toHaveBeenCalledWith('GA001', 1);
  expect(await within(row).findByText('9')).toBeInTheDocument();
  const other = screen.getByText('GA002').closest('tr')!;
  expect(within(other).getAllByRole('cell')[4]).toHaveTextContent(/^5$/);
});
