package edu.ieu.gpaplanner.common;

/** Giriş yapılmış ama bu işleme yetki yok (HTTP 403). */
public class ForbiddenException extends RuntimeException {

    public ForbiddenException(String message) {
        super(message);
    }
}
