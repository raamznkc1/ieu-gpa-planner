package edu.ieu.gpaplanner.push;

import java.time.LocalTime;

import edu.ieu.gpaplanner.user.AppUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/** Kullanıcının bildirim tercihleri; kayıt yoksa {@link Values#DEFAULTS} geçerlidir. */
@Entity
@Table(name = "push_preferences")
public class PushPreferences {

    public record Values(boolean classReminder, boolean attendanceWarning, boolean examReminder,
            boolean gradeReminder, int leadMinutes, LocalTime quietStart, LocalTime quietEnd) {

        public static final Values DEFAULTS = new Values(true, true, true, true, 15, LocalTime.of(23, 0),
                LocalTime.of(7, 30));

        /** Sessiz saat mi; başlangıç ve bitiş aynıysa sessiz saat yoktur. */
        boolean quiet(LocalTime time) {
            if (quietStart.isBefore(quietEnd)) {
                return !time.isBefore(quietStart) && time.isBefore(quietEnd);
            }
            return quietStart.isAfter(quietEnd) && (!time.isBefore(quietStart) || time.isBefore(quietEnd));
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AppUser user;

    @Column(nullable = false)
    private boolean classReminder;

    @Column(nullable = false)
    private boolean attendanceWarning;

    @Column(nullable = false)
    private boolean examReminder;

    @Column(nullable = false)
    private boolean gradeReminder;

    @Column(nullable = false)
    private int leadMinutes;

    @Column(nullable = false)
    private LocalTime quietStart;

    @Column(nullable = false)
    private LocalTime quietEnd;

    protected PushPreferences() {
        // JPA için gerekli boş yapıcı
    }

    PushPreferences(AppUser user) {
        this.user = user;
    }

    void update(Values v) {
        classReminder = v.classReminder();
        attendanceWarning = v.attendanceWarning();
        examReminder = v.examReminder();
        gradeReminder = v.gradeReminder();
        leadMinutes = v.leadMinutes();
        quietStart = v.quietStart();
        quietEnd = v.quietEnd();
    }

    public Values values() {
        return new Values(classReminder, attendanceWarning, examReminder, gradeReminder, leadMinutes, quietStart,
                quietEnd);
    }
}
