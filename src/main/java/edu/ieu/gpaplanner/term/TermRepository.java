package edu.ieu.gpaplanner.term;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TermRepository extends JpaRepository<Term, Long> {

    /** Tüm dönemleri notlarıyla birlikte tek sorguda getirir. */
    @Override
    @EntityGraph(attributePaths = "grades")
    List<Term> findAll();

    boolean existsByAcademicYearAndSeason(int academicYear, Season season);

    boolean existsByAcademicYearAndSeasonAndIdNot(int academicYear, Season season, Long id);
}
