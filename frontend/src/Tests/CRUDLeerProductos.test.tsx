import { expect, test } from 'vitest';
import { repositorioProductos } from '../data/productRepository';
import { productosIniciales } from '../data/products';

test('El repositorio devuelve todos los productos de la fuente simulada', () => {
  const result = repositorioProductos.obtenerTodos();

  expect(result).toHaveLength(productosIniciales.length);
  expect(result).toEqual(productosIniciales);
});