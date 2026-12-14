package edu.ieu.gpaplanner.plan;

import static edu.ieu.gpaplanner.support.TestPlan.addTaken;
import static edu.ieu.gpaplanner.support.TestPlan.choose;
import static edu.ieu.gpaplanner.support.TestPlan.courseId;
import static edu.ieu.gpaplanner.support.TestPlan.grade;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

/** Aynı bölümde alan ya da müfredat değişince durum ve notlar korunur. */
@SpringBootTest
@AutoConfigureMockMvc
class CurriculumSwitchTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    private MockMvc user;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "ogrenci@std.ieu.edu.tr"));
    }

    private String plan() throws Exception {
        return user.perform(get("/api/plan")).andReturn().getResponse().getContentAsString();
    }

    /** Verilen koda sahip satırlar. */
    private List<Map<String, Object>> rows(String code) throws Exception {
        return JsonPath.read(plan(), "$.courses[?(@.courseCode == '%s')]".formatted(code));
    }

    private Map<String, Object> row(String code) throws Exception {
        List<Map<String, Object>> rows = rows(code);
        assertThat(rows).as(code).hasSize(1);
        return rows.getFirst();
    }

    private ResultActions preview(String department, String curriculum) throws Exception {
        return user.perform(post("/api/plan/preview").contentType(MediaType.APPLICATION_JSON)
                .content("{\"department\": \"%s\", \"curriculum\": \"%s\"}".formatted(department, curriculum)));
    }

    private void fill(int semester, String slot, String code, String grade) throws Exception {
        user.perform(put("/api/plan/courses/{id}", courseId(user, semester, slot))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status": "TAKEN", "grade": "%s", "courseCode": "%s", "courseName": "Ders", "ects": 4}
                                """.formatted(grade, code)))
                .andExpect(status().isOk());
    }

    @Test
    void changingTheAreaKeepsCommonGradesAndTurnsAreaCoursesIntoExtras() throws Exception {
        choose(user, "id", "2025-pd");
        grade(user, 1, "ENG 101", "AA");
        grade(user, 6, "PD 314", "BB");
        fill(5, "ELEC 001", "XX 100", "CB");
        long commonId = courseId(user, 1, "ENG 101");
        long areaId = courseId(user, 6, "PD 314");

        choose(user, "id", "2025-dm");

        assertThat(row("ENG 101")).containsEntry("grade", "AA").containsEntry("curriculumRow", true)
                .containsEntry("id", (int) commonId);
        assertThat(row("XX 100")).containsEntry("grade", "CB").containsEntry("slotCode", "ELEC 001");
        // Yeni alanda olmayan notlu ders silinmez
        assertThat(row("PD 314")).containsEntry("grade", "BB").containsEntry("curriculumRow", false)
                .containsEntry("semester", 6).containsEntry("id", (int) areaId);
        // Notsuz alan dersi kalkar, yeni alanınki gelir
        assertThat(rows("PD 409")).isEmpty();
        assertThat(row("DM 401")).containsEntry("status", "NOT_TAKEN").containsEntry("curriculumRow", true);
        user.perform(get("/api/plan")).andExpect(jsonPath("$.curriculumArea").value("Tasarım Yönetimi"))
                .andExpect(jsonPath("$.curriculumAreaEn").value("Design Management"));
    }

    @Test
    void goingBackPutsTheExtraCourseIntoItsSlotAgain() throws Exception {
        choose(user, "id", "2025-pd");
        grade(user, 6, "PD 314", "BB");

        choose(user, "id", "2025-dm");
        choose(user, "id", "2025-pd");

        assertThat(row("PD 314")).containsEntry("grade", "BB").containsEntry("curriculumRow", true)
                .containsEntry("slotCode", "PD 314");
        assertThat(rows("DM 302")).isEmpty();
    }

    @Test
    void previewSummarisesTheChangeWithoutApplyingIt() throws Exception {
        choose(user, "id", "2025-pd");
        grade(user, 1, "ENG 101", "AA");
        grade(user, 6, "PD 314", "BB");
        String before = plan();

        preview("id", "2025-dm").andExpect(status().isOk())
                .andExpect(jsonPath("$.reset").value(false))
                .andExpect(jsonPath("$.carried").value(1))
                .andExpect(jsonPath("$.extra[0]").value("PD 314"));
        preview("ce", "2025").andExpect(jsonPath("$.reset").value(true));

        assertThat(plan()).isEqualTo(before);
    }

    @Test
    void anotherEntryYearOfTheSameProgramKeepsGradesAndExtraCourses() throws Exception {
        choose(user, "ce", "2025");
        grade(user, 1, "SE 115", "BA");
        addTaken(user, 3, "XX 200", 5, "DD");

        choose(user, "ce", "2020");

        assertThat(rows("SE 115")).anySatisfy(r -> assertThat(r).containsEntry("grade", "BA"));
        assertThat(row("XX 200")).containsEntry("grade", "DD").containsEntry("curriculumRow", false);
    }

    @Test
    void aPoolSlotMissingInTheNewAreaLeavesItsCourseAsExtra() throws Exception {
        choose(user, "tfd", "2025-fm");
        fill(5, "POOL 003", "ECON 100", "CC");

        choose(user, "tfd", "2025-fd");

        assertThat(row("ECON 100")).containsEntry("grade", "CC").containsEntry("curriculumRow", false);
    }

    @Test
    void examsStayOnTheirCourse() throws Exception {
        choose(user, "id", "2025-pd");
        long id = courseId(user, 6, "PD 314");
        user.perform(put("/api/plan/courses/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\": \"IN_PROGRESS\"}")).andExpect(status().isOk());
        user.perform(post("/api/exams").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\": %d, \"type\": \"FINAL\", \"date\": \"2027-01-08\"}".formatted(id)))
                .andExpect(status().isCreated());

        choose(user, "id", "2025-dm");

        user.perform(get("/api/exams")).andExpect(jsonPath("$[0].courseCode").value("PD 314"));
    }

    @Test
    void anotherDepartmentStillStartsOver() throws Exception {
        choose(user, "ce", "2025");
        grade(user, 1, "SE 115", "BA");

        choose(user, "se", "2025");

        assertThat(rows("SE 115")).allSatisfy(r -> assertThat(r).containsEntry("status", "NOT_TAKEN"));
    }
}
