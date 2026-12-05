package edu.ieu.gpaplanner.feedback;

import java.util.List;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    /** En yeniler önce. */
    List<Feedback> findAllByOrderByCreatedAtDescIdDesc(Limit limit);
}
