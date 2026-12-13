package edu.ieu.gpaplanner.gradecalc;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface GradeCalcSetupRepository extends JpaRepository<GradeCalcSetup, Long> {

    Optional<GradeCalcSetup> findByCourse_Id(Long courseId);

    List<GradeCalcSetup> findByCourse_IdIn(Collection<Long> courseIds);
}
