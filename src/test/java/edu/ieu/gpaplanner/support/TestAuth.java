package edu.ieu.gpaplanner.support;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.plan.StudyPlanRepository;
import edu.ieu.gpaplanner.term.TermRepository;
import edu.ieu.gpaplanner.user.AppUserRepository;
import org.springframework.context.ApplicationContext;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/** Testlerde kullanıcı kaydı ve token'lı istek yardımcıları. */
public final class TestAuth {

    public static final String PASSWORD = "gizli-sifre-123";

    private TestAuth() {
    }

    /** Kullanıcı verisini (planlar, dönemler, kullanıcılar) siler; müfredat verisi kalır. */
    public static void cleanDatabase(ApplicationContext context) {
        context.getBean(StudyPlanRepository.class).deleteAll();
        context.getBean(TermRepository.class).deleteAll();
        context.getBean(AppUserRepository.class).deleteAll();
    }

    /** Kullanıcıyı kaydeder ve token'ını döndürür. */
    public static String register(MockMvc mvc, String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    /** Her isteğe otomatik olarak "Authorization: Bearer <token>" ekleyen bir MockMvc. */
    public static MockMvc asUser(WebApplicationContext context, String token) {
        return MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .defaultRequest(get("/").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .build();
    }
}
