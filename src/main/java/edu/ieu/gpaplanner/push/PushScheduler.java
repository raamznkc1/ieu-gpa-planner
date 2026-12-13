package edu.ieu.gpaplanner.push;

import java.util.concurrent.TimeUnit;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Dakikada bir; {@code app.push.scheduler=false} ile kapatılır (testler). */
@Component
@ConditionalOnProperty(name = "app.push.scheduler", matchIfMissing = true)
public class PushScheduler {

    private final PushDispatcher dispatcher;
    private final PushSender sender;

    public PushScheduler(PushDispatcher dispatcher, PushSender sender) {
        this.dispatcher = dispatcher;
        this.sender = sender;
    }

    @Scheduled(initialDelay = 30, fixedDelay = 60, timeUnit = TimeUnit.SECONDS)
    public void run() {
        if (sender.publicKey() != null) {
            dispatcher.tick();
        }
    }
}
