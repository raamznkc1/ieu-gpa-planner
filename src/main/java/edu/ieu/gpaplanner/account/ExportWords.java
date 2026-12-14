package edu.ieu.gpaplanner.account;

import java.time.DayOfWeek;
import java.time.format.TextStyle;
import java.util.Locale;

import edu.ieu.gpaplanner.attendance.AbsenceKind;
import edu.ieu.gpaplanner.feedback.FeedbackType;
import edu.ieu.gpaplanner.plan.CourseSource;
import edu.ieu.gpaplanner.plan.PlanStatus;

/** İndirilen dosyalardaki değerlerin arayüz diline göre karşılıkları. */
record ExportWords(boolean english) {

    String status(PlanStatus status) {
        return switch (status) {
            case TAKEN -> pick("Aldım", "Taken");
            case IN_PROGRESS -> pick("Alıyorum", "Taking");
            case NOT_TAKEN -> pick("Almadım", "Not taken");
        };
    }

    /** Kaynağı kaydedilmemiş eski satır elle girilmiştir. */
    String source(CourseSource source) {
        return source == CourseSource.TRANSCRIPT ? pick("Transkript", "Transcript") : pick("Elle", "Manual");
    }

    String kind(AbsenceKind kind) {
        return switch (kind) {
            case THEORY -> pick("Teorik", "Theory");
            case PRACTICE -> pick("Uygulama", "Practice");
        };
    }

    String feedback(FeedbackType type) {
        return switch (type) {
            case SUGGESTION -> pick("Öneri", "Suggestion");
            case BUG -> pick("Hata", "Bug");
            case OTHER -> pick("Diğer", "Other");
        };
    }

    String day(DayOfWeek day) {
        return day.getDisplayName(TextStyle.FULL, Locale.forLanguageTag(english ? "en" : "tr"));
    }

    String yes(boolean value) {
        return value ? pick("Evet", "Yes") : "";
    }

    private String pick(String tr, String en) {
        return english ? en : tr;
    }
}
