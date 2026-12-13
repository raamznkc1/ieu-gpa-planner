package edu.ieu.gpaplanner.exam;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import edu.ieu.gpaplanner.attendance.AbsenceKind;
import edu.ieu.gpaplanner.attendance.AttendanceSetting;
import edu.ieu.gpaplanner.attendance.AttendanceSettingRepository;
import edu.ieu.gpaplanner.attendance.ClassSession;
import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.plan.PlanCourse;
import edu.ieu.gpaplanner.plan.PlanStatus;
import edu.ieu.gpaplanner.plan.StudyPlan;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.AppUserRepository;
import edu.ieu.gpaplanner.user.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Sınavları (ve istenirse haftalık dersleri) takvim dosyasına çevirir; abonelik bağlantısını yönetir. */
@Service
@Transactional
public class CalendarService {

    private static final int EXAM_MINUTES = 120;

    private final StudyPlanRepository plans;
    private final ExamRepository exams;
    private final AttendanceSettingRepository attendance;
    private final AppUserRepository users;
    private final CurrentUser currentUser;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public CalendarService(StudyPlanRepository plans, ExamRepository exams, AttendanceSettingRepository attendance,
            AppUserRepository users, CurrentUser currentUser, Clock clock) {
        this.plans = plans;
        this.exams = exams;
        this.attendance = attendance;
        this.users = users;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    /** İndirilecek dosya (misafir de indirebilir). */
    public String download(boolean classes, boolean english, LocalDate until) {
        return build(currentUser.get(), classes, english, until);
    }

    /** Abonelik: kimlik adresteki anahtardır. */
    public String feed(String token, boolean classes, boolean english) {
        AppUser user = users.findByCalendarToken(token)
                .orElseThrow(() -> new NotFoundException("Takvim bulunamadı"));
        return build(user, classes, english, null);
    }

    public String token() {
        return currentUser.getRegistered().getCalendarToken();
    }

    /** Yeni anahtar; eskisiyle kurulan abonelikler çalışmaz olur. */
    public String renewToken() {
        AppUser user = users.findById(currentUser.getRegistered().getId()).orElseThrow();
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        user.setCalendarToken(Base64.getUrlEncoder().withoutPadding().encodeToString(bytes));
        return user.getCalendarToken();
    }

    private String build(AppUser user, boolean classes, boolean english, LocalDate until) {
        List<PlanCourse> courses = plans.findByOwner(user).map(StudyPlan::getCourses).orElse(List.of()).stream()
                .filter(c -> c.getStatus() == PlanStatus.IN_PROGRESS)
                .toList();
        List<Long> ids = courses.stream().map(PlanCourse::getId).toList();
        List<ICalendar.Event> events = new ArrayList<>(exams.findByCourse_IdIn(ids).stream()
                .sorted(ExamService.ORDER)
                .map(e -> exam(e, english))
                .toList());
        if (classes) {
            events.addAll(classes(courses, ids, english, until));
        }
        return ICalendar.write(english ? "Exam Calendar" : "Sınav Takvimi", events, clock.instant());
    }

    private static ICalendar.Event exam(Exam e, boolean english) {
        String description = e.getCourse().getCourseName() + (e.getNote() == null ? "" : "\n" + e.getNote());
        // Saatsiz sınav tüm gün sayılır: bir gün önce saat 09.00'da hatırlatılır
        List<String> alarms = e.getTime() == null ? List.of("-PT15H") : List.of("-P1D", "-PT1H");
        return new ICalendar.Event("exam-" + e.getId() + "@ieugpa.app",
                e.getCourse().getCourseCode() + " " + e.getType().label(english), e.getLocation(), description,
                e.getDate(), e.getTime(), EXAM_MINUTES, null, alarms);
    }

    /** Devamsızlık takibindeki ders programı, dönem sonuna kadar haftalık. */
    private List<ICalendar.Event> classes(List<PlanCourse> courses, List<Long> ids, boolean english, LocalDate until) {
        Term term = Term.of(LocalDate.now(clock.withZone(ICalendar.ZONE)));
        LocalDate end = until != null ? until : term.end();
        Map<Long, AttendanceSetting> settings = attendance.findByCourse_IdIn(ids).stream()
                .collect(Collectors.toMap(AttendanceSetting::getCourseId, Function.identity()));
        List<ICalendar.Event> events = new ArrayList<>();
        for (PlanCourse course : courses) {
            AttendanceSetting setting = settings.get(course.getId());
            if (setting == null) {
                continue;
            }
            List<ClassSession> schedule = setting.getSchedule();
            for (int i = 0; i < schedule.size(); i++) {
                ClassSession s = schedule.get(i);
                LocalDate first = term.start().with(TemporalAdjusters.nextOrSame(s.day()));
                if (first.isAfter(end)) {
                    continue;
                }
                String kind = s.kind() == AbsenceKind.PRACTICE
                        ? (english ? "Lab" : "Uygulama")
                        : (english ? "Lecture" : "Ders");
                events.add(new ICalendar.Event("class-" + course.getId() + "-" + i + "@ieugpa.app",
                        course.getCourseCode() + " " + kind, null, course.getCourseName(), first, s.start(),
                        s.hours() * 60, end, List.of()));
            }
        }
        return events;
    }

    /** Takvime göre yaklaşık ders dönemi (frontend/src/exams.ts'teki termEnd ile aynı tutulmalı). */
    public record Term(LocalDate start, LocalDate end) {

        public static Term of(LocalDate today) {
            int year = today.getYear();
            int month = today.getMonthValue();
            if (month >= 9 || month == 1) {
                int fall = month == 1 ? year - 1 : year;
                return new Term(LocalDate.of(fall, 9, 21), LocalDate.of(fall + 1, 1, 8));
            }
            if (month <= 6) {
                return new Term(LocalDate.of(year, 2, 15), LocalDate.of(year, 6, 5));
            }
            return new Term(LocalDate.of(year, 7, 1), LocalDate.of(year, 8, 20));
        }
    }
}
