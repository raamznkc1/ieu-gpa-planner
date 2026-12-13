package edu.ieu.gpaplanner.passkey;

import java.nio.ByteBuffer;
import java.time.Clock;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import com.webauthn4j.WebAuthnManager;
import com.webauthn4j.converter.AttestedCredentialDataConverter;
import com.webauthn4j.converter.util.ObjectConverter;
import com.webauthn4j.data.PublicKeyCredentialParameters;
import com.webauthn4j.data.PublicKeyCredentialType;
import com.webauthn4j.data.RegistrationData;
import com.webauthn4j.data.RegistrationParameters;
import com.webauthn4j.data.attestation.authenticator.AttestedCredentialData;
import com.webauthn4j.data.attestation.statement.COSEAlgorithmIdentifier;
import com.webauthn4j.data.client.Origin;
import com.webauthn4j.data.client.challenge.DefaultChallenge;
import com.webauthn4j.server.ServerProperty;
import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.user.AppUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Passkey (WebAuthn) kaydı. Attestation istenmez; cihazda kullanıcı doğrulaması (PIN, parmak izi) şarttır. */
@Service
@Transactional
public class PasskeyService {

    static final String REGISTER_FAILED = "Passkey eklenemedi. Lütfen tekrar dene.";
    static final String LIMIT_REACHED = "En fazla 10 passkey ekleyebilirsin. Önce birini sil.";
    static final int MAX_PASSKEYS = 10;
    private static final String DEFAULT_NAME = "Passkey";
    private static final List<PublicKeyCredentialParameters> ALGORITHMS = List.of(
            new PublicKeyCredentialParameters(PublicKeyCredentialType.PUBLIC_KEY, COSEAlgorithmIdentifier.ES256),
            new PublicKeyCredentialParameters(PublicKeyCredentialType.PUBLIC_KEY, COSEAlgorithmIdentifier.RS256));
    private static final Logger log = LoggerFactory.getLogger(PasskeyService.class);

    private final PasskeyRepository passkeys;
    private final ChallengeStore challenges;
    private final Clock clock;
    private final String rpId;
    private final String rpName;
    private final Set<Origin> origins;
    private final WebAuthnManager webAuthn = WebAuthnManager.createNonStrictWebAuthnManager();
    private final AttestedCredentialDataConverter credentialConverter =
            new AttestedCredentialDataConverter(new ObjectConverter());

    public PasskeyService(PasskeyRepository passkeys, ChallengeStore challenges, Clock clock,
            @Value("${app.webauthn.rp-id}") String rpId, @Value("${app.webauthn.rp-name}") String rpName,
            @Value("${app.webauthn.origins}") String origins) {
        this.passkeys = passkeys;
        this.challenges = challenges;
        this.clock = clock;
        this.rpId = rpId.trim();
        this.rpName = rpName;
        this.origins = Arrays.stream(origins.split(",")).map(String::trim).filter(s -> !s.isEmpty())
                .map(Origin::new).collect(Collectors.toUnmodifiableSet());
    }

    /** Tarayıcının {@code PublicKeyCredentialCreationOptionsJSON} beklediği biçim. */
    public PasskeyOptions.Creation registrationOptions(AppUser user) {
        List<PasskeyOptions.Descriptor> existing = passkeys.findByUserOrderByCreatedAtAsc(user).stream()
                .map(p -> new PasskeyOptions.Descriptor("public-key", p.getCredentialId()))
                .toList();
        if (existing.size() >= MAX_PASSKEYS) {
            throw new BadRequestException(LIMIT_REACHED);
        }
        String displayName = user.getDisplayName() == null ? user.getEmail() : user.getDisplayName();
        return new PasskeyOptions.Creation(
                new PasskeyOptions.RelyingParty(rpId, rpName),
                new PasskeyOptions.User(base64(userHandle(user)), user.getEmail(), displayName),
                base64(challenges.issue(user.getId())),
                ALGORITHMS.stream()
                        .map(a -> new PasskeyOptions.Parameter("public-key", a.getAlg().getValue()))
                        .toList(),
                ChallengeStore.TTL.toMillis(),
                existing,
                new PasskeyOptions.Selection("required", true, "required"),
                "none");
    }

    public PasskeyResponse register(AppUser user, String responseJson, String name) {
        RegistrationData data;
        try {
            data = webAuthn.parseRegistrationResponseJSON(responseJson);
            byte[] challenge = data.getCollectedClientData().getChallenge().getValue();
            if (!challenges.consume(challenge, user.getId())) {
                throw new BadRequestException(REGISTER_FAILED);
            }
            webAuthn.verify(data, new RegistrationParameters(serverProperty(challenge), ALGORITHMS, true, true));
        } catch (BadRequestException e) {
            throw e;
        } catch (RuntimeException e) {
            log.debug("Passkey kaydı reddedildi: {}", e.toString());
            throw new BadRequestException(REGISTER_FAILED);
        }
        var authenticatorData = data.getAttestationObject().getAuthenticatorData();
        AttestedCredentialData credential = authenticatorData.getAttestedCredentialData();
        String credentialId = base64(credential.getCredentialId());
        if (passkeys.findByCredentialId(credentialId).isPresent()
                || passkeys.findByUserOrderByCreatedAtAsc(user).size() >= MAX_PASSKEYS) {
            throw new BadRequestException(REGISTER_FAILED);
        }
        String label = name == null || name.isBlank() ? DEFAULT_NAME : name.trim();
        return PasskeyResponse.of(passkeys.save(new Passkey(user, credentialId,
                credentialConverter.convert(credential), authenticatorData.getSignCount(), label, clock.instant())));
    }

    private ServerProperty serverProperty(byte[] challenge) {
        return ServerProperty.builder()
                .origins(origins)
                .rpId(rpId)
                .challenge(new DefaultChallenge(challenge))
                .build();
    }

    /** Testler için: hız sınırlarını sıfırlar. */
    public void clearLimits() {
    }

    static byte[] userHandle(AppUser user) {
        return ByteBuffer.allocate(Long.BYTES).putLong(user.getId()).array();
    }

    private static String base64(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
