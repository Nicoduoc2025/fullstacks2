package cl.sonidovivo.pedidos.checkout;

import cl.sonidovivo.pedidos.checkout.CheckoutRequest.Despacho;
import cl.sonidovivo.pedidos.checkout.CheckoutRequest.EstadoPago;
import cl.sonidovivo.pedidos.dto.CrearPedidoRequest;
import cl.sonidovivo.pedidos.service.PedidoService;
import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CheckoutService {
    private final EntityManager entidad;
    private final PedidoService pedidos;
    private final EstadoPago estadoPago;

    public CheckoutService(EntityManager entidad, PedidoService pedidos,
            @Value("${checkout.pago.estado:APROBADO}") EstadoPago estadoPago) {
        this.entidad = entidad;
        this.pedidos = pedidos;
        this.estadoPago = estadoPago;
    }

    @Transactional
    public CheckoutResponse procesar(Long usuarioId, CheckoutRequest solicitud) {
        CompraCheckout previa = entidad.find(CompraCheckout.class, solicitud.intento().toString());
        if (previa != null) {
            if (!previa.perteneceA(usuarioId)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "El intento ya está registrado.");
            }
            return previa.respuesta();
        }

        if (solicitud.despacho() != Despacho.RETIRO && !solicitud.entrega().tieneDomicilio()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Completa región, comuna y dirección.");
        }

        CompraCheckout compra = new CompraCheckout(usuarioId, solicitud, estadoPago);
        entidad.persist(compra);
        // Reservar la clave antes de llamar al servicio de productos.
        entidad.flush();

        if (estadoPago == EstadoPago.APROBADO) {
            var pedido = pedidos.crearConSubtotal(new CrearPedidoRequest(usuarioId, solicitud.items()),
                    solicitud.subtotal());
            compra.asociarPedido(pedido.codigoPedido());
        } else {
            pedidos.validarSubtotal(solicitud.items(), solicitud.subtotal());
        }
        return compra.respuesta();
    }
}
