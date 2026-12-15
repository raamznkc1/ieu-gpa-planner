package edu.ieu.gpaplanner.exam;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.common.CourseCodes;
import edu.ieu.gpaplanner.security.AdminAccess;
import edu.ieu.gpaplanner.user.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Yönetici: resmî sınav programı. PDF tarayıcıda okunur; buraya yalnızca ayıklanmış satırlar gelir.
 * Yükleme, aynı türdeki (vize ya da final) önceki programın yerine geçer.
 */
@RestController
@RequestMapping("/api/admin/exams")
public class OfficialExamAdminController {

    static final int MAX_ROWS = 2000;

    public record Row(
            @NotBlank @Size(max = 20) String courseCode,
            @NotNull LocalDate date,
            LocalTime time,
            @Size(max = Exam.MAX_LOCATION) String location) {
    }

    public record Upload(@NotNull ExamType type, @NotEmpty @Size(max = MAX_ROWS) List<@Valid Row> rows) {
    }

    public record RowView(Long id, String courseCode, ExamType type, LocalDate date, LocalTime time, String location) {

        static RowView of(OfficialExam e) {
            return new RowView(e.getId(), e.getCourseCode(), e.getType(), e.getDate(), e.getTime(), e.getLocation());
        }
    }

    private final OfficialExamRepository repository;
    private final CurrentUser currentUser;
    private final AdminAccess admins;

    public OfficialExamAdminController(OfficialExamRepository repository, CurrentUser currentUser, AdminAccess admins) {
        this.repository = repository;
        this.currentUser = currentUser;
        this.admins = admins;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<RowView> list() {
        admins.require(currentUser.get());
        return repository.findAllByOrderByDateAscTimeAscCourseCodeAsc().stream().map(RowView::of).toList();
    }

    @PutMapping
    @Transactional
    public List<RowView> replace(@Valid @RequestBody Upload upload) {
        admins.require(currentUser.get());
        if (upload.type() != ExamType.MIDTERM && upload.type() != ExamType.FINAL) {
            throw new BadRequestException("Yalnızca vize ya da final programı yüklenebilir");
        }
        repository.deleteByType(upload.type());
        repository.flush();
        repository.saveAll(upload.rows().stream()
                .map(r -> new OfficialExam(CourseCodes.normalizeSpaced(r.courseCode()), upload.type(), r.date(), r.time(),
                        r.location()))
                .toList());
        return list();
    }

    @DeleteMapping("/{type}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable ExamType type) {
        admins.require(currentUser.get());
        repository.deleteByType(type);
    }
}
