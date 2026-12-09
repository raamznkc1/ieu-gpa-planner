package edu.ieu.gpaplanner.user;

/**
 * Giriş yapan kullanıcı.
 *
 * @param displayName selamlamada kullanılan ad (isteğe bağlı)
 * @param admin       yönetici sayfasına girebilir mi (yönetici listesi sunucuda kalır)
 * @param guest       kayıt olmadan deneyen misafir (e-postası yok)
 */
public record MeResponse(Long id, String email, String displayName, boolean admin, boolean guest) {
}
