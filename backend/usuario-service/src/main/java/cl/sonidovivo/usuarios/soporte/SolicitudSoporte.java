package cl.sonidovivo.usuarios.soporte;

import java.time.Instant;

import jakarta.persistence.*;

@Entity
@Table(name = "solicitudes_soporte")
class SolicitudSoporte {
    enum Tipo { CONSULTA, SUGERENCIA, RECLAMO }
    enum Estado { ABIERTO, EN_REVISION, RESUELTO, CERRADO }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long usuarioId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Tipo tipo;

    @Column(nullable = false, length = 160)
    private String asunto;

    @Column(nullable = false, length = 3000)
    private String mensaje;

    @Column(nullable = false, updatable = false)
    private Instant fechaCreacion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Estado estado;

    protected SolicitudSoporte() {}

    SolicitudSoporte(Long usuarioId, SoporteDto.Crear datos) {
        this.usuarioId = usuarioId;
        tipo = datos.tipo();
        asunto = datos.asunto().strip();
        mensaje = datos.mensaje().strip();
        fechaCreacion = Instant.now();
        estado = Estado.ABIERTO;
    }

    void cambiarEstado(Estado estado) {
        this.estado = estado;
    }

    SoporteDto.Resumen resumen() {
        return new SoporteDto.Resumen(id, tipo, asunto, fechaCreacion, estado);
    }

    SoporteDto.Detalle detalle() {
        return new SoporteDto.Detalle(id, usuarioId, tipo, asunto, mensaje, fechaCreacion, estado);
    }
}
