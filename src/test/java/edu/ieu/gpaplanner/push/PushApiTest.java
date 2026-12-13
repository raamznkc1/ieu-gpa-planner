package edu.ieu.gpaplanner.push;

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
import edu.ieu.gpaplanner.support.RecordingPushSender;
import edu.ieu.gpaplanner.support.TestAuth;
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
class PushApiTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private RecordingPushSender sender;

    @Autowired
    private PushDeviceRepository devices;

    @Autowired
    private DailyStatRepository stats;

    private MockMvc user;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "bildirim@std.ieu.edu.tr"));
    }

    private long count(StatMetric metric) {
        return stats.findAll().stream().filter(s -> s.getMetric() == metric).mapToLong(s -> s.getCount()).sum();
    }

    @Test
    void preferencesDefaultAndUpdate() throws Exception {
        user.perform(get("/api/push"))
                .andExpect(jsonPath("$.publicKey").value("test-public-key"))
                .andExpect(jsonPath("$.preferences.classReminder").value(true))
                .andExpect(jsonPath("$.preferences.leadMinutes").value(15))
                .andExpect(jsonPath("$.preferences.quietStart").value("23:00:00"))
                .andExpect(jsonPath("$.preferences.quietEnd").value("07:30:00"));
        String body = "{\"classReminder\": false, \"attendanceWarning\": true, \"examReminder\": true,"
                + " \"gradeReminder\": false, \"leadMinutes\": %d, \"quietStart\": \"22:00\", \"quietEnd\": \"08:00\"}";
        user.perform(put("/api/push/preferences").contentType(MediaType.APPLICATION_JSON)
                .content(body.formatted(30))).andExpect(status().isOk());
        user.perform(get("/api/push"))
                .andExpect(jsonPath("$.preferences.classReminder").value(false))
                .andExpect(jsonPath("$.preferences.leadMinutes").value(30));
        user.perform(put("/api/push/preferences").contentType(MediaType.APPLICATION_JSON)
                .content(body.formatted(500))).andExpect(status().isBadRequest());
    }

    @Test
    void devicesAreRegisteredOnceListedAndRemoved() throws Exception {
        PushTestData.subscribe(user, PushTestData.ENDPOINT);
        PushTestData.subscribe(user, PushTestData.ENDPOINT);
        assertThat(devices.count()).isEqualTo(1);
        assertThat(count(StatMetric.PUSH_SUBSCRIBE)).isEqualTo(1);
        String body = user.perform(get("/api/push")).andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(body, "$.devices[0].id");
        user.perform(delete("/api/push/subscriptions/{id}", id)).andExpect(status().isNoContent());
        // Kaldırılan cihaz sessiz yenilemeyle geri gelmez
        user.perform(post("/api/push/subscriptions?refresh=true").contentType(MediaType.APPLICATION_JSON)
                .content(PushTestData.subscription(PushTestData.ENDPOINT))).andExpect(status().isNoContent());
        assertThat(devices.count()).isZero();
    }

    @Test
    void onlyKnownPushServicesAreAccepted() throws Exception {
        for (String endpoint : new String[] {"http://fcm.googleapis.com/x", "https://localhost/x",
                "https://fcm.googleapis.com.evil.example/x", "https://169.254.169.254/x"}) {
            user.perform(post("/api/push/subscriptions").contentType(MediaType.APPLICATION_JSON)
                    .content(PushTestData.subscription(endpoint))).andExpect(status().isBadRequest());
        }
    }

    @Test
    void testNotificationDropsGoneSubscriptions() throws Exception {
        PushTestData.subscribe(user, PushTestData.ENDPOINT);
        PushTestData.subscribe(user, "https://web.push.apple.com/eski");
        sender.answer("https://web.push.apple.com/eski", PushSender.Result.GONE);
        user.perform(post("/api/push/test")).andExpect(jsonPath("$.sent").value(1));
        assertThat(devices.findAll()).extracting(PushDevice::getEndpoint).containsExactly(PushTestData.ENDPOINT);
        assertThat(sender.sent()).singleElement().extracting(RecordingPushSender.Sent::payload).asString()
                .contains("Deneme bildirimi");
        assertThat(count(StatMetric.PUSH_SENT)).isEqualTo(1);
        user.perform(post("/api/push/test")).andExpect(status().isTooManyRequests());
    }

    @Test
    void signingOutEverywhereForgetsDevices() throws Exception {
        PushTestData.subscribe(user, PushTestData.ENDPOINT);
        user.perform(post("/api/auth/logout-all")).andExpect(status().isNoContent());
        assertThat(devices.count()).isZero();
    }

    @Test
    void guestsAndAnonymousHaveNoPush() throws Exception {
        String body = TestAuth.postJson(anonymous, "/api/auth/guest", "")
                .andReturn().getResponse().getContentAsString();
        MockMvc guest = TestAuth.asUser(context, JsonPath.read(body, "$.token"));
        guest.perform(get("/api/push")).andExpect(status().isForbidden());
        guest.perform(post("/api/push/subscriptions").contentType(MediaType.APPLICATION_JSON)
                .content(PushTestData.subscription(PushTestData.ENDPOINT))).andExpect(status().isForbidden());
        anonymous.perform(get("/api/push")).andExpect(status().isUnauthorized());
    }
}
