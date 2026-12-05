package edu.ieu.gpaplanner.mail;

/**
 * E-posta gönderir. Gerçek uygulama SMTP kullanır ({@link SmtpEmailSender}); geliştirmede SMTP sunucusu
 * Mailpit'tir, böylece hiçbir e-posta dışarı çıkmaz. Testlerde gönderilenleri kaydeden bir sahte kullanılır.
 */
public interface EmailSender {

    void send(EmailMessage message);
}
