package edu.ieu.gpaplanner.security;

import java.time.Duration;
import java.time.Instant;

import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

/**
 * Giriş yapan kullanıcı için imzalı (HS256) JWT üretir.
 * Token'ın "sub" alanı kullanıcı id'si, "email" alanı e-postası, "ver" alanı oturum sürümüdür.
 */
@Service
public class JwtService {

    static final String ISSUER = "ieu-gpa-planner";
    /** Oturum sürümü claim'i; kullanıcının tokenVersion'ıyla eşleşmezse token geçersizdir. */
    public static final String VERSION_CLAIM = "ver";

    private final JwtEncoder encoder;
    private final Duration expiration;
    private final Duration rememberExpiration;
    private final Duration guestExpiration;

    public JwtService(JwtEncoder encoder, @Value("${app.jwt.expiration}") Duration expiration,
            @Value("${app.jwt.remember-expiration:30d}") Duration rememberExpiration,
            @Value("${app.jwt.guest-expiration:12h}") Duration guestExpiration) {
        this.encoder = encoder;
        this.expiration = expiration;
        this.rememberExpiration = rememberExpiration;
        this.guestExpiration = guestExpiration;
    }

    /** Kayıtlı kullanıcıya normal ya da "beni hatırla" süreli, misafire kısa ömürlü token. */
    public String issue(AppUser user, boolean rememberMe) {
        Instant now = Instant.now();
        Duration lifetime = user.isGuest() ? guestExpiration : rememberMe ? rememberExpiration : expiration;
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim(VERSION_CLAIM, user.getTokenVersion())
                .issuedAt(now)
                .expiresAt(now.plus(lifetime))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
