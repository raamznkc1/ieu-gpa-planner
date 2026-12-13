package edu.ieu.gpaplanner.passkey;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PasskeyRenameRequest(
        @NotBlank(message = "Ad boş olamaz")
        @Size(max = Passkey.MAX_NAME, message = "Ad en fazla 50 karakter olabilir")
        String name) {
}
