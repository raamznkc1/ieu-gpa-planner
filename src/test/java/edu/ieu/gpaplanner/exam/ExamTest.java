package edu.ieu.gpaplanner.exam;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.stats.DailyStatRepository;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.support.TestPlan;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class ExamTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private DailyStatRepository stats;

    private MockMvc user;
    private long course;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "sinav@std.ieu.edu.tr"));
        TestPlan.choose(user, "ce", "2020");
        course = TestPlan.courseId(user, 1, "MATH 153");
        take(user, course);
    }

    private static void take(MockMvc mvc, long id) throws Exception {
        mvc.perform(put("/api/plan/courses/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\": \"IN_PROGRESS\"}")).andExpect(status().isOk());
    }

    private static String exam(long courseId, String type, String date) {
        return "{\"courseId\": %d, \"type\": \"%s\", \"date\": \"%s\"}".formatted(courseId, type, date);
    }

    private ResultActions create(MockMvc mvc, String body) throws Exception {
        return mvc.perform(post("/api/exams").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void examsAreAddedEditedSortedAndDeleted() throws Exception {
        create(user, exam(course, "FINAL", "2027-01-08")).andExpect(status().isCreated());
        String created = create(user, "{\"courseId\": %d, \"type\": \"QUIZ\", \"date\": \"2026-11-02\",".formatted(course)
                + " \"time\": \"10:00\", \"location\": \" M 201 \", \"note\": \"\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.time").value("10:00:00"))
                .andExpect(jsonPath("$.location").value("M 201"))
                .andExpect(jsonPath("$.note").isEmpty())
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(created, "$.id");
        user.perform(get("/api/exams"))
                .andExpect(jsonPath("$[0].type").value("QUIZ"))
                .andExpect(jsonPath("$[0].courseCode").value("MATH 153"))
                .andExpect(jsonPath("$[1].type").value("FINAL"));

        user.perform(put("/api/exams/{id}", id).contentType(MediaType.APPLICATION_JSON)
                        .content(exam(course, "MIDTERM", "2026-11-03")))
                .andExpect(jsonPath("$.type").value("MIDTERM"))
                .andExpect(jsonPath("$.time").isEmpty());
        assertThat(stats.findAll()).filteredOn(s -> s.getMetric() == StatMetric.EXAM_ADD)
                .singleElement().satisfies(s -> assertThat(s.getCount()).isEqualTo(2));
        user.perform(delete("/api/exams/{id}", id)).andExpect(status().isNoContent());
        user.perform(get("/api/exams")).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void onlyOwnCurrentCoursesAndValidInput() throws Exception {
        long notTaken = TestPlan.courseId(user, 1, "SE 115");
        create(user, exam(notTaken, "FINAL", "2027-01-08")).andExpect(status().isNotFound());
        create(user, "{\"courseId\": %d, \"type\": \"FINAL\"}".formatted(course)).andExpect(status().isBadRequest());

        String created = create(user, exam(course, "FINAL", "2027-01-08"))
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(created, "$.id");
        MockMvc other = TestAuth.asUser(context, TestAuth.register(context, anonymous, "baska@std.ieu.edu.tr"));
        TestPlan.choose(other, "ce", "2020");
        create(other, exam(course, "FINAL", "2027-01-08")).andExpect(status().isNotFound());
        other.perform(delete("/api/exams/{id}", id)).andExpect(status().isNotFound());
        anonymous.perform(get("/api/exams")).andExpect(status().isUnauthorized());
    }
}
