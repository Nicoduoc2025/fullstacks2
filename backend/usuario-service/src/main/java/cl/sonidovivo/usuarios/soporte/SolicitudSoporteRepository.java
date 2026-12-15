package cl.sonidovivo.usuarios.soporte;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface SolicitudSoporteRepository extends JpaRepository<SolicitudSoporte, Long> {
    List<SolicitudSoporte> findByUsuarioIdOrderByIdDesc(Long usuarioId);
    List<SolicitudSoporte> findAllByOrderByIdDesc();
}
