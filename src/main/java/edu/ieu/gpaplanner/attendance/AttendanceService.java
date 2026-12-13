package edu.ieu.gpaplanner.attendance;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.common.ConflictException;
import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.plan.PlanCourse;
import edu.ieu.gpaplanner.plan.PlanService;
import edu.ieu.gpaplanner.plan.StudyPlan;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.plan.PlanStatus;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.stats.StatsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Devamsızlık takibi: yalnızca giriş yapanın (ya da misafirin) bu dönem aldığı dersler için. */
@Service
@Transactional
public class AttendanceService {

    private final PlanService plan;
    private final StudyPlanRepository plans;
    private final AttendanceSettingRepository settings;
    private final AbsenceRepository absences;
    private final Clock clock;
    private final StatsService stats;

    public AttendanceService(PlanService plan, AttendanceSettingRepository settings, AbsenceRepository absences,
            Clock clock, StatsService stats, StudyPlanRepository plans) {
        this.plans = plans;
        this.stats = stats;
        this.plan = plan;
        this.settings = settings;
        this.absences = absences;
        this.clock = clock;
    }

    public AttendanceResponses.Overview overview() {
        List<PlanCourse> courses = currentCourses();
        List<Long> ids = courses.stream().map(PlanCourse::getId).toList();
        Map<Long, AttendanceSetting> byCourse = settings.findByCourse_IdIn(ids).stream()
                .collect(Collectors.toMap(AttendanceSetting::getCourseId, Function.identity()));
        Map<Long, List<Absence>> entries = absences.findByCourse_IdInOrderByDateDescIdDesc(ids).stream()
                .collect(Collectors.groupingBy(Absence::getCourseId));
        return new AttendanceResponses.Overview(courses.stream()
                .map(c -> toResponse(c, byCourse.get(c.getId()), entries.getOrDefault(c.getId(), List.of())))
                .toList());
    }

    public AttendanceResponses.Settings getSettings(Long courseId) {
        currentCourse(courseId);
        return settings.findByCourse_Id(courseId).map(AttendanceResponses.Settings::from)
                .orElseThrow(() -> new NotFoundException("Bu dersin devam ayarı henüz girilmedi"));
    }

    public AttendanceResponses.Settings saveSettings(Long courseId, AttendanceRequests.Settings request) {
        PlanCourse course = currentCourse(courseId);
        if (request.theoryHours() + request.practiceHours() == 0) {
            throw new BadRequestException("Haftalık en az 1 saat girilmeli");
        }
        AttendanceSetting setting = settings.findByCourse_Id(courseId).orElseGet(() -> new AttendanceSetting(course));
        setting.update(request.theoryHours(), request.practiceHours(),
                orDefault(request.weeks(), AttendanceSetting.DEFAULT_WEEKS),
                orDefault(request.theoryLimit(), AttendanceSetting.DEFAULT_THEORY_LIMIT),
                orDefault(request.practiceLimit(), AttendanceSetting.DEFAULT_PRACTICE_LIMIT),
                request.theoryAllowance(), request.practiceAllowance(),
                request.schedule() == null ? List.of() : request.schedule());
        return AttendanceResponses.Settings.from(settings.save(setting));
    }

    public AttendanceResponses.Entry addAbsence(Long courseId, AttendanceRequests.NewAbsence request) {
        PlanCourse course = currentCourse(courseId);
        AttendanceSetting setting = settings.findByCourse_Id(courseId)
                .orElseThrow(() -> new ConflictException("Önce dersin haftalık saatini girmelisin"));
        validate(setting, request);
        Absence saved = absences.save(new Absence(course, request.date(), request.hours(), request.kind()));
        stats.record(StatMetric.ATTENDANCE_LOG, null);
        return AttendanceResponses.Entry.from(saved);
    }

    /**
     * Bildirimdeki "Gitmedim": oturum yerine gönderilen tek kullanımlık anahtarla gelir, bu yüzden ders verilen
     * kullanıcının planında aranır. O gün o tür için kayıt varsa ikinci kez eklenmez.
     */
    public void addFromReminder(AppUser owner, Long courseId, AttendanceRequests.NewAbsence request) {
        PlanCourse course = plans.findByOwner(owner).map(StudyPlan::getCourses).orElse(List.of()).stream()
                .filter(c -> c.getId().equals(courseId) && c.getStatus() == PlanStatus.IN_PROGRESS)
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Bu dönem aldığın dersler arasında bulunamadı"));
        AttendanceSetting setting = settings.findByCourse_Id(courseId)
                .orElseThrow(() -> new ConflictException("Önce dersin haftalık saatini girmelisin"));
        validate(setting, request);
        boolean marked = absences.findByCourse_IdInOrderByDateDescIdDesc(List.of(courseId)).stream()
                .anyMatch(a -> a.getDate().equals(request.date()) && a.getKind() == request.kind());
        if (!marked) {
            absences.save(new Absence(course, request.date(), request.hours(), request.kind()));
            stats.record(StatMetric.ATTENDANCE_LOG, null);
        }
    }

    public AttendanceResponses.Entry updateAbsence(Long id, AttendanceRequests.NewAbsence request) {
        Absence absence = ownAbsence(id);
        AttendanceSetting setting = settings.findByCourse_Id(absence.getCourseId())
                .orElseThrow(() -> new ConflictException("Önce dersin haftalık saatini girmelisin"));
        validate(setting, request);
        absence.update(request.date(), request.hours(), request.kind());
        return AttendanceResponses.Entry.from(absence);
    }

    public void deleteAbsence(Long id) {
        absences.delete(ownAbsence(id));
    }

    private Absence ownAbsence(Long id) {
        List<Long> ids = plan.findCourses().stream().map(PlanCourse::getId).toList();
        return absences.findById(id)
                .filter(a -> ids.contains(a.getCourseId()))
                .orElseThrow(() -> new NotFoundException("Devamsızlık kaydı bulunamadı"));
    }

    private void validate(AttendanceSetting setting, AttendanceRequests.NewAbsence request) {
        int weekly = request.kind() == AbsenceKind.THEORY ? setting.getTheoryHours() : setting.getPracticeHours();
        if (weekly == 0) {
            throw new BadRequestException("Bu derste seçtiğin türde haftalık saat yok");
        }
        if (request.date().isAfter(LocalDate.now(clock.withZone(StatsService.ZONE)))) {
            throw new BadRequestException("İleri bir tarih için devamsızlık girilemez");
        }
    }

    private List<PlanCourse> currentCourses() {
        return plan.findCourses().stream()
                .filter(c -> c.getStatus() == PlanStatus.IN_PROGRESS)
                .sorted(Comparator.comparingInt(PlanCourse::getSemester).thenComparingInt(PlanCourse::getPosition))
                .toList();
    }

    private PlanCourse currentCourse(Long id) {
        return currentCourses().stream().filter(c -> c.getId().equals(id)).findFirst()
                .orElseThrow(() -> new NotFoundException("Bu dönem aldığın dersler arasında bulunamadı"));
    }

    private static int orDefault(Integer value, int fallback) {
        return value == null ? fallback : value;
    }

    private static AttendanceResponses.Course toResponse(PlanCourse course, AttendanceSetting setting,
            List<Absence> entries) {
        AttendanceResponses.Allowance theory = null;
        AttendanceResponses.Allowance practice = null;
        if (setting != null) {
            theory = AttendanceCalculator.allowance(setting.getTheoryHours(), setting.getWeeks(),
                    setting.getTheoryLimit(), setting.getTheoryAllowance(), used(entries, AbsenceKind.THEORY));
            practice = AttendanceCalculator.allowance(setting.getPracticeHours(), setting.getWeeks(),
                    setting.getPracticeLimit(), setting.getPracticeAllowance(), used(entries, AbsenceKind.PRACTICE));
        }
        AttendanceStatus status = toResponseStatus(theory, practice);
        return new AttendanceResponses.Course(course.getId(), course.getCourseCode(), course.getCourseName(),
                course.getEcts(), setting == null ? null : AttendanceResponses.Settings.from(setting), theory,
                practice, status, entries.stream().map(AttendanceResponses.Entry::from).toList());
    }

    /** Dersin en kötü devam durumu; haftalık saat yoksa null. */
    public static AttendanceStatus status(AttendanceSetting setting, List<Absence> entries) {
        return toResponseStatus(
                AttendanceCalculator.allowance(setting.getTheoryHours(), setting.getWeeks(), setting.getTheoryLimit(),
                        setting.getTheoryAllowance(), used(entries, AbsenceKind.THEORY)),
                AttendanceCalculator.allowance(setting.getPracticeHours(), setting.getWeeks(),
                        setting.getPracticeLimit(), setting.getPracticeAllowance(), used(entries, AbsenceKind.PRACTICE)));
    }

    private static AttendanceStatus toResponseStatus(AttendanceResponses.Allowance theory,
            AttendanceResponses.Allowance practice) {
        return Stream.of(theory, practice)
                .filter(Objects::nonNull)
                .map(AttendanceResponses.Allowance::status)
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    private static int used(List<Absence> entries, AbsenceKind kind) {
        return entries.stream().filter(a -> a.getKind() == kind).mapToInt(Absence::getHours).sum();
    }
}
