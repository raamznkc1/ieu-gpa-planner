package edu.ieu.gpaplanner.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Şifre sıfırlama: e-posta, e-postaya gelen 6 haneli kod ve yeni şifre. */
public record ResetPasswordRequest(
        @NotBlank(message = "E-posta boş olamaz")
        @Email(message = "Geçerli bir e-posta girin")
        @Size(max = 254, message = "E-posta çok uzun")
        String email,

        @NotBlank(message = "Kod boş olamaz")
        @Pattern(regexp = "\\d{6}", message = "Kod 6 haneli olmalı")
        String code,

        @ValidPassword
        String newPassword,

        /** Gönderilmezse uzun ömürlü token. */
        Boolean rememberMe
) {

    public ResetPasswordRequest {
        email = email == null ? null : email.trim();
        code = code == null ? null : code.replaceAll("\\s", "");
    }
}
