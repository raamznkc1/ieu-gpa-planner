package edu.ieu.gpaplanner.user;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import edu.ieu.gpaplanner.common.TooManyRequestsException;
import org.springframework.stereotype.Component;

/**
 * Hatalı giriş sınırı: aynı e-postayla 15 dakikada 5 hatalı denemeden sonra, en eski hatalı deneme 15 dakikayı
 * doldurana kadar giriş (doğru şifreyle bile) geçici olarak kapanır. Başarılı giriş sayacı sıfırlar.
 *
 * <p>Kayıtlı olmayan e-postalar da aynı şekilde sayılır; böylece sınır, hangi e-postanın kayıtlı olduğunu
 * sızdırmaz. Sayaçlar bellekte tutulur: tek sunuculu kurulum için yeterlidir, yeniden başlatınca sıfırlanır.
 */
@Component
public class LoginAttemptLimiter {

    public static final int MAX_FAILURES = 5;
    public static final Duration WINDOW = Duration.ofMinutes(15);
    /** Bellek sınırsız büyümesin diye bu sayının üstünde eski kayıtlar topluca temizlenir. */
    private static final int CLEANUP_THRESHOLD = 10_000;

    private final Clock clock;
    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    public LoginAttemptLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Sınır dolduysa {@link TooManyRequestsException} fırlatır. */
    public void checkAllowed(String email) {
        Instant now = clock.instant();
        Deque<Instant> recent = failures.get(email);
        if (recent == null) {
            return;
        }
        synchronized (recent) {
            prune(recent, now);
            if (recent.size() >= MAX_FAILURES) {
                Duration wait = Duration.between(now, recent.peekFirst().plus(WINDOW));
                long minutes = Math.max(1, (wait.toSeconds() + 59) / 60);
                throw new TooManyRequestsException(
                        "Çok fazla hatalı deneme. " + minutes + " dakika sonra tekrar dene.", wait);
            }
        }
    }

    public void recordFailure(String email) {
        Instant now = clock.instant();
        if (failures.size() > CLEANUP_THRESHOLD) {
            failures.entrySet().removeIf(e -> {
                synchronized (e.getValue()) {
                    prune(e.getValue(), now);
                    return e.getValue().isEmpty();
                }
            });
        }
        Deque<Instant> recent = failures.computeIfAbsent(email, k -> new ArrayDeque<>());
        synchronized (recent) {
            prune(recent, now);
            recent.addLast(now);
        }
    }

    public void recordSuccess(String email) {
        failures.remove(email);
    }

    /** Testler için: bütün sayaçları sıfırlar. */
    public void clear() {
        failures.clear();
    }

    private static void prune(Deque<Instant> recent, Instant now) {
        while (!recent.isEmpty() && !recent.peekFirst().plus(WINDOW).isAfter(now)) {
            recent.pollFirst();
        }
    }
}
