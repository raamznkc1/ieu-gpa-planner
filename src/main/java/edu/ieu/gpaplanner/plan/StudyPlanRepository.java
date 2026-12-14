package edu.ieu.gpaplanner.plan;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import edu.ieu.gpaplanner.grade.LetterGrade;
import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface StudyPlanRepository extends JpaRepository<StudyPlan, Long> {

    /** Kullanıcının planını dersleriyle birlikte tek sorguda getirir. */
    @EntityGraph(attributePaths = "courses")
    Optional<StudyPlan> findByOwner(AppUser owner);

    /** Verilen kodlarda, S/U dışında bir notu olan ve harf notlu seçilmemiş dersler. */
    @Query("select c from PlanCourse c where c.courseCode in :codes and c.grade <> :s and c.grade <> :u and c.passFail is null and (c.transcriptPassFail is null or c.transcriptPassFail = true)")
    List<PlanCourse> findCoursesWithLetterGrade(Set<String> codes, LetterGrade s, LetterGrade u);
}
