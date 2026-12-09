package edu.ieu.gpaplanner.common;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * IP başına kayan pencereli sınır. Sayaçlar bellekte tutulur (tek sunucu için yeterli); IP adresleri
 * hiçbir yere yazılmaz.
 */
public class IpRateLimiter {

    private static final int CLEANUP_THRESHOLD = 10_000;

    private final Clock clock;
    private final int max;
    private final Duration window;
    private final String message;
    private final Map<String, Deque<Instant>> hits = new ConcurrentHashMap<>();

    /** {@code message} içindeki {@code {minutes}} bekleme süresiyle değişir. */
    public IpRateLimiter(Clock clock, int max, Duration window, String message) {
        this.clock = clock;
        this.max = max;
        this.window = window;
        this.message = message;
    }

    /** Sınır dolmadıysa isteği sayar; dolduysa {@link TooManyRequestsException} fırlatır. */
    public void acquire(String ip) {
        Instant now = clock.instant();
        if (hits.size() > CLEANUP_THRESHOLD) {
            hits.entrySet().removeIf(e -> {
                synchronized (e.getValue()) {
                    prune(e.getValue(), now);
                    return e.getValue().isEmpty();
                }
            });
        }
        Deque<Instant> recent = hits.computeIfAbsent(ip, k -> new ArrayDeque<>());
        synchronized (recent) {
            prune(recent, now);
            if (recent.size() >= max) {
                Duration wait = Duration.between(now, recent.peekFirst().plus(window));
                long minutes = Math.max(1, (wait.toSeconds() + 59) / 60);
                throw new TooManyRequestsException(message.replace("{minutes}", Long.toString(minutes)), wait);
            }
            recent.addLast(now);
        }
    }

    /** Testler için: bütün sayaçları sıfırlar. */
    public void clear() {
        hits.clear();
    }

    private void prune(Deque<Instant> recent, Instant now) {
        while (!recent.isEmpty() && !recent.peekFirst().plus(window).isAfter(now)) {
            recent.pollFirst();
        }
    }
}
