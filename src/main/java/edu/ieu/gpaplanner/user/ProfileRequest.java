package edu.ieu.gpaplanner.user;

import jakarta.validation.constraints.Size;

/** Profil bilgileri. Boş ad, adı siler. */
public record ProfileRequest(
        @Size(max = AppUser.MAX_DISPLAY_NAME, message = "Ad en fazla " + AppUser.MAX_DISPLAY_NAME + " karakter olabilir")
        String displayName
) {

    public ProfileRequest {
        displayName = displayName == null || displayName.isBlank() ? null : displayName.strip().replaceAll("\s+", " ");
    }
}
