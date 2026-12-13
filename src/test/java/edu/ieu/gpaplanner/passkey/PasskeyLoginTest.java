package edu.ieu.gpaplanner.passkey;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.ByteBuffer;
import java.util.Base64;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.stats.DailyStatRepository;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.user.AppUserRepository;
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
class PasskeyLoginTest {

    private static final String EMAIL = "ali@std.ieu.edu.tr";
    private static final String ORIGIN = "http://localhost:8080";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private DailyStatRepository stats;

    @Autowired
    private AppUserRepository users;

    private String token;
    private String userHandle;
    private FakeAuthenticator authenticator;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        token = TestAuth.register(context, mvc, EMAIL);
        long id = users.findByEmail(EMAIL).orElseThrow().getId();
        userHandle = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(ByteBuffer.allocate(8).putLong(id).array());
        authenticator = new FakeAuthenticator();
        String challenge = JsonPath.read(authorized("/api/auth/passkey/register/options", "{}")
                .andReturn().getResponse().getContentAsString(), "$.challenge");
        authorized("/api/auth/passkey/register/verify",
                "{\"credential\": %s}".formatted(authenticator.register(challenge, ORIGIN)))
                .andExpect(status().isCreated());
    }

    private ResultActions authorized(String path, String json) throws Exception {
        return mvc.perform(post(path).header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String challenge() throws Exception {
        return JsonPath.read(TestAuth.postJson(mvc, "/api/auth/passkey/login/options", "{}")
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.challenge");
    }

    private ResultActions login(String credential) throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/passkey/login/verify",
                "{\"rememberMe\": true, \"credential\": %s}".formatted(credential));
    }

    private ResultActions signIn(String challenge, String origin) throws Exception {
        authenticator.signCount++;
        return login(authenticator.authenticate(challenge, origin, userHandle));
    }

    private ResultActions me(String t) throws Exception {
        return mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + t));
    }

    @Test
    void signsInWithoutAnEmailAndFollowsTheTokenVersion() throws Exception {
        String body = signIn(challenge(), ORIGIN).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String passkeyToken = JsonPath.read(body, "$.token");
        assertThat((String) JsonPath.read(body, "$.email")).isEqualTo(EMAIL);
        me(passkeyToken).andExpect(status().isOk());
        assertThat(stats.findAll()).anyMatch(s -> s.getMetric() == StatMetric.PASSKEY_LOGIN);

        authorized("/api/auth/logout-all", "{}").andExpect(status().isNoContent());
        me(passkeyToken).andExpect(status().isUnauthorized());
        // Passkey silinmez: yeniden giriş yapılabilir
        signIn(challenge(), ORIGIN).andExpect(status().isOk());
    }

    @Test
    void rejectsWrongOriginReusedChallengeAndStaleCounter() throws Exception {
        signIn(challenge(), "https://kotu.example").andExpect(status().isUnauthorized());
        String challenge = challenge();
        signIn(challenge, ORIGIN).andExpect(status().isOk());
        signIn(challenge, ORIGIN).andExpect(status().isUnauthorized());
        authenticator.signCount = 0;
        login(authenticator.authenticate(challenge(), ORIGIN, userHandle)).andExpect(status().isUnauthorized());
    }

    @Test
    void listsRenamesAndDeletesAPasskeyWhichThenCannotSignIn() throws Exception {
        String bearer = "Bearer " + token;
        String list = mvc.perform(get("/api/auth/passkeys").header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Passkey"))
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(list, "$[0].id");

        mvc.perform(patch("/api/auth/passkeys/" + id).header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\": \" iPhone \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("iPhone"));

        String other = TestAuth.register(context, mvc, "ayse@std.ieu.edu.tr");
        mvc.perform(delete("/api/auth/passkeys/" + id).header(HttpHeaders.AUTHORIZATION, "Bearer " + other))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/auth/passkeys/" + id).header(HttpHeaders.AUTHORIZATION, bearer))
                .andExpect(status().isNoContent());

        signIn(challenge(), ORIGIN).andExpect(status().isUnauthorized());
    }

    @Test
    void repeatedFailuresAreRateLimited() throws Exception {
        for (int i = 0; i < 5; i++) {
            signIn("YmlsaW5tZXllbi1jaGFsbGVuZ2U", ORIGIN).andExpect(status().isUnauthorized());
        }
        signIn(challenge(), ORIGIN).andExpect(status().isTooManyRequests());
    }
}
