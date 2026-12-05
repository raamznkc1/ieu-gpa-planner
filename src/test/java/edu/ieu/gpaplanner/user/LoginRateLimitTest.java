package edu.ieu.gpaplanner.user;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;

import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.RecordingEmailSender;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class LoginRateLimitTest {

    private static final String EMAIL = "ali@std.ieu.edu.tr";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private MutableClock clock;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        TestAuth.register(context, mvc, EMAIL);
    }

    private ResultActions login(String email, String password) throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/login",
                "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, password));
    }

    @Test
    void fiveFailuresLockLoginForFifteenMinutes() throws Exception {
        for (int i = 0; i < 5; i++) {
            login(EMAIL, "yanlis-sifre-" + i).andExpect(status().isUnauthorized());
        }
        // Doğru şifre de beklemek zorunda; e-posta büyük/küçük harf farkı sınırı aşmaz
        login("ALI@std.ieu.edu.tr", TestAuth.PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", matchesPattern("89\\d|900")))
                .andExpect(jsonPath("$.detail").value("Çok fazla hatalı deneme. 15 dakika sonra tekrar dene."));

        clock.advance(Duration.ofMinutes(10));
        login(EMAIL, TestAuth.PASSWORD).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.detail", containsString("5 dakika")));

        clock.advance(Duration.ofMinutes(5));
        login(EMAIL, TestAuth.PASSWORD).andExpect(status().isOk());
    }

    @Test
    void successfulLoginResetsTheCounter() throws Exception {
        for (int i = 0; i < 4; i++) {
            login(EMAIL, "yanlis-sifre-" + i).andExpect(status().isUnauthorized());
        }
        login(EMAIL, TestAuth.PASSWORD).andExpect(status().isOk());
        for (int i = 0; i < 4; i++) {
            login(EMAIL, "yanlis-sifre-" + i).andExpect(status().isUnauthorized());
        }
        login(EMAIL, TestAuth.PASSWORD).andExpect(status().isOk());
    }

    @Test
    void resettingThePasswordLiftsTheLimit() throws Exception {
        for (int i = 0; i < 5; i++) {
            login(EMAIL, "yanlis-sifre-" + i).andExpect(status().isUnauthorized());
        }
        login(EMAIL, TestAuth.PASSWORD).andExpect(status().isTooManyRequests());

        TestAuth.postJson(mvc, "/api/auth/forgot-password", "{\"email\": \"%s\"}".formatted(EMAIL));
        String code = context.getBean(RecordingEmailSender.class).lastCode(EMAIL);
        TestAuth.postJson(mvc, "/api/auth/reset-password",
                "{\"email\": \"%s\", \"code\": \"%s\", \"newPassword\": \"yeni-sifre-456\"}".formatted(EMAIL, code))
                .andExpect(status().isOk());
        login(EMAIL, "yeni-sifre-456").andExpect(status().isOk());
    }

    @Test
    void unknownEmailsAreLimitedTheSameWay() throws Exception {
        for (int i = 0; i < 5; i++) {
            login("yok@std.ieu.edu.tr", "yanlis-sifre-" + i).andExpect(status().isUnauthorized());
        }
        login("yok@std.ieu.edu.tr", "yanlis-sifre-9").andExpect(status().isTooManyRequests());
        // Başka bir hesabı etkilemez
        login(EMAIL, TestAuth.PASSWORD).andExpect(status().isOk());
    }
}
