import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Boton from '../components/atoms/Button';
import {
  despachos, estadosPago, metodosPago, procesarCheckout,
  type Despacho, type Entrega, type MetodoPago, type ResultadoCheckout,
} from '../services/checkoutApi';
import type { Producto } from '../types';
import './checkout.css';

type Propiedades = {
  carrito: { producto: Producto; cantidad: number }[];
  alConfirmar: () => void;
  alVolver: () => void;
  alError: () => void;
};

const moneda = (monto: number) => `${monto.toLocaleString('es-CL')} CLP`;
const bancos = ['BancoEstado', 'Banco Santander', 'Banco de Chile'];
const claveDePrueba = '246810';
const tarjetaDePrueba = { numero: '4111 1111 1111 1111', cvv: '123' };
const mediosDisponibles = ['DEBITO_SIMULADO', 'CREDITO_SIMULADO', 'TRANSFERENCIA_SIMULADA'] as const;

function rutValido(rut: string) {
  if (!/^(?:[1-9]\d{0,7}|[1-9]\d?\.\d{3}\.\d{3})-?[\dK]$/i.test(rut)) return false;
  const compacto = rut.replace(/[.-]/g, '').toUpperCase();
  const cuerpo = compacto.slice(0, -1);
  const suma = [...cuerpo].reverse().reduce((total, digito, posicion) =>
    total + Number(digito) * (2 + posicion % 6), 0);
  return compacto[compacto.length - 1] === '0123456789K'[(11 - suma % 11) % 11];
}

export default function Checkout({ carrito, alConfirmar, alVolver, alError }: Propiedades) {
  const [despacho, establecerDespacho] = useState<Despacho>('RETIRO');
  const [metodoPago, establecerMetodoPago] = useState<MetodoPago>('DEBITO_SIMULADO');
  const [entrega, establecerEntrega] = useState<Entrega | null>(null);
  const [banco, establecerBanco] = useState('');
  const [resultado, establecerResultado] = useState<ResultadoCheckout | null>(null);
  const [enviando, establecerEnviando] = useState(false);
  const [error, establecerError] = useState('');
  const intento = useRef<{ contenido: string; id: string } | null>(null);
  const enCurso = useRef(false);
  const rutTransferencia = useRef<HTMLInputElement>(null);
  const claveTransferencia = useRef<HTMLInputElement>(null);
  const subtotal = carrito.reduce((centavos, linea) =>
    centavos + Math.round(linea.producto.Precio * 100) * linea.cantidad, 0) / 100;
  const costoDespacho = despachos[despacho].costo;
  const retiro = despacho === 'RETIRO';

  function revisarEntrega(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const valor = (campo: string) => String(datos.get(campo) ?? '').trim();
    const datosEntrega = {
      receptor: valor('receptor'),
      telefono: valor('telefono'),
      region: retiro ? null : valor('region'),
      comuna: retiro ? null : valor('comuna'),
      direccion: retiro ? null : valor('direccion'),
      observaciones: valor('observaciones') || null,
    };
    if (!datosEntrega.receptor || (!retiro && (!datosEntrega.region || !datosEntrega.comuna || !datosEntrega.direccion))) {
      establecerError('Completa los datos de entrega.');
      return;
    }
    establecerError('');
    establecerEntrega(datosEntrega);
  }

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enCurso.current || !carrito.length || !entrega) return;

    if (metodoPago === 'TRANSFERENCIA_SIMULADA') {
      if (!banco || !rutValido(rutTransferencia.current?.value.trim() ?? '')) {
        establecerError('Selecciona un banco e ingresa un RUT válido.');
        return;
      }
      if (claveTransferencia.current?.value !== claveDePrueba) {
        establecerError('Ingresa el código 246810.');
        return;
      }
      claveTransferencia.current.value = '';
    } else {
      const datos = new FormData(evento.currentTarget);
      const titular = datos.get('titular');
      if (typeof titular !== 'string' || !titular.trim()) {
        establecerError('Ingresa el nombre del titular.');
        return;
      }
      const numero = String(datos.get('numeroTarjeta') ?? '').replace(/\s/g, '');
      if (numero !== tarjetaDePrueba.numero.replace(/ /g, '') || datos.get('cvv') !== tarjetaDePrueba.cvv) {
        establecerError('Usa el número y el CVV de prueba que aparecen en los campos.');
        return;
      }
    }

    const solicitud = {
      items: carrito.map(({ producto, cantidad }) => ({ productoCodigo: producto.Codigo, cantidad })),
      subtotal, despacho, entrega, metodoPago,
    };
    const contenido = JSON.stringify(solicitud);
    if (intento.current?.contenido !== contenido) {
      intento.current = { contenido, id: crypto.randomUUID() };
    }
    enCurso.current = true;
    establecerEnviando(true);
    establecerError('');
    establecerResultado(null);
    try {
      const respuesta = await procesarCheckout({ ...solicitud, intento: intento.current.id });
      establecerResultado(respuesta);
      intento.current = null;
      if (respuesta.codigoPedido) alConfirmar();
    } catch (fallo) {
      establecerError(fallo instanceof Error ? fallo.message : 'No se pudo procesar la compra.');
      alError();
    } finally {
      enCurso.current = false;
      establecerEnviando(false);
    }
  }

  if (resultado?.codigoPedido) {
    const { entrega } = resultado;
    return (
      <main className="checkout">
        <section className="checkout-panel" aria-labelledby="compra-confirmada">
          <h1 id="compra-confirmada">Compra confirmada</h1>
          <dl className="checkout-importes">
            <dt>Pedido</dt><dd>{resultado.codigoPedido}</dd>
            <dt>Transacción</dt><dd>{resultado.transaccion}</dd>
            <dt>Total de la compra</dt><dd>{moneda(resultado.total)}</dd>
            <dt>Método de despacho</dt><dd>{despachos[resultado.despacho].nombre}</dd>
            {resultado.despacho !== 'RETIRO' && (
              <><dt>Dirección</dt><dd>{entrega.direccion}, {entrega.comuna}, {entrega.region}</dd></>
            )}
            <dt>Método de pago</dt><dd>{metodosPago[resultado.metodoPago]}</dd>
            <dt>Estado del pago</dt><dd>{estadosPago[resultado.estadoPago]}</dd>
          </dl>
          <Link to="/pedidos">Ver mis pedidos</Link>
        </section>
      </main>
    );
  }

  if (!carrito.length) {
    return <main className="checkout"><h1>Tu carrito está vacío</h1><Link to="/catalogo">Ver catálogo</Link></main>;
  }

  return (
    <main className="checkout">
      <h1>Finalizar compra</h1>
      <form className="checkout-columnas" onSubmit={entrega ? confirmar : revisarEntrega}>
        <fieldset className="checkout-panel" hidden={!!entrega} disabled={!!entrega}>
          <legend>Entrega</legend>
          <div className="checkout-campos">
          <label>Método de despacho
            <select value={despacho} onChange={(evento) => establecerDespacho(evento.target.value as Despacho)}>
              {Object.entries(despachos).map(([id, opcion]) => (
                <option key={id} value={id}>{opcion.nombre} · {moneda(opcion.costo)}</option>
              ))}
            </select>
          </label>
          <label>Nombre del receptor<input name="receptor" required maxLength={120} autoComplete="name" /></label>
          <label>Teléfono<input name="telefono" type="tel" required minLength={7} maxLength={25}
            pattern="[+0-9\(\) \-]{7,25}" autoComplete="tel" /></label>
          {!retiro && (
            <>
              <label>Región<input name="region" required maxLength={100} autoComplete="address-level1" /></label>
              <label>Comuna<input name="comuna" required maxLength={100} autoComplete="address-level2" /></label>
              <label>Dirección<input name="direccion" required maxLength={200} autoComplete="street-address" /></label>
            </>
          )}
          <label>Observaciones (opcional)<textarea name="observaciones" maxLength={500} rows={2} /></label>
          </div>
        </fieldset>
        {entrega && (
        <fieldset className="checkout-panel checkout-campos" disabled={enviando}>
          <legend>Medio de pago</legend>
          <p>{despachos[despacho].nombre}{entrega.direccion ? ` · ${entrega.direccion}, ${entrega.comuna}` : ''}</p>
          <label>Método de pago
            <select value={metodoPago} onChange={(evento) => {
              establecerMetodoPago(evento.target.value as MetodoPago);
              establecerBanco('');
              establecerError('');
            }}>
              {mediosDisponibles.map((id) => <option key={id} value={id}>{metodosPago[id]}</option>)}
            </select>
          </label>
          {metodoPago === 'TRANSFERENCIA_SIMULADA' ? (
            <>
              <label>Banco
                <select required value={banco} onChange={(evento) => establecerBanco(evento.target.value)}>
                  <option value="">Selecciona tu banco</option>
                  {bancos.map((nombre) => <option key={nombre}>{nombre}</option>)}
                </select>
              </label>
              {banco && (
                <div className="checkout-campos" key={banco}>
                  <label>RUT
                    <input ref={rutTransferencia} autoComplete="off" required maxLength={12}
                      placeholder="12.345.678-5" />
                  </label>
                  <label>Clave
                    <input ref={claveTransferencia} type="text" inputMode="numeric" autoComplete="off"
                      maxLength={claveDePrueba.length} required
                      placeholder={`Usa la clave ${claveDePrueba}. Nunca ingreses tu contraseña bancaria.`} />
                  </label>
                </div>
              )}
            </>
          ) : (
            <>
              <label>Nombre del titular
                <input name="titular" placeholder="Ej. Ana Pérez" required maxLength={120} />
              </label>
              <label>Número de tarjeta
                <input name="numeroTarjeta" inputMode="numeric" autoComplete="off" maxLength={19}
                  placeholder={`Prueba: ${tarjetaDePrueba.numero}`} required />
              </label>
              <label>CVV (3 dígitos)
                <input name="cvv" inputMode="numeric" autoComplete="off" maxLength={3}
                  pattern="[0-9]{3}" placeholder={`Prueba: ${tarjetaDePrueba.cvv}`} required />
              </label>
            </>
          )}
        </fieldset>
        )}

        <section className="checkout-panel" aria-labelledby="resumen-checkout">
          <h2 id="resumen-checkout">Resumen del pedido</h2>
          <ul className="checkout-productos">
            {carrito.map(({ producto, cantidad }) => (
              <li key={producto.Codigo}>
                <span>{producto.Nombre} × {cantidad}</span>
                <strong>{moneda(producto.Precio * cantidad)}</strong>
              </li>
            ))}
          </ul>
          <dl className="checkout-importes">
            <dt>Subtotal</dt><dd>{moneda(subtotal)}</dd>
            <dt>Despacho</dt><dd>{moneda(costoDespacho)}</dd>
            <dt>{entrega ? 'Monto a autorizar' : 'Total final'}</dt><dd><strong>{moneda(subtotal + costoDespacho)}</strong></dd>
          </dl>
          {error && <p role="alert" className="error-login">{error}</p>}
          {resultado && (
            <p role="status">Pago {estadosPago[resultado.estadoPago].toLowerCase()}. Transacción {resultado.transaccion}.
              {resultado.estadoPago === 'RECHAZADO' && ' Puedes revisar el método de pago y volver a intentarlo.'}
              {resultado.estadoPago === 'PENDIENTE' && ' La compra se confirma cuando se aprueba el pago.'}</p>
          )}
          <Boton type="submit" className="ancho-completo" disabled={enviando}>
            {enviando ? 'Procesando…' : entrega ? 'Autorizar pago' : 'Continuar al pago'}
          </Boton>
          <Boton type="button" className="secundario ancho-completo" disabled={enviando} onClick={() => {
            if (entrega) {
              establecerEntrega(null);
              establecerError('');
              establecerResultado(null);
            } else {
              alVolver();
            }
          }}>
            {entrega ? 'Volver a entrega' : 'Volver al carrito'}
          </Boton>
        </section>
      </form>
    </main>
  );
}
