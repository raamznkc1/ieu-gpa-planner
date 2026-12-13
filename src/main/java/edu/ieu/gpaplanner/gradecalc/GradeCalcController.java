package edu.ieu.gpaplanner.gradecalc;

import java.util.List;

import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.plan.PlanCourse;
import edu.ieu.gpaplanner.plan.PlanService;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.AppUserRepository;
import edu.ieu.gpaplanner.user.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Ders notu hesaplayıcının kayıtları (/api/grade-calc); hesap arayüzde yapılır. Misafirinki tarayıcıda durur. */
@RestController
@RequestMapping("/api/grade-calc")
@Transactional
public class GradeCalcController {

    public record Setup(Long courseId, String data) {
    }

    /** defaultTable: kullanıcının kendi harf tablosu (yoksa null). */
    public record Overview(List<Setup> setups, String defaultTable) {
    }

    public record SetupRequest(@NotBlank @Size(max = GradeCalcSetup.MAX_DATA) String data) {
    }

    public record TableRequest(@NotBlank @Size(max = AppUser.MAX_GRADE_TABLE) String table) {
    }

    private final PlanService plan;
    private final GradeCalcSetupRepository setups;
    private final AppUserRepository users;
    private final CurrentUser currentUser;

    public GradeCalcController(PlanService plan, GradeCalcSetupRepository setups, AppUserRepository users,
            CurrentUser currentUser) {
        this.plan = plan;
        this.setups = setups;
        this.users = users;
        this.currentUser = currentUser;
    }

    @GetMapping
    public Overview overview() {
        AppUser user = currentUser.getRegistered();
        List<Long> ids = plan.findCourses().stream().map(PlanCourse::getId).toList();
        return new Overview(setups.findByCourse_IdIn(ids).stream()
                .map(s -> new Setup(s.getCourseId(), s.getData()))
                .toList(), user.getGradeTable());
    }

    @PutMapping("/courses/{courseId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long courseId, @Valid @RequestBody SetupRequest request) {
        currentUser.getRegistered();
        PlanCourse course = plan.findCourses().stream().filter(c -> c.getId().equals(courseId)).findFirst()
                .orElseThrow(() -> new NotFoundException("Ders bulunamadı"));
        GradeCalcSetup setup = setups.findByCourse_Id(courseId).orElseGet(() -> new GradeCalcSetup(course));
        setup.setData(request.data());
        setups.save(setup);
    }

    @PutMapping("/default-table")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveDefaultTable(@Valid @RequestBody TableRequest request) {
        users.findById(currentUser.getRegistered().getId()).ifPresent(u -> u.setGradeTable(request.table()));
    }
}
