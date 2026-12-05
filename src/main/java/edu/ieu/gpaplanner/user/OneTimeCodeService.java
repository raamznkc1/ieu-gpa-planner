package edu.ieu.gpaplanner.user;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Tek kullanımlık kodlar: 6 hane, 10 dakika geçerli, en fazla 5 yanlış deneme, yeni kod en az 60 saniye arayla.
 * Kod veritabanında BCrypt özeti olarak saklanır.
 */
@Service
@Transactional
public class OneTimeCodeService {

    public static final Duration VALIDITY = Duration.ofMinutes(10);
    public static final int MAX_ATTEMPTS = 5;
    public static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);

    private final OneTimeCodeRepository codes;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public OneTimeCodeService(OneTimeCodeRepository codes, PasswordEncoder passwordEncoder, Clock clock) {
        this.codes = codes;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    /**
     * Yeni bir kod üretir ve önceki kodları geçersiz kılar. Son koddan bu yana 60 saniye geçmediyse
     * kod üretmez (boş döner); çağıran bu durumda e-posta göndermez.
     */
    public Optional<String> issue(AppUser user, CodePurpose purpose) {
        Instant now = clock.instant();
        Optional<OneTimeCode> last = codes.findFirstByUserAndPurposeOrderByCreatedAtDesc(user, purpose);
        if (last.isPresent() && now.isBefore(last.get().getCreatedAt().plus(RESEND_COOLDOWN))) {
            return Optional.empty();
        }
        codes.deleteByUserAndPurpose(user, purpose);
        codes.flush();
        String code = "%06d".formatted(random.nextInt(1_000_000));
        codes.save(new OneTimeCode(user, purpose, passwordEncoder.encode(code), now, now.plus(VALIDITY)));
        return Optional.of(code);
    }

    /**
     * Kodu dener. Doğruysa kod kullanılmış sayılır. Yanlışsa deneme sayılır; 5. yanlıştan sonra
     * (ya da süresi dolunca) doğru kod da kabul edilmez, yeni kod istenmelidir.
     */
    public boolean consume(AppUser user, CodePurpose purpose, String code) {
        Instant now = clock.instant();
        OneTimeCode current = codes.findFirstByUserAndPurposeOrderByCreatedAtDesc(user, purpose)
                .filter(c -> c.isUsable(now, MAX_ATTEMPTS))
                .orElse(null);
        if (current == null) {
            return false;
        }
        if (code != null && passwordEncoder.matches(code, current.getCodeHash())) {
            current.markUsed(now);
            return true;
        }
        current.recordFailedAttempt();
        return false;
    }
}
