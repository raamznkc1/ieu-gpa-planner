package edu.ieu.gpaplanner.feedback;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * @param contactEmail isteğe bağlı iletişim adresi
 * @param website      bal küpü (honeypot): formda görünmez, insanlar boş bırakır; doluysa gönderim bot sayılır
 */
public record FeedbackRequest(
        @NotNull(message = "Tür seçin")
        FeedbackType type,

        @NotBlank(message = "Mesaj boş olamaz")
        @Size(max = Feedback.MAX_MESSAGE, message = "Mesaj en fazla " + Feedback.MAX_MESSAGE + " karakter olabilir")
        String message,

        @Email(message = "Geçerli bir e-posta girin")
        @Size(max = 254, message = "E-posta çok uzun")
        String contactEmail,

        String website
) {

    public FeedbackRequest {
        message = message == null ? null : message.strip();
        contactEmail = contactEmail == null || contactEmail.isBlank() ? null : contactEmail.trim();
    }
}
