package edu.ieu.gpaplanner.config;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.util.StringUtils;

/**
 * Heroku Postgres bağlantısını Spring'e tanıtır.
 *
 * <p>Heroku veritabanını {@code DATABASE_URL=postgres://kullanıcı:şifre@host:5432/db} biçiminde verir;
 * Spring ise JDBC adresi ({@code jdbc:postgresql://...}), kullanıcı adı ve şifreyi ayrı ister.
 * {@code DATABASE_URL} varsa ve {@code DB_URL} ile açıkça başka bir adres verilmemişse bu sınıf onu çevirir.
 * Heroku Postgres SSL istediği için adrese {@code sslmode=require} eklenir.
 */
public class HerokuDatabaseUrl implements EnvironmentPostProcessor {

    static final String SOURCE_NAME = "herokuDatabaseUrl";

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        if (StringUtils.hasText(environment.getProperty("DB_URL"))) {
            return; // açıkça verilen adres önceliklidir (ör. Docker Compose)
        }
        toDatasourceProperties(environment.getProperty("DATABASE_URL"))
                .ifPresent(props -> environment.getPropertySources().addFirst(new MapPropertySource(SOURCE_NAME, props)));
    }

    /** {@code postgres://...} adresini Spring datasource ayarlarına çevirir; başka bir şeyse boş döner. */
    static Optional<Map<String, Object>> toDatasourceProperties(String databaseUrl) {
        if (!StringUtils.hasText(databaseUrl)) {
            return Optional.empty();
        }
        URI uri = URI.create(databaseUrl.trim());
        String scheme = uri.getScheme();
        if (!"postgres".equals(scheme) && !"postgresql".equals(scheme)) {
            return Optional.empty();
        }
        if (uri.getHost() == null || uri.getRawPath() == null || uri.getRawPath().length() <= 1) {
            throw new IllegalStateException("DATABASE_URL geçersiz: host ve veritabanı adı olmalı");
        }

        int port = uri.getPort() == -1 ? 5432 : uri.getPort();
        String query = uri.getRawQuery();
        if (query == null || !query.contains("sslmode=")) {
            query = (query == null ? "" : query + "&") + "sslmode=require";
        }
        Map<String, Object> props = new LinkedHashMap<>();
        props.put("spring.datasource.url",
                "jdbc:postgresql://%s:%d%s?%s".formatted(uri.getHost(), port, uri.getRawPath(), query));

        String userInfo = uri.getRawUserInfo();
        if (userInfo != null) {
            int colon = userInfo.indexOf(':');
            props.put("spring.datasource.username", decode(colon < 0 ? userInfo : userInfo.substring(0, colon)));
            if (colon >= 0) {
                props.put("spring.datasource.password", decode(userInfo.substring(colon + 1)));
            }
        }
        return Optional.of(props);
    }

    private static String decode(String s) {
        return URLDecoder.decode(s, StandardCharsets.UTF_8);
    }
}
