package edu.ieu.gpaplanner.push;

import java.util.Optional;

import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PushPreferencesRepository extends JpaRepository<PushPreferences, Long> {

    Optional<PushPreferences> findByUser(AppUser user);
}
