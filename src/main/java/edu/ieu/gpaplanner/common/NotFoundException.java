package edu.ieu.gpaplanner.common;

/** İstenen kayıt yoksa fırlatılır (HTTP 404). */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }
}
