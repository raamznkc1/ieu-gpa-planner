package edu.ieu.gpaplanner.attendance;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AbsenceRepository extends JpaRepository<Absence, Long> {

    List<Absence> findByCourse_IdInOrderByDateDescIdDesc(Collection<Long> courseIds);
}
