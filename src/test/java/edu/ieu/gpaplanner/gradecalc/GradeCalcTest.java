package edu.ieu.gpaplanner.gradecalc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class GradeCalcTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private GradeCalcSetupRepository setups;

    @Autowired
    private DailyStatRepository stats;

    private MockMvc user;
    private long course;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "not@std.ieu.edu.tr"));
        TestPlan.choose(user, "ce", "2020");
        course = TestPlan.courseId(user, 1, "MATH 153");
    }

    private ResultActions save(MockMvc mvc, long id, String data) throws Exception {
        return mvc.perform(put("/api/grade-calc/courses/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"data\": \"%s\"}".formatted(data)));
    }

    @Test
    void setupIsSavedAndReplacedPerCourse() throws Exception {
        save(user, course, "bir").andExpect(status().isNoContent());
        save(user, course, "iki").andExpect(status().isNoContent());
        user.perform(get("/api/grade-calc"))
                .andExpect(jsonPath("$.setups.length()").value(1))
                .andExpect(jsonPath("$.setups[0].courseId").value(course))
                .andExpect(jsonPath("$.setups[0].data").value("iki"))
                .andExpect(jsonPath("$.defaultTable").isEmpty());
        save(user, course, "x".repeat(8001)).andExpect(status().isBadRequest());
    }

    @Test
    void defaultTableIsKeptOnTheAccount() throws Exception {
        user.perform(put("/api/grade-calc/default-table").contentType(MediaType.APPLICATION_JSON)
                .content("{\"table\": \"tablom\"}")).andExpect(status().isNoContent());
        user.perform(get("/api/grade-calc")).andExpect(jsonPath("$.defaultTable").value("tablom"));
    }

    @Test
    void othersCannotTouchTheCourseAndLoginIsNeeded() throws Exception {
        MockMvc other = TestAuth.asUser(context, TestAuth.register(context, anonymous, "baska@std.ieu.edu.tr"));
        TestPlan.choose(other, "ce", "2020");
        save(other, course, "x").andExpect(status().isNotFound());
        anonymous.perform(get("/api/grade-calc")).andExpect(status().isUnauthorized());
    }

    @Test
    void resettingThePlanDeletesSetups() throws Exception {
        save(user, course, "bir");
        user.perform(post("/api/plan/reset")).andExpect(status().isOk());
        assertThat(setups.count()).isZero();
    }

    @Test
    void usageIsCountedOncePerUserPerDay() throws Exception {
        user.perform(post("/api/stats/grade-calc")).andExpect(status().isNoContent());
        user.perform(post("/api/stats/grade-calc")).andExpect(status().isNoContent());
        assertThat(stats.findAll().stream().filter(s -> s.getMetric() == StatMetric.GRADE_CALC))
                .singleElement().satisfies(s -> assertThat(s.getCount()).isEqualTo(1));
    }

    @Test
    void everyQuickCommandIsCounted() throws Exception {
        user.perform(post("/api/stats/quick-command")).andExpect(status().isNoContent());
        user.perform(post("/api/stats/quick-command")).andExpect(status().isNoContent());
        assertThat(stats.findAll().stream().filter(s -> s.getMetric() == StatMetric.QUICK_COMMAND))
                .singleElement().satisfies(s -> assertThat(s.getCount()).isEqualTo(2));
    }
}
