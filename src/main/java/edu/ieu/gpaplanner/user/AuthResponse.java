package edu.ieu.gpaplanner.user;

/** Başarılı kayıt/giriş cevabı: istemci sonraki isteklerde {@code Authorization: Bearer <token>} gönderir. */
public record AuthResponse(String token, String email) {
}
