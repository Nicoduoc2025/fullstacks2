import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const seleccion = [
  'UsuariosFormulario', 'UsuariosCambiarEstado', 'StockReabastecer',
  'LoginValido', 'LoginCorreoInvalido', 'CarritoAgregarQuitar',
  'PedidosConsultaCondicional', 'CatalogFiltrosCombinados',
  'CRUDCrearProducto', 'CRUDLeerProductos', 'CRUDActualizarProducto', 'CRUDEliminarProducto',
  'demostracion/Boton', 'demostracion/Inventario', 'demostracion/ProductoAgotado',
];

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/Tests/setup.ts'],
    include: mode === 'completa'
      ? ['src/Tests/*.test.tsx']
      : seleccion.map(nombre => `src/Tests/${nombre}.test.tsx`),
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/Tests/**', 'src/main.tsx', 'src/**/*.d.ts', 'src/types.ts'],
      reporter: ['text', 'html', 'json-summary', 'lcov'],
    },
  },
}));
