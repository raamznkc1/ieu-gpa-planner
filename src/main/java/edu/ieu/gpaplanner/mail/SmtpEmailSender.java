package edu.ieu.gpaplanner.mail;

import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/**
 * SMTP ile gönderim. Ayarlar ortam değişkenlerinden gelir (MAIL_HOST, MAIL_PORT, MAIL_USERNAME, ...).
 *
 * <p>Gönderim arka planda yapılır: cevap süresi e-posta gidip gitmediğine göre değişmez (ör. "şifremi unuttum"da
 * e-postanın kayıtlı olup olmadığı süreden anlaşılamaz). Hata olursa loglanır; e-posta içeriği (kod) loglanmaz.
 */
@Component
public class SmtpEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(SmtpEmailSender.class);

    private final JavaMailSender mailSender;
    private final InternetAddress from;

    public SmtpEmailSender(JavaMailSender mailSender, @Value("${app.mail.from}") String from) {
        this.mailSender = mailSender;
        this.from = parseFrom(from);
    }

    /** "Ad <adres>" biçimi; addaki Türkçe karakterler başlıkta doğru kodlansın diye UTF-8 ile kurulur. */
    static InternetAddress parseFrom(String from) {
        try {
            InternetAddress parsed = new InternetAddress(from, true);
            return parsed.getPersonal() == null
                    ? parsed
                    : new InternetAddress(parsed.getAddress(), parsed.getPersonal(), StandardCharsets.UTF_8.name());
        } catch (AddressException | UnsupportedEncodingException e) {
            throw new IllegalStateException("app.mail.from (MAIL_FROM) geçersiz: " + from, e);
        }
    }

    @Async
    @Override
    public void send(EmailMessage message) {
        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
            helper.setTo(message.to());
            helper.setSubject(message.subject());
            helper.setText(message.text(), message.html());
            mailSender.send(mime);
        } catch (MessagingException | MailException e) {
            log.warn("E-posta gönderilemedi (konu: {}): {}", message.subject(), e.getMessage());
        }
    }
}
