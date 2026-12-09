package edu.ieu.gpaplanner.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/** E-postalar arka planda gönderilir ({@code @Async}). */
@Configuration
@EnableAsync
@EnableScheduling
public class AsyncConfig {
}
