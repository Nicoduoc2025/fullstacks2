import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import Aplicacion from '../App';
import Checkout from '../pages/Checkout';
import { procesarCheckout } from '../services/checkoutApi';
import { productosIniciales } from '../data/products';

vi.mock('../services/checkoutApi', async (importOriginal) => ({
  ...await importOriginal<typeof import('../services/checkoutApi')>(),
  procesarCheckout: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  vi.mocked(procesarCheckout).mockClear();
});

test('el carrito abre la pantalla intermedia sin enviar un pedido', async () => {
  const usuario = { id: 7, nombreUsuario: 'Ana', correo: 'ana@example.com', rol: 'CLIENTE', estado: 'Activo' };
  sessionStorage.setItem('sonido-vivo-sesion', JSON.stringify(usuario));
  const fetch = vi.fn(async (url: string) => {
    const ruta = new URL(url).pathname;
    if (ruta === '/api/usuarios/validar-token') return Response.json(usuario);
    if (ruta === '/api/notificaciones/usuario/7') return Response.json([]);
    if (ruta === '/api/productos') return Response.json([{
      id: 1, codigo: 'GTR', categoria: 'Guitarras', nombre: 'Guitarra de prueba',
      marca: 'Marca', modelo: 'Modelo', stock: 3, precio: 10000, imagen: '/img/guitarra.jpg', activo: true,
    }]);
    throw new Error(`Llamada inesperada: ${ruta}`);
  });
  vi.stubGlobal('fetch', fetch);
  render(<MemoryRouter initialEntries={['/catalogo']}><Aplicacion /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: /agregar al carrito/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Abrir carrito' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar con la compra' }));

  expect(await screen.findByRole('heading', { name: 'Finalizar compra' })).toBeInTheDocument();
  expect(screen.getByText('Guitarra de prueba × 1')).toBeInTheDocument();
  expect(fetch.mock.calls.every(([url]) => !url.includes('/api/pedidos'))).toBe(true);
});

function ingresarTarjeta(cvv = '123') {
  fireEvent.change(screen.getByLabelText('Nombre del titular'), { target: { value: 'Ana Pérez' } });
  fireEvent.change(screen.getByLabelText('Número de tarjeta'), { target: { value: '4111 1111 1111 1111' } });
  fireEvent.change(screen.getByLabelText('CVV (3 dígitos)'), { target: { value: cvv } });
}

function prepararCheckout() {
  const producto = { ...productosIniciales[0], Precio: 50 };
  const alConfirmar = vi.fn();
  render(
    <MemoryRouter>
      <Checkout carrito={[{ producto, cantidad: 2 }]} alConfirmar={alConfirmar}
        alVolver={vi.fn()} alError={vi.fn()} />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Nombre del receptor'), { target: { value: 'Ana' } });
  fireEvent.change(screen.getByLabelText('Teléfono'), { target: { value: '+56912345678' } });
  return alConfirmar;
}

test('calcula despacho y muestra el comprobante del pago aprobado', async () => {
  const alConfirmar = prepararCheckout();
  fireEvent.change(screen.getByLabelText('Método de despacho'), { target: { value: 'STARKEN' } });
  fireEvent.change(screen.getByLabelText('Región'), { target: { value: 'Metropolitana' } });
  fireEvent.change(screen.getByLabelText('Comuna'), { target: { value: 'Santiago' } });
  fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Calle 123' } });
  expect(screen.getByText('5.090 CLP')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  expect(procesarCheckout).not.toHaveBeenCalled();
  expect(screen.getByText('Monto a autorizar')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Método de pago'), { target: { value: 'CREDITO_SIMULADO' } });
  ingresarTarjeta('999');
  fireEvent.click(screen.getByRole('button', { name: 'Autorizar pago' }));
  expect(screen.getByRole('alert')).toHaveTextContent('CVV de prueba');
  expect(procesarCheckout).not.toHaveBeenCalled();
  ingresarTarjeta();

  vi.mocked(procesarCheckout).mockImplementationOnce(async (solicitud) => ({
    ...solicitud, codigoPedido: 'SV-001', transaccion: 'SIM-001',
    costoDespacho: 4990, total: 5090, estadoPago: 'APROBADO',
  }));
  fireEvent.click(screen.getByRole('button', { name: 'Autorizar pago' }));

  expect(await screen.findByRole('heading', { name: 'Compra confirmada' })).toBeInTheDocument();
  expect(screen.getByText('SV-001')).toBeInTheDocument();
  expect(screen.getByText('SIM-001')).toBeInTheDocument();
  expect(screen.getByText('Calle 123, Santiago, Metropolitana')).toBeInTheDocument();
  expect(screen.getByText('Tarjeta de crédito')).toBeInTheDocument();
  expect(vi.mocked(procesarCheckout).mock.lastCall?.[0]).not.toHaveProperty('titular');
  expect(vi.mocked(procesarCheckout).mock.lastCall?.[0]).not.toHaveProperty('numeroTarjeta');
  expect(vi.mocked(procesarCheckout).mock.lastCall?.[0]).not.toHaveProperty('cvv');
  expect(alConfirmar).toHaveBeenCalledOnce();
});

test.each(['PENDIENTE', 'RECHAZADO'] as const)('con pago %s conserva el carrito', async (estadoPago) => {
  const alConfirmar = prepararCheckout();
  expect(screen.queryByLabelText('Dirección')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  ingresarTarjeta();
  vi.mocked(procesarCheckout).mockImplementationOnce(async (solicitud) => ({
    ...solicitud, codigoPedido: null, transaccion: 'SIM-002',
    costoDespacho: 0, total: 100, estadoPago,
  }));
  fireEvent.click(screen.getByRole('button', { name: 'Autorizar pago' }));

  expect(await screen.findByRole('status')).toHaveTextContent('SIM-002');
  expect(procesarCheckout).toHaveBeenLastCalledWith(expect.objectContaining({ metodoPago: 'DEBITO_SIMULADO' }));
  expect(vi.mocked(procesarCheckout).mock.lastCall?.[0]).not.toHaveProperty('escenario');
  expect(alConfirmar).not.toHaveBeenCalled();
});

test('transferencia valida el RUT y la clave de prueba sin enviarlos al servidor', async () => {
  prepararCheckout();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  fireEvent.change(screen.getByLabelText('Método de pago'), { target: { value: 'TRANSFERENCIA_SIMULADA' } });
  expect(screen.queryByLabelText('Número de tarjeta')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('RUT')).not.toBeInTheDocument();
  for (const nombre of ['BancoEstado', 'Banco Santander', 'Banco de Chile']) {
    expect(screen.getByRole('option', { name: nombre })).toBeInTheDocument();
  }
  fireEvent.change(screen.getByLabelText('Banco'), { target: { value: 'BancoEstado' } });
  fireEvent.change(screen.getByLabelText('RUT'), { target: { value: '12.345.678-0' } });
  fireEvent.change(screen.getByLabelText('Clave', { exact: true }), { target: { value: '111111' } });
  const confirmar = screen.getByRole('button', { name: 'Autorizar pago' });
  fireEvent.click(confirmar);
  expect(screen.getByRole('alert')).toHaveTextContent('RUT válido');
  expect(procesarCheckout).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText('RUT'), { target: { value: '12.345.678-5' } });
  fireEvent.click(confirmar);
  expect(screen.getByRole('alert')).toHaveTextContent('Ingresa el código 246810.');
  expect(procesarCheckout).not.toHaveBeenCalled();

  vi.mocked(procesarCheckout).mockImplementationOnce(async (solicitud) => ({
    ...solicitud, codigoPedido: 'SV-003', transaccion: 'SIM-003',
    costoDespacho: 0, total: 100, estadoPago: 'APROBADO',
  }));
  fireEvent.change(screen.getByLabelText('Clave', { exact: true }), { target: { value: '246810' } });
  fireEvent.click(confirmar);
  expect(await screen.findByRole('heading', { name: 'Compra confirmada' })).toBeInTheDocument();
  expect(procesarCheckout).toHaveBeenCalledWith({
    intento: expect.any(String),
    items: [{ productoCodigo: productosIniciales[0].Codigo, cantidad: 2 }],
    subtotal: 100,
    despacho: 'RETIRO',
    entrega: { receptor: 'Ana', telefono: '+56912345678', region: null, comuna: null, direccion: null, observaciones: null },
    metodoPago: 'TRANSFERENCIA_SIMULADA',
  });
});
