package edu.ieu.gpaplanner.passkey;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/** Tek kullanımlık, 5 dakika geçerli WebAuthn challenge'ları. Bellekte tutulur (tek sunucu). */
@Component
class ChallengeStore {

    static final Duration TTL = Duration.ofMinutes(5);
    private static final int CLEANUP_THRESHOLD = 1_000;

    private record Entry(Long userId, Instant expiresAt) {
    }

    private final Clock clock;
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Entry> pending = new ConcurrentHashMap<>();

    ChallengeStore(Clock clock) {
        this.clock = clock;
    }

    /** @param userId kayıtta isteyen kullanıcı; girişte null */
    byte[] issue(Long userId) {
        Instant now = clock.instant();
        if (pending.size() > CLEANUP_THRESHOLD) {
            pending.values().removeIf(e -> !e.expiresAt().isAfter(now));
        }
        byte[] challenge = new byte[32];
        random.nextBytes(challenge);
        pending.put(key(challenge), new Entry(userId, now.plus(TTL)));
        return Arrays.copyOf(challenge, challenge.length);
    }

    /** Challenge bu amaç için verildiyse ve süresi dolmadıysa true; her durumda bir daha kullanılamaz. */
    boolean consume(byte[] challenge, Long userId) {
        Entry entry = pending.remove(key(challenge));
        return entry != null && Objects.equals(entry.userId(), userId) && entry.expiresAt().isAfter(clock.instant());
    }

    private static String key(byte[] challenge) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(challenge);
    }
}
