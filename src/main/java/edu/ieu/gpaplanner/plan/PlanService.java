package edu.ieu.gpaplanner.plan;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.common.ConflictException;
import edu.ieu.gpaplanner.common.CourseCodes;
import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.curriculum.Curriculum;
import edu.ieu.gpaplanner.curriculum.CurriculumCourse;
import edu.ieu.gpaplanner.curriculum.CurriculumService;
import edu.ieu.gpaplanner.curriculum.UngradedCourses;
import edu.ieu.gpaplanner.grade.LetterGrade;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Öğrencinin ders planıyla ilgili iş kuralları. Herkes yalnızca kendi planını görür. */
@Service
@Transactional
public class PlanService {

    /** "Tekrar al" düğmesinin çıktığı notlar: kalınan dersler ve not yükseltmek için DD, DC. */
    static final Set<LetterGrade> RETAKE_GRADES = EnumSet.of(LetterGrade.FF, LetterGrade.FD, LetterGrade.NA, LetterGrade.W,
            LetterGrade.DD, LetterGrade.DC);

    private final StudyPlanRepository plans;
    private final CurriculumService curricula;
    private final CurrentUser currentUser;
    private final StatsService stats;
    private final UngradedCourses ungraded;

    public PlanService(StudyPlanRepository plans, CurriculumService curricula, CurrentUser currentUser,
            StatsService stats, UngradedCourses ungraded) {
        this.ungraded = ungraded;
        this.plans = plans;
        this.curricula = curricula;
        this.currentUser = currentUser;
        this.stats = stats;
    }

    @Transactional(readOnly = true)
    public Optional<PlanResponse> find() {
        return plans.findByOwner(currentUser.get()).map(this::toResponse);
    }

    /** Planın dersleri (GNO hesabı için); plan yoksa boş liste. */
    @Transactional(readOnly = true)
    public List<PlanCourse> findCourses() {
        return plans.findByOwner(currentUser.get()).map(StudyPlan::getCourses).map(List::copyOf).orElse(List.of());
    }

    /** Mezuniyet koşulu: gereken AKTS ve dönem sayısı. */
    public record Requirements(int ects, int termCount) {
    }

    /**
     * Planın müfredatından; müfredat verisi artık yoksa plandaki müfredat satırlarından. Plan yoksa sıfır.
     */
    @Transactional(readOnly = true)
    public Requirements requirements() {
        StudyPlan plan = plans.findByOwner(currentUser.get()).orElse(null);
        if (plan == null) {
            return new Requirements(0, 0);
        }
        Curriculum curriculum = findCurriculum(plan);
        if (curriculum != null) {
            int terms = curriculum.getCourses().stream().mapToInt(CurriculumCourse::getSemester).max().orElse(0);
            return new Requirements(curriculum.getTotalEcts(), terms);
        }
        List<PlanCourse> rows = plan.getCourses().stream().filter(PlanCourse::isCurriculumRow).toList();
        return new Requirements(rows.stream().mapToInt(PlanCourse::getEcts).sum(),
                rows.stream().mapToInt(PlanCourse::getSemester).max().orElse(0));
    }

    /**
     * Bölüm ve programı seçer. Plan yoksa ya da bölüm değiştiyse, plan müfredatın tüm dersleriyle
     * ("Almadım" durumunda) yeniden kurulur. Aynı bölümde müfredat ya da alan değişirse girilmiş durum ve notlar
     * taşınır ({@link CurriculumSwitch}); aynı seçim yinelenirse hiçbir şey değişmez.
     */
    public PlanResponse choose(PlanRequests.ChooseCurriculum request) {
        Curriculum curriculum = curricula.find(request.department(), request.curriculum());
        AppUser owner = currentUser.get();
        StudyPlan plan = plans.findByOwner(owner).orElse(null);
        if (plan != null && plan.getDepartmentCode().equals(request.department())
                && plan.getCurriculumCode().equals(request.curriculum())) {
            return toResponse(plan);
        }
        if (plan == null) {
            plan = new StudyPlan(owner, request.department(), request.curriculum());
        } else if (plan.getDepartmentCode().equals(request.department())) {
            CurriculumSwitch.plan(plan, findCurriculum(plan), curriculum).apply();
            plan.setCurriculumCode(request.curriculum());
            plans.flush(); // yeni satırların id'leri cevapta olsun
            return toResponse(plan);
        } else {
            plan.reset(request.department(), request.curriculum());
            plans.flush(); // eski satırlar yenilerinden önce silinsin
        }
        fillFromCurriculum(plan, curriculum);
        return toResponse(plans.save(plan));
    }

    /** Seçim uygulanırsa plana ne olacağı; hiçbir şeyi değiştirmez. */
    @Transactional(readOnly = true)
    public SwitchPreview previewChoose(PlanRequests.ChooseCurriculum request) {
        Curriculum curriculum = curricula.find(request.department(), request.curriculum());
        StudyPlan plan = getPlan();
        if (!plan.getDepartmentCode().equals(request.department())) {
            return new SwitchPreview(true, 0, List.of());
        }
        CurriculumSwitch change = CurriculumSwitch.plan(plan, findCurriculum(plan), curriculum);
        return new SwitchPreview(false, change.carried(),
                change.becomingExtra().stream().map(PlanCourse::getCourseCode).toList());
    }

    /** Planı seçili müfredatın boş haline döndürür: tüm notlar ve eklenen dersler silinir. */
    public PlanResponse reset() {
        StudyPlan plan = getPlan();
        Curriculum curriculum = curricula.find(plan.getDepartmentCode(), plan.getCurriculumCode());
        plan.reset(plan.getDepartmentCode(), plan.getCurriculumCode());
        plans.flush();
        fillFromCurriculum(plan, curriculum);
        plans.flush();
        return toResponse(plan);
    }

    /** Transkriptten gelen verileri kaldırır; elle girilenlere dokunmaz. */
    public PlanResponse clearImport() {
        StudyPlan plan = getPlan();
        clearTranscriptRows(plan, findCurriculum(plan));
        plans.flush();
        return toResponse(plan);
    }

    /**
     * Transkriptten gelen satırları geri alır: içe aktarmanın eklediği satırlar silinir, müfredat satırları
     * müfredattaki yerine ve dersine döner, "Almadım" olur.
     */
    private static void clearTranscriptRows(StudyPlan plan, Curriculum curriculum) {
        List<CurriculumCourse> all = curriculum == null ? List.of() : curriculum.getCourses();
        List<CurriculumCourse> originals = new ArrayList<>(all);
        for (PlanCourse c : List.copyOf(plan.getCourses())) {
            if (!c.isFromTranscript()) {
                continue;
            }
            if (!c.isCurriculumRow()) {
                plan.removeCourse(c);
                continue;
            }
            CurriculumCourse original = originals.stream()
                    .filter(o -> o.getCode().equals(c.getSlotCode()) && Objects.equals(o.getPoolKey(), c.getPoolKey()))
                    .findFirst().orElse(null);
            if (original != null) {
                originals.remove(original);
                c.setCourse(original.getCode(), original.getName(), original.getEcts());
                int position = (int) all.stream().limit(all.indexOf(original))
                        .filter(o -> o.getSemester() == original.getSemester()).count();
                c.moveTo(original.getSemester(), position);
            }
            c.setProgress(PlanStatus.NOT_TAKEN, null);
            c.setSource(CourseSource.MANUAL);
            c.setTranscriptPassFail(null);
        }
    }

    private static void fillFromCurriculum(StudyPlan plan, Curriculum curriculum) {
        int position = 0;
        int semester = 0;
        for (CurriculumCourse c : curriculum.getCourses()) {
            if (c.getSemester() != semester) {
                semester = c.getSemester();
                position = 0;
            }
            plan.addCourse(PlanCourse.fromCurriculum(c.getSemester(), position++, c.getCode(), c.getName(),
                    c.getEcts(), c.getType(), c.getPoolKey()));
        }
    }

    /** Bir döneme ekstra ders ekler (varsayılan durum "Alıyorum"). */
    public PlanResponse.CourseResponse addCourse(PlanRequests.AddCourse request) {
        StudyPlan plan = getPlan();
        String code = CourseCodes.normalize(request.courseCode());
        boolean firstTake = plan.getCourses().stream().noneMatch(c -> c.getCourseCode().equals(code));
        PlanResponse.CourseResponse created = addExtra(plan, request, code);
        if (firstTake) {
            dropLaterPoolSlot(plan, request.semester(), code);
        }
        return created;
    }

    /**
     * Havuzdan/seçmeliden bir ders üstten alınınca, sonraki dönemdeki boş havuz yeri (ELEC, POOL) gereksiz kalır:
     * en yakın boş yer silinir. Ekstra ders silinince {@link #restoreLaterPoolSlot} onu geri getirir.
     */
    private void dropLaterPoolSlot(StudyPlan plan, int semester, String code) {
        Curriculum curriculum = findCurriculum(plan);
        if (curriculum == null) {
            return;
        }
        Set<String> pools = poolsOffering(curriculum, code);
        plan.getCourses().stream()
                .filter(c -> c.isCurriculumRow() && c.getSemester() > semester && pools.contains(c.getPoolKey())
                        && c.getStatus() == PlanStatus.NOT_TAKEN && c.getCourseCode().equals(c.getSlotCode()))
                .min(Comparator.comparingInt(PlanCourse::getSemester).thenComparingInt(PlanCourse::getPosition))
                .ifPresent(plan::removeCourse);
    }

    /** Silinen üstten ders yüzünden eksilen havuz yerini müfredattaki dönemine geri koyar. */
    private void restoreLaterPoolSlot(StudyPlan plan, PlanCourse removed) {
        Curriculum curriculum = findCurriculum(plan);
        if (curriculum == null || plan.getCourses().stream().anyMatch(c -> c.getCourseCode().equals(removed.getCourseCode()))) {
            return;
        }
        Set<String> pools = poolsOffering(curriculum, removed.getCourseCode());
        List<CurriculumCourse> missing = new ArrayList<>();
        for (CurriculumCourse slot : curriculum.getCourses()) {
            if (slot.getPoolKey() == null || !pools.contains(slot.getPoolKey()) || slot.getSemester() <= removed.getSemester()) {
                continue;
            }
            long wanted = curriculum.getCourses().stream()
                    .filter(o -> o.getCode().equals(slot.getCode()) && Objects.equals(o.getPoolKey(), slot.getPoolKey())).count();
            long present = plan.getCourses().stream()
                    .filter(c -> slot.getCode().equals(c.getSlotCode()) && Objects.equals(c.getPoolKey(), slot.getPoolKey())).count();
            boolean here = plan.getCourses().stream().anyMatch(c -> slot.getCode().equals(c.getSlotCode())
                    && Objects.equals(c.getPoolKey(), slot.getPoolKey()) && c.getSemester() == slot.getSemester());
            if (present < wanted && !here) {
                missing.add(slot);
            }
        }
        missing.stream().min(Comparator.comparingInt(CurriculumCourse::getSemester)).ifPresent(slot ->
                plan.addCourse(PlanCourse.fromCurriculum(slot.getSemester(), plan.nextPosition(slot.getSemester()),
                        slot.getCode(), slot.getName(), slot.getEcts(), slot.getType(), slot.getPoolKey())));
    }

    private static Set<String> poolsOffering(Curriculum curriculum, String code) {
        return curriculum.getPoolCourses().stream().filter(p -> p.getCode().equals(code))
                .map(p -> p.getPoolKey()).collect(Collectors.toSet());
    }

    private PlanResponse.CourseResponse addExtra(StudyPlan plan, PlanRequests.AddCourse request, String code) {
        ensureUnique(plan, request.semester(), code, null);
        PlanCourse course = PlanCourse.extra(request.semester(), plan.nextPosition(request.semester()), code,
                request.courseName().trim(), request.ects());
        PlanStatus status = request.status() == null ? PlanStatus.IN_PROGRESS : request.status();
        inheritPassFail(plan, course);
        course.setProgress(status, checkGrade(course, status, request.grade()));
        plan.addCourse(course);
        plans.flush();
        return PlanResponse.CourseResponse.from(course, ungraded.codes());
    }

    public PlanResponse.CourseResponse updateCourse(Long id, PlanRequests.UpdateCourse request) {
        StudyPlan plan = getPlan();
        PlanCourse course = getCourse(plan, id);

        String code = request.courseCode() == null ? course.getCourseCode() : CourseCodes.normalize(request.courseCode());
        String name = request.courseName() == null ? course.getCourseName() : request.courseName().trim();
        int ects = request.ects() == null ? course.getEcts() : request.ects();
        boolean changed = !code.equals(course.getCourseCode()) || !name.equals(course.getCourseName())
                || ects != course.getEcts();
        if (changed) {
            if (!course.isEditable()) {
                throw new ConflictException("Zorunlu müfredat dersinin kodu, adı ve AKTS'si değiştirilemez");
            }
            ensureUnique(plan, course.getSemester(), code, id);
            course.setCourse(code, name, ects);
            inheritPassFail(plan, course);
        }
        LetterGrade grade = request.grade();
        if (request.passFail() != null && request.passFail() == course.isGraded(ungraded.codes())) {
            switchPassFail(plan, code, request.passFail());
            grade = converted(grade, request.passFail());
        }
        course.setProgress(request.status(), checkGrade(course, request.status(), grade));
        course.setSource(CourseSource.MANUAL);
        return PlanResponse.CourseResponse.from(course, ungraded.codes());
    }

    /**
     * Notu FF, FD, NA, W, DD ya da DC olan dersi, seçilen sonraki döneme ekstra satır ("Alıyorum") olarak ekler.
     * GNO'da sonraki dönemdeki alınış "en son" sayılır; eski satır DNO'sunda kalır.
     */
    public PlanResponse.CourseResponse retake(Long id, PlanRequests.Retake request) {
        StudyPlan plan = getPlan();
        PlanCourse course = getCourse(plan, id);
        if (course.getStatus() != PlanStatus.TAKEN || course.getGrade() == null
                || !RETAKE_GRADES.contains(course.getGrade())) {
            throw new ConflictException("Yalnızca FF, FD, NA, W, DD ya da DC notlu dersler tekrar alınabilir");
        }
        int semester = request.semester();
        if (semester <= course.getSemester()) {
            throw new ConflictException("Tekrar, dersin alındığı dönemden sonraki bir döneme eklenmeli");
        }
        return addExtra(plan, new PlanRequests.AddCourse(semester, course.getCourseCode(), course.getCourseName(),
                course.getEcts(), PlanStatus.IN_PROGRESS, null), course.getCourseCode());
    }

    /** Başlangıç yılını kaydeder ya da ({@code null}) siler. */
    public PlanResponse setStartYear(PlanRequests.StartYear request) {
        StudyPlan plan = getPlan();
        plan.setStartYear(request.startYear());
        return toResponse(plan);
    }

    /** Transkriptin plana nasıl işleneceğini gösterir; hiçbir şeyi değiştirmez. */
    @Transactional(readOnly = true)
    public TranscriptImportResponse previewImport(PlanRequests.ImportTranscript request) {
        StudyPlan plan = getPlan();
        return TranscriptImporter.plan(plan, findCurriculum(plan), request.courses(), ungraded.codes(),
                chosenPassFail(plan)).toResponse();
    }

    /** Transkripti plana işler (birleştirerek: transkriptte olmayan satırlar olduğu gibi kalır). */
    public PlanResponse applyImport(PlanRequests.ImportTranscript request) {
        StudyPlan plan = getPlan();
        Curriculum curriculum = findCurriculum(plan);
        Map<String, Boolean> chosen = chosenPassFail(plan); // silinecek satırlardaki seçimler de korunur
        clearTranscriptRows(plan, curriculum); // önceki transkriptin verisi yenisine karışmasın
        plans.flush();
        TranscriptImporter.plan(plan, curriculum, request.courses(), ungraded.codes(), chosen).apply(plan);
        if (request.startYear() != null) {
            plan.setStartYear(request.startYear());
        }
        plans.flush();
        stats.recordOncePerUser(StatMetric.TRANSCRIPT_IMPORT, plan.getOwner().getId());
        return toResponse(plan);
    }

    /** Notsuz derste "Aldım" notsuz gelirse S sayılır; harf notu reddedilir. */
    private LetterGrade checkGrade(PlanCourse course, PlanStatus status, LetterGrade grade) {
        if (status != PlanStatus.TAKEN || course.isGraded(ungraded.codes())) {
            return grade;
        }
        if (grade == null) {
            return LetterGrade.S;
        }
        if (grade != LetterGrade.S && grade != LetterGrade.U) {
            throw new BadRequestException(course.getCourseCode() + " yalnızca S ya da U ile notlanır");
        }
        return grade;
    }

    /** S/U dersin özelliğidir: aynı kodlu bütün satırlar değişir ve notları yeni ölçeğe uyar. */
    private void switchPassFail(StudyPlan plan, String code, boolean passFail) {
        for (PlanCourse c : plan.getCourses()) {
            if (!c.getCourseCode().equals(code)) {
                continue;
            }
            c.setPassFail(passFail); // müfredatla aynı olsa da saklanır: transkript değiştiremesin
            LetterGrade grade = converted(c.getGrade(), passFail);
            c.setProgress(c.getStatus(), passFail && grade == null ? LetterGrade.S : grade);
        }
    }

    /** S/U'ya geçerken harf notu S/U olur; harf notuna dönerken S/U silinir (harf notu yeniden seçilir). */
    private static LetterGrade converted(LetterGrade grade, boolean passFail) {
        if (grade == null) {
            return null;
        }
        if (passFail) {
            return grade.asPassFail();
        }
        return grade == LetterGrade.S || grade == LetterGrade.U ? null : grade;
    }

    /** Öğrencinin menüden seçtiği S/U değerleri, ders koduna göre. */
    private static Map<String, Boolean> chosenPassFail(StudyPlan plan) {
        return plan.getCourses().stream()
                .filter(c -> c.getPassFail() != null)
                .collect(Collectors.toMap(PlanCourse::getCourseCode, PlanCourse::getPassFail, (a, b) -> a));
    }

    /** Yeni satır (tekrar, elle ekleme) aynı dersin S/U bilgisini alır. */
    private static void inheritPassFail(StudyPlan plan, PlanCourse course) {
        plan.getCourses().stream()
                .filter(c -> c != course && c.getCourseCode().equals(course.getCourseCode())
                        && (c.getPassFail() != null || c.getTranscriptPassFail() != null))
                .findFirst()
                .ifPresent(c -> {
                    course.setPassFail(c.getPassFail());
                    course.setTranscriptPassFail(c.getTranscriptPassFail());
                });
    }

    private Curriculum findCurriculum(StudyPlan plan) {
        try {
            return curricula.find(plan.getDepartmentCode(), plan.getCurriculumCode());
        } catch (NotFoundException e) {
            return null; // müfredat verisinden kaldırılmış program: yalnızca zorunlu/ekstra eşleşir
        }
    }

    public void deleteCourse(Long id) {
        StudyPlan plan = getPlan();
        PlanCourse course = getCourse(plan, id);
        if (course.isCurriculumRow()) {
            throw new ConflictException("Müfredat dersleri silinemez; \"Almadım\" olarak işaretleyebilirsiniz");
        }
        plan.removeCourse(course);
        restoreLaterPoolSlot(plan, course);
    }

    private StudyPlan getPlan() {
        return plans.findByOwner(currentUser.get())
                .orElseThrow(() -> new NotFoundException("Henüz bölüm ve müfredat seçilmedi"));
    }

    private static PlanCourse getCourse(StudyPlan plan, Long id) {
        return plan.getCourses().stream()
                .filter(c -> c.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Ders bulunamadı: id=" + id));
    }

    private static void ensureUnique(StudyPlan plan, int semester, String code, Long exceptId) {
        boolean taken = plan.getCourses().stream()
                .anyMatch(c -> c.getSemester() == semester && c.getCourseCode().equals(code)
                        && !Objects.equals(c.getId(), exceptId));
        if (taken) {
            throw new ConflictException("Bu ders bu dönemde zaten var: " + code);
        }
    }

    private PlanResponse toResponse(StudyPlan plan) {
        // Müfredat verisinden tamamen kaldırılmış bir programda kodlar görünür
        Optional<Curriculum> listed = curricula.findListed(plan.getDepartmentCode(), plan.getCurriculumCode());
        String departmentName = listed.map(c -> c.getDepartment().getName()).orElse(plan.getDepartmentCode());
        String curriculumLabel = listed.map(Curriculum::getLabel).orElse(plan.getCurriculumCode());
        Set<String> codes = ungraded.codes();
        return new PlanResponse(plan.getDepartmentCode(), departmentName, plan.getCurriculumCode(), curriculumLabel,
                listed.map(Curriculum::getArea).orElse(null), listed.map(Curriculum::getAreaEn).orElse(null),
                plan.getStartYear(),
                plan.getCourses().stream()
                        .sorted(Comparator.comparingInt(PlanCourse::getSemester)
                                .thenComparingInt(PlanCourse::getPosition))
                        .map(c -> PlanResponse.CourseResponse.from(c, codes))
                        .toList());
    }
}
