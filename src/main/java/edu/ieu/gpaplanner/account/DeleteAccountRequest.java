package edu.ieu.gpaplanner.account;

import tools.jackson.databind.JsonNode;

/** Hesap silme onayı: şifre, passkey cevabı ya da e-postadaki kod; biri yeter. */
public record DeleteAccountRequest(String password, JsonNode credential, String code) {
}
