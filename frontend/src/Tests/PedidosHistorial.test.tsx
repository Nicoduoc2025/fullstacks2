import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import Pedidos from '../pages/Orders';
import { pedidosApi } from '../services/api';
import type { Pedido } from '../types';

test.each(['CLIENTE', 'VENDEDOR', 'ADMIN'] as const)(
  '%s puede consultar detalles y recibe los permisos correspondientes', async (rol) => {
    const pedido: Pedido = {
      id: 1, codigoPedido: 'SV-001', usuarioId: 7, fechaCreacion: '2026-11-23T11:56:00',
      estado: 'CONFIRMADO', total: 20000,
      detalles: [{ id: 1, productoCodigo: 'GA002', productoNombre: 'Guitarra',
        cantidad: 2, precioUnitario: 10000, subtotal: 20000 }],
    };
    vi.spyOn(pedidosApi, 'mios').mockResolvedValue([pedido]);
    vi.spyOn(pedidosApi, 'todos').mockResolvedValue([pedido]);
    const eliminar = vi.spyOn(pedidosApi, 'eliminar').mockResolvedValue();
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<Pedidos rol={rol} usuarioId={7} productos={[{
      Codigo: 'GA002', Nombre: 'Guitarra actual', Marca: 'Fender', Categoria: 'Guitarras',
      Modelo: 'CD-60S', Precio: 30000, Stock: 1, Imagen: '/img/guitarra.webp',
    }]} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Detalles' }));
    expect(screen.getByRole('img', { name: 'Guitarra' })).toHaveAttribute('src', '/img/guitarra.webp');
    expect(screen.getByText('10.000 CLP')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /agregar al carrito/i })).not.toBeInTheDocument();

    if (rol === 'VENDEDOR') {
      expect(screen.queryByRole('button', { name: 'Eliminar' })).toBeNull();
      expect(screen.queryByRole('combobox')).toBeNull();
      return;
    }

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(confirmar).toHaveBeenCalledWith(expect.stringContaining('SV-001'));
    expect(eliminar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByText('No hay pedidos registrados.')).toBeInTheDocument();
    expect(eliminar).toHaveBeenCalledWith(1);
  },
);
