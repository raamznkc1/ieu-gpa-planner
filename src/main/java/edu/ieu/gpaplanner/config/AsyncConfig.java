package edu.ieu.gpaplanner.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/** E-postalar arka planda gönderilir ({@code @Async}). */
@Configuration
@EnableAsync
public class AsyncConfig {
}
