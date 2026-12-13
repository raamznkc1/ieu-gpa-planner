package edu.ieu.gpaplanner.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Giriş için e-posta + şifre. Şifre kuralları burada denetlenmez (giriş ekranı kural sızdırmasın). */
public record AuthRequest(
        @NotBlank(message = "E-posta boş olamaz")
        @Email(message = "Geçerli bir e-posta girin")
        @Size(max = 254, message = "E-posta çok uzun")
        String email,

        @NotBlank(message = "Şifre boş olamaz")
        @Size(max = 72, message = "Şifre en fazla 72 karakter olabilir")
        String password,

        /** true ise uzun ömürlü token; gönderilmezse kısa. */
        Boolean rememberMe
) {

    /** E-postadaki baş/son boşluklar doğrulamadan önce kırpılır. */
    public AuthRequest {
        email = email == null ? null : email.trim();
    }
}
