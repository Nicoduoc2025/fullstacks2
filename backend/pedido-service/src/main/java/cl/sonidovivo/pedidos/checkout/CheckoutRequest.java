package cl.sonidovivo.pedidos.checkout;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import cl.sonidovivo.pedidos.dto.ItemPedidoRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public record CheckoutRequest(
        @NotNull UUID intento,
        @NotEmpty List<@NotNull @Valid ItemPedidoRequest> items,
        @NotNull @PositiveOrZero @Digits(integer = 12, fraction = 2) BigDecimal subtotal,
        @NotNull Despacho despacho,
        @NotNull @Valid Entrega entrega,
        @NotNull MetodoPago metodoPago) {

    public enum Despacho {
        RETIRO(0), STARKEN(4990), CHILEXPRESS(5990);

        private final BigDecimal costo;

        Despacho(int costo) {
            this.costo = BigDecimal.valueOf(costo);
        }

        public BigDecimal costo() {
            return costo;
        }
    }

    public enum MetodoPago { TARJETA_SIMULADA, DEBITO_SIMULADO, CREDITO_SIMULADO, TRANSFERENCIA_SIMULADA }

    public enum EstadoPago { PENDIENTE, APROBADO, RECHAZADO }

    public record Entrega(
            @NotBlank @Size(max = 120) String receptor,
            @NotBlank @Pattern(regexp = "[+0-9() -]{7,25}") String telefono,
            @Size(max = 100) String region,
            @Size(max = 100) String comuna,
            @Size(max = 200) String direccion,
            @Size(max = 500) String observaciones) {

        boolean tieneDomicilio() {
            return region != null && !region.isBlank()
                    && comuna != null && !comuna.isBlank()
                    && direccion != null && !direccion.isBlank();
        }
    }
}
