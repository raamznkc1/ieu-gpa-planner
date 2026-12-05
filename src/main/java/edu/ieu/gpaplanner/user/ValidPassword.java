package edu.ieu.gpaplanner.user;

import static java.lang.annotation.ElementType.FIELD;
import static java.lang.annotation.ElementType.PARAMETER;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Documented;
import java.lang.annotation.Retention;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Yeni şifre kuralı (kayıt, sıfırlama, değiştirme): 8–72 karakter, en az bir harf ve bir rakam.
 * 72 üst sınırı BCrypt'in kullandığı en fazla bayttan gelir.
 */
@NotBlank(message = "Şifre boş olamaz")
@Size(min = 8, max = 72, message = "Şifre 8 ile 72 karakter arasında olmalı")
@Pattern(regexp = "(?s)(?=.*\\p{L})(?=.*\\p{Nd}).*", message = "Şifre en az bir harf ve bir rakam içermeli")
@Constraint(validatedBy = {})
@Target({FIELD, PARAMETER})
@Retention(RUNTIME)
@Documented
public @interface ValidPassword {

    String message() default "Şifre geçersiz";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
