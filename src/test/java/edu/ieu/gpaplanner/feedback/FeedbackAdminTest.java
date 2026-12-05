package edu.ieu.gpaplanner.feedback;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;

import edu.ieu.gpaplanner.security.AdminAccess;
import edu.ieu.gpaplanner.support.MutableClock;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.user.AppUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(properties = "app.admin-emails= Yonetici@Ornek.test , ikinci@ornek.test")
@AutoConfigureMockMvc
class FeedbackAdminTest {

    private static final String ADMIN = "yonetici@ornek.test";
    private static final String USER = "ayse@std.ieu.edu.tr";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private FeedbackRepository feedback;

    @Autowired
    private MutableClock clock;

    private MockMvc admin;
    private MockMvc user;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        admin = TestAuth.asUser(context, TestAuth.register(context, mvc, ADMIN));
        user = TestAuth.asUser(context, TestAuth.register(context, mvc, USER));
        feedback.save(new Feedback(FeedbackType.BUG, "İlk mesaj", "ali@ornek.test", clock.instant()));
        clock.advance(Duration.ofMinutes(5));
        feedback.save(new Feedback(FeedbackType.SUGGESTION, "İkinci mesaj", null, clock.instant()));
    }

    @Test
    void adminSeesFeedbackNewestFirst() throws Exception {
        admin.perform(get("/api/admin/feedback"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].message").value("İkinci mesaj"))
                .andExpect(jsonPath("$[0].type").value("SUGGESTION"))
                .andExpect(jsonPath("$[0].contactEmail").doesNotExist())
                .andExpect(jsonPath("$[1].message").value("İlk mesaj"))
                .andExpect(jsonPath("$[1].contactEmail").value("ali@ornek.test"))
                .andExpect(jsonPath("$[1].createdAt").exists());
    }

    @Test
    void othersCannotSeeOrDeleteFeedback() throws Exception {
        user.perform(get("/api/admin/feedback"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Bu sayfaya erişimin yok"));
        Long id = feedback.findAll().get(0).getId();
        user.perform(delete("/api/admin/feedback/" + id)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/feedback")).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/admin/feedback/" + id)).andExpect(status().isUnauthorized());
        assertThat(feedback.count()).isEqualTo(2);
    }

    @Test
    void adminCanDeleteFeedback() throws Exception {
        Long id = feedback.findAll().get(0).getId();
        admin.perform(delete("/api/admin/feedback/" + id)).andExpect(status().isNoContent());
        admin.perform(delete("/api/admin/feedback/" + id)).andExpect(status().isNotFound());
        assertThat(feedback.existsById(id)).isFalse();
        assertThat(feedback.count()).isEqualTo(1);
    }

    @Test
    void meTellsOnlyWhetherTheUserIsAdmin() throws Exception {
        admin.perform(get("/api/auth/me")).andExpect(jsonPath("$.admin").value(true));
        String body = user.perform(get("/api/auth/me"))
                .andExpect(jsonPath("$.admin").value(false))
                .andReturn().getResponse().getContentAsString();
        // Yönetici listesi hiçbir cevapta görünmez
        assertThat(body).doesNotContain(ADMIN).doesNotContain("ikinci@ornek.test");
    }

    @Test
    void unverifiedAccountWithAnAdminEmailIsNotAdmin() throws Exception {
        TestAuth.registerOnly(mvc, "ikinci@ornek.test", TestAuth.PASSWORD);
        AppUserRepository users = context.getBean(AppUserRepository.class);
        AdminAccess access = context.getBean(AdminAccess.class);
        assertThat(access.isAdmin(users.findByEmail(ADMIN).orElseThrow())).isTrue();
        assertThat(access.isAdmin(users.findByEmail("ikinci@ornek.test").orElseThrow())).isFalse();
        assertThat(access.isAdmin(users.findByEmail(USER).orElseThrow())).isFalse();
    }

    @Test
    void emptyAdminListMeansNoAdmins() {
        AppUserRepository users = context.getBean(AppUserRepository.class);
        assertThat(new AdminAccess("").isAdmin(users.findByEmail(ADMIN).orElseThrow())).isFalse();
        assertThat(new AdminAccess(" , ").isAdmin(users.findByEmail(ADMIN).orElseThrow())).isFalse();
    }
}
