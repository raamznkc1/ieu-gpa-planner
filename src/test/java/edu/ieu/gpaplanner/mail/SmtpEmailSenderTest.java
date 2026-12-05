package edu.ieu.gpaplanner.mail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.ArrayList;
import java.util.List;

import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSenderImpl;

class SmtpEmailSenderTest {

    /** Gerçekten bağlanmadan gönderilen MimeMessage'ı yakalar. */
    static class CapturingMailSender extends JavaMailSenderImpl {
        final List<MimeMessage> sent = new ArrayList<>();
        boolean fail;

        @Override
        public void send(MimeMessage mimeMessage) {
            if (fail) {
                throw new MailSendException("bağlantı yok");
            }
            sent.add(mimeMessage);
        }
    }

    @Test
    void buildsUtf8MultipartMessage() throws Exception {
        CapturingMailSender mail = new CapturingMailSender();
        new SmtpEmailSender(mail, "GNO Planlayıcı <no-reply@ieugpa.local>")
                .send(new EmailMessage("ali@std.ieu.edu.tr", "Doğrulama kodun: 123456", "<p>Kod</p>", "Kod"));

        MimeMessage m = mail.sent.getFirst();
        m.saveChanges();
        assertThat(m.getSubject()).isEqualTo("Doğrulama kodun: 123456");
        assertThat(m.getAllRecipients()).extracting(Object::toString).containsExactly("ali@std.ieu.edu.tr");
        InternetAddress from = (InternetAddress) m.getFrom()[0];
        assertThat(from.getAddress()).isEqualTo("no-reply@ieugpa.local");
        assertThat(from.getPersonal()).isEqualTo("GNO Planlayıcı");
        // Başlıkta Türkçe ad kodlanmış olmalı (ham UTF-8 değil)
        assertThat(m.getHeader("From")[0]).startsWith("=?UTF-8?");
        assertThat(m.getContentType()).startsWith("multipart/mixed");
    }

    @Test
    void sendFailureIsSwallowed() {
        CapturingMailSender mail = new CapturingMailSender();
        mail.fail = true;
        new SmtpEmailSender(mail, "no-reply@ieugpa.local")
                .send(new EmailMessage("ali@std.ieu.edu.tr", "Konu", "<p>x</p>", "x"));
        assertThat(mail.sent).isEmpty();
    }

    @Test
    void invalidFromAddressFailsFast() {
        assertThatThrownBy(() -> SmtpEmailSender.parseFrom("geçersiz adres <"))
                .isInstanceOf(IllegalStateException.class);
    }
}
