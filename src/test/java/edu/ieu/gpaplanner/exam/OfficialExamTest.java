package edu.ieu.gpaplanner.exam;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.support.TestPlan;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(properties = "app.admin-emails=yonetici@ornek.test")
@AutoConfigureMockMvc
class OfficialExamTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    private MockMvc admin;
    private MockMvc user;
    private long course;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        admin = TestAuth.asUser(context, TestAuth.register(context, anonymous, "yonetici@ornek.test"));
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "ogrenci@std.ieu.edu.tr"));
        TestPlan.choose(user, "ce", "2020");
        course = TestPlan.courseId(user, 1, "MATH 153");
        user.perform(put("/api/plan/courses/{id}", course).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\": \"IN_PROGRESS\"}")).andExpect(status().isOk());
    }

    private static String upload(String type, String rows) {
        return "{\"type\": \"%s\", \"rows\": [%s]}".formatted(type, rows);
    }

    private static final String MATH = "{\"courseCode\": \"math153\", \"date\": \"2026-12-21\", \"time\": \"10:00\","
            + " \"location\": \"M 201\"}";
    private static final String OTHER = "{\"courseCode\": \"PHYS 101\", \"date\": \"2026-12-22\"}";

    @Test
    void studentsSeeOnlyTheOfficialExamsOfTheirCurrentCourses() throws Exception {
        admin.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON)
                .content(upload("MIDTERM", MATH + "," + OTHER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        user.perform(get("/api/exams"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].courseCode").value("MATH 153"))
                .andExpect(jsonPath("$[0].type").value("MIDTERM"))
                .andExpect(jsonPath("$[0].official").value(true))
                .andExpect(jsonPath("$[0].location").value("M 201"))
                .andExpect(jsonPath("$[0].id").value(org.hamcrest.Matchers.lessThan(0)));
    }

    @Test
    void officialExamsAreReadOnlyForStudents() throws Exception {
        admin.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON).content(upload("FINAL", MATH)))
                .andExpect(status().isOk());
        int examId = com.jayway.jsonpath.JsonPath.read(
                user.perform(get("/api/exams")).andReturn().getResponse().getContentAsString(), "$[0].id");
        user.perform(delete("/api/exams/{id}", examId)).andExpect(status().isNotFound());
        user.perform(put("/api/exams/{id}", examId).contentType(MediaType.APPLICATION_JSON)
                .content("{\"courseId\": %d, \"type\": \"FINAL\", \"date\": \"2026-12-30\"}".formatted(course)))
                .andExpect(status().isNotFound());
    }

    @Test
    void studentsOwnExamOfTheSameTypeHidesTheOfficialOne() throws Exception {
        admin.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON).content(upload("MIDTERM", MATH)))
                .andExpect(status().isOk());
        user.perform(post("/api/exams").contentType(MediaType.APPLICATION_JSON)
                .content("{\"courseId\": %d, \"type\": \"MIDTERM\", \"date\": \"2026-12-23\"}".formatted(course)))
                .andExpect(status().isCreated());
        user.perform(get("/api/exams"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].official").value(false))
                .andExpect(jsonPath("$[0].date").value("2026-12-23"));
    }

    @Test
    void uploadingAgainReplacesTheSameTypeOnly() throws Exception {
        admin.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON).content(upload("MIDTERM", MATH)));
        admin.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON).content(upload("FINAL", MATH)));
        admin.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON).content(upload("MIDTERM", OTHER)))
                .andExpect(jsonPath("$.length()").value(2));
        user.perform(get("/api/exams"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].type").value("FINAL"));
        admin.perform(delete("/api/admin/exams/FINAL")).andExpect(status().isNoContent());
        user.perform(get("/api/exams")).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void officialExamsAppearInTheCalendarFile() throws Exception {
        admin.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON).content(upload("MIDTERM", MATH)));
        user.perform(get("/api/exams/calendar.ics"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("SUMMARY:MATH 153 Vize")));
    }

    @Test
    void onlyAdminsCanManageTheOfficialSchedule() throws Exception {
        user.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON).content(upload("MIDTERM", MATH)))
                .andExpect(status().isForbidden());
        user.perform(get("/api/admin/exams")).andExpect(status().isForbidden());
        user.perform(delete("/api/admin/exams/MIDTERM")).andExpect(status().isForbidden());
        admin.perform(put("/api/admin/exams").contentType(MediaType.APPLICATION_JSON).content(upload("QUIZ", MATH)))
                .andExpect(status().isBadRequest());
    }
}
