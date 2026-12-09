package edu.ieu.gpaplanner.mail;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class EmailTemplatesTest {

    private final EmailTemplates templates = new EmailTemplates("https://ieugpa.app/");

    @Test
    void verificationEmailIsTurkishHtmlWithTheCode() {
        EmailMessage m = templates.verification("ali@std.ieu.edu.tr", "042917");
        assertThat(m.to()).isEqualTo("ali@std.ieu.edu.tr");
        assertThat(m.subject()).isEqualTo("Doğrulama kodun: 042917");
        assertThat(m.html()).startsWith("<!DOCTYPE html>").contains("lang=\"tr\"")
                .contains("E-posta adresini doğrula").contains("042917").contains("10 dakika")
                .contains("resmi sitesi değildir");
        assertThat(m.text()).contains("Doğrulama kodun: 042917");
    }

    @Test
    void resetEmailLinksToTheResetScreenWithEncodedParameters() {
        EmailMessage m = templates.passwordReset("ali+x@std.ieu.edu.tr", "123456");
        assertThat(m.text()).contains("https://ieugpa.app/?sifirla=1&email=ali%2Bx%40std.ieu.edu.tr&kod=123456");
        // HTML'de & kaçışlanır
        assertThat(m.html()).contains("href=\"https://ieugpa.app/?sifirla=1&amp;email=ali%2Bx%40std.ieu.edu.tr&amp;kod=123456\"")
                .contains("Yeni şifre belirle");
    }

    @Test
    void valuesAreHtmlEscaped() {
        EmailMessage m = templates.verification("x@y.z", "<b>1</b>");
        assertThat(m.html()).contains("&lt;b&gt;1&lt;/b&gt;").doesNotContain("<b>1</b>");
    }

    @Test
    void accountExistsEmailPointsToLoginAndForgotPassword() {
        EmailMessage m = templates.accountExists("ali@std.ieu.edu.tr");
        assertThat(m.html()).contains("zaten bir hesabın var").contains("Şifremi unuttum").contains("https://ieugpa.app/");
    }
}
