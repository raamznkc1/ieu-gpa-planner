package edu.ieu.gpaplanner.user;

import java.math.BigDecimal;
import java.math.RoundingMode;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

/** Hedef GNO (0–4, iki ondalık). null hedefi siler. */
public record TargetRequest(
        @DecimalMin(value = "0", message = "Hedef GNO 0 ile 4 arasında olmalı")
        @DecimalMax(value = "4", message = "Hedef GNO 0 ile 4 arasında olmalı")
        BigDecimal targetGpa
) {

    public TargetRequest {
        targetGpa = targetGpa == null ? null : targetGpa.setScale(2, RoundingMode.HALF_UP);
    }
}
