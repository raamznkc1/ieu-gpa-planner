package edu.ieu.gpaplanner.curriculum;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * Bir bölümün belirli giriş yıllarına uygulanan öğretim programı, ör. "2025 ve sonrası".
 */
@Entity
@Table(name = "curricula", uniqueConstraints = @UniqueConstraint(columnNames = {"department_id", "code"}))
public class Curriculum {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    /** Programın kısa adı: ilk giriş yılı, ör. "2025" ya da "2020". */
    @Column(nullable = false, length = 10)
    private String code;

    @Column(nullable = false, length = 60)
    private String label;

    /** Alanlı programlarda alanın resmi Türkçe ve İngilizce adı; alansızlarda {@code null}. */
    @Column(length = 60)
    private String area;

    @Column(length = 60)
    private String areaEn;

    /** Bu programa tabi ilk giriş yılı. */
    @Column(nullable = false)
    private int firstYear;

    /** Bu programa tabi son giriş yılı; {@code null} ise hâlâ geçerli. */
    private Integer lastYear;

    @Column(nullable = false, length = 200)
    private String sourceUrl;

    @Column(nullable = false)
    private int totalEcts;

    /** Sayfada yazan toplam, ders tablosuyla tutmuyorsa; {@code null}: çelişki yok. */
    private Integer statedTotalEcts;

    /** {@code false}: veri doğrulanamadı; dersleri yoktur, seçimde "yakında" görünür. */
    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean available = true;

    @OneToMany(mappedBy = "curriculum", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("semester, position")
    private List<CurriculumCourse> courses = new ArrayList<>();

    @OneToMany(mappedBy = "curriculum", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("poolKey, code")
    private List<PoolCourse> poolCourses = new ArrayList<>();

    protected Curriculum() {
        // JPA için gerekli boş yapıcı
    }

    public Curriculum(String code, String label, int firstYear, Integer lastYear, String sourceUrl, int totalEcts) {
        this.code = code;
        this.label = label;
        this.firstYear = firstYear;
        this.lastYear = lastYear;
        this.sourceUrl = sourceUrl;
        this.totalEcts = totalEcts;
    }

    static Curriculum unavailable(String code, String label, int firstYear, Integer lastYear, String sourceUrl) {
        Curriculum curriculum = new Curriculum(code, label, firstYear, lastYear, sourceUrl, 0);
        curriculum.available = false;
        return curriculum;
    }

    public Integer getStatedTotalEcts() {
        return statedTotalEcts;
    }

    void setStatedTotalEcts(Integer statedTotalEcts) {
        this.statedTotalEcts = statedTotalEcts;
    }

    public boolean isAvailable() {
        return available;
    }

    public void addCourse(CurriculumCourse course) {
        courses.add(course);
        course.setCurriculum(this);
    }

    public void addPoolCourse(PoolCourse course) {
        poolCourses.add(course);
        course.setCurriculum(this);
    }

    public Long getId() {
        return id;
    }

    public Department getDepartment() {
        return department;
    }

    void setDepartment(Department department) {
        this.department = department;
    }

    public String getCode() {
        return code;
    }

    void setArea(String area, String areaEn) {
        this.area = area;
        this.areaEn = areaEn;
    }

    public String getArea() {
        return area;
    }

    public String getAreaEn() {
        return areaEn;
    }

    public String getLabel() {
        return label;
    }

    public int getFirstYear() {
        return firstYear;
    }

    public Integer getLastYear() {
        return lastYear;
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public int getTotalEcts() {
        return totalEcts;
    }

    public List<CurriculumCourse> getCourses() {
        return courses;
    }

    public List<PoolCourse> getPoolCourses() {
        return poolCourses;
    }
}
