package edu.ieu.gpaplanner.common;

import java.time.Duration;

/** Çok fazla deneme (HTTP 429); cevaba Retry-After başlığı eklenir. */
public class TooManyRequestsException extends RuntimeException {

    private final Duration retryAfter;

    public TooManyRequestsException(String message, Duration retryAfter) {
        super(message);
        this.retryAfter = retryAfter;
    }

    public Duration getRetryAfter() {
        return retryAfter;
    }
}
