package edu.ieu.gpaplanner.user;

import java.util.Optional;

import edu.ieu.gpaplanner.common.ForbiddenException;
import edu.ieu.gpaplanner.common.UnauthorizedException;
import edu.ieu.gpaplanner.security.JwtService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

/**
 * İsteği yapan kullanıcı: token'daki kullanıcı hâlâ var, e-postası ve oturum sürümü eşleşiyor olmalı.
 * Misafir kullanıcıda son etkinlik de kaydedilir.
 */
@Component
public class CurrentUser {

    static final String GUEST_FORBIDDEN = "Bu işlem için ücretsiz kayıt olman gerekiyor";

    private final AppUserRepository users;
    private final GuestActivity guestActivity;

    public CurrentUser(AppUserRepository users, GuestActivity guestActivity) {
        this.users = users;
        this.guestActivity = guestActivity;
    }

    public AppUser get() {
        AppUser user = find().orElseThrow(() -> new UnauthorizedException(
                tokenPresent() ? "Oturum geçersiz, lütfen tekrar giriş yapın" : "Giriş yapmanız gerekiyor"));
        if (user.isGuest()) {
            guestActivity.touch(user);
        }
        return user;
    }

    /** Kayıtlı (misafir olmayan) kullanıcı; misafirde 403. */
    public AppUser getRegistered() {
        AppUser user = get();
        if (user.isGuest()) {
            throw new ForbiddenException(GUEST_FORBIDDEN);
        }
        return user;
    }

    /** İstek geçerli bir misafir token'ıyla geldiyse o misafir. */
    public Optional<AppUser> findGuest() {
        return find().filter(AppUser::isGuest);
    }

    private static boolean tokenPresent() {
        return SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken;
    }

    private Optional<AppUser> find() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!(auth instanceof JwtAuthenticationToken token)) {
            return Optional.empty();
        }
        Jwt jwt = token.getToken();
        Long id;
        try {
            id = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
        Object ver = jwt.getClaims().get(JwtService.VERSION_CLAIM);
        int version = ver instanceof Number n ? n.intValue() : -1;
        return users.findById(id)
                .filter(u -> u.getEmail().equals(jwt.getClaimAsString("email")))
                .filter(u -> u.getTokenVersion() == version);
    }
}
