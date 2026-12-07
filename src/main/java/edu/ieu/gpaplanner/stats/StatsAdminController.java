package edu.ieu.gpaplanner.stats;

import java.time.LocalDate;

import edu.ieu.gpaplanner.security.AdminAccess;
import edu.ieu.gpaplanner.user.CurrentUser;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Yönetici sayfası: son 30 günün kullanım sayıları. Yalnızca {@link AdminAccess} yöneticileri. */
@RestController
@RequestMapping("/api/admin/stats")
public class StatsAdminController {

    /** Gösterilen gün sayısı (bugün dahil). */
    static final int DAYS = 30;

    private final DailyStatRepository repository;
    private final StatsService stats;
    private final CurrentUser currentUser;
    private final AdminAccess admins;

    public StatsAdminController(DailyStatRepository repository, StatsService stats, CurrentUser currentUser,
            AdminAccess admins) {
        this.repository = repository;
        this.stats = stats;
        this.currentUser = currentUser;
        this.admins = admins;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public StatsSummary summary() {
        admins.require(currentUser.get());
        LocalDate to = stats.today();
        LocalDate from = to.minusDays(DAYS - 1);
        return StatsSummary.of(from, to, repository.findAllByDayGreaterThanEqualOrderByDayAsc(from));
    }
}
