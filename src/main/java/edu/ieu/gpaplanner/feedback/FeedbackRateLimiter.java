package edu.ieu.gpaplanner.feedback;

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
 * Spam'e karşı: aynı IP adresinden bir saatte en fazla 5 geri bildirim. Sayaçlar bellekte tutulur
 * (tek sunuculu kurulum için yeterli; yeniden başlatınca sıfırlanır). IP adresleri veritabanına yazılmaz.
 */
@Component
public class FeedbackRateLimiter {

    public static final int MAX_PER_WINDOW = 5;
    public static final Duration WINDOW = Duration.ofHours(1);
    private static final int CLEANUP_THRESHOLD = 10_000;

    private final Clock clock;
    private final Map<String, Deque<Instant>> sent = new ConcurrentHashMap<>();

    public FeedbackRateLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Sınır dolmadıysa gönderimi sayar; dolduysa {@link TooManyRequestsException} fırlatır. */
    public void acquire(String ip) {
        Instant now = clock.instant();
        if (sent.size() > CLEANUP_THRESHOLD) {
            sent.entrySet().removeIf(e -> {
                synchronized (e.getValue()) {
                    prune(e.getValue(), now);
                    return e.getValue().isEmpty();
                }
            });
        }
        Deque<Instant> recent = sent.computeIfAbsent(ip, k -> new ArrayDeque<>());
        synchronized (recent) {
            prune(recent, now);
            if (recent.size() >= MAX_PER_WINDOW) {
                Duration wait = Duration.between(now, recent.peekFirst().plus(WINDOW));
                long minutes = Math.max(1, (wait.toSeconds() + 59) / 60);
                throw new TooManyRequestsException(
                        "Çok fazla mesaj gönderdin. " + minutes + " dakika sonra tekrar dene.", wait);
            }
            recent.addLast(now);
        }
    }

    /** Testler için: bütün sayaçları sıfırlar. */
    public void clear() {
        sent.clear();
    }

    private static void prune(Deque<Instant> recent, Instant now) {
        while (!recent.isEmpty() && !recent.peekFirst().plus(WINDOW).isAfter(now)) {
            recent.pollFirst();
        }
    }
}
