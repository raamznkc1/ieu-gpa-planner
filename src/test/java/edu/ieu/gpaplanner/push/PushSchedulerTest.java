package edu.ieu.gpaplanner.push;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.time.LocalTime;

import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.RecordingPushSender;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.support.TestPlan;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

/** Zamanlayıcı: saat sabitlenir, {@code tick()} elle çağrılır. 2026-12-14 Pazartesidir. */
@SpringBootTest
@AutoConfigureMockMvc
class PushSchedulerTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private RecordingPushSender sender;

    @Autowired
    private PushDispatcher dispatcher;

    @Autowired
    private MutableClock clock;

    private MockMvc user;
    private long course;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "zaman@std.ieu.edu.tr"));
        TestPlan.choose(user, "ce", "2020");
        course = TestPlan.courseId(user, 1, "MATH 153");
        json(put("/api/plan/courses/{id}", course), "{\"status\": \"IN_PROGRESS\"}");
        PushTestData.subscribe(user, PushTestData.ENDPOINT);
    }

    @AfterEach
    void resetClock() {
        clock.reset();
    }

    private void json(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
            String body) throws Exception {
        user.perform(request.contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is2xxSuccessful());
    }

    /** 14:00'te iki saatlik uygulama; haftada 2 saat, 14 hafta, %80 devam → 5 saat hak. */
    private void schedule() throws Exception {
        json(put("/api/attendance/courses/{id}/settings", course),
                "{\"theoryHours\": 0, \"practiceHours\": 2, \"schedule\": "
                        + "[{\"day\": \"MONDAY\", \"start\": \"14:00\", \"hours\": 2, \"kind\": \"PRACTICE\"}]}");
    }

    private void exam(String date, String time) throws Exception {
        json(post("/api/exams"), "{\"courseId\": %d, \"type\": \"MIDTERM\", \"date\": \"%s\", \"time\": %s}"
                .formatted(course, date, time == null ? "null" : "\"" + time + "\""));
    }

    private void tickAt(String istanbul) {
        clock.set(LocalDateTime.parse(istanbul).atZone(StatsService.ZONE).toInstant());
        dispatcher.tick();
    }

    private int sent() {
        return sender.sent().size();
    }

    private String lastPayload() {
        return sender.sent().getLast().payload();
    }

    @Test
    void classReminderGoesOnceBeforeTheLesson() throws Exception {
        schedule();
        tickAt("2026-12-14T13:40:00");
        assertThat(sent()).isZero();
        tickAt("2026-12-14T13:46:00");
        tickAt("2026-12-14T13:47:00");
        assertThat(sent()).isEqualTo(1);
        assertThat(lastPayload()).contains("14:00'te MATH 153 (Uygulama) dersin var", "Gitmedim");
        tickAt("2026-12-21T13:50:00");
        assertThat(sent()).isEqualTo(2);
    }

    @Test
    void noClassReminderAfterTheLessonStartedOrOutsideTheTerm() throws Exception {
        schedule();
        tickAt("2026-12-14T14:00:00");
        tickAt("2027-01-25T13:50:00");
        assertThat(sent()).isZero();
    }

    @Test
    void failedDeliveryIsRetriedAndGoneSubscriptionIsDeleted() throws Exception {
        schedule();
        sender.answer(PushTestData.ENDPOINT, PushSender.Result.FAILED);
        tickAt("2026-12-14T13:46:00");
        sender.answer(PushTestData.ENDPOINT, PushSender.Result.SENT);
        tickAt("2026-12-14T13:47:00");
        assertThat(sent()).isEqualTo(1);
        sender.answer(PushTestData.ENDPOINT, PushSender.Result.GONE);
        tickAt("2026-12-21T13:47:00");
        assertThat(context.getBean(PushDeviceRepository.class).count()).isZero();
    }

    @Test
    void preferencesTurnTypesOff() throws Exception {
        schedule();
        json(put("/api/push/preferences"), "{\"classReminder\": false, \"attendanceWarning\": true,"
                + " \"examReminder\": true, \"gradeReminder\": true, \"leadMinutes\": 15,"
                + " \"quietStart\": \"23:00\", \"quietEnd\": \"07:30\"}");
        tickAt("2026-12-14T13:46:00");
        assertThat(sent()).isZero();
    }

    @Test
    void examRemindersTheEveningBeforeAndTheSameMorning() throws Exception {
        exam("2026-12-16", "10:00");
        tickAt("2026-12-15T18:59:00");
        assertThat(sent()).isZero();
        tickAt("2026-12-15T19:00:00");
        tickAt("2026-12-15T19:05:00");
        assertThat(sent()).isEqualTo(1);
        assertThat(lastPayload()).contains("MATH 153 Vize", "Yarın 10:00");
        tickAt("2026-12-16T08:00:00");
        assertThat(sent()).isEqualTo(2);
        assertThat(lastPayload()).contains("Bugün 10:00");
    }

    @Test
    void quietHoursDelayUntilMorning() throws Exception {
        exam("2026-12-16", "10:00");
        // Sunucu akşam kapalıydı; gece açıldığında sessiz saat
        tickAt("2026-12-15T23:30:00");
        assertThat(sent()).isZero();
        json(put("/api/push/preferences"), "{\"classReminder\": true, \"attendanceWarning\": true,"
                + " \"examReminder\": true, \"gradeReminder\": true, \"leadMinutes\": 15,"
                + " \"quietStart\": \"00:00\", \"quietEnd\": \"00:00\"}");
        tickAt("2026-12-15T23:31:00");
        assertThat(sent()).isEqualTo(1);
        assertThat(PushPreferences.Values.DEFAULTS.quiet(LocalTime.of(7, 29))).isTrue();
        assertThat(PushPreferences.Values.DEFAULTS.quiet(LocalTime.of(7, 30))).isFalse();
    }

    @Test
    void gradeReminderOnceAWeekLaterUnlessTheScoreIsEntered() throws Exception {
        exam("2026-12-01", null);
        exam("2026-12-02", null);
        tickAt("2026-12-08T12:00:00");
        tickAt("2026-12-08T13:00:00");
        assertThat(sent()).isEqualTo(1);
        assertThat(lastPayload()).contains("MATH 153: notunu gir");
        json(put("/api/grade-calc/courses/{id}", course),
                "{\"data\": \"{\\\"components\\\": [{\\\"type\\\": \\\"MIDTERM\\\", \\\"score\\\": 70}]}\"}");
        tickAt("2026-12-09T12:00:00");
        assertThat(sent()).isEqualTo(1);
    }

    @Test
    void attendanceWarningOncePerStatus() throws Exception {
        schedule();
        absence("2026-11-02", 5); // hakkın tamamı: son hak
        tickAt("2026-12-15T12:00:00");
        tickAt("2026-12-16T12:00:00");
        assertThat(sent()).isEqualTo(1);
        assertThat(lastPayload()).contains("MATH 153: son hak");
        absence("2026-11-09", 1);
        tickAt("2026-12-16T12:01:00");
        assertThat(sent()).isEqualTo(2);
        assertThat(lastPayload()).contains("NA riski");
    }

    private void absence(String date, int hours) throws Exception {
        json(post("/api/attendance/courses/{id}/absences", course),
                "{\"date\": \"%s\", \"hours\": %d, \"kind\": \"PRACTICE\"}".formatted(date, hours));
    }

    @Test
    void reminderActionRecordsTheAbsenceOnceWithoutSignIn() throws Exception {
        schedule();
        tickAt("2026-12-14T13:46:00");
        String token = com.jayway.jsonpath.JsonPath.read(lastPayload(), "$.absence.token");
        String body = "{\"token\": \"%s\"}".formatted(token);
        TestAuth.postJson(anonymous, "/api/push/absence", body).andExpect(status().isNoContent());
        TestAuth.postJson(anonymous, "/api/push/absence", body).andExpect(status().isNotFound());
        user.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/attendance"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .jsonPath("$..absences[0].hours").value(2));
    }

    @Test
    void turkishTimeSuffixes() {
        assertThat(PushTexts.at(LocalTime.of(9, 0))).isEqualTo("09:00'da");
        assertThat(PushTexts.at(LocalTime.of(9, 40))).isEqualTo("09:40'ta");
        assertThat(PushTexts.at(LocalTime.of(11, 0))).isEqualTo("11:00'de");
        assertThat(PushTexts.at(LocalTime.of(13, 30))).isEqualTo("13:30'da");
    }
}
