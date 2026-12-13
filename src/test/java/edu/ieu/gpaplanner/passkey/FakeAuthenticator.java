package edu.ieu.gpaplanner.passkey;

import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.util.Arrays;
import java.util.Base64;

/** Testler için sahte authenticator: ES256 anahtarıyla, attestation "none". */
class FakeAuthenticator {

    private static final int USER_PRESENT = 0x01;
    private static final int USER_VERIFIED = 0x04;
    private static final int ATTESTED_DATA = 0x40;

    private final KeyPair keys;
    private final byte[] credentialId = new byte[32];
    /** Sonraki girişte bildirilecek sayaç. */
    long signCount;

    FakeAuthenticator() throws GeneralSecurityException {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
        generator.initialize(new ECGenParameterSpec("secp256r1"));
        keys = generator.generateKeyPair();
        new SecureRandom().nextBytes(credentialId);
    }

    String id() {
        return base64(credentialId);
    }

    String register(String challenge, String origin) throws Exception {
        ByteArrayOutputStream attested = new ByteArrayOutputStream();
        attested.write(authenticatorData(USER_PRESENT | USER_VERIFIED | ATTESTED_DATA));
        attested.write(new byte[16]);
        attested.write(new byte[] {0, (byte) credentialId.length});
        attested.write(credentialId);
        attested.write(coseKey());
        byte[] authData = attested.toByteArray();

        ByteArrayOutputStream object = new ByteArrayOutputStream();
        object.write(0xA3);
        text(object, "fmt");
        text(object, "none");
        text(object, "attStmt");
        object.write(0xA0);
        text(object, "authData");
        object.write(new byte[] {0x59, (byte) (authData.length >> 8), (byte) authData.length});
        object.write(authData);

        return """
                {"id": "%s", "rawId": "%s", "type": "public-key", "clientExtensionResults": {},
                 "response": {"clientDataJSON": "%s", "attestationObject": "%s"}}""".formatted(
                id(), id(), base64(clientData("webauthn.create", challenge, origin)), base64(object.toByteArray()));
    }

    String authenticate(String challenge, String origin, String userHandle) throws Exception {
        byte[] authData = authenticatorData(USER_PRESENT | USER_VERIFIED);
        byte[] clientData = clientData("webauthn.get", challenge, origin);
        Signature signature = Signature.getInstance("SHA256withECDSA");
        signature.initSign(keys.getPrivate());
        signature.update(authData);
        signature.update(sha256(clientData));
        return """
                {"id": "%s", "rawId": "%s", "type": "public-key", "clientExtensionResults": {},
                 "response": {"clientDataJSON": "%s", "authenticatorData": "%s", "signature": "%s",
                              "userHandle": "%s"}}""".formatted(
                id(), id(), base64(clientData), base64(authData), base64(signature.sign()), userHandle);
    }

    private byte[] authenticatorData(int flags) throws GeneralSecurityException {
        return ByteBuffer.allocate(37)
                .put(sha256("localhost".getBytes(StandardCharsets.UTF_8)))
                .put((byte) flags)
                .putInt((int) signCount)
                .array();
    }

    private static byte[] clientData(String type, String challenge, String origin) {
        return "{\"type\": \"%s\", \"challenge\": \"%s\", \"origin\": \"%s\"}".formatted(type, challenge, origin)
                .getBytes(StandardCharsets.UTF_8);
    }

    /** COSE EC2 anahtarı: {1: 2, 3: -7, -1: 1, -2: x, -3: y} */
    private byte[] coseKey() throws Exception {
        ECPublicKey publicKey = (ECPublicKey) keys.getPublic();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(new byte[] {(byte) 0xA5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21, 0x58, 0x20});
        out.write(coordinate(publicKey.getW().getAffineX()));
        out.write(new byte[] {0x22, 0x58, 0x20});
        out.write(coordinate(publicKey.getW().getAffineY()));
        return out.toByteArray();
    }

    private static byte[] coordinate(BigInteger value) {
        byte[] bytes = value.toByteArray();
        byte[] result = new byte[32];
        int length = Math.min(bytes.length, 32);
        System.arraycopy(bytes, bytes.length - length, result, 32 - length, length);
        return Arrays.copyOf(result, 32);
    }

    private static void text(ByteArrayOutputStream out, String value) {
        out.write(0x60 + value.length());
        out.writeBytes(value.getBytes(StandardCharsets.US_ASCII));
    }

    private static byte[] sha256(byte[] bytes) throws GeneralSecurityException {
        return MessageDigest.getInstance("SHA-256").digest(bytes);
    }

    private static String base64(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
