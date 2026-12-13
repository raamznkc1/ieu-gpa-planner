package edu.ieu.gpaplanner.gradecalc;

import edu.ieu.gpaplanner.plan.PlanCourse;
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

/**
 * Bir plan dersinin not hesaplayıcı kurulumu ve notları; içeriğini yalnızca arayüz yorumlar.
 * Ders (ya da plan) silinince veritabanı bunu da siler.
 */
@Entity
@Table(name = "grade_calc_setups")
public class GradeCalcSetup {

    public static final int MAX_DATA = 8000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false, unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private PlanCourse course;

    @Column(nullable = false, length = MAX_DATA)
    private String data;

    protected GradeCalcSetup() {
        // JPA için gerekli boş yapıcı
    }

    GradeCalcSetup(PlanCourse course) {
        this.course = course;
    }

    public Long getCourseId() {
        return course.getId();
    }

    public String getData() {
        return data;
    }

    void setData(String data) {
        this.data = data;
    }
}
