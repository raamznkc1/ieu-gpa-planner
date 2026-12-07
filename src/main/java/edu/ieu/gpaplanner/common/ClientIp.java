package edu.ieu.gpaplanner.common;

import java.util.Locale;

import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletRequestWrapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * İstemcinin IP adresi (geri bildirim sınırı ve ziyaretçi sayacı için; hiçbir yerde saklanmaz).
 *
 * <p>{@code app.client-ip-source} ({@code CLIENT_IP_SOURCE}) ile seçilir:
 * <ul>
 *   <li>{@code remote}: doğrudan bağlantı adresi. Yerelde ve önünde vekil sunucu olmayan kurulumlarda.</li>
 *   <li>{@code forwarded-last}: {@code X-Forwarded-For} başlığının <em>son</em> değeri. Heroku yönlendiricisi
 *       bağlandığı adresi başlığın sonuna kendisi ekler; istemcinin yazabildiği ilk değerler taklit edilebilir,
 *       son değer edilemez. Başlık yoksa bağlantı adresi kullanılır.</li>
 * </ul>
 *
 * <p>Canlıda {@code server.forward-headers-strategy=framework} açık: Spring'in {@code ForwardedHeaderFilter}'ı
 * isteği sarar, {@code X-Forwarded-*} başlıklarını gizler ve {@code getRemoteAddr()}'ı başlığın ilk (taklit
 * edilebilir) değerine çevirir. Bu yüzden başlık ve bağlantı adresi sarmalayıcıların altındaki ham istekten okunur.
 */
@Component
public class ClientIp {

    /** IP'nin nereden okunacağı. */
    public enum Source {
        REMOTE, FORWARDED_LAST;

        static Source parse(String text) {
            String value = text == null ? "" : text.trim().toLowerCase(Locale.ROOT);
            return switch (value) {
                case "", "remote" -> REMOTE;
                case "forwarded-last" -> FORWARDED_LAST;
                default -> throw new IllegalArgumentException(
                        "CLIENT_IP_SOURCE 'remote' ya da 'forwarded-last' olmalı: " + text);
            };
        }
    }

    static final String FORWARDED_FOR = "X-Forwarded-For";
    private static final int MAX_LENGTH = 64;

    private final Source source;

    public ClientIp(@Value("${app.client-ip-source:remote}") String source) {
        this.source = Source.parse(source);
    }

    public Source source() {
        return source;
    }

    public String of(HttpServletRequest request) {
        ServletRequest raw = unwrap(request);
        if (source == Source.FORWARDED_LAST && raw instanceof HttpServletRequest http) {
            String last = lastValue(http.getHeader(FORWARDED_FOR));
            if (last != null) {
                return last;
            }
        }
        return trim(raw.getRemoteAddr());
    }

    /** "a, b, c" → "c"; boşsa null. */
    static String lastValue(String header) {
        if (header == null) {
            return null;
        }
        String[] parts = header.split(",");
        for (int i = parts.length - 1; i >= 0; i--) {
            String part = parts[i].trim();
            if (!part.isEmpty()) {
                return trim(part);
            }
        }
        return null;
    }

    private static ServletRequest unwrap(ServletRequest request) {
        ServletRequest current = request;
        while (current instanceof ServletRequestWrapper wrapper) {
            current = wrapper.getRequest();
        }
        return current;
    }

    private static String trim(String value) {
        if (value == null) {
            return "";
        }
        return value.length() > MAX_LENGTH ? value.substring(0, MAX_LENGTH) : value;
    }
}
