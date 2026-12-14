package edu.ieu.gpaplanner.plan;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ieu.gpaplanner.grade.LetterGrade;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.support.TestPlan;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

import javax.sql.DataSource;

/** Staj dersleri (CEST 400 vb.) yalnızca S/U ile notlanır ve GNO'ya girmez. */
@SpringBootTest
@AutoConfigureMockMvc
class SummerTrainingTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private DataSource dataSource;

    @Autowired
    private UngradedGradeFixer fixer;

    private MockMvc mvc;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        mvc = TestAuth.asUser(context, TestAuth.register(context, anonymous, "staj@std.ieu.edu.tr"));
        TestPlan.choose(mvc, "ce", "2020");
    }

    private org.springframework.test.web.servlet.ResultActions update(String grade) throws Exception {
        return mvc.perform(put("/api/plan/courses/{id}", TestPlan.courseId(mvc, 7, "CEST 400"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\": \"TAKEN\", \"grade\": %s}".formatted(grade)));
    }

    @Test
    void takenSummerTrainingGetsSAndRejectsLetterGrades() throws Exception {
        update("null").andExpect(status().isOk())
                .andExpect(jsonPath("$.grade").value("S"))
                .andExpect(jsonPath("$.graded").value(false));
        update("\"AA\"").andExpect(status().isBadRequest());
        update("\"U\"").andExpect(status().isOk());
        mvc.perform(get("/api/gpa")).andExpect(jsonPath("$.cumulativeGpa").doesNotExist());
    }

    @Test
    void transcriptLetterGradeMakesTheTrainingLetterGraded() throws Exception {
        importCourse(7, "CEST 400", "AA")
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'CEST 400')].graded").value(true))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'CEST 400')].grade").value(LetterGrade.AA.name()));
        fixer.fix();
        mvc.perform(get("/api/gpa")).andExpect(jsonPath("$.cumulativeGpa").value(4.0));
    }

    @Test
    void studentChoiceBeatsTheTranscriptEvenAfterAReimport() throws Exception {
        importCourse(1, "SE 115", "BB");
        toggle(1, "SE 115", "\"BB\"", true).andExpect(status().isOk());
        importCourse(1, "SE 115", "AA")
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'SE 115')].graded").value(false))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'SE 115')].grade").value("S"));

        toggle(1, "SE 115", "\"S\"", false).andExpect(status().isOk());
        importCourse(1, "SE 115", "S")
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'SE 115')].graded").value(true))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'SE 115')].grade").value("S"));
    }

    @Test
    void studentChoiceOnAnExtraTranscriptRowSurvivesAReimport() throws Exception {
        importCourse(3, "XYZ 999", "CB");
        toggle(3, "XYZ 999", "\"CB\"", true).andExpect(status().isOk());
        importCourse(3, "XYZ 999", "CB")
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'XYZ 999')].graded").value(false))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'XYZ 999')].grade").value("S"));
    }

    private org.springframework.test.web.servlet.ResultActions importCourse(int semester, String code, String grade)
            throws Exception {
        return mvc.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content("""
                {"courses": [{"semester": %d, "courseCode": "%s", "courseName": "Ders", "ects": 5, "grade": "%s"}]}
                """.formatted(semester, code, grade)))
                .andExpect(status().isOk());
    }

    private org.springframework.test.web.servlet.ResultActions toggle(int semester, String code, String grade,
            boolean passFail) throws Exception {
        return mvc.perform(put("/api/plan/courses/{id}", TestPlan.courseId(mvc, semester, code))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\": \"TAKEN\", \"grade\": %s, \"passFail\": %s}".formatted(grade, passFail)));
    }

    @Test
    void studentCanSayTheTrainingIsLetterGraded() throws Exception {
        update("\"S\"").andExpect(status().isOk());
        toggle(7, "CEST 400", "\"S\"", false).andExpect(status().isOk())
                .andExpect(jsonPath("$.graded").value(true))
                .andExpect(jsonPath("$.grade").doesNotExist());
        update("\"BB\"").andExpect(status().isOk());
        fixer.fix(); // öğrencinin seçtiği harf notu açılışta S/U'ya çevrilmez
        mvc.perform(get("/api/gpa")).andExpect(jsonPath("$.cumulativeGpa").value(3.0));
    }

    @Test
    void studentCanSayACourseIsPassFail() throws Exception {
        toggle(1, "SE 115", "\"FF\"", true).andExpect(status().isOk())
                .andExpect(jsonPath("$.graded").value(false))
                .andExpect(jsonPath("$.grade").value("U"));
        update("null");
        mvc.perform(get("/api/gpa")).andExpect(jsonPath("$.cumulativeGpa").doesNotExist());
        mvc.perform(post("/api/gpa/simulate").contentType(MediaType.APPLICATION_JSON).content("""
                {"courses": [{"courseCode": "SE 115", "ects": 6, "grade": "AA"}]}
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.simulatedGpa").doesNotExist());

        toggle(1, "SE 115", "\"U\"", false).andExpect(status().isOk())
                .andExpect(jsonPath("$.graded").value(true))
                .andExpect(jsonPath("$.grade").doesNotExist());
    }

    @Test
    void transcriptSGradeMakesTheCoursePassFailUntilTheTranscriptIsRemoved() throws Exception {
        mvc.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content("""
                {"courses": [{"semester": 1, "courseCode": "SE 115", "courseName": "Programming", "ects": 6, "grade": "S"}]}
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'SE 115')].graded").value(false));
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/plan/import"))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'SE 115')].graded").value(true));
    }

    @Test
    void oldLetterGradesAreConvertedAtStartup() throws Exception {
        update("\"S\"").andExpect(status().isOk());
        new JdbcTemplate(dataSource).update("update plan_courses set grade = 'FF' where course_code = 'CEST 400'");
        fixer.fix();
        mvc.perform(get("/api/plan"))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'CEST 400')].grade").value("U"));
    }
}
