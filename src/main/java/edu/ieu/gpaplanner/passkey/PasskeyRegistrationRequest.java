package edu.ieu.gpaplanner.passkey;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

/** @param credential tarayıcının döndürdüğü RegistrationResponseJSON */
public record PasskeyRegistrationRequest(
        @NotNull(message = "Passkey verisi eksik") JsonNode credential,
        @Size(max = Passkey.MAX_NAME, message = "Ad en fazla 50 karakter olabilir") String name) {
}
