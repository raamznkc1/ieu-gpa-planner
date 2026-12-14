package edu.ieu.gpaplanner.config;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.stream.Collectors;

import javax.sql.DataSource;

import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.user.CodePurpose;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Hibernate, PostgreSQL'de enum sütunlarına izin verilen değerlerle bir CHECK kısıtı koyar; ama
 * {@code ddl-auto=update} enum'a yeni değer eklenince bu kısıtı güncellemez. Açılışta kısıt enum'un güncel
 * değerleriyle yeniden kurulur. Yalnızca PostgreSQL'de çalışır.
 */
@Component
public class EnumCheckConstraints {

    private static final Logger log = LoggerFactory.getLogger(EnumCheckConstraints.class);

    private final DataSource dataSource;

    public EnumCheckConstraints(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void refresh() {
        try (Connection c = dataSource.getConnection()) {
            if (!"PostgreSQL".equals(c.getMetaData().getDatabaseProductName())) {
                return;
            }
        } catch (SQLException e) {
            log.warn("Veritabanı türü okunamadı: {}", e.getMessage());
            return;
        }
        recreate("daily_stat", "metric", StatMetric.class);
        recreate("one_time_codes", "purpose", CodePurpose.class);
    }

    private void recreate(String table, String column, Class<? extends Enum<?>> type) {
        String values = Arrays.stream(type.getEnumConstants()).map(v -> "'" + v.name() + "'")
                .collect(Collectors.joining(", "));
        String name = table + "_" + column + "_check";
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("ALTER TABLE " + table + " DROP CONSTRAINT IF EXISTS " + name);
        jdbc.execute("ALTER TABLE " + table + " ADD CONSTRAINT " + name + " CHECK (" + column + " IN (" + values + "))");
    }
}
