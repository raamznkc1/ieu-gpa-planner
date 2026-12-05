package edu.ieu.gpaplanner.user;

import edu.ieu.gpaplanner.common.UnauthorizedException;
import edu.ieu.gpaplanner.security.JwtService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * İsteği yapan (token sahibi) kullanıcıyı bulur.
 *
 * <p>Token'daki id ile e-posta veritabanıyla eşleşmezse (ör. kullanıcı silinmiş ya da
 * veritabanı sıfırlanmışsa) istek 401 ile reddedilir; böylece eski bir token başka
 * bir kullanıcının verisine erişemez. Token'daki oturum sürümü ("ver") de güncel olmalıdır: şifre
 * değişince eski token'lar böylece reddedilir.
 */
@Component
public class CurrentUser {

    private final AppUserRepository users;

    public CurrentUser(AppUserRepository users) {
        this.users = users;
    }

    public AppUser get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!(auth instanceof JwtAuthenticationToken token)) {
            throw new UnauthorizedException("Giriş yapmanız gerekiyor");
        }
        Jwt jwt = token.getToken();
        Long id;
        try {
            id = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException e) {
            throw new UnauthorizedException("Oturum geçersiz, lütfen tekrar giriş yapın");
        }
        Object ver = jwt.getClaims().get(JwtService.VERSION_CLAIM);
        int version = ver instanceof Number n ? n.intValue() : -1;
        return users.findById(id)
                .filter(u -> u.getEmail().equals(jwt.getClaimAsString("email")))
                .filter(u -> u.getTokenVersion() == version)
                .orElseThrow(() -> new UnauthorizedException("Oturum geçersiz, lütfen tekrar giriş yapın"));
    }
}
