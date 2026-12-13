package edu.ieu.gpaplanner.user;

import java.math.BigDecimal;

/**
 * Giriş yapan kullanıcı.
 *
 * @param displayName selamlamada kullanılan ad (isteğe bağlı)
 * @param admin       yönetici sayfasına girebilir mi (yönetici listesi sunucuda kalır)
 * @param guest       kayıt olmadan deneyen misafir (e-postası yok)
 * @param targetGpa   kayıtlı hedef GNO (belirlenmemişse null)
 * @param tourSeen    ürün turu görüldü mü (misafirde her zaman false; bilgi tarayıcıdadır)
 */
public record MeResponse(Long id, String email, String displayName, boolean admin, boolean guest,
        BigDecimal targetGpa, boolean tourSeen) {
}
