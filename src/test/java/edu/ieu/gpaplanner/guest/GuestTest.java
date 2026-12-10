package edu.ieu.gpaplanner.guest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.stats.DailyStatRepository;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.RecordingEmailSender;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.user.AppUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

/** Kayıt olmadan deneme (misafir). */
@SpringBootTest
@AutoConfigureMockMvc
class GuestTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private GuestService guests;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private StudyPlanRepository plans;

    @Autowired
    private MutableClock clock;

    @BeforeEach
    void setUp() {
        TestAuth.cleanDatabase(context);
    }

    private String startGuest() throws Exception {
        String body = anonymous.perform(post("/api/auth/guest")).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private static void choosePlan(MockMvc mvc) throws Exception {
        mvc.perform(put("/api/plan").contentType(MediaType.APPLICATION_JSON)
                .content("{\"department\": \"ce\", \"curriculum\": \"2020\"}")).andExpect(status().isOk());
    }

    @Test
    void guestCanUseThePlanAndGpaWithoutSigningUp() throws Exception {
        MockMvc guest = TestAuth.asUser(context, startGuest());
        guest.perform(get("/api/auth/me")).andExpect(status().isOk())
                .andExpect(jsonPath("$.guest").value(true)).andExpect(jsonPath("$.email").doesNotExist());
        choosePlan(guest);
        guest.perform(get("/api/gpa")).andExpect(status().isOk());
        assertThat(context.getBean(DailyStatRepository.class).findAll())
                .anySatisfy(s -> assertThat(s.getMetric()).isEqualTo(StatMetric.GUEST_START));
    }

    @Test
    void guestImportsATranscriptButProfilePasswordAndAdminAreForbidden() throws Exception {
        MockMvc guest = TestAuth.asUser(context, startGuest());
        choosePlan(guest);
        String transcript = "{\"courses\": [{\"semester\": 1, \"courseCode\": \"MATH 153\", \"courseName\": \"M\","
                + " \"ects\": 6, \"grade\": \"AA\"}]}";
        guest.perform(post("/api/plan/import/preview").contentType(MediaType.APPLICATION_JSON).content(transcript))
                .andExpect(status().isOk());
        guest.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content(transcript))
                .andExpect(status().isOk());
        guest.perform(delete("/api/plan/import")).andExpect(status().isOk());
        guest.perform(put("/api/auth/profile").contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\": \"Ayşe\"}")).andExpect(status().isForbidden());
        guest.perform(post("/api/auth/change-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\": \"x\", \"newPassword\": \"yeni-sifre-12345\"}"))
                .andExpect(status().isForbidden());
        guest.perform(get("/api/admin/stats")).andExpect(status().isForbidden());
    }

    @Test
    void guestCreationIsRateLimitedPerIp() throws Exception {
        for (int i = 0; i < GuestService.MAX_PER_HOUR; i++) {
            anonymous.perform(post("/api/auth/guest")).andExpect(status().isCreated());
        }
        anonymous.perform(post("/api/auth/guest")).andExpect(status().isTooManyRequests());
    }

    @Test
    void inactiveGuestsAreDeletedWithTheirPlans() throws Exception {
        MockMvc active = TestAuth.asUser(context, startGuest());
        MockMvc idle = TestAuth.asUser(context, startGuest());
        choosePlan(active);
        choosePlan(idle);

        clock.advance(Duration.ofMinutes(90));
        active.perform(get("/api/plan")).andExpect(status().isOk());
        clock.advance(Duration.ofMinutes(45));
        guests.deleteInactive();

        idle.perform(get("/api/plan")).andExpect(status().isUnauthorized());
        active.perform(get("/api/plan")).andExpect(status().isOk());
        assertThat(plans.count()).isEqualTo(1);
    }

    @Test
    void closingTheTabDeletesTheGuestButReloadingDoesNot() throws Exception {
        String closedToken = startGuest();
        String reloadedToken = startGuest();
        MockMvc closed = TestAuth.asUser(context, closedToken);
        MockMvc reloaded = TestAuth.asUser(context, reloadedToken);
        choosePlan(closed);
        choosePlan(reloaded);

        for (String token : new String[] { closedToken, reloadedToken, "bozuk" }) {
            anonymous.perform(post("/api/auth/guest/end").contentType(MediaType.TEXT_PLAIN).content(token))
                    .andExpect(status().isNoContent());
        }
        reloaded.perform(get("/api/plan")).andExpect(status().isOk());
        clock.advance(GuestService.END_GRACE.plusSeconds(1));
        guests.deleteEnded();

        closed.perform(get("/api/plan")).andExpect(status().isUnauthorized());
        reloaded.perform(get("/api/plan")).andExpect(status().isOk());
        assertThat(plans.count()).isEqualTo(1);
    }

    @Test
    void signingUpAsGuestMovesThePlanToTheNewAccount() throws Exception {
        String guestToken = startGuest();
        MockMvc guest = TestAuth.asUser(context, guestToken);
        choosePlan(guest);
        String email = "yeni@std.ieu.edu.tr";
        TestAuth.registerOnly(anonymous, email, TestAuth.PASSWORD);
        String code = context.getBean(RecordingEmailSender.class).lastCode(email);
        String body = TestAuth.postJson(guest, "/api/auth/verify", TestAuth.verifyJson(email, code, TestAuth.PASSWORD))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();

        MockMvc user = TestAuth.asUser(context, JsonPath.read(body, "$.token"));
        user.perform(get("/api/plan")).andExpect(status().isOk())
                .andExpect(jsonPath("$.departmentCode").value("ce"));
        guest.perform(get("/api/plan")).andExpect(status().isUnauthorized());
        assertThat(users.findAll()).noneMatch(u -> u.isGuest());
    }
}
