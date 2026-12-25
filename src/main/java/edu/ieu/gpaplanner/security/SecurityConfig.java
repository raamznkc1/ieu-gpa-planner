package edu.ieu.gpaplanner.security;

import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.web.BearerTokenAuthenticationEntryPoint;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Güvenlik ayarları:
 * <ul>
 *   <li>Kayıt, giriş (passkey dahil), e-posta doğrulama, kod tekrar gönderme ve şifre sıfırlama herkese açık.</li>
 *   <li>Site bilgileri ({@code GET /api/site}), geri bildirim gönderme ({@code POST /api/feedback}) ve sayfa görüntüleme sayacı
 *       ({@code POST /api/stats/view}) herkese açık.</li>
 *   <li>Takvim aboneliği ({@code GET /api/calendar/{token}.ics}) gizli anahtarla herkese açık.</li>
 *   <li>Bildirimdeki devamsızlık eylemi ({@code POST /api/push/absence}) tek kullanımlık anahtarla herkese açık.</li>
 *   <li>Diğer /api/** adresleri geçerli bir JWT ister (Authorization: Bearer ...).</li>
 *   <li>Arayüz dosyaları (/, /assets/...) herkese açık.</li>
 *   <li>Oturum (session) tutulmaz; her istek token ile kendini tanıtır.</li>
 *   <li>{@code app.require-https=true} ise (canlı ortam) HTTP istekleri HTTPS'e yönlendirilir. Heroku gibi
 *       platformlarda HTTPS'i önündeki yönlendirici karşılar; uygulama bunu {@code X-Forwarded-Proto} başlığından
 *       anlar ({@code server.forward-headers-strategy=framework}). Güvenli isteklerde HSTS başlığı da gönderilir.</li>
 * </ul>
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http,
            @Value("${app.require-https:false}") boolean requireHttps) throws Exception {
        if (requireHttps) {
            http.redirectToHttps(Customizer.withDefaults());
        }
        http
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // H2 konsolu iframe kullanıyor
                .headers(h -> h.frameOptions(f -> f.sameOrigin()))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/register", "/api/auth/login", "/api/auth/verify", "/api/auth/resend-code",
                                "/api/auth/forgot-password", "/api/auth/reset-password", "/api/auth/guest",
                                "/api/auth/guest/end", "/api/auth/passkey/login/options",
                                "/api/auth/passkey/login/verify")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/site").permitAll()
                        // Takvim uygulamaları token gönderemez; adresteki gizli anahtar kimliktir
                        .requestMatchers(HttpMethod.GET, "/api/calendar/*").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/feedback").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/stats/view").permitAll()
                        // Bildirimdeki "Gitmedim": tek kullanımlık anahtar kimliktir
                        .requestMatchers(HttpMethod.POST, "/api/push/absence").permitAll()
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()).authenticationEntryPoint(jsonEntryPoint()));
        return http.build();
    }

    /** Standart Bearer yanıtı (401 ve WWW-Authenticate), gövdesi JSON. */
    private static AuthenticationEntryPoint jsonEntryPoint() {
        BearerTokenAuthenticationEntryPoint bearer = new BearerTokenAuthenticationEntryPoint();
        return (request, response, failure) -> {
            bearer.commence(request, response, failure);
            response.setContentType("application/problem+json;charset=UTF-8");
            response.getWriter().write("{\"status\":401,\"detail\":\"Giriş yapman gerekiyor\"}");
        };
    }

    @Bean
    SecretKey jwtSecretKey(@Value("${app.jwt.secret}") String secret) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("app.jwt.secret (JWT_SECRET) en az 32 bayt olmalı");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey key) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(key));
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey key) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(JwtService.ISSUER)));
        return decoder;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
