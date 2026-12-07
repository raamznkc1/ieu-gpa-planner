package edu.ieu.gpaplanner.stats;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayDeque;
import java.util.Base64;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Component;

/**
 * Aynı kişinin aynı gün tekrar tekrar sayılmasını engeller. Yalnızca bellekte çalışır, hiçbir şey kalıcı değil.
 *
 * <p>Girdiler (IP, tarayıcı kimliği, sayfa adı, kullanıcı numarası) her gün rastgele üretilen ve hiçbir yere
 * yazılmayan bir tuzla HMAC'lanır; bellekte yalnızca bu özetler durur. Gün değişince (İstanbul saati) tuz ve
 * bütün özetler silinir: ertesi gün kimse önceki günle eşleştirilemez, sunucu yeniden başlayınca da her şey gider.
 */
@Component
public class VisitorDeduper {

    /** Bir ziyaretçinin saatte en fazla sayılabilecek görüntüleme isteği; fazlası sessizce yok sayılır. */
    static final int HOURLY_CAP = 60;
    /** Bellek sınırı: bir günde bundan fazla özet tutulmaz (aşan yeni anahtarlar sayılmaz). */
    static final int MAX_KEYS = 200_000;
    private static final Duration HOUR = Duration.ofHours(1);
    private static final int CLEANUP_THRESHOLD = 10_000;

    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    private LocalDate day;
    private Mac mac;
    private final Set<String> seen = new HashSet<>();
    private final Map<String, Deque<Instant>> hourly = new HashMap<>();

    public VisitorDeduper(Clock clock) {
        this.clock = clock;
    }

    /** Bu anahtar bugün ilk kez mi görülüyor? İlk kezse kaydeder ve true döner. */
    public synchronized boolean firstToday(String... parts) {
        rotateIfNewDay();
        if (seen.size() >= MAX_KEYS) {
            return false;
        }
        return seen.add(digest(parts));
    }

    /** Ziyaretçi son bir saatte {@link #HOURLY_CAP} isteği aştı mı? Aşmadıysa bu isteği de sayar. */
    public synchronized boolean withinHourlyCap(String... parts) {
        rotateIfNewDay();
        Instant now = clock.instant();
        Instant cutoff = now.minus(HOUR);
        if (hourly.size() > CLEANUP_THRESHOLD) {
            hourly.values().forEach(deque -> prune(deque, cutoff));
            hourly.values().removeIf(Deque::isEmpty);
        }
        Deque<Instant> deque = hourly.computeIfAbsent(digest(parts), k -> new ArrayDeque<>());
        prune(deque, cutoff);
        if (deque.size() >= HOURLY_CAP) {
            return false;
        }
        deque.addLast(now);
        return true;
    }

    /** Testler için: tuzu ve bütün özetleri siler. */
    public synchronized void clear() {
        day = null;
        mac = null;
        seen.clear();
        hourly.clear();
    }

    synchronized int size() {
        return seen.size() + hourly.size();
    }

    private static void prune(Deque<Instant> deque, Instant cutoff) {
        while (!deque.isEmpty() && !deque.peekFirst().isAfter(cutoff)) {
            deque.pollFirst();
        }
    }

    private void rotateIfNewDay() {
        LocalDate today = StatsService.dayOf(clock.instant());
        if (today.equals(day) && mac != null) {
            return;
        }
        byte[] salt = new byte[32];
        random.nextBytes(salt);
        try {
            mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(salt, "HmacSHA256"));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA256 kullanılamıyor", e);
        }
        day = today;
        seen.clear();
        hourly.clear();
    }

    private String digest(String... parts) {
        for (String part : parts) {
            mac.update((part == null ? "" : part).getBytes(StandardCharsets.UTF_8));
            mac.update((byte) 0);
        }
        return Base64.getEncoder().encodeToString(mac.doFinal());
    }
}
