package edu.ieu.gpaplanner.term;

import java.util.List;
import java.util.Optional;

import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Tüm sorgular sahibe (owner) göre süzülür: bir kullanıcı başkasının dönemini göremez.
 */
public interface TermRepository extends JpaRepository<Term, Long> {

    /** Kullanıcının tüm dönemlerini notlarıyla birlikte tek sorguda getirir. */
    @EntityGraph(attributePaths = "grades")
    List<Term> findAllByOwner(AppUser owner);

    Optional<Term> findByIdAndOwner(Long id, AppUser owner);

    boolean existsByOwnerAndAcademicYearAndSeason(AppUser owner, int academicYear, Season season);

    boolean existsByOwnerAndAcademicYearAndSeasonAndIdNot(AppUser owner, int academicYear, Season season, Long id);
}
