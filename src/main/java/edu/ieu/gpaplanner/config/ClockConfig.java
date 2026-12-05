package edu.ieu.gpaplanner.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Zamana bağlı kurallar (kod süresi, bekleme) için saat; testlerde ileri alınabilen bir saatle değiştirilir. */
@Configuration
public class ClockConfig {

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
