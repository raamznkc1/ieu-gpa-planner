package edu.ieu.gpaplanner.push;

import java.time.Duration;

/** Tek bir cihaza Web Push mesajı gönderir. */
public interface PushSender {

    enum Result {
        SENT,
        /** Abonelik artık yok (404/410); silinmeli. */
        GONE,
        /** Geçici ya da beklenmeyen hata; sonra yeniden denenebilir. */
        FAILED
    }

    /** VAPID anahtarları ayarlı değilse null; bildirimler kapalıdır. */
    String publicKey();

    Result send(PushDevice device, String payload, Duration ttl);
}
