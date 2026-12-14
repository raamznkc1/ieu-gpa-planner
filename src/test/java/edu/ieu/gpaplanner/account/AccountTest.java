package edu.ieu.gpaplanner.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.RecordingEmailSender;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.support.TestPlan;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.AppUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class AccountTest {

    private static final String EMAIL = "sil@std.ieu.edu.tr";
    private static final String OTHER = "kalan@std.ieu.edu.tr";
    /** Kullanıcıya bağlı bütün tablolar. */
    private static final List<String> TABLES = List.of("users", "study_plans", "plan_courses", "absences",
            "attendance_settings", "attendance_schedule", "exams", "grade_calc_setups", "simulation_scenarios",
            "passkey", "push_subscriptions", "push_preferences", "push_log", "one_time_codes");

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private RecordingEmailSender emails;

    @BeforeEach
    void setUp() {
        jdbc.update("delete from push_log");
        jdbc.update("delete from push_subscriptions");
        jdbc.update("delete from push_preferences");
        TestAuth.cleanDatabase(context);
    }

    /** Her bağlı tabloda en az bir satırı olan kullanıcı. */
    private MockMvc createFullUser(String email) throws Exception {
        MockMvc user = TestAuth.asUser(context, TestAuth.register(context, anonymous, email));
        TestPlan.choose(user, "ce", "2020");
        long course = TestPlan.courseId(user, 1, "MATH 153");
        ok(user, put("/api/plan/courses/{id}", course), "{\"status\": \"IN_PROGRESS\"}");
        ok(user, put("/api/attendance/courses/{id}/settings", course), """
                {"theoryHours": 3, "practiceHours": 0,
                 "schedule": [{"day": "MONDAY", "start": "09:00", "hours": 3, "kind": "THEORY"}]}""");
        ok(user, post("/api/attendance/courses/{id}/absences", course),
                "{\"date\": \"2026-09-01\", \"hours\": 1, \"kind\": \"THEORY\"}");
        ok(user, post("/api/exams"),
                "{\"courseId\": %d, \"type\": \"MIDTERM\", \"date\": \"2026-11-03\"}".formatted(course));
        ok(user, put("/api/grade-calc/courses/{id}", course), "{\"data\": \"kurulum\"}");
        ok(user, put("/api/gpa/scenarios"), "{\"name\": \"Senaryom\", \"data\": \"{}\"}");
        String key = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(new byte[65]);
        String secret = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(new byte[16]);
        ok(user, post("/api/push/subscriptions"), """
                {"endpoint": "https://fcm.googleapis.com/fcm/send/%s", "p256dh": "%s", "auth": "%s",
                 "deviceName": "Telefon", "lang": "tr"}""".formatted(email, key, secret));
        ok(user, put("/api/push/preferences"), """
                {"classReminder": true, "attendanceWarning": true, "examReminder": true, "gradeReminder": true,
                 "leadMinutes": 15, "quietStart": "23:00", "quietEnd": "07:30"}""");
        ok(user, post("/api/exams/subscription"), "");
        ok(user, post("/api/account/delete/code"), "");
        AppUser row = users.findByEmail(email).orElseThrow();
        jdbc.update("insert into push_log (user_id, type, source_key, sent_date, sent_at) "
                + "values (?, 'EXAM', ?, current_date, current_timestamp)", row.getId(), email);
        jdbc.update("insert into passkey (user_id, credential_id, public_key, sign_count, name, created_at) "
                + "values (?, ?, X'0102', 0, 'Anahtarım', current_timestamp)", row.getId(), "gizli-kimlik-" + email);
        TestAuth.postJson(anonymous, "/api/feedback",
                "{\"type\": \"BUG\", \"message\": \"Hata\", \"contactEmail\": \"%s\", \"website\": \"\"}"
                        .formatted(email)).andExpect(status().is2xxSuccessful());
        return user;
    }

    private static void ok(MockMvc mvc,
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String body)
            throws Exception {
        mvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is2xxSuccessful());
    }

    private Map<String, Integer> counts() {
        Map<String, Integer> counts = new TreeMap<>();
        TABLES.forEach(t -> counts.put(t, jdbc.queryForObject("select count(*) from " + t, Integer.class)));
        return counts;
    }

    private static ResultActions deleteAccount(MockMvc mvc, String body) throws Exception {
        return mvc.perform(delete("/api/account").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static final String WITH_PASSWORD = "{\"password\": \"" + TestAuth.PASSWORD + "\"}";

    @Test
    void exportContainsOwnDataButNoSecrets() throws Exception {
        MockMvc user = createFullUser(EMAIL);
        AppUser row = users.findByEmail(EMAIL).orElseThrow();

        String body = user.perform(get("/api/account/export"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.matchesPattern(".*ieugpa-verilerim-\\d{4}-\\d{2}-\\d{2}\\.json.*")))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        assertThat((String) JsonPath.read(body, "$.hesap.eposta")).isEqualTo(EMAIL);
        for (String list : List.of("plan.dersler", "simulasyonSenaryolari", "sinavlar", "devamsizlikAyarlari",
                "devamsizlikKayitlari", "notHesaplayiciKurulumlari", "passkeyler", "bildirimCihazlari",
                "geriBildirimler")) {
            assertThat((List<?>) JsonPath.read(body, "$." + list)).as(list).isNotEmpty();
        }
        assertThat(body).contains("Anahtarım", "Telefon", "Senaryom")
                .doesNotContain(row.getPasswordHash(), row.getCalendarToken(), "gizli-kimlik", "fcm.googleapis.com",
                        "passwordHash", "token", "p256dh", "publicKey", "credentialId", "endpoint");

        String csv = user.perform(get("/api/account/export.csv")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(csv).startsWith("\uFEFFDönem;Ders kodu").contains("\"MATH 153\"", ";\"Alıyorum\";", ";\"Elle\";")
                .doesNotContain("IN_PROGRESS", "NOT_TAKEN", "MANUAL");
        assertThat(body).contains("Alıyorum", "Vize", "Pazartesi", "Teorik", "\"gun\"", "\"baslangic\"")
                .doesNotContain("IN_PROGRESS", "MIDTERM", "MONDAY", "THEORY", "\"day\"");

        String english = user.perform(get("/api/account/export.csv?lang=en"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(english).startsWith("\uFEFFSemester;Course code").contains(";\"Taking\";", ";\"Manual\";");
        assertThat(user.perform(get("/api/account/export?lang=en"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8))
                .contains("Midterm", "Monday", "Theory");
    }

    @Test
    void exportIsRateLimitedAndClosedToGuests() throws Exception {
        MockMvc user = TestAuth.asUser(context, TestAuth.register(context, anonymous, EMAIL));
        for (int i = 0; i < AccountExportService.MAX_PER_HOUR; i++) {
            user.perform(get("/api/account/export")).andExpect(status().isOk());
        }
        user.perform(get("/api/account/export.csv")).andExpect(status().isTooManyRequests());

        String guest = anonymous.perform(post("/api/auth/guest")).andReturn().getResponse().getContentAsString();
        MockMvc asGuest = TestAuth.asUser(context, JsonPath.read(guest, "$.token"));
        asGuest.perform(get("/api/account/export")).andExpect(status().isForbidden());
        deleteAccount(asGuest, WITH_PASSWORD).andExpect(status().isForbidden());
    }

    @Test
    void wrongPasswordOrCodeDeletesNothing() throws Exception {
        MockMvc user = createFullUser(EMAIL);
        Map<String, Integer> before = counts();

        deleteAccount(user, "{\"password\": \"yanlis-sifre-1\"}").andExpect(status().isBadRequest());
        deleteAccount(user, "{\"code\": \"abc\"}").andExpect(status().isBadRequest());
        deleteAccount(user, "{}").andExpect(status().isBadRequest());

        assertThat(counts()).isEqualTo(before);
        // 5 hatalı denemeden sonra doğru şifre de beklemek zorunda
        deleteAccount(user, "{\"code\": \"x\"}").andExpect(status().isBadRequest());
        deleteAccount(user, "{\"code\": \"x\"}").andExpect(status().isBadRequest());
        deleteAccount(user, WITH_PASSWORD).andExpect(status().isTooManyRequests());
        assertThat(counts()).isEqualTo(before);
    }

    @Test
    void deletesEverythingOfTheUserAndNothingElse() throws Exception {
        createFullUser(OTHER);
        Map<String, Integer> otherOnly = counts();
        assertThat(otherOnly).allSatisfy((table, n) -> assertThat(n).as(table).isPositive());
        MockMvc user = createFullUser(EMAIL);
        emails.clear();

        deleteAccount(user, WITH_PASSWORD).andExpect(status().isNoContent());

        assertThat(counts()).isEqualTo(otherOnly);
        assertThat(jdbc.queryForObject("select count(*) from feedback", Integer.class)).isEqualTo(2);
        assertThat(jdbc.queryForList("select contact_email from feedback", String.class))
                .containsExactlyInAnyOrder(OTHER, null);
        assertThat(emails.sentTo(EMAIL)).singleElement()
                .satisfies(m -> assertThat(m.subject()).isEqualTo("Hesabın silindi"));
        // Silinen hesabın token'ı artık geçmez
        user.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        user.perform(get("/api/plan")).andExpect(status().isUnauthorized());
        assertThat(jdbc.queryForList("select metric from daily_stat", String.class)).contains("ACCOUNT_DELETE");
    }

    @Test
    void deletesWithEmailedCode() throws Exception {
        MockMvc user = TestAuth.asUser(context, TestAuth.register(context, anonymous, EMAIL));
        ok(user, post("/api/account/delete/code"), "");
        String code = emails.lastCode(EMAIL);

        deleteAccount(user, "{\"code\": \"%s\"}".formatted(code)).andExpect(status().isNoContent());

        assertThat(users.findByEmail(EMAIL)).isEmpty();
    }
}
