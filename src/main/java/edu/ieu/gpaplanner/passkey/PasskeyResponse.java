package edu.ieu.gpaplanner.passkey;

import java.time.Instant;

public record PasskeyResponse(Long id, String name, Instant createdAt, Instant lastUsedAt) {

    static PasskeyResponse of(Passkey p) {
        return new PasskeyResponse(p.getId(), p.getName(), p.getCreatedAt(), p.getLastUsedAt());
    }
}
