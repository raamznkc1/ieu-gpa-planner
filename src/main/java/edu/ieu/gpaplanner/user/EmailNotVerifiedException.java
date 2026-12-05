package edu.ieu.gpaplanner.user;

/** Şifre doğru ama e-posta henüz doğrulanmamış (HTTP 403, reason = EMAIL_NOT_VERIFIED). */
public class EmailNotVerifiedException extends RuntimeException {

    public static final String REASON = "EMAIL_NOT_VERIFIED";

    public EmailNotVerifiedException() {
        super("E-posta adresin henüz doğrulanmadı. E-postana gelen kodu gir.");
    }
}
