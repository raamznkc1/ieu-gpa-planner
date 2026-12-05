package edu.ieu.gpaplanner.common;

/** İstek iş kuralına uymuyorsa fırlatılır (HTTP 400), ör. hatalı ya da süresi dolmuş kod. */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
