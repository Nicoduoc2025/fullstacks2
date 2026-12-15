package cl.sonidovivo.usuarios.soporte;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import cl.sonidovivo.usuarios.dto.UsuarioResponse;
import cl.sonidovivo.usuarios.service.UsuarioService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/soporte")
class SoporteController {
    private final SoporteService soporte;
    private final UsuarioService usuarios;

    SoporteController(SoporteService soporte, UsuarioService usuarios) {
        this.soporte = soporte;
        this.usuarios = usuarios;
    }

    @PostMapping("/solicitudes")
    @ResponseStatus(HttpStatus.CREATED)
    public SoporteDto.Resumen crear(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token,
            @Valid @RequestBody SoporteDto.Crear datos) {
        return soporte.crear(sesion(token).id(), datos);
    }

    @GetMapping("/solicitudes/mias")
    public List<SoporteDto.Resumen> propias(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token) {
        return soporte.propias(sesion(token).id());
    }

    @GetMapping("/solicitudes")
    public List<SoporteDto.Resumen> todas(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token) {
        exigirGestion(token);
        return soporte.todas();
    }

    @GetMapping("/solicitudes/{id}")
    public SoporteDto.Detalle detalle(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token,
            @PathVariable Long id) {
        exigirGestion(token);
        return soporte.detalle(id);
    }

    @PatchMapping("/solicitudes/{id}/estado")
    public SoporteDto.Detalle cambiarEstado(@RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String token,
            @PathVariable Long id, @Valid @RequestBody SoporteDto.CambioEstado datos) {
        exigirGestion(token);
        return soporte.cambiarEstado(id, datos);
    }

    private UsuarioResponse sesion(String autorizacion) {
        if (autorizacion == null || !autorizacion.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Debes iniciar sesión.");
        }
        return usuarios.validarToken(autorizacion.substring(7));
    }

    private void exigirGestion(String token) {
        String rol = sesion(token).rol();
        if (!"ADMIN".equals(rol) && !"VENDEDOR".equals(rol)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No tienes permiso para gestionar solicitudes.");
        }
    }
}
