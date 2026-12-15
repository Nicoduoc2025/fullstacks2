package cl.sonidovivo.pedidos.checkout;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import cl.sonidovivo.pedidos.checkout.CheckoutRequest.*;
import cl.sonidovivo.pedidos.client.*;
import cl.sonidovivo.pedidos.dto.*;
import cl.sonidovivo.pedidos.repository.PedidoRepository;
import cl.sonidovivo.pedidos.service.PedidoService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class CheckoutServiceTest {
    private final EntityManager entidad = mock(EntityManager.class);
    private final PedidoService pedidos = mock(PedidoService.class);
    private final CheckoutService checkout = new CheckoutService(entidad, pedidos, EstadoPago.APROBADO);

    @Test
    void aprobadoValidaMontoCreaPedidoYAgregaDespacho() {
        var solicitud = solicitud(Despacho.STARKEN,
                new Entrega("Ana", "+56912345678", "Metropolitana", "Santiago", "Calle 123", null));
        var pedido = new CrearPedidoRequest(7L, solicitud.items());
        when(pedidos.crearConSubtotal(pedido, solicitud.subtotal())).thenReturn(
                new PedidoResponse(1L, "SV-001", 7L, null, "CONFIRMADO", solicitud.subtotal(), List.of()));

        var resultado = checkout.procesar(7L, solicitud);

        assertEquals("SV-001", resultado.codigoPedido());
        assertEquals("SIM-" + solicitud.intento(), resultado.transaccion());
        assertEquals(new BigDecimal("14990"), resultado.total());
        assertEquals("Calle 123", resultado.entrega().direccion());
        var orden = inOrder(entidad, pedidos);
        orden.verify(entidad).persist(any(CompraCheckout.class));
        orden.verify(entidad).flush();
        orden.verify(pedidos).crearConSubtotal(pedido, solicitud.subtotal());
    }

    @ParameterizedTest
    @EnumSource(value = EstadoPago.class, names = {"PENDIENTE", "RECHAZADO"})
    void sinAprobacionValidaSubtotalSinCrearPedido(EstadoPago estado) {
        var solicitud = solicitud(Despacho.RETIRO, contacto());
        var checkout = new CheckoutService(entidad, pedidos, estado);

        var resultado = checkout.procesar(7L, solicitud);

        assertNull(resultado.codigoPedido());
        assertEquals(estado, resultado.estadoPago());
        assertEquals(BigDecimal.ZERO, resultado.costoDespacho());
        verify(pedidos).validarSubtotal(solicitud.items(), solicitud.subtotal());
        verifyNoMoreInteractions(pedidos);
    }

    @Test
    void reintentarDevuelveLaMismaCompraSinCrearOtroPedido() {
        var solicitud = solicitud(Despacho.RETIRO, contacto());
        var existente = new CompraCheckout(7L, solicitud, EstadoPago.APROBADO);
        existente.asociarPedido("SV-001");
        when(entidad.find(CompraCheckout.class, solicitud.intento().toString())).thenReturn(existente);

        assertEquals("SV-001", checkout.procesar(7L, solicitud).codigoPedido());
        assertThrows(ResponseStatusException.class, () -> checkout.procesar(8L, solicitud));
        verifyNoInteractions(pedidos);
        verify(entidad, never()).persist(any());
    }

    @Test
    void despachoADomicilioExigeDireccion() {
        var solicitud = solicitud(Despacho.CHILEXPRESS, contacto());

        assertThrows(ResponseStatusException.class, () -> checkout.procesar(7L, solicitud));
        verifyNoInteractions(pedidos);
        verify(entidad, never()).persist(any());
    }

    @Test
    void cambioDePrecioImpideDescontarYGuardarPedido() {
        var productos = mock(ProductoClient.class);
        var usuarios = mock(UsuarioClient.class);
        var repositorio = mock(PedidoRepository.class);
        var notificaciones = mock(NotificacionClient.class);
        var servicio = new PedidoService(repositorio, productos, usuarios, notificaciones);
        when(usuarios.buscarInterno(7L)).thenReturn(
                new UsuarioInternoResponse(7L, "Ana", null, "CLIENTE", "Activo", true));
        when(productos.buscarPorCodigo("GTR")).thenReturn(
                new ProductoExternoResponse(1L, "GTR", null, "Guitarra", null, null, 3,
                        new BigDecimal("5500"), null, true));
        var solicitud = new CrearPedidoRequest(7L, List.of(new ItemPedidoRequest("GTR", 2)));

        assertThrows(ResponseStatusException.class,
                () -> servicio.crearConSubtotal(solicitud, new BigDecimal("10000")));
        verify(productos, never()).descontarStock(anyString(), any());
        verifyNoInteractions(repositorio, notificaciones);
    }

    private Entrega contacto() {
        return new Entrega("Ana", "+56912345678", null, null, null, null);
    }

    private CheckoutRequest solicitud(Despacho despacho, Entrega entrega) {
        return new CheckoutRequest(UUID.randomUUID(), List.of(new ItemPedidoRequest("GTR", 2)),
                new BigDecimal("10000"), despacho, entrega, MetodoPago.TRANSFERENCIA_SIMULADA);
    }
}
