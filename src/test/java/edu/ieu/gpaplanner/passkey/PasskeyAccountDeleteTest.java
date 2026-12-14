package edu.ieu.gpaplanner.passkey;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.ByteBuffer;
import java.util.Base64;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.user.AppUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

/** Hesabı passkey onayıyla silme. */
@SpringBootTest
@AutoConfigureMockMvc
class PasskeyAccountDeleteTest {

    private static final String EMAIL = "pk@std.ieu.edu.tr";
    private static final String ORIGIN = "http://localhost:8080";

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AppUserRepository users;

    private MockMvc user;
    private String userHandle;
    private FakeAuthenticator authenticator;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, EMAIL));
        userHandle = Base64.getUrlEncoder().withoutPadding().encodeToString(
                ByteBuffer.allocate(8).putLong(users.findByEmail(EMAIL).orElseThrow().getId()).array());
        authenticator = new FakeAuthenticator();
        String challenge = challenge("/api/auth/passkey/register/options");
        send("{\"credential\": %s}".formatted(authenticator.register(challenge, ORIGIN)),
                "/api/auth/passkey/register/verify").andExpect(status().isCreated());
    }

    private ResultActions send(String body, String path) throws Exception {
        return user.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String challenge(String path) throws Exception {
        return JsonPath.read(send("{}", path).andReturn().getResponse().getContentAsString(), "$.challenge");
    }

    private ResultActions deleteWith(FakeAuthenticator key, String challenge) throws Exception {
        return user.perform(delete("/api/account").contentType(MediaType.APPLICATION_JSON)
                .content("{\"credential\": %s}".formatted(key.authenticate(challenge, ORIGIN, userHandle))));
    }

    @Test
    void anotherKeyOrLoginChallengeIsRejected() throws Exception {
        deleteWith(new FakeAuthenticator(), challenge("/api/account/delete/passkey-options"))
                .andExpect(status().isBadRequest());
        String loginChallenge = JsonPath.read(
                TestAuth.postJson(anonymous, "/api/auth/passkey/login/options", "{}")
                        .andReturn().getResponse().getContentAsString(), "$.challenge");
        deleteWith(authenticator, loginChallenge).andExpect(status().isBadRequest());

        assertThat(users.findByEmail(EMAIL)).isPresent();
    }

    @Test
    void ownPasskeyDeletesTheAccount() throws Exception {
        deleteWith(authenticator, challenge("/api/account/delete/passkey-options")).andExpect(status().isNoContent());

        assertThat(users.findByEmail(EMAIL)).isEmpty();
    }
}
