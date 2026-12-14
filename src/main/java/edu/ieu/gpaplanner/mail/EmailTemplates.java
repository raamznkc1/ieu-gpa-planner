package edu.ieu.gpaplanner.mail;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/**
 * Türkçe e-posta şablonları. E-posta istemcileri harici CSS'i desteklemediği için stiller satır içidir.
 * Kod ve bağlantı gibi değişken değerler HTML'e kaçışlanarak (escape) konur.
 */
@Component
public class EmailTemplates {

    /** Kodların geçerlilik süresi (dakika); metinlerde gösterilir. */
    public static final int CODE_MINUTES = 10;

    private final String baseUrl;

    public EmailTemplates(@Value("${app.base-url}") String baseUrl) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }

    public EmailMessage verification(String to, String code) {
        String html = layout("E-posta adresini doğrula",
                "<p>GNO Planlayıcı'ya hoş geldin! Hesabını açmak için aşağıdaki kodu uygulamadaki doğrulama ekranına gir.</p>"
                        + codeBox(code)
                        + "<p style=\"color:#64748b;font-size:14px\">Kod " + CODE_MINUTES
                        + " dakika geçerlidir ve tek kullanımlıktır.</p>",
                "Bu kaydı sen yapmadıysan bu e-postayı yok sayabilirsin.");
        String text = """
                GNO Planlayıcı'ya hoş geldin!

                Doğrulama kodun: %s
                Kod %d dakika geçerlidir ve tek kullanımlıktır.

                Bu kaydı sen yapmadıysan bu e-postayı yok sayabilirsin.
                """.formatted(code, CODE_MINUTES);
        return new EmailMessage(to, "Doğrulama kodun: " + code, html, text);
    }

    public EmailMessage passwordReset(String to, String code) {
        // "+" gibi karakterler tarayıcıda boşluk sanılmasın diye form kodlamasıyla kodlanır
        String link = baseUrl + "/?sifirla=1&email=" + URLEncoder.encode(to, StandardCharsets.UTF_8)
                + "&kod=" + URLEncoder.encode(code, StandardCharsets.UTF_8);
        String html = layout("Şifreni sıfırla",
                "<p>Şifreni sıfırlamak için bir istek aldık. Aşağıdaki kodu kullanabilir ya da düğmeye basabilirsin.</p>"
                        + codeBox(code)
                        + button(link, "Yeni şifre belirle")
                        + "<p style=\"color:#64748b;font-size:14px\">Kod ve bağlantı " + CODE_MINUTES
                        + " dakika geçerlidir ve tek kullanımlıktır. Şifren değişince açık olan tüm oturumların kapanır.</p>",
                "Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin; şifren değişmez.");
        String text = """
                Şifreni sıfırlamak için bir istek aldık.

                Sıfırlama kodun: %s
                Ya da bu bağlantıyı aç: %s

                Kod ve bağlantı %d dakika geçerlidir ve tek kullanımlıktır.
                Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin; şifren değişmez.
                """.formatted(code, link, CODE_MINUTES);
        return new EmailMessage(to, "Şifre sıfırlama kodun: " + code, html, text);
    }

    public EmailMessage deleteCode(String to, String code) {
        String html = layout("Hesap silme kodu",
                "<p>Hesabını kalıcı olarak silmek için aşağıdaki kodu uygulamadaki onay ekranına gir.</p>"
                        + codeBox(code)
                        + "<p style=\"color:#64748b;font-size:14px\">Kod " + CODE_MINUTES
                        + " dakika geçerlidir ve tek kullanımlıktır.</p>",
                "Bu isteği sen yapmadıysan kodu kimseyle paylaşma ve şifreni değiştir.");
        String text = """
                Hesabını kalıcı olarak silmek için kodun: %s
                Kod %d dakika geçerlidir ve tek kullanımlıktır.

                Bu isteği sen yapmadıysan kodu kimseyle paylaşma ve şifreni değiştir.
                """.formatted(code, CODE_MINUTES);
        return new EmailMessage(to, "Hesap silme kodun: " + code, html, text);
    }

    public EmailMessage accountDeleted(String to) {
        String html = layout("Hesabın silindi",
                "<p>GNO Planlayıcı hesabın ve ona bağlı verilerin silindi.</p>",
                "Bu e-posta silme işleminin onayıdır; bir şey yapmana gerek yok.");
        String text = """
                GNO Planlayıcı hesabın ve ona bağlı verilerin silindi.
                """;
        return new EmailMessage(to, "Hesabın silindi", html, text);
    }

    /** Kayıtlı (doğrulanmış) bir e-postayla tekrar kayıt olunmaya çalışıldığında. */
    public EmailMessage accountExists(String to) {
        String html = layout("Zaten bir hesabın var",
                "<p>Bu e-posta adresiyle yeni bir kayıt denemesi yapıldı, ama bu adresle zaten bir hesabın var.</p>"
                        + "<p>Giriş yapabilirsin; şifreni hatırlamıyorsan giriş ekranındaki "
                        + "<strong>Şifremi unuttum</strong> bağlantısını kullan.</p>"
                        + button(baseUrl + "/", "Giriş yap"),
                "Bu denemeyi sen yapmadıysan bir şey yapmana gerek yok; hesabın değişmedi.");
        String text = """
                Bu e-posta adresiyle yeni bir kayıt denemesi yapıldı, ama bu adresle zaten bir hesabın var.
                Giriş yapabilirsin: %s
                Şifreni hatırlamıyorsan giriş ekranındaki "Şifremi unuttum" bağlantısını kullan.

                Bu denemeyi sen yapmadıysan bir şey yapmana gerek yok; hesabın değişmedi.
                """.formatted(baseUrl + "/");
        return new EmailMessage(to, "GNO Planlayıcı: zaten bir hesabın var", html, text);
    }

    /** Yönetici sayfasının adresi (arayüz eski `/?yonetim=1` bağlantılarını da buraya yönlendirir). */
    public String adminPageUrl() {
        return baseUrl + "/yonetim";
    }

    /** Siteden yeni bir geri bildirim geldiğinde site sahibine giden bildirim. Mesaj HTML'e kaçışlanarak konur. */
    public EmailMessage feedbackNotification(String to, String typeLabel, String message, String contactEmail, long id) {
        String contact = contactEmail == null ? "belirtilmedi" : contactEmail;
        String html = layout("Yeni geri bildirim",
                "<p style=\"margin:0 0 8px\"><strong>Tür:</strong> " + HtmlUtils.htmlEscape(typeLabel) + "</p>"
                        + "<p style=\"margin:0 0 16px\"><strong>İletişim:</strong> " + HtmlUtils.htmlEscape(contact) + "</p>"
                        + "<div style=\"padding:14px 16px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;"
                        + "white-space:pre-wrap;word-break:break-word\">" + HtmlUtils.htmlEscape(message) + "</div>"
                        + button(adminPageUrl(), "Bütün mesajları gör"),
                "Bu e-posta sitedeki \"Öneri / Hata bildir\" formundan gönderildi (#" + id + ").");
        String text = """
                Yeni geri bildirim (#%d)

                Tür: %s
                İletişim: %s

                %s

                Bütün mesajlar: %s
                """.formatted(id, typeLabel, contact, message, adminPageUrl());
        return new EmailMessage(to, "Yeni geri bildirim: " + typeLabel + " (#" + id + ")", html, text);
    }

    private static String codeBox(String code) {
        return "<div style=\"margin:24px 0;padding:18px;border-radius:14px;background:#fdf2f8;border:1px solid #fbcfe8;"
                + "text-align:center;font-size:34px;font-weight:800;letter-spacing:10px;color:#86198f;"
                + "font-family:'SFMono-Regular',Consolas,monospace\">" + HtmlUtils.htmlEscape(code) + "</div>";
    }

    private static String button(String href, String label) {
        return "<p style=\"text-align:center;margin:24px 0\"><a href=\"" + HtmlUtils.htmlEscape(href) + "\" "
                + "style=\"display:inline-block;padding:12px 22px;border-radius:10px;color:#ffffff;text-decoration:none;"
                + "font-weight:700;background:#db2777;background-image:linear-gradient(90deg,#e11d48,#c026d3)\">"
                + HtmlUtils.htmlEscape(label) + "</a></p>";
    }

    private static String layout(String title, String body, String footer) {
        return """
                <!DOCTYPE html>
                <html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
                <title>%1$s</title></head>
                <body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0"><tr><td align="center">
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e2e8f0">
                      <tr><td style="padding:22px 28px;background:#db2777;background-image:linear-gradient(120deg,#f43f5e,#c026d3,#6366f1);color:#ffffff">
                        <div style="font-size:13px;font-weight:700;letter-spacing:1px;opacity:.85">İEÜ GNO PLANLAYICI</div>
                        <div style="font-size:22px;font-weight:800;margin-top:4px">%1$s</div>
                      </td></tr>
                      <tr><td style="padding:24px 28px;font-size:16px;line-height:1.55">%2$s</td></tr>
                      <tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.5">
                        %3$s<br>Bu site İzmir Ekonomi Üniversitesi'nin resmi sitesi değildir.
                      </td></tr>
                    </table>
                  </td></tr></table>
                </body></html>
                """.formatted(HtmlUtils.htmlEscape(title), body, HtmlUtils.htmlEscape(footer));
    }
}
