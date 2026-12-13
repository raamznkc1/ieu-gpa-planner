package edu.ieu.gpaplanner.attendance;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;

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
class AttendanceTest {

    private static final LocalDate DAY = LocalDate.of(2025, 10, 6);

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AbsenceRepository absences;

    @Autowired
    private AttendanceSettingRepository settings;

    private MockMvc user;
    private long course;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "devam@std.ieu.edu.tr"));
        course = takeCourse(user);
    }

    private static long takeCourse(MockMvc mvc) throws Exception {
        TestPlan.choose(mvc, "ce", "2020");
        long id = TestPlan.courseId(mvc, 1, "MATH 153");
        mvc.perform(put("/api/plan/courses/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\": \"IN_PROGRESS\"}")).andExpect(status().isOk());
        return id;
    }

    private static ResultActions saveSettings(MockMvc mvc, long id, String json) throws Exception {
        return mvc.perform(put("/api/attendance/courses/{id}/settings", id)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private static ResultActions miss(MockMvc mvc, long id, LocalDate date, int hours, String kind) throws Exception {
        return mvc.perform(post("/api/attendance/courses/{id}/absences", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"date\": \"%s\", \"hours\": %d, \"kind\": \"%s\"}".formatted(date, hours, kind)));
    }

    @Test
    void countsAllowanceInSessionsAndWorsensTheStatus() throws Exception {
        user.perform(get("/api/attendance")).andExpect(jsonPath("$.courses.length()").value(1))
                .andExpect(jsonPath("$.courses[0].settings").doesNotExist());
        // 3 saat × 14 hafta, %70 → 12,6 saat; program yokken bir ders 3 saat → 4 ders
        saveSettings(user, course, "{\"theoryHours\": 3, \"practiceHours\": 0}").andExpect(status().isOk())
                .andExpect(jsonPath("$.weeks").value(14)).andExpect(jsonPath("$.theoryLimit").value(70))
                .andExpect(jsonPath("$.practiceLimit").value(80));
        user.perform(get("/api/attendance"))
                .andExpect(jsonPath("$.courses[0].theory.allowedHours").value(12.6))
                .andExpect(jsonPath("$.courses[0].theory.remainingHours").value(12.6))
                .andExpect(jsonPath("$.courses[0].status").value("RAHAT"));
        for (String expected : List.of("RAHAT", "RAHAT", "YAKLASIYOR", "SON_HAK", "NA_RISKI")) {
            miss(user, course, DAY, 3, "THEORY").andExpect(status().isCreated());
            user.perform(get("/api/attendance")).andExpect(jsonPath("$.courses[0].status").value(expected));
        }
        user.perform(get("/api/attendance"))
                .andExpect(jsonPath("$.courses[0].theory.remainingHours").value(0.0))
                .andExpect(jsonPath("$.courses[0].absences.length()").value(5));
    }

    @Test
    void usesOwnAllowanceWhenEnteredAndTracksPracticeSeparately() throws Exception {
        saveSettings(user, course, """
                {"theoryHours": 3, "practiceHours": 2, "practiceLimit": 50, "theoryAllowance": 13, "schedule": [
                  {"day": "MONDAY", "start": "09:30", "hours": 3, "kind": "THEORY"}]}""")
                .andExpect(status().isOk()).andExpect(jsonPath("$.theoryAllowance").value(13));
        miss(user, course, DAY, 1, "THEORY").andExpect(status().isCreated());
        user.perform(get("/api/attendance"))
                .andExpect(jsonPath("$.courses[0].theory.remainingHours").value(12.0))
                .andExpect(jsonPath("$.courses[0].practice.allowedHours").value(14.0));
        miss(user, course, DAY, 12, "PRACTICE");
        miss(user, course, DAY, 3, "PRACTICE");
        user.perform(get("/api/attendance"))
                .andExpect(jsonPath("$.courses[0].theory.status").value("RAHAT"))
                .andExpect(jsonPath("$.courses[0].status").value("NA_RISKI"));
    }

    @Test
    void editsAnEntry() throws Exception {
        saveSettings(user, course, "{\"theoryHours\": 3, \"practiceHours\": 0}").andExpect(status().isOk());
        String body = miss(user, course, DAY, 3, "THEORY").andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(body, "$.id");
        String edit = "{\"date\": \"2025-10-07\", \"hours\": 1, \"kind\": \"%s\"}";
        user.perform(put("/api/attendance/absences/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content(edit.formatted("PRACTICE"))).andExpect(status().isBadRequest());
        user.perform(put("/api/attendance/absences/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content(edit.formatted("THEORY"))).andExpect(status().isOk());
        user.perform(get("/api/attendance"))
                .andExpect(jsonPath("$.courses[0].theory.usedHours").value(1))
                .andExpect(jsonPath("$.courses[0].absences[0].date").value("2025-10-07"));
        MockMvc other = TestAuth.asUser(context, TestAuth.register(context, anonymous, "baska@std.ieu.edu.tr"));
        takeCourse(other);
        other.perform(put("/api/attendance/absences/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content(edit.formatted("THEORY"))).andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidInputAndOtherPeoplesRecords() throws Exception {
        miss(user, course, DAY, 2, "THEORY").andExpect(status().isConflict());
        saveSettings(user, course, "{\"theoryHours\": 0, \"practiceHours\": 0}").andExpect(status().isBadRequest());
        saveSettings(user, course, "{\"theoryHours\": 3, \"practiceHours\": 0}").andExpect(status().isOk());
        miss(user, course, DAY, 2, "PRACTICE").andExpect(status().isBadRequest());
        miss(user, course, LocalDate.now().plusYears(5), 2, "THEORY").andExpect(status().isBadRequest());
        String body = miss(user, course, DAY, 2, "THEORY").andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(body, "$.id");

        MockMvc other = TestAuth.asUser(context, TestAuth.register(context, anonymous, "baska@std.ieu.edu.tr"));
        takeCourse(other);
        miss(other, course, DAY, 2, "THEORY").andExpect(status().isNotFound());
        other.perform(delete("/api/attendance/absences/{id}", id)).andExpect(status().isNotFound());
        user.perform(delete("/api/attendance/absences/{id}", id)).andExpect(status().isNoContent());
        assertThat(absences.count()).isZero();
    }

    @Test
    void guestCanTrackAndRecordsGoAwayWithThePlanCourses() throws Exception {
        String body = anonymous.perform(post("/api/auth/guest")).andReturn().getResponse().getContentAsString();
        MockMvc guest = TestAuth.asUser(context, JsonPath.read(body, "$.token"));
        long id = takeCourse(guest);
        saveSettings(guest, id, """
                {"theoryHours": 3, "practiceHours": 0, "schedule": [
                  {"day": "MONDAY", "start": "09:30", "hours": 3, "kind": "THEORY"}]}""").andExpect(status().isOk());
        miss(guest, id, DAY, 3, "THEORY").andExpect(status().isCreated());

        assertThat(context.getBean(DailyStatRepository.class).findAll())
                .anySatisfy(s -> assertThat(s.getMetric()).isEqualTo(StatMetric.ATTENDANCE_LOG));

        guest.perform(post("/api/plan/reset")).andExpect(status().isOk());
        assertThat(absences.count()).isZero();
        assertThat(settings.count()).isZero();
    }
}
