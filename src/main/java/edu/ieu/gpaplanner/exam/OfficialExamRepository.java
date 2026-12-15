package edu.ieu.gpaplanner.exam;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface OfficialExamRepository extends JpaRepository<OfficialExam, Long> {

    List<OfficialExam> findByCourseCodeIn(Collection<String> codes);

    List<OfficialExam> findAllByOrderByDateAscTimeAscCourseCodeAsc();

    @Modifying
    @Query("delete from OfficialExam e where e.type = :type")
    void deleteByType(ExamType type);
}
