package edu.ieu.gpaplanner.gpa;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class ScenarioControllerTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    private MockMvc user;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, anonymous, "ogrenci@std.ieu.edu.tr"));
    }

    private void save(MockMvc mvc, String name, String data) throws Exception {
        mvc.perform(put("/api/gpa/scenarios").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"" + name + "\", \"data\": \"" + data + "\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void savesListsOverwritesAndDeletes() throws Exception {
        save(user, "Iyimser", "{}");
        save(user, "Iyimser", "{\\\"a\\\":1}"); // aynı ad: üzerine yazar
        save(user, "Kotumser", "{}");

        user.perform(get("/api/gpa/scenarios"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        String id = user.perform(get("/api/gpa/scenarios")).andReturn().getResponse().getContentAsString()
                .replaceAll("(?s).*?\"id\":(\\d+).*", "$1");
        user.perform(delete("/api/gpa/scenarios/" + id)).andExpect(status().isNoContent());
        user.perform(get("/api/gpa/scenarios")).andExpect(jsonPath("$", hasSize(1)));
        user.perform(delete("/api/gpa/scenarios/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void scenariosAreRegisteredOnlyAndValidated() throws Exception {
        anonymous.perform(get("/api/gpa/scenarios")).andExpect(status().isUnauthorized());
        user.perform(put("/api/gpa/scenarios").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \" \", \"data\": \"{}\"}"))
                .andExpect(status().isBadRequest());
    }
}
