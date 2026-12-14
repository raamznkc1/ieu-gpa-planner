package edu.ieu.gpaplanner.plan;

import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

import edu.ieu.gpaplanner.curriculum.CourseType;
import edu.ieu.gpaplanner.gpa.GpaCalculator;
import edu.ieu.gpaplanner.grade.LetterGrade;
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

/**
 * Plandaki bir ders satırı. İki çeşit satır vardır:
 * <ul>
 *   <li><b>Müfredat satırı</b> ({@code slotCode} dolu): plan oluşturulurken müfredattan gelir, silinemez.
 *       Zorunlu derste kod/ad/AKTS sabittir; seçmeli ve GEC yerlerinde ({@code ELEC 001}, {@code POOL 003})
 *       asıl alınan ders seçilerek kod/ad/AKTS değişir.</li>
 *   <li><b>Ekstra satır</b> ({@code slotCode} boş): öğrencinin eklediği ders (tekrar, üstten alınan ders,
 *       müfredat dışı ders). Silinebilir.</li>
 * </ul>
 */
@Entity
@Table(name = "plan_courses")
public class PlanCourse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "plan_id", nullable = false)
    private StudyPlan plan;

    /** 1–8 müfredat dönemleri; 9 ve sonrası ek dönemler. */
    @Column(nullable = false)
    private int semester;

    @Column(name = "position_no", nullable = false)
    private int position;

    /** Müfredattaki satırın kodu (ör. "SE 115", "ELEC 001"); ekstra derste {@code null}. */
    @Column(length = 20)
    private String slotCode;

    @Enumerated(EnumType.STRING)
    @Column(length = 12)
    private CourseType slotType;

    /** Seçmeli/GEC yerini dolduran havuz (ör. "ELECTIVE", "POOL 003"). */
    @Column(length = 20)
    private String poolKey;

    /** Alınan dersin kodu; tekrarlar bu kodla eşleştirilir. */
    @Column(nullable = false, length = 20)
    private String courseCode;

    @Column(nullable = false, length = 150)
    private String courseName;

    @Column(nullable = false)
    private int ects;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private PlanStatus status;

    /** Harf notu; yalnızca "Aldım" durumunda olabilir. */
    @Enumerated(EnumType.STRING)
    @Column(length = 2)
    private LetterGrade grade;

    /** Verinin kaynağı; {@code null} elle girilmiş (MANUAL) demektir. */
    @Enumerated(EnumType.STRING)
    @Column(length = 12)
    private CourseSource source;

    /** Öğrencinin menüden seçtiği S/U değeri; her şeyden önce gelir. {@code null}: seçmedi. */
    private Boolean passFail;

    /** Transkriptteki nota göre: S/U ise {@code true}, harf notuysa {@code false}; {@code null}: not yok. */
    private Boolean transcriptPassFail;

    protected PlanCourse() {
        // JPA için gerekli boş yapıcı
    }

    private PlanCourse(int semester, int position, String slotCode, CourseType slotType, String poolKey,
            String courseCode, String courseName, int ects) {
        this.semester = semester;
        this.position = position;
        this.slotCode = slotCode;
        this.slotType = slotType;
        this.poolKey = poolKey;
        this.courseCode = courseCode;
        this.courseName = courseName;
        this.ects = ects;
        this.status = PlanStatus.NOT_TAKEN;
    }

    /** Müfredattan gelen satır ("Almadım" olarak başlar). */
    public static PlanCourse fromCurriculum(int semester, int position, String code, String name, int ects,
            CourseType type, String poolKey) {
        return new PlanCourse(semester, position, code, type, poolKey, code, name, ects);
    }

    /** Öğrencinin eklediği satır. */
    public static PlanCourse extra(int semester, int position, String code, String name, int ects) {
        return new PlanCourse(semester, position, null, null, null, code, name, ects);
    }

    /** Müfredattan mı geldi (silinemez)? */
    public boolean isCurriculumRow() {
        return slotCode != null;
    }

    /** Kod/ad/AKTS değiştirilebilir mi? Zorunlu müfredat dersinde hayır. */
    public boolean isEditable() {
        return slotType != CourseType.COMPULSORY;
    }

    /** Durumu ve notu ayarlar; "Aldım" dışındaki durumlarda not silinir. */
    void rename(String courseName) {
        this.courseName = courseName;
    }

    void setProgress(PlanStatus status, LetterGrade grade) {
        this.status = status;
        this.grade = status == PlanStatus.TAKEN ? grade : null;
    }

    /** Satırın kaynağını işaretler. */
    void setSource(CourseSource source) {
        this.source = source == CourseSource.MANUAL ? null : source;
    }

    /** Satır transkriptten mi geldi? */
    public boolean isFromTranscript() {
        return source == CourseSource.TRANSCRIPT;
    }

    /** Satırı başka bir döneme taşır (transkriptte ders müfredattakinden farklı dönemde alındıysa). */
    void moveTo(int semester, int position) {
        this.semester = semester;
        this.position = position;
    }

    /** Satırı bir müfredat yerine bağlar (müfredat ya da alan değişince). */
    void assignSlot(String slotCode, CourseType slotType, String poolKey) {
        this.slotCode = slotCode;
        this.slotType = slotType;
        this.poolKey = poolKey;
    }

    /** Müfredatta yeri kalmayan satır ek derse döner. */
    void makeExtra() {
        assignSlot(null, null, null);
    }

    void setCourse(String courseCode, String courseName, int ects) {
        if (!courseCode.equals(this.courseCode)) {
            passFail = null; // seçim eski derse aitti
            transcriptPassFail = null;
        }
        this.courseCode = courseCode;
        this.courseName = courseName;
        this.ects = ects;
    }

    /**
     * Harf notuyla mı notlanır? Sırayla: öğrencinin seçimi, transkriptteki not, müfredat
     * ({@code ungraded}: müfredata göre S/U olan kodlar).
     */
    public boolean isGraded(Set<String> ungraded) {
        Boolean chosen = passFail != null ? passFail : transcriptPassFail;
        return chosen != null ? !chosen : !ungraded.contains(courseCode);
    }

    /** Plana göre S/U olan kodlar: müfredattakiler, üzerine transkript, onun üzerine öğrencinin seçimleri. */
    public static Set<String> ungradedCodes(Collection<PlanCourse> courses, Set<String> byCurriculum) {
        Set<String> codes = new HashSet<>(byCurriculum);
        courses.forEach(c -> mark(codes, c.courseCode, c.transcriptPassFail));
        courses.forEach(c -> mark(codes, c.courseCode, c.passFail));
        return codes;
    }

    private static void mark(Set<String> codes, String code, Boolean passFail) {
        if (Boolean.TRUE.equals(passFail)) {
            codes.add(code);
        } else if (Boolean.FALSE.equals(passFail)) {
            codes.remove(code);
        }
    }

    public Boolean getPassFail() {
        return passFail;
    }

    void setPassFail(Boolean passFail) {
        this.passFail = passFail;
    }

    public Boolean getTranscriptPassFail() {
        return transcriptPassFail;
    }

    void setTranscriptPassFail(Boolean transcriptPassFail) {
        this.transcriptPassFail = transcriptPassFail;
    }

    /** GNO hesabı için: dönem sırası müfredat dönemidir, böylece sonraki dönemdeki tekrar "en son" sayılır. */
    public GpaCalculator.Attempt toAttempt() {
        return new GpaCalculator.Attempt(courseCode, ects, status == PlanStatus.TAKEN ? grade : null, semester);
    }

    public Long getId() {
        return id;
    }

    public StudyPlan getPlan() {
        return plan;
    }

    void setPlan(StudyPlan plan) {
        this.plan = plan;
    }

    public int getSemester() {
        return semester;
    }

    public int getPosition() {
        return position;
    }

    public String getSlotCode() {
        return slotCode;
    }

    public CourseType getSlotType() {
        return slotType;
    }

    public String getPoolKey() {
        return poolKey;
    }

    public String getCourseCode() {
        return courseCode;
    }

    public String getCourseName() {
        return courseName;
    }

    public int getEcts() {
        return ects;
    }

    public PlanStatus getStatus() {
        return status;
    }

    public LetterGrade getGrade() {
        return grade;
    }

    public CourseSource getSource() {
        return source == null ? CourseSource.MANUAL : source;
    }
}
