package edu.ieu.gpaplanner.push;

import java.io.IOException;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.interfaces.ECPrivateKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPrivateKeySpec;
import java.time.Duration;
import java.util.Base64;
import java.util.concurrent.TimeUnit;

import com.zerodeplibs.webpush.PushSubscription;
import com.zerodeplibs.webpush.VAPIDKeyPair;
import com.zerodeplibs.webpush.VAPIDKeyPairs;
import com.zerodeplibs.webpush.httpclient.StandardHttpClientRequestPreparer;
import com.zerodeplibs.webpush.key.PrivateKeySources;
import com.zerodeplibs.webpush.key.PublicKeySources;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Şifreli mesajı (RFC 8291) VAPID imzasıyla (RFC 8292) tarayıcının bildirim servisine yollar. */
@Component
public class WebPushSender implements PushSender {

    private static final Logger log = LoggerFactory.getLogger(WebPushSender.class);

    private final String publicKey;
    private final String subject;
    private final VAPIDKeyPair keys;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    public WebPushSender(@Value("${app.push.public-key:}") String publicKey,
            @Value("${app.push.private-key:}") String privateKey,
            @Value("${app.push.subject:}") String subject) throws GeneralSecurityException {
        boolean configured = !publicKey.isBlank() && !privateKey.isBlank() && !subject.isBlank();
        this.publicKey = configured ? publicKey.strip() : null;
        this.subject = subject.strip();
        this.keys = configured ? keyPair(publicKey.strip(), privateKey.strip()) : null;
    }

    /** Anahtarlar yaygın Web Push biçiminde: base64url, açık anahtar 65, özel anahtar 32 bayt. */
    private static VAPIDKeyPair keyPair(String publicKey, String privateKey) throws GeneralSecurityException {
        AlgorithmParameters parameters = AlgorithmParameters.getInstance("EC");
        parameters.init(new ECGenParameterSpec("secp256r1"));
        ECPrivateKey secret = (ECPrivateKey) KeyFactory.getInstance("EC").generatePrivate(new ECPrivateKeySpec(
                new BigInteger(1, Base64.getUrlDecoder().decode(privateKey)),
                parameters.getParameterSpec(ECParameterSpec.class)));
        return VAPIDKeyPairs.of(PrivateKeySources.ofECPrivateKey(secret),
                PublicKeySources.ofUncompressedBytes(Base64.getUrlDecoder().decode(publicKey)));
    }

    @Override
    public String publicKey() {
        return publicKey;
    }

    @Override
    public Result send(PushDevice device, String payload, Duration ttl) {
        if (keys == null) {
            return Result.FAILED;
        }
        try {
            int status = http.send(request(device, payload, ttl), HttpResponse.BodyHandlers.discarding())
                    .statusCode();
            if (status >= 200 && status < 300) {
                return Result.SENT;
            }
            if (status == 404 || status == 410) {
                return Result.GONE;
            }
            log.warn("Bildirim gönderilemedi: {} {}", URI.create(device.getEndpoint()).getHost(), status);
            return Result.FAILED;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Result.FAILED;
        } catch (IOException | RuntimeException e) {
            log.warn("Bildirim gönderilemedi: {}", e.getClass().getSimpleName());
            return Result.FAILED;
        }
    }

    HttpRequest request(PushDevice device, String payload, Duration ttl) {
        PushSubscription subscription = new PushSubscription();
        subscription.setEndpoint(device.getEndpoint());
        PushSubscription.Keys subscriptionKeys = new PushSubscription.Keys();
        subscriptionKeys.setP256dh(device.getP256dh());
        subscriptionKeys.setAuth(device.getAuth());
        subscription.setKeys(subscriptionKeys);
        return StandardHttpClientRequestPreparer.getBuilder()
                .pushSubscription(subscription)
                .vapidJWTExpiresAfter(12, TimeUnit.HOURS)
                .vapidJWTSubject(subject)
                .pushMessage(payload)
                .ttl(Math.max(60, ttl.toSeconds()), TimeUnit.SECONDS)
                .urgencyHigh()
                .build(keys)
                .toRequest();
    }
}
