package edu.ieu.gpaplanner.user;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByEmail(String email);

    boolean existsByEmail(String email);

    /** Misafirin son etkinlik anını yazar. */
    @Modifying
    @Query("update AppUser u set u.lastActiveAt = :now where u.id = :id and u.guest = true")
    int touchGuest(@Param("id") Long id, @Param("now") Instant now);

    /** Verilen andan beri hareketsiz misafirler. */
    List<AppUser> findByGuestTrueAndLastActiveAtBefore(Instant cutoff);
}
