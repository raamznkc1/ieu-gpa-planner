package edu.ieu.gpaplanner.attendance;

import java.time.LocalDate;

import edu.ieu.gpaplanner.plan.PlanCourse;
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
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/** Öğrencinin girdiği bir devamsızlık kaydı. */
@Entity
@Table(name = "absences")
public class Absence {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private PlanCourse course;

    @Column(name = "absence_date", nullable = false)
    private LocalDate date;

    @Column(nullable = false)
    private int hours;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private AbsenceKind kind;

    protected Absence() {
        // JPA için gerekli boş yapıcı
    }

    Absence(PlanCourse course, LocalDate date, int hours, AbsenceKind kind) {
        this.course = course;
        this.date = date;
        this.hours = hours;
        this.kind = kind;
    }

    void update(LocalDate date, int hours, AbsenceKind kind) {
        this.date = date;
        this.hours = hours;
        this.kind = kind;
    }

    public Long getId() {
        return id;
    }

    public Long getCourseId() {
        return course.getId();
    }

    public LocalDate getDate() {
        return date;
    }

    public int getHours() {
        return hours;
    }

    public AbsenceKind getKind() {
        return kind;
    }
}
