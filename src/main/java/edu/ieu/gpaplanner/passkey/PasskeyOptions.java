package edu.ieu.gpaplanner.passkey;

import java.util.List;

/** Tarayıcıya giden WebAuthn seçenekleri (alan adları standarttaki JSON biçimidir). */
public final class PasskeyOptions {

    private PasskeyOptions() {
    }

    public record RelyingParty(String id, String name) {
    }

    public record User(String id, String name, String displayName) {
    }

    public record Parameter(String type, long alg) {
    }

    public record Descriptor(String type, String id) {
    }

    public record Selection(String residentKey, boolean requireResidentKey, String userVerification) {
    }

    public record Request(String rpId, String challenge, long timeout, String userVerification,
            List<Descriptor> allowCredentials) {
    }

    public record Creation(RelyingParty rp, User user, String challenge, List<Parameter> pubKeyCredParams,
            long timeout, List<Descriptor> excludeCredentials, Selection authenticatorSelection, String attestation) {
    }
}
