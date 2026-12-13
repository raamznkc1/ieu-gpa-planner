package edu.ieu.gpaplanner.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.TestAuth;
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

/** "Beni hatırla": token süresinin seçimi ve uzun token'ın iptali. */
@SpringBootTest
@AutoConfigureMockMvc
class RememberMeTest {

    private static final String EMAIL = "ali@std.ieu.edu.tr";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        TestAuth.register(context, mvc, EMAIL);
    }

    private String login(String extra) throws Exception {
        String body = TestAuth.postJson(mvc, "/api/auth/login",
                        "{\"email\": \"%s\", \"password\": \"%s\"%s}".formatted(EMAIL, TestAuth.PASSWORD, extra))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private static Duration lifetime(String token) {
        String claims = new String(Base64.getUrlDecoder().decode(token.split("\\.")[1]), StandardCharsets.UTF_8);
        Number issued = JsonPath.read(claims, "$.iat");
        Number expires = JsonPath.read(claims, "$.exp");
        return Duration.ofSeconds(expires.longValue() - issued.longValue());
    }

    private ResultActions me(String token) throws Exception {
        return mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    @Test
    void rememberMeChoosesTheTokenLifetime() throws Exception {
        assertThat(lifetime(login(", \"rememberMe\": true"))).isEqualTo(Duration.ofDays(30));
        assertThat(lifetime(login(", \"rememberMe\": false"))).isEqualTo(Duration.ofHours(24));
        assertThat(lifetime(login(""))).isEqualTo(Duration.ofHours(24));
    }

    @Test
    void verificationRemembersByDefaultAndPasswordChangeFollowsTheRequest() throws Exception {
        TestAuth.cleanDatabase(context);
        String verified = TestAuth.register(context, mvc, EMAIL);
        assertThat(lifetime(verified)).isEqualTo(Duration.ofDays(30));

        String body = mvc.perform(post("/api/auth/change-password")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + verified)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\": \"%s\", \"newPassword\": \"yeni-sifre-456\", \"rememberMe\": true}"
                                .formatted(TestAuth.PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(lifetime(JsonPath.read(body, "$.token"))).isEqualTo(Duration.ofDays(30));
        me(verified).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutEverywhereRejectsRememberedTokens() throws Exception {
        String remembered = login(", \"rememberMe\": true");
        me(remembered).andExpect(status().isOk());

        mvc.perform(post("/api/auth/logout-all").header(HttpHeaders.AUTHORIZATION, "Bearer " + login("")))
                .andExpect(status().isNoContent());

        me(remembered).andExpect(status().isUnauthorized());
    }
}
