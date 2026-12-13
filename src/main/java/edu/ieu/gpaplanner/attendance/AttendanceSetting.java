package edu.ieu.gpaplanner.attendance;

import java.util.ArrayList;
import java.util.List;

import edu.ieu.gpaplanner.plan.PlanCourse;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/** Bir plan dersinin devam ayarları. Ders (ya da plan) silinince veritabanı bunu da siler. */
@Entity
@Table(name = "attendance_settings")
public class AttendanceSetting {

    public static final int DEFAULT_WEEKS = 14;
    public static final int DEFAULT_THEORY_LIMIT = 70;
    public static final int DEFAULT_PRACTICE_LIMIT = 80;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false, unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private PlanCourse course;

    @Column(nullable = false)
    private int theoryHours;

    @Column(nullable = false)
    private int practiceHours;

    @Column(nullable = false)
    private int weeks;

    /** Zorunlu devam yüzdesi. */
    @Column(nullable = false)
    private int theoryLimit;

    @Column(nullable = false)
    private int practiceLimit;

    /** Elle girilen devamsızlık hakkı (saat); boşsa yüzdeden hesaplanır. */
    private Integer theoryAllowance;

    private Integer practiceAllowance;

    @ElementCollection
    @CollectionTable(name = "attendance_schedule", joinColumns = @JoinColumn(name = "setting_id"))
    @OrderColumn(name = "position_no")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private List<ClassSession> schedule = new ArrayList<>();

    protected AttendanceSetting() {
        // JPA için gerekli boş yapıcı
    }

    AttendanceSetting(PlanCourse course) {
        this.course = course;
    }

    void update(int theoryHours, int practiceHours, int weeks, int theoryLimit, int practiceLimit,
            Integer theoryAllowance, Integer practiceAllowance, List<ClassSession> sessions) {
        this.theoryAllowance = theoryAllowance;
        this.practiceAllowance = practiceAllowance;
        this.theoryHours = theoryHours;
        this.practiceHours = practiceHours;
        this.weeks = weeks;
        this.theoryLimit = theoryLimit;
        this.practiceLimit = practiceLimit;
        schedule.clear();
        schedule.addAll(sessions);
    }

    public Long getCourseId() {
        return course.getId();
    }

    public int getTheoryHours() {
        return theoryHours;
    }

    public int getPracticeHours() {
        return practiceHours;
    }

    public int getWeeks() {
        return weeks;
    }

    public int getTheoryLimit() {
        return theoryLimit;
    }

    public int getPracticeLimit() {
        return practiceLimit;
    }

    public Integer getTheoryAllowance() {
        return theoryAllowance;
    }

    public Integer getPracticeAllowance() {
        return practiceAllowance;
    }

    public List<ClassSession> getSchedule() {
        return schedule;
    }
}
