package edu.ieu.gpaplanner.push;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import edu.ieu.gpaplanner.attendance.Absence;
import edu.ieu.gpaplanner.attendance.AbsenceKind;
import edu.ieu.gpaplanner.attendance.AbsenceRepository;
import edu.ieu.gpaplanner.attendance.AttendanceService;
import edu.ieu.gpaplanner.attendance.AttendanceSetting;
import edu.ieu.gpaplanner.attendance.AttendanceSettingRepository;
import edu.ieu.gpaplanner.attendance.AttendanceStatus;
import edu.ieu.gpaplanner.attendance.ClassSession;
import edu.ieu.gpaplanner.exam.CalendarService;
import edu.ieu.gpaplanner.exam.Exam;
import edu.ieu.gpaplanner.exam.ExamRepository;
import edu.ieu.gpaplanner.exam.ExamType;
import edu.ieu.gpaplanner.gradecalc.GradeCalcSetup;
import edu.ieu.gpaplanner.gradecalc.GradeCalcSetupRepository;
import edu.ieu.gpaplanner.plan.PlanCourse;
import edu.ieu.gpaplanner.plan.PlanStatus;
import edu.ieu.gpaplanner.plan.StudyPlan;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Bir kullanıcının şu anda gönderilmesi gereken bildirimlerini hesaplar. Her bildirimin bir başlangıç ve son anı
 * vardır: sunucu yeniden başlarsa ya da sessiz saat araya girerse süre dolmadan yine gönderilir, dolduysa atlanır.
 * Saatler İstanbul saatidir.
 */
@Component
public class PushPlanner {

    static final LocalTime EXAM_EVE = LocalTime.of(19, 0);
    static final LocalTime EXAM_MORNING = LocalTime.of(8, 0);
    static final LocalTime GRADE_TIME = LocalTime.of(12, 0);
    /** "Bir kez" gönderilen bildirimlerin kayıttaki tarihi. */
    static final LocalDate ONCE = LocalDate.EPOCH;

    /** @param absence yalnızca ders hatırlatmasında dolu */
    record Due(PushType type, String sourceKey, LocalDate date, Duration ttl, Function<Boolean, Text> text,
            String url, String tag, Lesson absence) {
    }

    record Text(String title, String body) {
    }

    record Lesson(Long courseId, AbsenceKind kind, int hours, String token) {
    }

    /** Art arda gelen ders saatleri tek derstir. */
    record Block(LocalTime start, AbsenceKind kind, int hours) {
    }

    private final StudyPlanRepository plans;
    private final AttendanceSettingRepository settings;
    private final AbsenceRepository absences;
    private final ExamRepository exams;
    private final GradeCalcSetupRepository setups;
    private final JsonMapper json;
    private final SecureRandom random = new SecureRandom();

    public PushPlanner(StudyPlanRepository plans, AttendanceSettingRepository settings, AbsenceRepository absences,
            ExamRepository exams, GradeCalcSetupRepository setups, JsonMapper json) {
        this.plans = plans;
        this.settings = settings;
        this.absences = absences;
        this.exams = exams;
        this.setups = setups;
        this.json = json;
    }

    /** Çağıranın işlemi içinde çalışır (ders programı tembel yüklenir). */
    List<Due> due(AppUser user, PushPreferences.Values preferences, LocalDateTime now) {
        List<PlanCourse> courses = plans.findByOwner(user).map(StudyPlan::getCourses).orElse(List.of()).stream()
                .filter(c -> c.getStatus() == PlanStatus.IN_PROGRESS)
                .toList();
        List<Due> due = new ArrayList<>();
        if (courses.isEmpty()) {
            return due;
        }
        List<Long> ids = courses.stream().map(PlanCourse::getId).toList();
        Map<Long, AttendanceSetting> byCourse = settings.findByCourse_IdIn(ids).stream()
                .collect(Collectors.toMap(AttendanceSetting::getCourseId, Function.identity()));
        if (preferences.classReminder()) {
            classes(courses, byCourse, preferences.leadMinutes(), now, due);
        }
        if (preferences.attendanceWarning()) {
            attendance(courses, byCourse, ids, due);
        }
        if (preferences.examReminder() || preferences.gradeReminder()) {
            exams(preferences, ids, now, due);
        }
        return due;
    }

    private void classes(List<PlanCourse> courses, Map<Long, AttendanceSetting> byCourse, int lead,
            LocalDateTime now, List<Due> due) {
        // Gece yarısından hemen sonraki dersin hatırlatması bir önceki güne düşebilir
        for (LocalDate date : List.of(now.toLocalDate(), now.toLocalDate().plusDays(1))) {
            CalendarService.Term term = CalendarService.Term.of(date);
            if (date.isBefore(term.start()) || date.isAfter(term.end())) {
                continue;
            }
            for (PlanCourse course : courses) {
                AttendanceSetting setting = byCourse.get(course.getId());
                if (setting == null) {
                    continue;
                }
                for (Block block : blocks(setting.getSchedule(), date)) {
                    LocalDateTime start = date.atTime(block.start());
                    if (now.isBefore(start.minusMinutes(lead)) || !now.isBefore(start)) {
                        continue;
                    }
                    due.add(classDue(course, block, date, Duration.between(now, start)));
                }
            }
        }
    }

    static List<Block> blocks(List<ClassSession> schedule, LocalDate date) {
        List<Block> blocks = new ArrayList<>();
        List<ClassSession> sessions = schedule.stream()
                .filter(s -> s.day() == date.getDayOfWeek())
                .sorted(Comparator.comparing(ClassSession::kind).thenComparing(ClassSession::start))
                .toList();
        for (ClassSession s : sessions) {
            Block last = blocks.isEmpty() ? null : blocks.getLast();
            // Ders saatleri arasındaki teneffüs en fazla 20 dakika sayılır
            if (last != null && last.kind() == s.kind()
                    && Duration.between(last.start(), s.start()).toMinutes() <= last.hours() * 60L + 20) {
                blocks.set(blocks.size() - 1, new Block(last.start(), last.kind(), last.hours() + s.hours()));
            } else {
                blocks.add(new Block(s.start(), s.kind(), s.hours()));
            }
        }
        return blocks;
    }

    private Due classDue(PlanCourse course, Block block, LocalDate date, Duration ttl) {
        String key = course.getId() + ":" + block.kind() + ":" + block.start();
        String code = course.getCourseCode();
        boolean practice = block.kind() == AbsenceKind.PRACTICE;
        byte[] token = new byte[32];
        random.nextBytes(token);
        return new Due(PushType.CLASS, key, date, ttl, english -> english
                ? new Text("%s at %02d:%02d".formatted(code, block.start().getHour(), block.start().getMinute()),
                        "%s (%s) starts soon.".formatted(code, practice ? "Lab" : "Lecture"))
                : new Text("Ders hatırlatması", "%s %s (%s) dersin var".formatted(PushTexts.at(block.start()), code,
                        practice ? "Uygulama" : "Teorik")),
                "/devamsizlik", "class-" + key,
                new Lesson(course.getId(), block.kind(), block.hours(),
                        Base64.getUrlEncoder().withoutPadding().encodeToString(token)));
    }

    private void attendance(List<PlanCourse> courses, Map<Long, AttendanceSetting> byCourse, List<Long> ids,
            List<Due> due) {
        Map<Long, List<Absence>> entries = absences.findByCourse_IdInOrderByDateDescIdDesc(ids).stream()
                .collect(Collectors.groupingBy(Absence::getCourseId));
        for (PlanCourse course : courses) {
            AttendanceSetting setting = byCourse.get(course.getId());
            if (setting == null) {
                continue;
            }
            AttendanceStatus status = AttendanceService.status(setting,
                    entries.getOrDefault(course.getId(), List.of()));
            if (status != AttendanceStatus.SON_HAK && status != AttendanceStatus.NA_RISKI) {
                continue;
            }
            String code = course.getCourseCode();
            boolean na = status == AttendanceStatus.NA_RISKI;
            due.add(new Due(PushType.ATTENDANCE, course.getId() + ":" + status, ONCE, Duration.ofDays(1),
                    english -> english
                            ? new Text(code + (na ? ": risk of NA" : ": last absences left"), na
                                    ? "You have exceeded the absence limit."
                                    : "You have used more than 80% of your absence allowance.")
                            : new Text(code + (na ? ": NA riski" : ": son hak"), na
                                    ? "Devamsızlık sınırını aştın."
                                    : "Devamsızlık hakkının %80'inden fazlasını kullandın."),
                    "/devamsizlik", "attendance-" + course.getId(), null));
        }
    }

    private void exams(PushPreferences.Values preferences, List<Long> ids, LocalDateTime now, List<Due> due) {
        Map<Long, GradeCalcSetup> byCourse = setups.findByCourse_IdIn(ids).stream()
                .collect(Collectors.toMap(GradeCalcSetup::getCourseId, Function.identity()));
        for (Exam exam : exams.findByCourse_IdIn(ids)) {
            LocalDate date = exam.getDate();
            if (preferences.examReminder()) {
                examDue(exam, ":before", date.minusDays(1).atTime(EXAM_EVE), date.atStartOfDay(), false, now, due);
                LocalTime last = exam.getTime() != null && exam.getTime().isAfter(EXAM_MORNING)
                        ? exam.getTime() : LocalTime.of(18, 0);
                examDue(exam, ":day", date.atTime(EXAM_MORNING), date.atTime(last), true, now, due);
            }
            if (preferences.gradeReminder()) {
                LocalDateTime from = date.plusDays(7).atTime(GRADE_TIME);
                if (!now.isBefore(from) && now.isBefore(from.plusDays(7))
                        && needsScore(exam.getType(), byCourse.get(exam.getCourse().getId()))) {
                    String code = exam.getCourse().getCourseCode();
                    due.add(new Due(PushType.GRADE, exam.getId().toString(), date, Duration.ofDays(1),
                            english -> english
                                    ? new Text(code + ": enter your score",
                                            "Add your exam score to the grade calculator.")
                                    : new Text(code + ": notunu gir", "Sınav notunu not hesaplayıcıya ekle."),
                            "/not-hesaplayici", "grade-" + exam.getId(), null));
                }
            }
        }
    }

    private static void examDue(Exam exam, String suffix, LocalDateTime from, LocalDateTime until, boolean today,
            LocalDateTime now, List<Due> due) {
        if (now.isBefore(from) || !now.isBefore(until)) {
            return;
        }
        String code = exam.getCourse().getCourseCode();
        ExamType type = exam.getType();
        LocalTime time = exam.getTime();
        String clock = time == null ? "" : " %02d:%02d".formatted(time.getHour(), time.getMinute());
        String place = exam.getLocation() == null ? "" : " · " + exam.getLocation();
        due.add(new Due(PushType.EXAM, exam.getId() + suffix, exam.getDate(), Duration.between(now, until),
                english -> new Text(code + " " + type.label(english),
                        (english ? (today ? "Today" : "Tomorrow") : (today ? "Bugün" : "Yarın")) + clock + place),
                "/sinav-takvimi", "exam-" + exam.getId(), null));
    }

    /** Bu sınavın notu hesaplayıcıda eksik mi (frontend/src/exams.ts'teki matchComponent ve needsScore ile aynı). */
    private boolean needsScore(ExamType type, GradeCalcSetup setup) {
        if (type == ExamType.OTHER) {
            return false;
        }
        if (setup == null) {
            return true;
        }
        String wanted = type == ExamType.MIDTERM2 ? "MIDTERM" : type.name();
        int skip = type == ExamType.MIDTERM2 ? 1 : 0;
        try {
            for (JsonNode component : json.readTree(setup.getData()).path("components")) {
                if (wanted.equals(component.path("type").asString("")) && skip-- == 0) {
                    JsonNode items = component.path("items");
                    if (items.isArray()) {
                        return items.valueStream().allMatch(JsonNode::isNull);
                    }
                    return !component.path("score").isNumber();
                }
            }
        } catch (RuntimeException e) {
            return false;
        }
        return false;
    }
}
