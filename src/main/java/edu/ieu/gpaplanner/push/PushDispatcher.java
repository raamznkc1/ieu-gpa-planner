package edu.ieu.gpaplanner.push;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Zamanı gelen bildirimleri gönderir; {@link PushScheduler} dakikada bir çağırır. */
@Service
public class PushDispatcher {

    private static final Logger log = LoggerFactory.getLogger(PushDispatcher.class);

    private final PushDeviceRepository devices;
    private final PushLogRepository sent;
    private final PushService push;
    private final PushPlanner planner;
    private final AppUserRepository users;
    private final Clock clock;
    private final TransactionTemplate tx;

    public PushDispatcher(PushDeviceRepository devices, PushLogRepository sent, PushService push,
            PushPlanner planner, AppUserRepository users, Clock clock, PlatformTransactionManager transactions) {
        this.devices = devices;
        this.sent = sent;
        this.push = push;
        this.planner = planner;
        this.users = users;
        this.clock = clock;
        this.tx = new TransactionTemplate(transactions);
    }

    public void tick() {
        LocalDateTime now = LocalDateTime.ofInstant(clock.instant(), StatsService.ZONE);
        for (Long userId : devices.subscribedUserIds()) {
            try {
                dispatch(userId, now);
            } catch (RuntimeException e) {
                log.warn("Bildirimler hazırlanamadı (kullanıcı {})", userId, e);
            }
        }
    }

    private void dispatch(Long userId, LocalDateTime now) {
        AppUser user = users.findById(userId).orElse(null);
        if (user == null) {
            return;
        }
        List<PushPlanner.Due> due = tx.execute(status -> {
            PushPreferences.Values preferences = push.preferencesOf(user);
            return preferences.quiet(now.toLocalTime()) ? List.of() : planner.due(user, preferences, now);
        });
        for (PushPlanner.Due d : due) {
            send(user, d);
        }
    }

    /** Önce kayıt düşülür, sonra gönderilir: yeniden başlatma aynı bildirimi tekrarlatmaz. */
    private void send(AppUser user, PushPlanner.Due due) {
        if (sent.existsByUserAndTypeAndSourceKeyAndDate(user, due.type().name(), due.sourceKey(), due.date())) {
            return;
        }
        PushLog entry = new PushLog(user, due.type(), due.sourceKey(), due.date(), clock.instant());
        PushPlanner.Lesson lesson = due.absence();
        if (lesson != null) {
            entry.offerAbsence(lesson.token(), lesson.courseId(), lesson.kind(), lesson.hours());
        }
        try {
            sent.saveAndFlush(entry);
        } catch (DataIntegrityViolationException alreadyClaimed) {
            return;
        }
        PushService.Delivery delivery = push.deliver(devices.findByUserOrderById(user), english -> {
            PushPlanner.Text text = due.text().apply(english);
            PushMessage.Absence action = lesson == null ? null : new PushMessage.Absence(lesson.token(),
                    english ? "I skipped" : "Gitmedim", english ? "Absence recorded" : "Devamsızlık kaydedildi");
            return new PushMessage(text.title(), text.body(), due.url(), due.tag(), action);
        }, due.ttl());
        if (delivery.sent() == 0 && delivery.failed() > 0) {
            sent.delete(entry); // geçici hata: süresi dolmadıysa bir sonraki turda yeniden denenir
        }
    }
}
