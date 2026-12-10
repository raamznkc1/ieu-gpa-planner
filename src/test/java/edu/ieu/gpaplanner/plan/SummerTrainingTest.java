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
    void transcriptLetterGradeBecomesS() throws Exception {
        mvc.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content("""
                {"courses": [{"semester": 7, "courseCode": "CEST 400", "courseName": "Staj", "ects": 5, "grade": "AA"}]}
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'CEST 400')].grade").value(LetterGrade.S.name()));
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
