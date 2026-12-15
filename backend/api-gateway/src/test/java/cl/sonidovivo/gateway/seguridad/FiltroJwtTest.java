package cl.sonidovivo.gateway.seguridad;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import static org.junit.jupiter.api.Assertions.assertEquals;

class FiltroJwtTest {
    @ParameterizedTest
    @CsvSource({
        "VENDEDOR,GET,/api/productos,200",
        "VENDEDOR,GET,/api/pedidos,200",
        "VENDEDOR,GET,/api/pedidos/codigo/SV1,200",
        "VENDEDOR,POST,/api/productos,403",
        "VENDEDOR,PUT,/api/productos/1,403",
        "VENDEDOR,PATCH,/api/productos/1/stock,403",
        "VENDEDOR,DELETE,/api/productos/1,403",
        "VENDEDOR,POST,/api/pedidos/checkout,403",
        "VENDEDOR,POST,/api/pedidos,403",
        "VENDEDOR,PUT,/api/pedidos/1/estado,403",
        "VENDEDOR,DELETE,/api/pedidos/1,403",
        "ADMIN,DELETE,/api/productos/1,200",
        "CLIENTE,POST,/api/pedidos/checkout,200"
    })
    void permisos(String rol, String metodo, String ruta, int estado) throws Exception {
        String secreto = "clave-de-pruebas-para-el-filtro-jwt-123456";
        String token = Jwts.builder().claim("tipo", "acceso").claim("usuarioId", 7)
                .claim("rol", rol).signWith(Keys.hmacShaKeyFor(secreto.getBytes(StandardCharsets.UTF_8))).compact();
        var request = new MockHttpServletRequest(metodo, ruta);
        request.addHeader("Authorization", "Bearer " + token);
        var response = new MockHttpServletResponse();
        var chain = new MockFilterChain();
        new FiltroJwt(secreto).doFilter(request, response, chain);
        assertEquals(estado, response.getStatus());
        assertEquals(estado == 200, chain.getRequest() != null);
    }
}
