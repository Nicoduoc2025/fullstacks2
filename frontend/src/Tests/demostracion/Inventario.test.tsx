import { expect, test } from 'vitest';
import { repositorioProductos } from '../../data/productRepository';
import { productosIniciales } from '../../data/products';

test('[Fallo intencional] se espera un producto adicional sin haberlo creado', () => {
  expect(repositorioProductos.obtenerTodos()).toHaveLength(productosIniciales.length + 1);
});
