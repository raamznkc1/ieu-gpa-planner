package edu.ieu.gpaplanner.common;

/** Giriş bilgileri hatalıysa ya da oturum geçersizse fırlatılır (HTTP 401). */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }
}
