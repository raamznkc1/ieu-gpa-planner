package edu.ieu.gpaplanner.course;

import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Veritabanı işlemleri (kaydet, bul, sil...) Spring Data tarafından otomatik yazılır.
 */
public interface CourseRepository extends JpaRepository<Course, Long> {

    boolean existsByCode(String code);

    boolean existsByCodeAndIdNot(String code, Long id);
}
