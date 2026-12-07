package edu.ieu.gpaplanner.stats;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.LocalDate;

import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class PageViewTest {

    static final String FIREFOX = "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0";
    static final String CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private DailyStatRepository repository;

    @Autowired
    private StatsService stats;

    @Autowired
    private MutableClock clock;

    @Autowired
    private WebApplicationContext context;

    @BeforeEach
    void setUp() {
        TestAuth.cleanDatabase(context);
    }

    private void view(String page, String ip, String userAgent) throws Exception {
        var request = post("/api/stats/view").contentType(MediaType.APPLICATION_JSON)
                .content("{\"page\": \"" + page + "\"}")
                .with(r -> {
                    r.setRemoteAddr(ip);
                    return r;
                });
        if (userAgent != null) {
            request.header(HttpHeaders.USER_AGENT, userAgent);
        }
        mvc.perform(request).andExpect(status().isNoContent());
    }

    private long views(LocalDate day, String page) {
        return repository.findByDayAndMetricAndPage(day, StatMetric.PAGE_VIEW, page).map(DailyStat::getCount).orElse(0L);
    }

    private long visitors(LocalDate day) {
        return repository.findByDayAndMetricAndPage(day, StatMetric.UNIQUE_VISITOR, "").map(DailyStat::getCount).orElse(0L);
    }

    @Test
    void samePersonAndPageIsCountedOncePerDay() throws Exception {
        LocalDate today = stats.today();
        view("overview", "10.0.0.1", FIREFOX);
        view("overview", "10.0.0.1", FIREFOX);
        view("semesters", "10.0.0.1", FIREFOX);

        assertThat(views(today, "overview")).isEqualTo(1);
        assertThat(views(today, "semesters")).isEqualTo(1);
        assertThat(visitors(today)).isEqualTo(1);
    }

    @Test
    void otherBrowsersAndAddressesAreCountedSeparately() throws Exception {
        LocalDate today = stats.today();
        view("landing", "10.0.0.1", FIREFOX);
        view("landing", "10.0.0.1", CHROME);
        view("landing", "10.0.0.2", FIREFOX);

        assertThat(views(today, "landing")).isEqualTo(3);
        assertThat(visitors(today)).isEqualTo(3);
    }

    @Test
    void nextDayCountsAgain() throws Exception {
        LocalDate today = stats.today();
        view("overview", "10.0.0.1", FIREFOX);
        clock.advance(Duration.ofDays(1));
        view("overview", "10.0.0.1", FIREFOX);

        assertThat(views(today, "overview")).isEqualTo(1);
        assertThat(views(today.plusDays(1), "overview")).isEqualTo(1);
        assertThat(visitors(today.plusDays(1))).isEqualTo(1);
    }

    @Test
    void botsAndUnknownPagesAreIgnoredSilently() throws Exception {
        view("overview", "10.0.0.1", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)");
        view("overview", "10.0.0.1", "curl/8.5.0");
        view("overview", "10.0.0.1", null);
        view("wp-admin", "10.0.0.1", FIREFOX);
        view("", "10.0.0.1", FIREFOX);
        mvc.perform(post("/api/stats/view").header(HttpHeaders.USER_AGENT, FIREFOX)).andExpect(status().isNoContent());

        assertThat(repository.count()).isZero();
    }

    @Test
    void oneVisitorIsCappedPerHour() throws Exception {
        String[] pages = StatsController.PAGES.toArray(String[]::new);
        for (int i = 0; i < VisitorDeduper.HOURLY_CAP; i++) {
            view(pages[i % pages.length], "10.0.0.1", FIREFOX);
        }
        repository.deleteAll();
        // Sınır doldu: bu kişinin bu saatteki istekleri artık sayılmaz
        view("overview", "10.0.0.1", FIREFOX);
        assertThat(repository.count()).isZero();

        view("overview", "10.0.0.9", FIREFOX);
        assertThat(views(stats.today(), "overview")).isEqualTo(1);
    }

    @Test
    void needsNoLogin() throws Exception {
        view("register", "10.0.0.1", FIREFOX);
        assertThat(views(stats.today(), "register")).isEqualTo(1);
    }
}
