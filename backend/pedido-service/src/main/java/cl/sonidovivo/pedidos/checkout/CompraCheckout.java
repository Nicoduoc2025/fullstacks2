package cl.sonidovivo.pedidos.checkout;

import java.math.BigDecimal;

import cl.sonidovivo.pedidos.checkout.CheckoutRequest.*;
import jakarta.persistence.*;

@Entity
@Table(name = "compras_checkout")
public class CompraCheckout {
    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false)
    private Long usuarioId;

    @Column(length = 30)
    private String codigoPedido;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal subtotal;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal costoDespacho;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Despacho despacho;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MetodoPago metodoPago;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_tarjeta")
    private MetodoPago tipoTarjeta;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoPago estadoPago;

    @Column(nullable = false, length = 120)
    private String receptor;

    @Column(nullable = false, length = 25)
    private String telefono;

    @Column(length = 100)
    private String region;

    @Column(length = 100)
    private String comuna;

    @Column(length = 200)
    private String direccion;

    @Column(length = 500)
    private String observaciones;

    protected CompraCheckout() {}

    CompraCheckout(Long usuarioId, CheckoutRequest solicitud, EstadoPago estadoPago) {
        id = solicitud.intento().toString();
        this.usuarioId = usuarioId;
        subtotal = solicitud.subtotal();
        despacho = solicitud.despacho();
        costoDespacho = despacho.costo();
        metodoPago = solicitud.metodoPago();
        if (metodoPago == MetodoPago.DEBITO_SIMULADO || metodoPago == MetodoPago.CREDITO_SIMULADO) {
            tipoTarjeta = metodoPago;
            metodoPago = MetodoPago.TARJETA_SIMULADA;
        }
        this.estadoPago = estadoPago;
        Entrega entrega = solicitud.entrega();
        receptor = entrega.receptor().trim();
        telefono = entrega.telefono().trim();
        observaciones = entrega.observaciones();
        if (despacho != Despacho.RETIRO) {
            region = entrega.region().trim();
            comuna = entrega.comuna().trim();
            direccion = entrega.direccion().trim();
        }
    }

    boolean perteneceA(Long usuarioId) {
        return this.usuarioId.equals(usuarioId);
    }

    void asociarPedido(String codigoPedido) {
        this.codigoPedido = codigoPedido;
    }

    CheckoutResponse respuesta() {
        return new CheckoutResponse(codigoPedido, "SIM-" + id, subtotal, costoDespacho,
                subtotal.add(costoDespacho), despacho,
                new Entrega(receptor, telefono, region, comuna, direccion, observaciones),
                tipoTarjeta == null ? metodoPago : tipoTarjeta, estadoPago);
    }
}
