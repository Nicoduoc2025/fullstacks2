import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import Aplicacion from '../App';
import { productosApi } from '../services/api';
import { guardarCarrito, leerCarrito, resolverCarrito } from '../services/carrito';
import { productosIniciales } from '../data/products';

const producto = { ...productosIniciales[0], Stock: 5 };
const montar = () => render(<MemoryRouter initialEntries={['/catalogo']}><Aplicacion /></MemoryRouter>);

afterEach(() => localStorage.clear());

test('recupera la cantidad al recargar y guarda la eliminación del último artículo', async () => {
  vi.spyOn(productosApi, 'listar').mockResolvedValue([producto]);
  const vista = montar();
  fireEvent.click(await screen.findByRole('button', { name: /agregar al carrito/i }));
  fireEvent.click(screen.getByLabelText('Abrir carrito'));
  fireEvent.click(screen.getByLabelText('Aumentar cantidad'));
  vista.unmount();

  montar();
  fireEvent.click(screen.getByLabelText('Abrir carrito'));
  expect(await screen.findByText('2 productos seleccionados')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Quitar'));
  expect(leerCarrito().size).toBe(0);
});

test('separa cuentas y limita la cantidad a las existencias disponibles', () => {
  guardarCarrito(new Map([[producto.Codigo, 8]]), 1);
  expect(leerCarrito(2).size).toBe(0);
  expect(leerCarrito().size).toBe(0);
  expect(resolverCarrito(leerCarrito(1), [producto])).toEqual([{ producto, cantidad: 5 }]);
});

test('tolera datos dañados', () => {
  localStorage.setItem('sonido-vivo-carrito-visitante', '{');
  expect(leerCarrito().size).toBe(0);
});
