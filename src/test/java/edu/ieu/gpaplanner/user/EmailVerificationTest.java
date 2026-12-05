package edu.ieu.gpaplanner.user;

import static org.assertj.core.api.Assertions.assertThat;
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
class EmailVerificationTest {

    private static final String EMAIL = "ali@std.ieu.edu.tr";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private RecordingEmailSender mail;

    @Autowired
    private MutableClock clock;

    @Autowired
    private OneTimeCodeRepository codes;

    @BeforeEach
    void clean() {
        TestAuth.cleanDatabase(context);
    }

    private ResultActions login(String password) throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/login",
                "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(EMAIL, password));
    }

    private ResultActions verify(String code) throws Exception {
        return verify(code, TestAuth.PASSWORD);
    }

    private ResultActions verify(String code, String password) throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/verify", TestAuth.verifyJson(EMAIL, code, password));
    }

    private ResultActions resend() throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/resend-code", "{\"email\": \"%s\"}".formatted(EMAIL));
    }

    /** Doğru koddan farklı, 6 haneli bir kod. */
    private static String wrong(String code) {
        return code.equals("000000") ? "111111" : "000000";
    }

    @Test
    void accountIsInactiveUntilVerified() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        assertThat(mail.last(EMAIL).orElseThrow().html()).contains("lang=\"tr\"");

        // Doğru şifreyle 403 + neden; yanlış şifreyle yine genel 401
        login(TestAuth.PASSWORD).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.reason").value("EMAIL_NOT_VERIFIED"));
        login("yanlis-sifre-1").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("E-posta veya şifre hatalı"));

        verify(mail.lastCode(EMAIL)).andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
        login(TestAuth.PASSWORD).andExpect(status().isOk());
    }

    @Test
    void codeIsStoredHashedAndUsableOnce() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        String code = mail.lastCode(EMAIL);
        assertThat(codes.findAll()).singleElement()
                .satisfies(c -> assertThat(c.getCodeHash()).doesNotContain(code).startsWith("$2"));

        verify(code).andExpect(status().isOk());
        verify(code).andExpect(status().isBadRequest());
    }

    @Test
    void codeExpiresAfterTenMinutes() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        String code = mail.lastCode(EMAIL);
        clock.advance(Duration.ofMinutes(10).plusSeconds(1));
        verify(code).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Kod hatalı ya da süresi dolmuş. Tekrar dene ya da yeni kod iste."));
    }

    @Test
    void fiveWrongAttemptsKillTheCode() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        String code = mail.lastCode(EMAIL);
        for (int i = 0; i < 4; i++) {
            verify(wrong(code)).andExpect(status().isBadRequest());
        }
        verify(wrong(code)).andExpect(status().isBadRequest()); // 5. yanlış
        verify(code).andExpect(status().isBadRequest());
        assertThat(codes.findAll()).singleElement().satisfies(c -> assertThat(c.getAttempts()).isEqualTo(5));

        // Yeni kod (60 sn sonra) çalışır
        clock.advance(Duration.ofSeconds(61));
        resend().andExpect(status().isAccepted());
        verify(mail.lastCode(EMAIL)).andExpect(status().isOk());
    }

    @Test
    void fourWrongAttemptsStillAllowTheRightCode() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        String code = mail.lastCode(EMAIL);
        for (int i = 0; i < 4; i++) {
            verify(wrong(code)).andExpect(status().isBadRequest());
        }
        verify(code).andExpect(status().isOk());
    }

    @Test
    void resendWaitsSixtySecondsAndReplacesTheOldCode() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        String first = mail.lastCode(EMAIL);

        resend().andExpect(status().isAccepted());
        assertThat(mail.sentTo(EMAIL)).hasSize(1); // 60 sn dolmadı: gönderilmez

        clock.advance(Duration.ofSeconds(61));
        resend().andExpect(status().isAccepted());
        assertThat(mail.sentTo(EMAIL)).hasSize(2);
        String second = mail.lastCode(EMAIL);

        if (!second.equals(first)) {
            verify(first).andExpect(status().isBadRequest()); // eski kod geçersiz
        }
        verify(second).andExpect(status().isOk());
    }

    @Test
    void resendAndVerifyRevealNothingAboutUnknownEmails() throws Exception {
        String known = TestAuth.postJson(mvc, "/api/auth/resend-code", "{\"email\": \"yok@std.ieu.edu.tr\"}")
                .andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        String unknown = resend().andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
        assertThat(known).isEqualTo(unknown);
        assertThat(mail.sentTo("yok@std.ieu.edu.tr")).isEmpty();

        TestAuth.postJson(mvc, "/api/auth/verify", TestAuth.verifyJson("yok@std.ieu.edu.tr", "123456", TestAuth.PASSWORD))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Kod hatalı ya da süresi dolmuş. Tekrar dene ya da yeni kod iste."));
    }

    @Test
    void reRegisteringAnUnverifiedAccountWithAnotherPasswordDoesNotChangeThePassword() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, "ilk-sifre-1");

        // 60 sn dolmadan tekrar kayıt: aynı cevap, yeni kod gitmez
        TestAuth.registerOnly(mvc, EMAIL, "baska-sifre-2");
        assertThat(mail.sentTo(EMAIL)).hasSize(1);

        // 60 sn sonra tekrar kayıt: yalnızca yeni kod gider
        clock.advance(Duration.ofSeconds(61));
        TestAuth.registerOnly(mvc, EMAIL, "baska-sifre-2");
        assertThat(mail.sentTo(EMAIL)).hasSize(2);

        // Şifre değişmedi: ilk şifre doğru sayılır (doğrulanmamış → 403), ikincisi hatalı (401)
        login("ilk-sifre-1").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.reason").value("EMAIL_NOT_VERIFIED"));
        login("baska-sifre-2").andExpect(status().isUnauthorized());
    }

    @Test
    void ownerWhoVerifiesTheCodeSetsThePasswordNotWhoeverRegisteredFirst() throws Exception {
        // A, B'nin e-postasıyla kendi şifresiyle kaydolur
        TestAuth.registerOnly(mvc, EMAIL, "saldirgan-sifre-1");
        // B (e-postanın sahibi) aynı e-postayla kendi şifresiyle kaydolur (60 sn sonra yeni kod gider)
        clock.advance(Duration.ofSeconds(61));
        TestAuth.registerOnly(mvc, EMAIL, "sahibin-sifresi-2");
        // B kodu kendi şifresiyle doğrular
        verify(mail.lastCode(EMAIL), "sahibin-sifresi-2").andExpect(status().isOk());

        login("sahibin-sifresi-2").andExpect(status().isOk());
        login("saldirgan-sifre-1").andExpect(status().isUnauthorized());
    }

    @Test
    void verifyNeedsAValidPassword() throws Exception {
        TestAuth.registerOnly(mvc, EMAIL, TestAuth.PASSWORD);
        verify(mail.lastCode(EMAIL), "sadeceharf").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").value("Şifre en az bir harf ve bir rakam içermeli"));
        // Geçersiz istek kodu harcamaz
        verify(mail.lastCode(EMAIL)).andExpect(status().isOk());
    }

    @Test
    void invalidCodeFormatIsRejected() throws Exception {
        verify("12ab").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.code").value("Kod 6 haneli olmalı"));
    }
}
