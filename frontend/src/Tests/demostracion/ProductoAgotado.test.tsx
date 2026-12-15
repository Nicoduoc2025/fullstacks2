import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import TarjetaProducto from '../../components/molecules/ProductCard';
import { productosIniciales } from '../../data/products';

test('[Fallo intencional] se espera poder agregar un producto agotado', () => {
  render(<TarjetaProducto producto={{ ...productosIniciales[0], Stock: 0 }} alAgregar={vi.fn()} />);
  expect(screen.getByRole('button')).toBeEnabled();
});
