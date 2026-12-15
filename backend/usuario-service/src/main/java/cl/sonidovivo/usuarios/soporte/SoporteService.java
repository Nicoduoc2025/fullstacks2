package cl.sonidovivo.usuarios.soporte;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class SoporteService {
    private final SolicitudSoporteRepository solicitudes;

    SoporteService(SolicitudSoporteRepository solicitudes) {
        this.solicitudes = solicitudes;
    }

    @Transactional
    public SoporteDto.Resumen crear(Long usuarioId, SoporteDto.Crear datos) {
        return solicitudes.save(new SolicitudSoporte(usuarioId, datos)).resumen();
    }

    @Transactional(readOnly = true)
    public List<SoporteDto.Resumen> propias(Long usuarioId) {
        return solicitudes.findByUsuarioIdOrderByIdDesc(usuarioId).stream().map(SolicitudSoporte::resumen).toList();
    }

    @Transactional(readOnly = true)
    public List<SoporteDto.Resumen> todas() {
        return solicitudes.findAllByOrderByIdDesc().stream().map(SolicitudSoporte::resumen).toList();
    }

    @Transactional(readOnly = true)
    public SoporteDto.Detalle detalle(Long id) {
        return buscar(id).detalle();
    }

    @Transactional
    public SoporteDto.Detalle cambiarEstado(Long id, SoporteDto.CambioEstado datos) {
        var solicitud = buscar(id);
        solicitud.cambiarEstado(datos.estado());
        return solicitud.detalle();
    }

    private SolicitudSoporte buscar(Long id) {
        return solicitudes.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Solicitud no encontrada."));
    }
}
