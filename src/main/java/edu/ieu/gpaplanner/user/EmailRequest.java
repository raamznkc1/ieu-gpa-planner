package edu.ieu.gpaplanner.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Yalnızca e-posta (kodu tekrar gönder, şifremi unuttum). */
public record EmailRequest(
        @NotBlank(message = "E-posta boş olamaz")
        @Email(message = "Geçerli bir e-posta girin")
        @Size(max = 254, message = "E-posta çok uzun")
        String email
) {

    public EmailRequest {
        email = email == null ? null : email.trim();
    }
}
