package edu.ieu.gpaplanner.plan;

import java.util.Optional;

import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudyPlanRepository extends JpaRepository<StudyPlan, Long> {

    /** Kullanıcının planını dersleriyle birlikte tek sorguda getirir. */
    @EntityGraph(attributePaths = "courses")
    Optional<StudyPlan> findByOwner(AppUser owner);
}
