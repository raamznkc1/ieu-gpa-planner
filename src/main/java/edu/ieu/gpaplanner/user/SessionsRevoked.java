package edu.ieu.gpaplanner.user;

/** Kullanıcının bütün oturumları kapatıldı (her yerden çıkış ya da şifre sıfırlama). */
public record SessionsRevoked(Long userId) {
}
