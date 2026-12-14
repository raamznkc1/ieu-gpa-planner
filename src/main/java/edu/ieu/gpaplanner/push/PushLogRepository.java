package edu.ieu.gpaplanner.push;

import java.time.LocalDate;
import java.util.Optional;

import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PushLogRepository extends JpaRepository<PushLog, Long> {

    boolean existsByUserAndTypeAndSourceKeyAndDate(AppUser user, String type, String sourceKey, LocalDate date);

    Optional<PushLog> findByActionToken(String actionToken);

    @Modifying
    @Query("delete from PushLog l where l.user.id = ?1")
    void deleteByUserId(Long userId);

    /** Anahtarı tüketir; aynı anda gelen ikinci istek 0 alır. */
    @Modifying
    @Query("update PushLog l set l.actionToken = null where l.id = ?1 and l.actionToken is not null")
    int consume(Long id);
}
