package edu.ieu.gpaplanner.passkey;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.TestAuth;
import java.time.Duration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class PasskeyRegistrationTest {

    private static final String ORIGIN = "http://localhost:5173";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private MutableClock clock;

    private String token;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        token = TestAuth.register(context, mvc, "ali@std.ieu.edu.tr");
    }

    private ResultActions call(String path, String json) throws Exception {
        return mvc.perform(post(path).header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String challenge() throws Exception {
        String body = call("/api/auth/passkey/register/options", "{}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rp.id").value("localhost"))
                .andExpect(jsonPath("$.rp.name").value("GNO Planlayıcı"))
                .andExpect(jsonPath("$.authenticatorSelection.residentKey").value("required"))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.challenge");
    }

    private ResultActions register(String credential) throws Exception {
        return call("/api/auth/passkey/register/verify",
                "{\"name\": \"Windows Hello\", \"credential\": %s}".formatted(credential));
    }

    @Test
    void registersAPasskeyOncePerChallenge() throws Exception {
        String challenge = challenge();
        register(new FakeAuthenticator().register(challenge, ORIGIN))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Windows Hello"));
        register(new FakeAuthenticator().register(challenge, ORIGIN)).andExpect(status().isBadRequest());
    }

    @Test
    void rejectsWrongOriginUnknownAndExpiredChallenges() throws Exception {
        register(new FakeAuthenticator().register(challenge(), "https://kotu.example"))
                .andExpect(status().isBadRequest());
        register(new FakeAuthenticator().register("YmlsaW5tZXllbi1jaGFsbGVuZ2U", ORIGIN))
                .andExpect(status().isBadRequest());
        String old = challenge();
        clock.advance(Duration.ofMinutes(6));
        register(new FakeAuthenticator().register(old, ORIGIN)).andExpect(status().isBadRequest());
    }

    @Test
    void needsARegisteredUser() throws Exception {
        TestAuth.postJson(mvc, "/api/auth/passkey/register/options", "{}").andExpect(status().isUnauthorized());
        String body = TestAuth.postJson(mvc, "/api/auth/guest", "{}").andReturn().getResponse().getContentAsString();
        token = JsonPath.read(body, "$.token");
        call("/api/auth/passkey/register/options", "{}").andExpect(status().isForbidden());
    }
}
