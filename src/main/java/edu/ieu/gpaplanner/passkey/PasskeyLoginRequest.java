package edu.ieu.gpaplanner.passkey;

import jakarta.validation.constraints.NotNull;
import tools.jackson.databind.JsonNode;

/** @param credential tarayıcının döndürdüğü AuthenticationResponseJSON */
public record PasskeyLoginRequest(@NotNull(message = "Passkey verisi eksik") JsonNode credential, Boolean rememberMe) {
}
