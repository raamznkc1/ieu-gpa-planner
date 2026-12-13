package edu.ieu.gpaplanner.passkey;

import java.util.List;
import java.util.Optional;

import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PasskeyRepository extends JpaRepository<Passkey, Long> {

    List<Passkey> findByUserOrderByCreatedAtAsc(AppUser user);

    Optional<Passkey> findByCredentialId(String credentialId);

    Optional<Passkey> findByIdAndUser(Long id, AppUser user);
}
