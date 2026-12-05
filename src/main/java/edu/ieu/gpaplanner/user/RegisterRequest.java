package edu.ieu.gpaplanner.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Kayıt: e-posta ve şifre kuralına uyan şifre. */
public record RegisterRequest(
        @NotBlank(message = "E-posta boş olamaz")
        @Email(message = "Geçerli bir e-posta girin")
        @Size(max = 254, message = "E-posta çok uzun")
        String email,

        @ValidPassword
        String password
) {

    public RegisterRequest {
        email = email == null ? null : email.trim();
    }
}
