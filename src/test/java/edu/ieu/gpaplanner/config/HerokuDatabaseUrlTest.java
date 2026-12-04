package edu.ieu.gpaplanner.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.StandardEnvironment;

class HerokuDatabaseUrlTest {

    @Test
    void convertsHerokuUrlToJdbcWithSsl() {
        Map<String, Object> props = HerokuDatabaseUrl
                .toDatasourceProperties("postgres://user1:p%40ss:w0rd@ec2-1-2-3-4.compute.amazonaws.com:5433/dbname")
                .orElseThrow();
        assertThat(props).containsEntry("spring.datasource.url",
                        "jdbc:postgresql://ec2-1-2-3-4.compute.amazonaws.com:5433/dbname?sslmode=require")
                .containsEntry("spring.datasource.username", "user1")
                .containsEntry("spring.datasource.password", "p@ss:w0rd");
    }

    @Test
    void defaultPortAndExistingSslModeAreKept() {
        Map<String, Object> props = HerokuDatabaseUrl
                .toDatasourceProperties("postgresql://u:p@host/db?sslmode=disable").orElseThrow();
        assertThat(props.get("spring.datasource.url")).isEqualTo("jdbc:postgresql://host:5432/db?sslmode=disable");
    }

    @Test
    void ignoresMissingOrNonPostgresUrls() {
        assertThat(HerokuDatabaseUrl.toDatasourceProperties(null)).isEmpty();
        assertThat(HerokuDatabaseUrl.toDatasourceProperties(" ")).isEmpty();
        assertThat(HerokuDatabaseUrl.toDatasourceProperties("mysql://u:p@host/db")).isEmpty();
        assertThatThrownBy(() -> HerokuDatabaseUrl.toDatasourceProperties("postgres://u:p@host"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void overridesProfileSettingsButNotAnExplicitDbUrl() {
        StandardEnvironment env = new StandardEnvironment();
        env.getPropertySources().addLast(new MapPropertySource("test", Map.of(
                "DATABASE_URL", "postgres://u:p@host:5432/db",
                "spring.datasource.url", "${DB_URL}")));
        new HerokuDatabaseUrl().postProcessEnvironment(env, new SpringApplication());
        assertThat(env.getProperty("spring.datasource.url")).isEqualTo("jdbc:postgresql://host:5432/db?sslmode=require");
        assertThat(env.getProperty("spring.datasource.username")).isEqualTo("u");

        StandardEnvironment compose = new StandardEnvironment();
        compose.getPropertySources().addLast(new MapPropertySource("test", Map.of(
                "DATABASE_URL", "postgres://u:p@host:5432/db",
                "DB_URL", "jdbc:postgresql://db:5432/gpa")));
        new HerokuDatabaseUrl().postProcessEnvironment(compose, new SpringApplication());
        assertThat(compose.getPropertySources().contains(HerokuDatabaseUrl.SOURCE_NAME)).isFalse();
    }
}
