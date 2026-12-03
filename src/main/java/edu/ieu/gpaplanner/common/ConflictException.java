package edu.ieu.gpaplanner.common;

/** Kayıt başka bir kayıtla çakışıyorsa fırlatılır (HTTP 409), ör. aynı ders kodu. */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
