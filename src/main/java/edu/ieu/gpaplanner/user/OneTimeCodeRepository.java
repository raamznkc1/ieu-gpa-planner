package edu.ieu.gpaplanner.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface OneTimeCodeRepository extends JpaRepository<OneTimeCode, Long> {

    Optional<OneTimeCode> findFirstByUserAndPurposeOrderByCreatedAtDesc(AppUser user, CodePurpose purpose);

    void deleteByUser(AppUser user);

    void deleteByUserAndPurpose(AppUser user, CodePurpose purpose);
}
