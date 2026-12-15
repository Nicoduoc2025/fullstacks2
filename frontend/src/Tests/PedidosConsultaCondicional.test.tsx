import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import Pedidos from '../pages/Orders';

import { pedidosApi } from '../services/api';

test('la búsqueda normaliza el código y muestra el pedido después de consultar', async () => {
  vi.spyOn(pedidosApi, 'todos').mockResolvedValue([]);
  const buscar = vi.spyOn(pedidosApi, 'buscarPorCodigo').mockResolvedValue({
    id: 1, codigoPedido: 'SV-8041', usuarioId: 3, fechaCreacion: '2026-11-23T11:56:00',
    estado: 'EN_PREPARACION', total: 20000, detalles: [],
  });
  render(<Pedidos rol="VENDEDOR" usuarioId={2} productos={[]} />);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '  sv-8041  ' } });
  expect(buscar).not.toHaveBeenCalled();
  expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /buscar por código/i }));
  expect(buscar).toHaveBeenCalledWith('SV-8041');
  expect(await screen.findByRole('heading', { name: 'SV-8041' })).toBeInTheDocument();
  expect(screen.getByText(/EN PREPARACIÓN/)).toBeInTheDocument();
});
