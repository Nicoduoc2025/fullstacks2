import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import ImagenProducto from '../components/atoms/ProductImage';

test('recupera la foto local desde la ruta antigua de GA002', () => {
  render(<ImagenProducto producto={{
    Codigo: 'GA002', Nombre: 'Guitarra acústica', Imagen: '/img/guitarra-ga002.webp',
  }} />);
  expect(screen.getByRole('img', { name: 'Guitarra acústica' }))
    .toHaveAttribute('src', '/img/Guitarra Acústica Dreadnought.jpg');
});

test('muestra un aviso si la foto falla y usa una nueva ruta al actualizar el producto', () => {
  const producto = { Codigo: 'GA001', Nombre: 'Guitarra', Imagen: 'xd' };
  const { rerender } = render(<ImagenProducto producto={producto} />);
  fireEvent.error(screen.getByRole('img', { name: 'Guitarra' }));
  expect(screen.getByText('Imagen no disponible')).toBeInTheDocument();

  rerender(<ImagenProducto producto={{ ...producto, Imagen: 'public/img/guitarra.webp' }} />);
  expect(screen.getByRole('img', { name: 'Guitarra' })).toHaveAttribute('src', '/img/guitarra.webp');
});
