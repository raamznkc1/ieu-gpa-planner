package edu.ieu.gpaplanner.push;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigInteger;
import java.net.http.HttpRequest;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;

import org.junit.jupiter.api.Test;

/** Gerçek kütüphaneyle: istek şifreli ve VAPID imzalı kurulur (ağa çıkmaz). */
class WebPushSenderTest {

    private static final Base64.Encoder BASE64 = Base64.getUrlEncoder().withoutPadding();

    private static KeyPair keyPair() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
        generator.initialize(new ECGenParameterSpec("secp256r1"));
        return generator.generateKeyPair();
    }

    private static byte[] fixed(BigInteger value) {
        byte[] bytes = value.toByteArray();
        byte[] out = new byte[32];
        int length = Math.min(bytes.length, 32);
        System.arraycopy(bytes, bytes.length - length, out, 32 - length, length);
        return out;
    }

    private static byte[] uncompressed(ECPublicKey key) {
        byte[] out = Arrays.copyOf(new byte[] {4}, 65);
        System.arraycopy(fixed(key.getW().getAffineX()), 0, out, 1, 32);
        System.arraycopy(fixed(key.getW().getAffineY()), 0, out, 33, 32);
        return out;
    }

    @Test
    void requestIsEncryptedAndSigned() throws Exception {
        KeyPair vapid = keyPair();
        WebPushSender sender = new WebPushSender(BASE64.encodeToString(uncompressed((ECPublicKey) vapid.getPublic())),
                BASE64.encodeToString(fixed(((ECPrivateKey) vapid.getPrivate()).getS())),
                "mailto:test@example.com");
        PushDevice device = new PushDevice("https://fcm.googleapis.com/fcm/send/x", Instant.EPOCH);
        device.update(null, BASE64.encodeToString(uncompressed((ECPublicKey) keyPair().getPublic())),
                BASE64.encodeToString(new byte[16]), "Telefon", "tr");

        HttpRequest request = sender.request(device, "{\"title\": \"Merhaba\"}", Duration.ofMinutes(10));

        assertThat(request.method()).isEqualTo("POST");
        assertThat(request.headers().firstValue("Authorization")).get().asString().startsWith("vapid t=");
        assertThat(request.headers().firstValue("Content-Encoding")).contains("aes128gcm");
        assertThat(request.headers().firstValue("TTL")).contains("600");
    }

    @Test
    void withoutKeysPushIsOff() throws Exception {
        assertThat(new WebPushSender("", "", "").publicKey()).isNull();
    }
}
