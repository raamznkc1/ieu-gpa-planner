package edu.ieu.gpaplanner.plan;

import java.util.ArrayList;
import java.util.List;

import edu.ieu.gpaplanner.user.AppUser;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * Bir öğrencinin ders planı: seçtiği bölüm ve öğretim programı ile 1–8. (ve ek) dönemlerdeki dersleri.
 *
 * <p>Bölüm ve program, müfredat tablolarına yabancı anahtarla değil kodla bağlanır: müfredat JSON'u
 * güncellenince bölüm silinip yeniden yazılır, öğrencinin planı bundan etkilenmez.
 */
@Entity
@Table(name = "study_plans")
public class StudyPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false, unique = true)
    private AppUser owner;

    /** Bölüm kodu, ör. "ce". */
    @Column(nullable = false, length = 10)
    private String departmentCode;

    /** Program kodu, ör. "2025". */
    @Column(nullable = false, length = 10)
    private String curriculumCode;

    /**
     * 1. dönemin (hazırlık hariç) başladığı akademik yılın ilk yılı, ör. 2023 → 1. dönem 2023-24 Güz.
     * İsteğe bağlı; dönemlere yıl etiketi ve tahmini mezuniyet dönemi için kullanılır. Program değişince korunur.
     */
    private Integer startYear;

    @OneToMany(mappedBy = "plan", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("semester, position")
    private List<PlanCourse> courses = new ArrayList<>();

    protected StudyPlan() {
        // JPA için gerekli boş yapıcı
    }

    public StudyPlan(AppUser owner, String departmentCode, String curriculumCode) {
        this.owner = owner;
        this.departmentCode = departmentCode;
        this.curriculumCode = curriculumCode;
    }

    public void addCourse(PlanCourse course) {
        courses.add(course);
        course.setPlan(this);
    }

    /** Planı başka kullanıcıya taşır (misafir kayıt olunca). */
    public void transferTo(AppUser owner) {
        this.owner = owner;
    }

    public void removeCourse(PlanCourse course) {
        courses.remove(course);
        course.setPlan(null);
    }

    /** Programı değiştirir; tüm dersler silinir (yenileri ayrıca eklenir). */
    void reset(String departmentCode, String curriculumCode) {
        this.departmentCode = departmentCode;
        this.curriculumCode = curriculumCode;
        courses.clear();
    }

    /** Aynı bölümde müfredat ya da alan değişir; satırları {@link CurriculumSwitch} düzenler. */
    void setCurriculumCode(String curriculumCode) {
        this.curriculumCode = curriculumCode;
    }

    /** Dönemdeki bir sonraki sıra numarası. */
    int nextPosition(int semester) {
        return courses.stream().filter(c -> c.getSemester() == semester)
                .mapToInt(PlanCourse::getPosition).max().orElse(-1) + 1;
    }

    public Long getId() {
        return id;
    }

    public AppUser getOwner() {
        return owner;
    }

    public String getDepartmentCode() {
        return departmentCode;
    }

    public String getCurriculumCode() {
        return curriculumCode;
    }

    public Integer getStartYear() {
        return startYear;
    }

    void setStartYear(Integer startYear) {
        this.startYear = startYear;
    }

    public List<PlanCourse> getCourses() {
        return courses;
    }
}
