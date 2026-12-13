package edu.ieu.gpaplanner.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Şifre değiştirme: mevcut şifre ve yeni şifre. */
public record ChangePasswordRequest(
        @NotBlank(message = "Mevcut şifre boş olamaz")
        @Size(max = 72, message = "Şifre en fazla 72 karakter olabilir")
        String currentPassword,

        @ValidPassword
        String newPassword,

        /** Bu cihazın yeni token'ı uzun ömürlü olsun mu; gönderilmezse kısa. */
        Boolean rememberMe
) {
}
