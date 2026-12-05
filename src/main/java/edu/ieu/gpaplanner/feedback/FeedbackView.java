package edu.ieu.gpaplanner.feedback;

import java.time.Instant;

/** Yönetici sayfasında bir geri bildirim. */
public record FeedbackView(Long id, FeedbackType type, String message, String contactEmail, Instant createdAt) {

    static FeedbackView of(Feedback f) {
        return new FeedbackView(f.getId(), f.getType(), f.getMessage(), f.getContactEmail(), f.getCreatedAt());
    }
}
