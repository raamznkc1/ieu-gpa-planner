package edu.ieu.gpaplanner.user;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

@SpringBootTest
@AutoConfigureMockMvc
class ChangePasswordTest {

    private static final String EMAIL = "ali@std.ieu.edu.tr";
    private static final String NEW_PASSWORD = "yeni-sifre-456";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    private String token;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        token = TestAuth.register(context, mvc, EMAIL);
    }

    private ResultActions me(String t) throws Exception {
        return mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + t));
    }

    private ResultActions change(String t, String current, String next) throws Exception {
        return mvc.perform(post("/api/auth/change-password")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\": \"%s\", \"newPassword\": \"%s\"}".formatted(current, next)));
    }

    private ResultActions login(String password) throws Exception {
        return TestAuth.postJson(mvc, "/api/auth/login",
                "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(EMAIL, password));
    }

    @Test
    void changingThePasswordEndsOtherSessionsAndReturnsANewToken() throws Exception {
        String otherDevice = JsonPath.read(login(TestAuth.PASSWORD).andReturn().getResponse().getContentAsString(),
                "$.token");

        String body = change(token, TestAuth.PASSWORD, NEW_PASSWORD).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String newToken = JsonPath.read(body, "$.token");

        me(token).andExpect(status().isUnauthorized());
        me(otherDevice).andExpect(status().isUnauthorized());
        me(newToken).andExpect(status().isOk());
        login(TestAuth.PASSWORD).andExpect(status().isUnauthorized());
        login(NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void wrongCurrentPasswordIs400AndKeepsTheSession() throws Exception {
        change(token, "yanlis-sifre-1", NEW_PASSWORD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Mevcut şifre hatalı"));
        me(token).andExpect(status().isOk());
        login(TestAuth.PASSWORD).andExpect(status().isOk());
    }

    @Test
    void newPasswordMustFollowTheRules() throws Exception {
        change(token, TestAuth.PASSWORD, "kisa1").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newPassword").exists());
    }

    @Test
    void changePasswordNeedsAToken() throws Exception {
        TestAuth.postJson(mvc, "/api/auth/change-password",
                "{\"currentPassword\": \"%s\", \"newPassword\": \"%s\"}".formatted(TestAuth.PASSWORD, NEW_PASSWORD))
                .andExpect(status().isUnauthorized());
        TestAuth.postJson(mvc, "/api/auth/logout-all", "{}").andExpect(status().isUnauthorized());
    }

    @Test
    void logoutAllEndsEverySession() throws Exception {
        String otherDevice = JsonPath.read(login(TestAuth.PASSWORD).andReturn().getResponse().getContentAsString(),
                "$.token");
        mvc.perform(post("/api/auth/logout-all").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());
        me(token).andExpect(status().isUnauthorized());
        me(otherDevice).andExpect(status().isUnauthorized());
        login(TestAuth.PASSWORD).andExpect(status().isOk());
    }
}
