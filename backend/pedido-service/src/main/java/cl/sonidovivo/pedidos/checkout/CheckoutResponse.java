package cl.sonidovivo.pedidos.checkout;

import java.math.BigDecimal;

import cl.sonidovivo.pedidos.checkout.CheckoutRequest.*;

public record CheckoutResponse(
        String codigoPedido,
        String transaccion,
        BigDecimal subtotal,
        BigDecimal costoDespacho,
        BigDecimal total,
        Despacho despacho,
        Entrega entrega,
        MetodoPago metodoPago,
        EstadoPago estadoPago) {
}
