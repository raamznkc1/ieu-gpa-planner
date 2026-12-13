package edu.ieu.gpaplanner.exam;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ExamRepository extends JpaRepository<Exam, Long> {

    List<Exam> findByCourse_IdIn(Collection<Long> courseIds);
}
