package edu.ieu.gpaplanner.exam;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.common.CourseCodes;
import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.plan.PlanCourse;
import edu.ieu.gpaplanner.plan.PlanService;
import edu.ieu.gpaplanner.plan.PlanStatus;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.stats.StatsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Sınav kayıtları: yalnızca giriş yapanın (ya da misafirin) bu dönem aldığı dersler için. */
@Service
@Transactional
public class ExamService {

    static final int MAX_EXAMS = 200;

    /** Tarih sırası; aynı günde saati girilmemiş olan sona. */
    static final Comparator<Exam> ORDER = Comparator.comparing(Exam::getDate)
            .thenComparing(Exam::getTime, Comparator.nullsLast(Comparator.<LocalTime>naturalOrder()))
            .thenComparing(Exam::getId);

    private static final Comparator<ExamController.ExamResponse> RESPONSE_ORDER = Comparator
            .comparing(ExamController.ExamResponse::date)
            .thenComparing(ExamController.ExamResponse::time, Comparator.nullsLast(Comparator.<LocalTime>naturalOrder()))
            .thenComparing(ExamController.ExamResponse::id, Comparator.reverseOrder());

    private final PlanService plan;
    private final ExamRepository exams;
    private final OfficialExamRepository official;
    private final StatsService stats;

    public ExamService(PlanService plan, ExamRepository exams, OfficialExamRepository official, StatsService stats) {
        this.stats = stats;
        this.plan = plan;
        this.exams = exams;
        this.official = official;
    }

    public List<ExamController.ExamResponse> list() {
        return forCourses(currentCourses());
    }

    /**
     * Verilen (bu dönem alınan) derslerin sınavları: öğrencinin kendi eklediklerine resmî programdaki satırlar
     * eklenir. Öğrenci aynı ders ve türde kendi sınavını girdiyse resmî satır gizlenir.
     */
    List<ExamController.ExamResponse> forCourses(List<PlanCourse> courses) {
        List<Exam> own = currentExams(courses);
        List<ExamController.ExamResponse> all = new ArrayList<>(own.stream().map(ExamController.ExamResponse::from).toList());
        Set<String> ownKeys = own.stream().map(e -> e.getCourse().getId() + "/" + e.getType()).collect(Collectors.toSet());
        Map<String, PlanCourse> byCode = new HashMap<>();
        courses.forEach(c -> byCode.putIfAbsent(CourseCodes.normalizeSpaced(c.getCourseCode()), c));
        for (OfficialExam o : official.findByCourseCodeIn(byCode.keySet())) {
            PlanCourse course = byCode.get(o.getCourseCode());
            if (!ownKeys.contains(course.getId() + "/" + o.getType())) {
                all.add(ExamController.ExamResponse.from(o, course));
            }
        }
        all.sort(RESPONSE_ORDER);
        return all;
    }

    public ExamController.ExamResponse create(ExamController.ExamRequest request) {
        List<PlanCourse> courses = currentCourses();
        PlanCourse course = find(courses, request.courseId());
        if (currentExams(courses).size() >= MAX_EXAMS) {
            throw new BadRequestException("Daha fazla sınav eklenemez");
        }
        stats.record(StatMetric.EXAM_ADD, null);
        return save(new Exam(course), course, request);
    }

    public ExamController.ExamResponse update(Long id, ExamController.ExamRequest request) {
        List<PlanCourse> courses = currentCourses();
        return save(findExam(courses, id), find(courses, request.courseId()), request);
    }

    public void delete(Long id) {
        exams.delete(findExam(currentCourses(), id));
    }

    private ExamController.ExamResponse save(Exam exam, PlanCourse course, ExamController.ExamRequest request) {
        exam.update(course, request.type(), request.date(), request.time(), request.location(), request.note());
        return ExamController.ExamResponse.from(exams.save(exam));
    }

    private List<PlanCourse> currentCourses() {
        return plan.findCourses().stream().filter(c -> c.getStatus() == PlanStatus.IN_PROGRESS).toList();
    }

    private List<Exam> currentExams(List<PlanCourse> courses) {
        return exams.findByCourse_IdIn(courses.stream().map(PlanCourse::getId).toList()).stream()
                .sorted(ORDER)
                .toList();
    }

    private static PlanCourse find(List<PlanCourse> courses, Long courseId) {
        return courses.stream().filter(c -> c.getId().equals(courseId)).findFirst()
                .orElseThrow(() -> new NotFoundException("Ders bulunamadı"));
    }

    private Exam findExam(List<PlanCourse> courses, Long id) {
        return currentExams(courses).stream().filter(e -> e.getId().equals(id)).findFirst()
                .orElseThrow(() -> new NotFoundException("Sınav bulunamadı"));
    }
}
