package edu.ieu.gpaplanner.stats;

import java.util.List;
import java.util.Locale;

/**
 * Tarayıcı kimliğine (User-Agent) bakarak botları ve betikleri ayıklar. Makul bir eleme: kimliğini gizleyen
 * botları yakalamaz, ama sayaç JavaScript ile gönderildiği için JS çalıştırmayan botlar zaten hiç gelmez.
 */
public final class BotFilter {

    private static final List<String> MARKERS = List.of(
            "bot", "crawl", "spider", "slurp", "headless", "curl", "wget", "python", "java/", "okhttp",
            "go-http", "httpclient", "axios", "node-fetch", "undici", "scrapy", "phantomjs", "lighthouse",
            "pagespeed", "preview", "facebookexternalhit", "embedly", "monitor", "uptime", "postman", "insomnia");

    private BotFilter() {
    }

    public static boolean isBot(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) {
            return true;
        }
        String ua = userAgent.toLowerCase(Locale.ROOT);
        // Bütün gerçek tarayıcılar kimliğine "Mozilla/" yazar
        if (!ua.contains("mozilla/")) {
            return true;
        }
        for (String marker : MARKERS) {
            if (ua.contains(marker)) {
                return true;
            }
        }
        return false;
    }
}
