package edu.ieu.gpaplanner.curriculum;

import java.util.Set;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Harf notu verilmeyen (S/U) derslerin kodları: stajlar. */
public interface UngradedCourses extends Repository<CurriculumCourse, Long> {

    @Query("select distinct c.code from CurriculumCourse c where c.graded = false")
    Set<String> codes();
}
