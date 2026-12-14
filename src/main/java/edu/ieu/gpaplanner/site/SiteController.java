package edu.ieu.gpaplanner.site;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

import edu.ieu.gpaplanner.curriculum.CurriculumService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Arayüzün çalışma anında okuduğu herkese açık site bilgileri (ör. altbilgideki bağlantılar).
 * Değerler ortam değişkenlerinden gelir; böylece imajı yeniden derlemeden değiştirilebilir.
 */
@RestController
@RequestMapping("/api/site")
public class SiteController {

    /**
     * @param linkedinUrl altbilgideki LinkedIn bağlantısı; ayarlı değilse {@code null} (simge gizlenir)
     * @param programCount müfredatı yüklü program sayısı
     * @param facultyCount bu programların fakülte ve yüksekokul sayısı
     */
    public record SiteInfo(String linkedinUrl, int programCount, int facultyCount) {
    }

    private final String linkedinUrl;
    private final CurriculumService curricula;

    public SiteController(@Value("${app.linkedin-url:}") String linkedinUrl, CurriculumService curricula) {
        this.linkedinUrl = safeLinkedinUrl(linkedinUrl);
        this.curricula = curricula;
    }

    @GetMapping
    public SiteInfo info() {
        var counts = curricula.counts();
        return new SiteInfo(linkedinUrl, counts.programs(), counts.faculties());
    }

    /** Yalnızca https ile başlayan bir linkedin.com adresi kabul edilir; başka her şey yok sayılır. */
    static String safeLinkedinUrl(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            URI uri = new URI(value.trim());
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
            boolean linkedin = host.equals("linkedin.com") || host.endsWith(".linkedin.com");
            return "https".equalsIgnoreCase(uri.getScheme()) && linkedin && uri.getUserInfo() == null
                    ? uri.toString() : null;
        } catch (URISyntaxException e) {
            return null;
        }
    }
}
