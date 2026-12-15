package cl.sonidovivo.pedidos.checkout;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import cl.sonidovivo.pedidos.checkout.CheckoutRequest.*;
import cl.sonidovivo.pedidos.client.*;
import cl.sonidovivo.pedidos.dto.*;
import cl.sonidovivo.pedidos.repository.PedidoRepository;
import cl.sonidovivo.pedidos.controller.PedidoController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:checkout;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false"
})
class CheckoutPersistenceTest {
    @Autowired
    private CheckoutController controlador;

    @Autowired
    private PedidoController controladorPedidos;

    @Autowired
    private PedidoRepository repositorio;

    @MockitoBean
    private UsuarioClient usuarios;

    @MockitoBean
    private ProductoClient productos;

    @MockitoBean
    private NotificacionClient notificaciones;

    @Test
    void persistePedidoYCheckoutYRecuperaElMismoComprobante() {
        when(usuarios.validarToken("Bearer prueba")).thenReturn(new UsuarioClient.UsuarioAutenticado(7L, "CLIENTE"));
        when(usuarios.buscarInterno(7L)).thenReturn(
                new UsuarioInternoResponse(7L, "Ana", null, "CLIENTE", "Activo", true));
        when(productos.buscarPorCodigo("GTR")).thenReturn(
                new ProductoExternoResponse(1L, "GTR", null, "Guitarra", null, null, 3,
                        new BigDecimal("5000.00"), "/img/guitarra.webp", true));
        var solicitud = new CheckoutRequest(UUID.randomUUID(), List.of(new ItemPedidoRequest("GTR", 2)),
                new BigDecimal("10000.00"), Despacho.CHILEXPRESS,
                new Entrega("Ana", "+56912345678", "Metropolitana", "Santiago", "Calle 123", null),
                MetodoPago.CREDITO_SIMULADO);

        var comprobante = controlador.procesar("Bearer prueba", solicitud);
        var reintento = controlador.procesar("Bearer prueba", solicitud);
        var pedidos = repositorio.findByUsuarioIdOrderByFechaCreacionDesc(7L);

        assertEquals(1, pedidos.size());
        assertEquals(pedidos.getFirst().getCodigoPedido(), comprobante.codigoPedido());
        assertEquals(comprobante.codigoPedido(), reintento.codigoPedido());
        assertEquals(comprobante.transaccion(), reintento.transaccion());
        assertEquals(MetodoPago.CREDITO_SIMULADO, reintento.metodoPago());
        assertEquals("Calle 123", reintento.entrega().direccion());
        assertEquals(0, new BigDecimal("15990.00").compareTo(reintento.total()));
        verify(productos).descontarStock(eq("GTR"), eq(new StockRequest(2)));
        verify(notificaciones).crear(any());

        var pedido = controladorPedidos.listarPorUsuario(7L).getFirst();
        assertEquals("/img/guitarra.webp", pedido.detalles().getFirst().productoImagen());
        when(usuarios.validarToken("Bearer otro")).thenReturn(new UsuarioClient.UsuarioAutenticado(8L, "CLIENTE"));
        var prohibido = assertThrows(ResponseStatusException.class,
                () -> controladorPedidos.eliminar(pedido.id(), "Bearer otro"));
        assertEquals(403, prohibido.getStatusCode().value());
        assertTrue(repositorio.existsById(pedido.id()));
        assertEquals(204, controladorPedidos.eliminar(pedido.id(), "Bearer prueba").getStatusCode().value());
        assertFalse(repositorio.existsById(pedido.id()));
    }
}
