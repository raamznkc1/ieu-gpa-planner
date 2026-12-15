package edu.ieu.gpaplanner.support;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.feedback.FeedbackRateLimiter;
import edu.ieu.gpaplanner.feedback.FeedbackRepository;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.stats.DailyStatRepository;
import edu.ieu.gpaplanner.stats.VisitorDeduper;
import edu.ieu.gpaplanner.user.AppUserRepository;
import edu.ieu.gpaplanner.user.LoginAttemptLimiter;
import edu.ieu.gpaplanner.user.OneTimeCodeRepository;
import org.springframework.context.ApplicationContext;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/** Testlerde kullanıcı kaydı ve token'lı istek yardımcıları. */
public final class TestAuth {

    public static final String PASSWORD = "gizli-sifre-123";

    private TestAuth() {
    }

    /** Kullanıcı verisini, geri bildirimleri, gönderilen e-postaları, saati ve sayaçları sıfırlar; müfredat kalır. */
    public static void cleanDatabase(ApplicationContext context) {
        context.getBean(edu.ieu.gpaplanner.gpa.SimulationScenarioRepository.class).deleteAll();
        context.getBean(OneTimeCodeRepository.class).deleteAll();
        context.getBean(StudyPlanRepository.class).deleteAll();
        context.getBean(edu.ieu.gpaplanner.passkey.PasskeyRepository.class).deleteAll();
        context.getBean(AppUserRepository.class).deleteAll();
        context.getBean(RecordingEmailSender.class).clear();
        context.getBean(MutableClock.class).reset();
        context.getBean(LoginAttemptLimiter.class).clear();
        context.getBean(FeedbackRepository.class).deleteAll();
        context.getBean(edu.ieu.gpaplanner.exam.OfficialExamRepository.class).deleteAll();
        context.getBean(FeedbackRateLimiter.class).clear();
        context.getBean(DailyStatRepository.class).deleteAll();
        context.getBean(VisitorDeduper.class).clear();
        context.getBean(edu.ieu.gpaplanner.guest.GuestService.class).clearLimits();
        context.getBean(edu.ieu.gpaplanner.passkey.PasskeyService.class).clearLimits();
        context.getBean(RecordingPushSender.class).clear();
    }

    public static ResultActions postJson(MockMvc mvc, String path, String json) throws Exception {
        return mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    /** Kayıt isteği gönderir (202 beklenir); hesap henüz doğrulanmamıştır. */
    public static void registerOnly(MockMvc mvc, String email, String password) throws Exception {
        postJson(mvc, "/api/auth/register", "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, password))
                .andExpect(status().isAccepted());
    }

    /** E-postaya gelen son kodla ({@link #PASSWORD} şifresiyle) doğrular ve token'ı döndürür. */
    public static String verify(ApplicationContext context, MockMvc mvc, String email) throws Exception {
        String code = context.getBean(RecordingEmailSender.class).lastCode(email);
        String body = postJson(mvc, "/api/auth/verify", verifyJson(email, code, PASSWORD))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    public static String verifyJson(String email, String code, String password) {
        return "{\"email\": \"%s\", \"code\": \"%s\", \"password\": \"%s\"}".formatted(email, code, password);
    }

    /** Kaydeder, e-postadaki kodla doğrular ve token'ı döndürür. */
    public static String register(ApplicationContext context, MockMvc mvc, String email) throws Exception {
        registerOnly(mvc, email, PASSWORD);
        return verify(context, mvc, email);
    }

    /** Her isteğe otomatik olarak "Authorization: Bearer <token>" ekleyen bir MockMvc. */
    public static MockMvc asUser(WebApplicationContext context, String token) {
        return MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .defaultRequest(get("/").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .build();
    }
}
