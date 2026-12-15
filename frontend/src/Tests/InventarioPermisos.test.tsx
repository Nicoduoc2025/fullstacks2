import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import Inventario from '../pages/Stock';

test.each(['VENDEDOR', 'ADMIN'] as const)('permisos de inventario de %s', rol => {
  render(<Inventario rol={rol} productos={[{
    Codigo: 'GA002', Nombre: 'Guitarra', Marca: 'Fender', Categoria: 'Guitarras',
    Modelo: 'CD', Precio: 20000, Stock: 2, Imagen: '/img/guitarra.webp',
  }]} alCrear={vi.fn()} alActualizar={vi.fn()} alEliminar={vi.fn()} alReabastecer={vi.fn()} />);
  expect(screen.getByText('GA002')).toBeInTheDocument();
  expect(Boolean(screen.queryByLabelText(/Marca/i))).toBe(rol === 'ADMIN');
  for (const name of ['Editar', 'Eliminar', '+1']) {
    expect(Boolean(screen.queryByRole('button', { name }))).toBe(rol === 'ADMIN');
  }
});
