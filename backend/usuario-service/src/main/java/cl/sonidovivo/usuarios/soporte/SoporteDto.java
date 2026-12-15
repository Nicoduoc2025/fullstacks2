package cl.sonidovivo.usuarios.soporte;

import java.time.Instant;

import cl.sonidovivo.usuarios.soporte.SolicitudSoporte.Estado;
import cl.sonidovivo.usuarios.soporte.SolicitudSoporte.Tipo;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class SoporteDto {
    private SoporteDto() {}

    public record Crear(
            @NotNull(message = "Selecciona un tipo de solicitud.") Tipo tipo,
            @NotBlank(message = "Ingresa el asunto.") @Size(max = 160) String asunto,
            @NotBlank(message = "Ingresa el mensaje.") @Size(max = 3000) String mensaje) {}

    public record CambioEstado(@NotNull Estado estado) {}

    public record Resumen(Long id, Tipo tipo, String asunto, Instant fechaCreacion, Estado estado) {}

    public record Detalle(Long id, Long usuarioId, Tipo tipo, String asunto, String mensaje,
            Instant fechaCreacion, Estado estado) {}
}
