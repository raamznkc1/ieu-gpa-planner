package edu.ieu.gpaplanner.exam;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import com.jayway.jsonpath.JsonPath;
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

@SpringBootTest
@AutoConfigureMockMvc
class CalendarTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    private MockMvc user;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "takvim@std.ieu.edu.tr"));
        TestPlan.choose(user, "ce", "2020");
        long course = TestPlan.courseId(user, 1, "MATH 153");
        user.perform(put("/api/plan/courses/{id}", course).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\": \"IN_PROGRESS\"}")).andExpect(status().isOk());
        user.perform(post("/api/exams").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\": %d, \"type\": \"FINAL\", \"date\": \"2027-01-08\", \"time\": \"10:00\"}"
                                .formatted(course)))
                .andExpect(status().isCreated());
        user.perform(put("/api/attendance/courses/{id}/settings", course).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"theoryHours\": 2, \"practiceHours\": 0, \"weeks\": 14, \"theoryLimit\": 70,"
                                + " \"practiceLimit\": 80, \"schedule\": [{\"day\": \"MONDAY\", \"start\": \"09:30\","
                                + " \"hours\": 2, \"kind\": \"THEORY\"}]}"))
                .andExpect(status().isOk());
    }

    private static String body(MockMvc mvc, String url, Object... vars) throws Exception {
        return mvc.perform(get(url, vars))
                .andExpect(status().isOk())
                .andExpect(content().contentType("text/calendar;charset=UTF-8"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    @Test
    void downloadHasExamsAndOptionallyWeeklyClasses() throws Exception {
        assertThat(body(user, "/api/exams/calendar.ics"))
                .contains("SUMMARY:MATH 153 Final")
                .contains("DTSTART;TZID=Europe/Istanbul:20270108T100000")
                .doesNotContain("RRULE");
        assertThat(body(user, "/api/exams/calendar.ics?classes=true&lang=en&until=2027-01-04"))
                .contains("SUMMARY:MATH 153 Lecture")
                .contains("RRULE:FREQ=WEEKLY;UNTIL=20270104T205959Z");
        anonymous.perform(get("/api/exams/calendar.ics")).andExpect(status().isUnauthorized());
    }

    @Test
    void subscriptionWorksWithoutLoginUntilTheLinkIsRenewed() throws Exception {
        user.perform(get("/api/exams/subscription")).andExpect(jsonPath("$.token").isEmpty());
        String first = renew();
        assertThat(first).hasSizeGreaterThanOrEqualTo(40);
        user.perform(get("/api/exams/subscription")).andExpect(jsonPath("$.token").value(first));
        assertThat(body(anonymous, "/api/calendar/{token}.ics", first)).contains("SUMMARY:MATH 153 Final");

        String second = renew();
        assertThat(second).isNotEqualTo(first);
        anonymous.perform(get("/api/calendar/{token}.ics", first)).andExpect(status().isNotFound());
        assertThat(body(anonymous, "/api/calendar/{token}.ics", second)).contains("SUMMARY:MATH 153 Final");
        anonymous.perform(post("/api/exams/subscription")).andExpect(status().isUnauthorized());
    }

    private String renew() throws Exception {
        return JsonPath.read(user.perform(post("/api/exams/subscription")).andReturn().getResponse()
                .getContentAsString(), "$.token");
    }
}
