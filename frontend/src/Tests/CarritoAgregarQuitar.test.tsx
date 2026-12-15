import { fireEvent, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { abrirComoAdministrador } from './montarAplicacion';
import { productosIniciales } from '../data/products';

test('carrito agrega cantidades del mismo producto y permite quitarlo', async () => {
  await abrirComoAdministrador('Catálogo');
  const card = screen.getByRole('heading', { name: productosIniciales[0].Nombre }).closest('article')!;
  fireEvent.click(within(card).getByRole('button')); fireEvent.click(within(card).getByRole('button'));
  expect(screen.getByRole('button', { name: 'Abrir carrito' })).toHaveTextContent('2');
  fireEvent.click(screen.getByRole('button', { name: 'Abrir carrito' }));
  expect(screen.getByText('259.980 CLP', { selector: 'article b' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Quitar' }));
  expect(screen.getByText('Tu carrito está vacío.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Continuar con la compra' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Abrir carrito' })).toHaveTextContent('0');
});
