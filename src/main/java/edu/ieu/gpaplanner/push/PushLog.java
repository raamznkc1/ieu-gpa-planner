package edu.ieu.gpaplanner.push;

import java.time.Instant;
import java.time.LocalDate;

import edu.ieu.gpaplanner.attendance.AbsenceKind;
import edu.ieu.gpaplanner.user.AppUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/** Gönderilmiş bildirimin kaydı: aynı tür + kaynak + tarih bir daha gönderilmez (yeniden başlatmada da). */
@Entity
@Table(name = "push_log", uniqueConstraints = @UniqueConstraint(columnNames = {"type", "source_key", "sent_date"}))
public class PushLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AppUser user;

    // Metin olarak: enum sütununun CHECK kısıtı yeni tür eklenince güncellenmez (bkz. EnumCheckConstraints)
    @Column(nullable = false, length = 20)
    private String type;

    @Column(name = "source_key", nullable = false, length = 60)
    private String sourceKey;

    @Column(name = "sent_date", nullable = false)
    private LocalDate date;

    @Column(nullable = false)
    private Instant sentAt;

    /** "Gitmedim" eyleminin tek kullanımlık anahtarı; kullanılınca silinir. */
    @Column(length = 50, unique = true)
    private String actionToken;

    private Long courseId;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private AbsenceKind kind;

    private Integer hours;

    protected PushLog() {
        // JPA için gerekli boş yapıcı
    }

    PushLog(AppUser user, PushType type, String sourceKey, LocalDate date, Instant sentAt) {
        this.user = user;
        this.type = type.name();
        this.sourceKey = sourceKey;
        this.date = date;
        this.sentAt = sentAt;
    }

    void offerAbsence(String token, Long courseId, AbsenceKind kind, int hours) {
        this.actionToken = token;
        this.courseId = courseId;
        this.kind = kind;
        this.hours = hours;
    }

    Long getId() {
        return id;
    }

    AppUser getUser() {
        return user;
    }

    LocalDate getDate() {
        return date;
    }

    Long getCourseId() {
        return courseId;
    }

    AbsenceKind getKind() {
        return kind;
    }

    Integer getHours() {
        return hours;
    }
}
