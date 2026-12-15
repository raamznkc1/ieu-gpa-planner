package edu.ieu.gpaplanner.exam;

import java.net.URI;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import edu.ieu.gpaplanner.plan.PlanCourse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Sınav takvimi (/api/exams). */
@RestController
@RequestMapping("/api/exams")
public class ExamController {

    public record ExamRequest(
            @NotNull(message = "Ders zorunludur") Long courseId,
            @NotNull(message = "Tür zorunludur") ExamType type,
            @NotNull(message = "Tarih zorunludur") LocalDate date,
            LocalTime time,
            @Size(max = Exam.MAX_LOCATION, message = "Yer en fazla 100 karakter olabilir") String location,
            @Size(max = Exam.MAX_NOTE, message = "Not en fazla 500 karakter olabilir") String note) {
    }

    public record ExamResponse(Long id, Long courseId, String courseCode, String courseName, ExamType type,
            LocalDate date, LocalTime time, String location, String note, boolean official) {

        static ExamResponse from(Exam e) {
            return new ExamResponse(e.getId(), e.getCourse().getId(), e.getCourse().getCourseCode(),
                    e.getCourse().getCourseName(), e.getType(), e.getDate(), e.getTime(), e.getLocation(), e.getNote(),
                    false);
        }

        /** Resmî programdan gelen satır: kimliği eksi (sunucudaki kimliğin tersi), düzenlenemez. */
        static ExamResponse from(OfficialExam e, PlanCourse course) {
            return new ExamResponse(-e.getId(), course.getId(), course.getCourseCode(), course.getCourseName(),
                    e.getType(), e.getDate(), e.getTime(), e.getLocation(), null, true);
        }
    }

    private final ExamService service;

    public ExamController(ExamService service) {
        this.service = service;
    }

    @GetMapping
    public List<ExamResponse> list() {
        return service.list();
    }

    @PostMapping
    public ResponseEntity<ExamResponse> create(@Valid @RequestBody ExamRequest request) {
        ExamResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/exams/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public ExamResponse update(@PathVariable Long id, @Valid @RequestBody ExamRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
