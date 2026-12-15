package cl.sonidovivo.pedidos.checkout;

import cl.sonidovivo.pedidos.client.UsuarioClient;
import feign.FeignException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/pedidos/checkout")
public class CheckoutController {
    private final CheckoutService checkout;
    private final UsuarioClient usuarios;

    public CheckoutController(CheckoutService checkout, UsuarioClient usuarios) {
        this.checkout = checkout;
        this.usuarios = usuarios;
    }

    @PostMapping
    public CheckoutResponse procesar(@RequestHeader(HttpHeaders.AUTHORIZATION) String autorizacion,
            @Valid @RequestBody CheckoutRequest solicitud) {
        Long usuarioId;
        try {
            usuarioId = usuarios.validarToken(autorizacion).id();
        } catch (FeignException e) {
            if (e.status() == 401 || e.status() == 403) {
                throw new ResponseStatusException(HttpStatus.valueOf(e.status()), "La sesión no permite confirmar la compra.");
            }
            throw e;
        }
        return checkout.procesar(usuarioId, solicitud);
    }
}
