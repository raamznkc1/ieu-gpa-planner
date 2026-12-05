package edu.ieu.gpaplanner.feedback;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Sitedeki "Öneri / Hata bildir" formundan gelen mesaj. Gönderenin IP adresi saklanmaz. */
@Entity
@Table(name = "feedback")
public class Feedback {

    public static final int MAX_MESSAGE = 2000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FeedbackType type;

    @Column(nullable = false, length = MAX_MESSAGE)
    private String message;

    /** İsteğe bağlı: gönderen cevap almak isterse. */
    @Column(length = 254)
    private String contactEmail;

    @Column(nullable = false)
    private Instant createdAt;

    protected Feedback() {
    }

    Feedback(FeedbackType type, String message, String contactEmail, Instant createdAt) {
        this.type = type;
        this.message = message;
        this.contactEmail = contactEmail;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public FeedbackType getType() {
        return type;
    }

    public String getMessage() {
        return message;
    }

    public String getContactEmail() {
        return contactEmail;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
