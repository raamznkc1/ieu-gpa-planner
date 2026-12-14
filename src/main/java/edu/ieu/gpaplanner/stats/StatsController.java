package edu.ieu.gpaplanner.stats;

import java.util.Set;

import edu.ieu.gpaplanner.common.ClientIp;
import edu.ieu.gpaplanner.user.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Çerezsiz sayfa görüntüleme ve hedef belirleme sayacı. İstek her durumda 204 döner: sayılıp sayılmadığı dışarıdan anlaşılmaz.
 *
 * <p>IP adresi ve tarayıcı kimliği yalnızca o günün tuzuyla özetlenip bellekte tutulur
 * (bkz. {@link VisitorDeduper}); veritabanına yalnızca günlük toplamlar yazılır.
 */
@RestController
@RequestMapping("/api/stats")
public class StatsController {

    /** Sayılan sayfa adları: giriş öncesi sayfalar ve ön yüzdeki rota adları (frontend/src/routes.ts). */
    static final Set<String> PAGES = Set.of(
            "landing", "login", "register",
            "overview", "semesters", "target", "simulation", "graduation", "attendance", "gradeCalc", "exams", "transcript", "settings", "profile",
            "admin");

    private final StatsService stats;
    private final VisitorDeduper deduper;
    private final ClientIp clientIp;
    private final CurrentUser currentUser;

    public StatsController(StatsService stats, VisitorDeduper deduper, ClientIp clientIp, CurrentUser currentUser) {
        this.stats = stats;
        this.deduper = deduper;
        this.clientIp = clientIp;
        this.currentUser = currentUser;
    }

    /** Hedef GNO tarayıcıda saklanır; ön yüz değişiklikten sonra bir kez haber verir. Kullanıcı başına günde bir. */
    @PostMapping("/target")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void target() {
        stats.recordOncePerUser(StatMetric.TARGET_SET, currentUser.get().getId());
    }

    /** Not hesaplayıcı tarayıcıda çalışır; arayüz kullanıldığını haber verir. Kullanıcı başına günde bir. */
    @PostMapping("/grade-calc")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void gradeCalc() {
        stats.recordOncePerUser(StatMetric.GRADE_CALC, currentUser.get().getId());
    }

    /** Komut çubuğu mevcut uçları kullanır; arayüz yalnızca bir komutun kaydedildiğini haber verir. */
    @PostMapping("/quick-command")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void quickCommand() {
        stats.record(StatMetric.QUICK_COMMAND, null);
    }

    @PostMapping("/view")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void view(@RequestBody(required = false) PageViewRequest request, HttpServletRequest http) {
        String page = request == null ? null : request.page();
        String userAgent = http.getHeader(HttpHeaders.USER_AGENT);
        if (page == null || !PAGES.contains(page) || BotFilter.isBot(userAgent)) {
            return;
        }
        String ip = clientIp.of(http);
        if (!deduper.withinHourlyCap(ip, userAgent)) {
            return;
        }
        if (deduper.firstToday("visitor", ip, userAgent)) {
            stats.record(StatMetric.UNIQUE_VISITOR, null);
        }
        if (deduper.firstToday("view", ip, userAgent, page)) {
            stats.record(StatMetric.PAGE_VIEW, page);
        }
    }
}
