package edu.ieu.gpaplanner.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * E-posta doğrulama: e-posta, 6 haneli kod ve şifre. Kod doğruysa hesabın şifresi bu şifre olur; böylece
 * e-postayı başkası önceden kendi şifresiyle kaydettiyse, hesap e-postanın gerçek sahibinin şifresiyle açılır.
 */
public record VerifyRequest(
        @NotBlank(message = "E-posta boş olamaz")
        @Email(message = "Geçerli bir e-posta girin")
        @Size(max = 254, message = "E-posta çok uzun")
        String email,

        @NotBlank(message = "Kod boş olamaz")
        @Pattern(regexp = "\\d{6}", message = "Kod 6 haneli olmalı")
        String code,

        @ValidPassword
        String password,

        /** Gönderilmezse uzun ömürlü token. */
        Boolean rememberMe
) {

    public VerifyRequest {
        email = email == null ? null : email.trim();
        code = code == null ? null : code.replaceAll("\\s", "");
    }
}
