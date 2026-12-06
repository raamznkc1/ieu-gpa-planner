package edu.ieu.gpaplanner.user;

/**
 * Giriş yapan kullanıcı.
 *
 * @param displayName selamlamada kullanılan ad (isteğe bağlı)
 * @param admin       yönetici sayfasına girebilir mi (yönetici listesi sunucuda kalır)
 */
public record MeResponse(Long id, String email, String displayName, boolean admin) {
}
