package edu.ieu.gpaplanner.user;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.support.TestPlan;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;


    @Autowired
    private AppUserRepository users;

    @BeforeEach
    void cleanDatabase() {
        TestAuth.cleanDatabase(context);
    }

    private static String credentials(String email, String password) {
        return "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, password);
    }

    @Test
    void registerThenLoginThenMe() throws Exception {
        anonymous.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(" Ali@Std.IEU.edu.tr ", TestAuth.PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.email").value("ali@std.ieu.edu.tr"));

        // Şifre düz metin saklanmıyor
        AppUser saved = users.findByEmail("ali@std.ieu.edu.tr").orElseThrow();
        org.assertj.core.api.Assertions.assertThat(saved.getPasswordHash()).doesNotContain(TestAuth.PASSWORD);

        String body = anonymous.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("ali@std.ieu.edu.tr", TestAuth.PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String token = JsonPath.read(body, "$.token");

        anonymous.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ali@std.ieu.edu.tr"));
    }

    @Test
    void duplicateEmailIsRejected() throws Exception {
        TestAuth.register(anonymous, "ali@std.ieu.edu.tr");
        anonymous.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("ALI@std.ieu.edu.tr", "baska-sifre-1")))
                .andExpect(status().isConflict());
    }

    @Test
    void wrongPasswordOrUnknownEmailIsUnauthorized() throws Exception {
        TestAuth.register(anonymous, "ali@std.ieu.edu.tr");
        anonymous.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("ali@std.ieu.edu.tr", "yanlis-sifre")))
                .andExpect(status().isUnauthorized());
        anonymous.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("yok@std.ieu.edu.tr", TestAuth.PASSWORD)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void invalidRegistrationIsBadRequest() throws Exception {
        anonymous.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("e-posta-degil", "kisa")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void passwordMustContainLettersAndDigits() throws Exception {
        for (String[] c : new String[][] {
                {"sadeceharf", "Şifre en az bir harf ve bir rakam içermeli"},
                {"12345678", "Şifre en az bir harf ve bir rakam içermeli"},
                {"abc1", "Şifre 8 ile 72 karakter arasında olmalı"},
                {"a1".repeat(37), "Şifre 8 ile 72 karakter arasında olmalı"}}) {
            anonymous.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(credentials("ali@std.ieu.edu.tr", c[0])))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors.password").value(c[1]));
        }
        // Türkçe harf de harf sayılır
        anonymous.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("ali@std.ieu.edu.tr", "şğüöçı2025")))
                .andExpect(status().isCreated());
    }

    @Test
    void protectedEndpointsRequireValidToken() throws Exception {
        anonymous.perform(get("/api/plan")).andExpect(status().isUnauthorized());
        anonymous.perform(get("/api/gpa")).andExpect(status().isUnauthorized());
        anonymous.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        anonymous.perform(get("/api/plan").header(HttpHeaders.AUTHORIZATION, "Bearer bozuk.token.degeri"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenOfDeletedUserIsRejected() throws Exception {
        String token = TestAuth.register(anonymous, "ali@std.ieu.edu.tr");
        users.deleteAll();
        anonymous.perform(get("/api/plan").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void usersOnlySeeTheirOwnData() throws Exception {
        MockMvc ali = TestAuth.asUser(context, TestAuth.register(anonymous, "ali@std.ieu.edu.tr"));
        MockMvc ayse = TestAuth.asUser(context, TestAuth.register(anonymous, "ayse@std.ieu.edu.tr"));

        TestPlan.choose(ali, "ce", "2025");
        TestPlan.grade(ali, 1, "SE 115", "AA");
        long aliCourse = TestPlan.courseId(ali, 1, "SE 115");

        // Ayşe, Ali'nin verisini göremez, değiştiremez, silemez
        ayse.perform(get("/api/plan")).andExpect(status().isNotFound());
        ayse.perform(get("/api/gpa")).andExpect(jsonPath("$.cumulativeGpa").isEmpty());
        TestPlan.choose(ayse, "ce", "2025");
        ayse.perform(put("/api/plan/courses/{id}", aliCourse)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"TAKEN\", \"grade\": \"FF\"}"))
                .andExpect(status().isNotFound());
        ayse.perform(delete("/api/plan/courses/{id}", aliCourse)).andExpect(status().isNotFound());
        ayse.perform(get("/api/gpa")).andExpect(jsonPath("$.cumulativeGpa").isEmpty());

        // Ali'nin verisi yerinde
        ali.perform(get("/api/plan")).andExpect(jsonPath("$.courses[0].grade").value("AA"));
        ali.perform(get("/api/gpa")).andExpect(jsonPath("$.cumulativeGpa").value(4.0));
    }
}
