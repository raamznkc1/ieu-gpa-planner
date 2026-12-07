package edu.ieu.gpaplanner.stats;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(properties = "app.admin-emails=yonetici@ornek.test")
@AutoConfigureMockMvc
class StatsAdminTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private StatsService stats;

    @Autowired
    private MutableClock clock;

    private MockMvc admin;
    private MockMvc user;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        admin = TestAuth.asUser(context, TestAuth.register(context, mvc, "yonetici@ornek.test"));
        user = TestAuth.asUser(context, TestAuth.register(context, mvc, "ayse@std.ieu.edu.tr"));
    }

    @Test
    void adminSeesThirtyDaysWithZerosTotalsAndPages() throws Exception {
        // 40 gün önce: pencerenin dışında kalır
        clock.advance(Duration.ofDays(-40));
        stats.record(StatMetric.PAGE_VIEW, "overview");
        clock.reset();

        // 3 gün önce
        clock.advance(Duration.ofDays(-3));
        LocalDate earlier = stats.today();
        stats.record(StatMetric.UNIQUE_VISITOR, null);
        stats.record(StatMetric.PAGE_VIEW, "landing");
        stats.record(StatMetric.PAGE_VIEW, "overview");
        clock.reset();

        // bugün (setUp'taki iki kayıt da bugün)
        LocalDate today = stats.today();
        stats.record(StatMetric.UNIQUE_VISITOR, null);
        stats.record(StatMetric.UNIQUE_VISITOR, null);
        stats.record(StatMetric.PAGE_VIEW, "overview");
        stats.record(StatMetric.PAGE_VIEW, "overview");
        stats.record(StatMetric.PAGE_VIEW, "target");
        stats.record(StatMetric.TRANSCRIPT_IMPORT, null);
        stats.record(StatMetric.TARGET_SET, null);

        admin.perform(get("/api/admin/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.from").value(today.minusDays(29).toString()))
                .andExpect(jsonPath("$.to").value(today.toString()))
                .andExpect(jsonPath("$.days.length()").value(30))
                .andExpect(jsonPath("$.days[0].day").value(today.minusDays(29).toString()))
                .andExpect(jsonPath("$.days[0].pageViews").value(0))
                .andExpect(jsonPath("$.days[26].day").value(earlier.toString()))
                .andExpect(jsonPath("$.days[26].visitors").value(1))
                .andExpect(jsonPath("$.days[26].pageViews").value(2))
                .andExpect(jsonPath("$.days[29].day").value(today.toString()))
                .andExpect(jsonPath("$.days[29].visitors").value(2))
                .andExpect(jsonPath("$.days[29].pageViews").value(3))
                .andExpect(jsonPath("$.days[29].signups").value(2))
                .andExpect(jsonPath("$.days[29].transcriptImports").value(1))
                .andExpect(jsonPath("$.days[29].targetsSet").value(1))
                .andExpect(jsonPath("$.totals.visitors").value(3))
                .andExpect(jsonPath("$.totals.pageViews").value(5))
                .andExpect(jsonPath("$.totals.signups").value(2))
                .andExpect(jsonPath("$.totals.transcriptImports").value(1))
                .andExpect(jsonPath("$.totals.targetsSet").value(1))
                .andExpect(jsonPath("$.pages.length()").value(3))
                .andExpect(jsonPath("$.pages[0].page").value("overview"))
                .andExpect(jsonPath("$.pages[0].views").value(3))
                .andExpect(jsonPath("$.pages[1].page").value("landing"))
                .andExpect(jsonPath("$.pages[2].page").value("target"));
    }

    @Test
    void emptyWindowIsAllZeros() throws Exception {
        context.getBean(DailyStatRepository.class).deleteAll();
        admin.perform(get("/api/admin/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days.length()").value(30))
                .andExpect(jsonPath("$.totals.pageViews").value(0))
                .andExpect(jsonPath("$.totals.signups").value(0))
                .andExpect(jsonPath("$.pages.length()").value(0));
    }

    @Test
    void regularUserIsForbidden() throws Exception {
        user.perform(get("/api/admin/stats")).andExpect(status().isForbidden());
    }

    @Test
    void anonymousIsUnauthorized() throws Exception {
        mvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());
    }
}
