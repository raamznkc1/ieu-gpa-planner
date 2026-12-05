package edu.ieu.gpaplanner.user;

import java.util.Locale;

import edu.ieu.gpaplanner.common.ConflictException;
import edu.ieu.gpaplanner.common.UnauthorizedException;
import edu.ieu.gpaplanner.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Kayıt ve giriş işlemleri.
 */
@Service
@Transactional
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    /** Olmayan e-postayla girişte de şifre kontrolü yapılsın diye (süre farkından e-posta tahmin edilemesin). */
    private final String dummyHash;

    public AuthService(AppUserRepository users, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.dummyHash = passwordEncoder.encode("dummy-password-for-timing");
    }

    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (users.existsByEmail(email)) {
            throw new ConflictException("Bu e-posta ile kayıtlı bir kullanıcı var");
        }
        AppUser user = users.save(new AppUser(email, passwordEncoder.encode(request.password())));
        return new AuthResponse(jwtService.issue(user), user.getEmail());
    }

    @Transactional(readOnly = true)
    public AuthResponse login(AuthRequest request) {
        AppUser user = users.findByEmail(normalizeEmail(request.email())).orElse(null);
        String hash = user == null ? dummyHash : user.getPasswordHash();
        if (!passwordEncoder.matches(request.password(), hash) || user == null) {
            throw new UnauthorizedException("E-posta veya şifre hatalı");
        }
        return new AuthResponse(jwtService.issue(user), user.getEmail());
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
