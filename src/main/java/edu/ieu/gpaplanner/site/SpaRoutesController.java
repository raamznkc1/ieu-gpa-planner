package edu.ieu.gpaplanner.site;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Arayüzün sayfa adresleri (ör. /donemler). Tarayıcı bu adreslerden biri açıkken sayfa yenilenirse
 * sunucu 404 vermesin diye hepsi arayüzün giriş dosyasına (app.html, noindex) yönlendirilir; hangi sayfanın
 * gösterileceğine arayüz karar verir.
 */
@Controller
public class SpaRoutesController {

    /** Arayüzdeki sayfalar (giriş, kayıt ve uygulama sayfaları); {@code frontend/src/routes.ts} ile aynı tutulmalı. */
    @GetMapping({"/giris", "/kayit", "/donemler", "/hedef", "/simulasyon", "/mezuniyet", "/devamsizlik", "/not-hesaplayici", "/sinav-takvimi",
            "/transkript", "/ayarlar",
            "/profil", "/yonetim"})
    public String page() {
        return "forward:/app.html";
    }

    /** Derlemede hazırlanan herkese açık sayfalar (frontend/src/site/seo.ts ile aynı tutulmalı). */
    @GetMapping({"/gno-hesaplama", "/final-hesaplama", "/devamsizlik-hesaplama", "/sss", "/en", "/en/gpa-calculator",
            "/en/final-grade-calculator", "/en/attendance-calculator", "/en/faq"})
    public String publicPage(HttpServletRequest request) {
        return "forward:" + request.getRequestURI().substring(request.getContextPath().length()) + ".html";
    }
}
