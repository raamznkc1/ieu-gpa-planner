package edu.ieu.gpaplanner.user;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Misafirin son etkinliğini kaydeder (hareketsiz misafirler silinir). Her istekte yazmamak için en fazla
 * {@link #RESOLUTION} aralıkla yazar. Ayrı işlemde çalışır; böylece salt okunur isteklerde de yazabilir.
 */
@Component
public class GuestActivity {

    static final Duration RESOLUTION = Duration.ofMinutes(5);

    private final AppUserRepository users;
    private final Clock clock;

    public GuestActivity(AppUserRepository users, Clock clock) {
        this.users = users;
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void touch(AppUser guest) {
        Instant now = clock.instant();
        Instant last = guest.getLastActiveAt();
        if (last == null || guest.getEndRequestedAt() != null || last.plus(RESOLUTION).isBefore(now)) {
            users.touchGuest(guest.getId(), now);
        }
    }
}
