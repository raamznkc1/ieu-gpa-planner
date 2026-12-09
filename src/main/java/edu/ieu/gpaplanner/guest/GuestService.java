package edu.ieu.gpaplanner.guest;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import edu.ieu.gpaplanner.common.IpRateLimiter;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.security.JwtService;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.AppUserRepository;
import edu.ieu.gpaplanner.user.AuthResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Kayıt olmadan deneme: geçici misafir kullanıcı açar, kayıt olunca planını yeni hesaba taşır ve
 * {@link #INACTIVE_LIMIT} boyunca hareketsiz kalan misafirleri planlarıyla birlikte siler.
 */
@Service
@Transactional
public class GuestService {

    public static final Duration INACTIVE_LIMIT = Duration.ofHours(24);
    /** Aynı IP adresinden bir saatte açılabilecek en fazla misafir. */
    public static final int MAX_PER_HOUR = 10;
    static final String EMAIL_DOMAIN = "@guest.invalid";

    private static final Logger log = LoggerFactory.getLogger(GuestService.class);

    private final AppUserRepository users;
    private final StudyPlanRepository plans;
    private final JwtService jwtService;
    private final StatsService stats;
    private final Clock clock;
    private final IpRateLimiter limiter;

    public GuestService(AppUserRepository users, StudyPlanRepository plans, JwtService jwtService, StatsService stats,
            Clock clock) {
        this.users = users;
        this.plans = plans;
        this.jwtService = jwtService;
        this.stats = stats;
        this.clock = clock;
        this.limiter = new IpRateLimiter(clock, MAX_PER_HOUR, Duration.ofHours(1),
                "Çok fazla deneme oturumu açıldı. {minutes} dakika sonra tekrar dene ya da ücretsiz kayıt ol.");
    }

    /** Yeni misafir ve kısa ömürlü token. IP yalnızca sınır için kullanılır, saklanmaz. */
    public AuthResponse start(String clientIp) {
        limiter.acquire(clientIp);
        AppUser guest = users.save(AppUser.guest("guest-" + UUID.randomUUID() + EMAIL_DOMAIN, clock.instant()));
        stats.record(StatMetric.GUEST_START, null);
        return new AuthResponse(jwtService.issue(guest), null);
    }

    /**
     * Misafir kayıt olup e-postasını doğruladı: hesabın planı yoksa misafirin planı ona geçer. Misafir silinir.
     */
    public void claim(AppUser guest, String email) {
        AppUser user = users.findByEmail(email).orElse(null);
        if (user == null || user.isGuest() || !guest.isGuest()) {
            return;
        }
        plans.findByOwner(guest).ifPresent(plan -> {
            if (plans.findByOwner(user).isEmpty()) {
                plan.transferTo(user);
                plans.flush();
            } else {
                plans.delete(plan);
            }
        });
        users.findById(guest.getId()).ifPresent(users::delete);
    }

    /** Saatte bir: 24 saattir hareketsiz misafirleri planlarıyla birlikte siler. */
    @Scheduled(fixedDelayString = "PT1H", initialDelayString = "PT10M")
    public void deleteInactive() {
        Instant cutoff = clock.instant().minus(INACTIVE_LIMIT);
        List<AppUser> stale = users.findByGuestTrueAndLastActiveAtBefore(cutoff);
        for (AppUser guest : stale) {
            plans.findByOwner(guest).ifPresent(plans::delete);
            users.delete(guest);
        }
        if (!stale.isEmpty()) {
            log.info("{} hareketsiz misafir silindi", stale.size());
        }
    }

    /** Testler için. */
    public void clearLimits() {
        limiter.clear();
    }
}
