package edu.ieu.gpaplanner.feedback;

import java.util.List;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    List<Feedback> findByContactEmailIgnoreCaseOrderByCreatedAt(String contactEmail);

    /** Hesap silinince mesajlar kalır, e-postası kaldırılır. */
    @Modifying
    @Query("update Feedback f set f.contactEmail = null where lower(f.contactEmail) = lower(?1)")
    void anonymize(String contactEmail);

    /** En yeniler önce. */
    List<Feedback> findAllByOrderByCreatedAtDescIdDesc(Limit limit);
}
