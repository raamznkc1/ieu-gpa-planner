package edu.ieu.gpaplanner.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.RecordingEmailSender;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class PasswordResetTest {

    private static final String EMAIL = "ali@std.ieu.edu.tr";
    private static final String NEW_PASSWORD = "yeni-sifre-456";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private RecordingEmailSender mail;

    @Autowired
    private MutableClock clock;

    @BeforeEach
    void clean() {
        TestAuth.cleanDatabase(context);
    }

    private ResultActions forgot(String email) throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/forgot-password", "{\"email\": \"%s\"}".formatted(email));
    }

    private ResultActions reset(String code, String password) throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/reset-password",
                "{\"email\": \"%s\", \"code\": \"%s\", \"newPassword\": \"%s\"}".formatted(EMAIL, code, password));
    }

    private ResultActions login(String password) throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/login",
                "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(EMAIL, password));
    }

    @Test
    void sameAnswerWhetherOrNotTheEmailIsRegistered() throws Exception {
        TestAuth.register(context, mvc, EMAIL);
        String known = forgot(EMAIL).andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
        String unknown = forgot("yok@std.ieu.edu.tr").andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString();
        assertThat(known).isEqualTo(unknown).contains("Bu e-posta kayıtlıysa");
        assertThat(mail.sentTo("yok@std.ieu.edu.tr")).isEmpty();
        assertThat(mail.last(EMAIL).orElseThrow().subject()).startsWith("Şifre sıfırlama kodun");
        assertThat(mail.last(EMAIL).orElseThrow().text()).contains("?sifirla=1&email=");
    }

    @Test
    void resetChangesThePasswordAndEndsOldSessions() throws Exception {
        String oldToken = TestAuth.register(context, mvc, EMAIL);
        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + oldToken))
                .andExpect(status().isOk());

        forgot(EMAIL);
        String body = reset(mail.lastCode(EMAIL), NEW_PASSWORD)
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String newToken = JsonPath.read(body, "$.token");

        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + oldToken))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + newToken))
                .andExpect(status().isOk());
        login(TestAuth.PASSWORD).andExpect(status().isUnauthorized());
        login(NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void wrongExpiredOrReusedCodesAreRejected() throws Exception {
        TestAuth.register(context, mvc, EMAIL);
        forgot(EMAIL);
        String code = mail.lastCode(EMAIL);
        reset(code.equals("000000") ? "111111" : "000000", NEW_PASSWORD).andExpect(status().isBadRequest());

        clock.advance(Duration.ofMinutes(11));
        reset(code, NEW_PASSWORD).andExpect(status().isBadRequest());
        login(TestAuth.PASSWORD).andExpect(status().isOk());

        forgot(EMAIL);
        String fresh = mail.lastCode(EMAIL);
        reset(fresh, NEW_PASSWORD).andExpect(status().isOk());
        reset(fresh, "baska-sifre-789").andExpect(status().isBadRequest());
    }

    @Test
    void newPasswordMustFollowTheRules() throws Exception {
        TestAuth.register(context, mvc, EMAIL);
        forgot(EMAIL);
        reset(mail.lastCode(EMAIL), "sadeceharf").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newPassword").value("Şifre en az bir harf ve bir rakam içermeli"));
    }

    @Test
    void forgotPasswordAlsoWaitsSixtySeconds() throws Exception {
        TestAuth.register(context, mvc, EMAIL);
        forgot(EMAIL);
        forgot(EMAIL);
        assertThat(mail.sentTo(EMAIL)).filteredOn(m -> m.subject().startsWith("Şifre")).hasSize(1);
        clock.advance(Duration.ofSeconds(61));
        forgot(EMAIL);
        assertThat(mail.sentTo(EMAIL)).filteredOn(m -> m.subject().startsWith("Şifre")).hasSize(2);
    }

    @Test
    void resetAlsoVerifiesAnUnverifiedAccount() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        forgot(EMAIL);
        reset(mail.lastCode(EMAIL), NEW_PASSWORD).andExpect(status().isOk());
        login(NEW_PASSWORD).andExpect(status().isOk());
    }
}
