package edu.ieu.gpaplanner.site;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Arayüzün sayfa adresleri (ör. /donemler). Tarayıcı bu adreslerden biri açıkken sayfa yenilenirse
 * sunucu 404 vermesin diye hepsi arayüzün giriş dosyasına (index.html) yönlendirilir; hangi sayfanın
 * gösterileceğine arayüz karar verir.
 */
@Controller
public class SpaRoutesController {

    /** Arayüzdeki sayfalar (giriş, kayıt ve uygulama sayfaları); {@code frontend/src/routes.ts} ile aynı tutulmalı. */
    @GetMapping({"/giris", "/kayit", "/donemler", "/hedef", "/simulasyon", "/mezuniyet", "/devamsizlik", "/not-hesaplayici", "/sinav-takvimi",
            "/transkript", "/ayarlar",
            "/profil", "/yonetim"})
    public String page() {
        return "forward:/index.html";
    }
}
