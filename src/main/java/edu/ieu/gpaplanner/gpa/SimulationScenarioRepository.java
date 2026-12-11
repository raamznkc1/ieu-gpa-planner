package edu.ieu.gpaplanner.gpa;

import java.util.List;
import java.util.Optional;

import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SimulationScenarioRepository extends JpaRepository<SimulationScenario, Long> {

    List<SimulationScenario> findByOwnerOrderByUpdatedAtDesc(AppUser owner);

    Optional<SimulationScenario> findByIdAndOwner(Long id, AppUser owner);

    Optional<SimulationScenario> findByOwnerAndName(AppUser owner, String name);

    long countByOwner(AppUser owner);
}
