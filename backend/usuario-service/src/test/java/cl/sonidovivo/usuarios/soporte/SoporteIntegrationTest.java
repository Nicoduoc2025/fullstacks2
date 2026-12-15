package cl.sonidovivo.usuarios.soporte;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import cl.sonidovivo.usuarios.dto.SolicitudInicioSesion;
import cl.sonidovivo.usuarios.service.UsuarioService;
import tools.jackson.databind.ObjectMapper;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:soporte;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "eureka.client.register-with-eureka=false",
        "eureka.client.fetch-registry=false"
})
class SoporteIntegrationTest {
    private static final String RUTA = "/api/soporte/solicitudes";
    private static final String SOLICITUD = """
            {"tipo":"CONSULTA","asunto":" Consulta de prueba ","mensaje":"Detalles de soporte"}
            """;

    @Autowired private WebApplicationContext contexto;
    @Autowired private UsuarioService usuarios;
    @Autowired private SolicitudSoporteRepository repositorio;
    @Autowired private ObjectMapper json;
    private MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).build();
        repositorio.deleteAll();
    }

    @Test
    void creaAbiertaYConsultaSoloLasSolicitudesPropias() throws Exception {
        var cliente = token("cliente@gmail.com", "cliente123");
        var admin = token("admin@sonidovivo.cl", "admin123");
        long id = crear(cliente);
        crear(admin);

        mvc.perform(get(RUTA + "/mias").header("Authorization", cliente))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value((int) id))
                .andExpect(jsonPath("$[0].estado").value("ABIERTO"));
        mvc.perform(get(RUTA).header("Authorization", cliente)).andExpect(status().isForbidden());
        mvc.perform(get(RUTA + "/" + id).header("Authorization", cliente)).andExpect(status().isForbidden());
        mvc.perform(patch(RUTA + "/" + id + "/estado").header("Authorization", cliente)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"CERRADO\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get(RUTA + "/mias")).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "{\"asunto\":\"Asunto\",\"mensaje\":\"Mensaje\"}",
        "{\"tipo\":\"CONSULTA\",\"asunto\":\" \",\"mensaje\":\"Mensaje\"}",
        "{\"tipo\":\"CONSULTA\",\"asunto\":\"Asunto\",\"mensaje\":\" \"}"
    })
    void rechazaCamposObligatoriosVacios(String datos) throws Exception {
        mvc.perform(post(RUTA).header("Authorization", token("cliente@gmail.com", "cliente123"))
                        .contentType(MediaType.APPLICATION_JSON).content(datos))
                .andExpect(status().isBadRequest());
        org.junit.jupiter.api.Assertions.assertEquals(0, repositorio.count());
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin", "vendedor"})
    void gestionConsultaDetalleYActualizaEstado(String rol) throws Exception {
        var cliente = token("cliente@gmail.com", "cliente123");
        var gestion = rol.equals("admin") ? token("admin@sonidovivo.cl", "admin123")
                : token("vendedor1@sonidovivo.cl", "vendedor123");
        long id = crear(cliente);
        mvc.perform(get(RUTA).header("Authorization", gestion))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get(RUTA + "/" + id).header("Authorization", gestion))
                .andExpect(status().isOk()).andExpect(jsonPath("$.mensaje").value("Detalles de soporte"));
        for (String estado : new String[] {"EN_REVISION", "RESUELTO", "CERRADO", "ABIERTO"}) {
            mvc.perform(patch(RUTA + "/" + id + "/estado").header("Authorization", gestion)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"" + estado + "\"}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.estado").value(estado));
            mvc.perform(get(RUTA + "/mias").header("Authorization", cliente))
                    .andExpect(status().isOk()).andExpect(jsonPath("$[0].estado").value(estado));
        }
    }

    private long crear(String token) throws Exception {
        var respuesta = mvc.perform(post(RUTA).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(SOLICITUD))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.estado").value("ABIERTO"))
                .andExpect(jsonPath("$.asunto").value("Consulta de prueba")).andReturn();
        return json.readTree(respuesta.getResponse().getContentAsString()).get("id").asLong();
    }

    private String token(String correo, String clave) {
        return "Bearer " + usuarios.iniciarSesion(new SolicitudInicioSesion(correo, clave)).tokenAcceso();
    }
}
