package edu.ieu.gpaplanner.push;

import java.util.List;
import java.util.Optional;

import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PushDeviceRepository extends JpaRepository<PushDevice, Long> {

    List<PushDevice> findByUserOrderById(AppUser user);

    Optional<PushDevice> findByEndpoint(String endpoint);

    @Modifying
    @Query("delete from PushDevice d where d.user.id = ?1")
    void deleteByUserId(Long userId);

    /** En az bir cihazda bildirim açmış kullanıcılar. */
    @Query("select distinct d.user.id from PushDevice d")
    List<Long> subscribedUserIds();
}
