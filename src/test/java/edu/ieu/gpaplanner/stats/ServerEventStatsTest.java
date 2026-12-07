package edu.ieu.gpaplanner.stats;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDate;

import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.RecordingEmailSender;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

/** Kayıt, transkript yükleme ve hedef belirleme sayıları. */
@SpringBootTest
@AutoConfigureMockMvc
class ServerEventStatsTest {

    private static final Path SAMPLE = Path.of("frontend/src/transcript/__fixtures__/ornek-transkript-import.json");

    @Autowired
    private MockMvc anonymous;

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

    private long count(LocalDate day, StatMetric metric) {
        return repository.findByDayAndMetricAndPage(day, metric, "").map(DailyStat::getCount).orElse(0L);
    }

    private long count(StatMetric metric) {
        return count(stats.today(), metric);
    }

    @Test
    void verifiedSignupIsCountedOnce() throws Exception {
        TestAuth.registerOnly(anonymous, "ilk@std.ieu.edu.tr", TestAuth.PASSWORD);
        assertThat(count(StatMetric.SIGNUP)).isZero();

        TestAuth.verify(context, anonymous, "ilk@std.ieu.edu.tr");
        assertThat(count(StatMetric.SIGNUP)).isEqualTo(1);

        // Aynı e-postayla yeniden kayıt isteği ve eski kodla tekrar doğrulama sayılmaz
        String code = context.getBean(RecordingEmailSender.class).lastCode("ilk@std.ieu.edu.tr");
        TestAuth.postJson(anonymous, "/api/auth/register",
                "{\"email\": \"ilk@std.ieu.edu.tr\", \"password\": \"%s\"}".formatted(TestAuth.PASSWORD));
        TestAuth.postJson(anonymous, "/api/auth/verify",
                TestAuth.verifyJson("ilk@std.ieu.edu.tr", code, TestAuth.PASSWORD)).andExpect(status().isBadRequest());
        assertThat(count(StatMetric.SIGNUP)).isEqualTo(1);

        TestAuth.register(context, anonymous, "ikinci@std.ieu.edu.tr");
        assertThat(count(StatMetric.SIGNUP)).isEqualTo(2);
    }

    @Test
    void wrongCodeIsNotCounted() throws Exception {
        TestAuth.registerOnly(anonymous, "yanlis@std.ieu.edu.tr", TestAuth.PASSWORD);
        TestAuth.postJson(anonymous, "/api/auth/verify",
                TestAuth.verifyJson("yanlis@std.ieu.edu.tr", "000000", TestAuth.PASSWORD));
        assertThat(count(StatMetric.SIGNUP)).isZero();
    }

    private MockMvc userWithPlan(String email) throws Exception {
        MockMvc mvc = TestAuth.asUser(context, TestAuth.register(context, anonymous, email));
        mvc.perform(put("/api/plan").contentType(MediaType.APPLICATION_JSON)
                .content("{\"department\": \"ce\", \"curriculum\": \"2020\"}")).andExpect(status().isOk());
        return mvc;
    }

    @Test
    void transcriptImportIsCountedOncePerUserPerDayAndPreviewIsNot() throws Exception {
        String sample = Files.readString(SAMPLE, StandardCharsets.UTF_8);
        MockMvc first = userWithPlan("bir@std.ieu.edu.tr");
        MockMvc second = userWithPlan("iki@std.ieu.edu.tr");

        first.perform(post("/api/plan/import/preview").contentType(MediaType.APPLICATION_JSON).content(sample))
                .andExpect(status().isOk());
        assertThat(count(StatMetric.TRANSCRIPT_IMPORT)).isZero();

        first.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content(sample))
                .andExpect(status().isOk());
        first.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content(sample))
                .andExpect(status().isOk());
        assertThat(count(StatMetric.TRANSCRIPT_IMPORT)).isEqualTo(1);

        second.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content(sample))
                .andExpect(status().isOk());
        assertThat(count(StatMetric.TRANSCRIPT_IMPORT)).isEqualTo(2);

        LocalDate today = stats.today();
        clock.advance(Duration.ofDays(1));
        first.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content(sample))
                .andExpect(status().isOk());
        assertThat(count(today, StatMetric.TRANSCRIPT_IMPORT)).isEqualTo(2);
        assertThat(count(today.plusDays(1), StatMetric.TRANSCRIPT_IMPORT)).isEqualTo(1);
    }

    @Test
    void failedImportIsNotCounted() throws Exception {
        MockMvc mvc = TestAuth.asUser(context, TestAuth.register(context, anonymous, "plansiz@std.ieu.edu.tr"));
        mvc.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON)
                .content(Files.readString(SAMPLE, StandardCharsets.UTF_8))).andExpect(status().isNotFound());
        assertThat(count(StatMetric.TRANSCRIPT_IMPORT)).isZero();
    }

    @Test
    void targetIsCountedOncePerUserPerDay() throws Exception {
        MockMvc first = TestAuth.asUser(context, TestAuth.register(context, anonymous, "hedef1@std.ieu.edu.tr"));
        MockMvc second = TestAuth.asUser(context, TestAuth.register(context, anonymous, "hedef2@std.ieu.edu.tr"));

        first.perform(post("/api/stats/target")).andExpect(status().isNoContent());
        first.perform(post("/api/stats/target")).andExpect(status().isNoContent());
        second.perform(post("/api/stats/target")).andExpect(status().isNoContent());
        assertThat(count(StatMetric.TARGET_SET)).isEqualTo(2);
    }

    @Test
    void targetNeedsLogin() throws Exception {
        anonymous.perform(post("/api/stats/target")).andExpect(status().isUnauthorized());
        assertThat(repository.count()).isZero();
    }
}
