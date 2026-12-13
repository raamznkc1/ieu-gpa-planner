package edu.ieu.gpaplanner.exam;

import java.time.LocalTime;
import java.util.Comparator;
import java.util.List;

import edu.ieu.gpaplanner.common.BadRequestException;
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

    private final PlanService plan;
    private final ExamRepository exams;
    private final StatsService stats;

    public ExamService(PlanService plan, ExamRepository exams, StatsService stats) {
        this.stats = stats;
        this.plan = plan;
        this.exams = exams;
    }

    public List<ExamController.ExamResponse> list() {
        return currentExams(currentCourses()).stream().map(ExamController.ExamResponse::from).toList();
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
