package edu.ieu.gpaplanner.user;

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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class ProfileTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private WebApplicationContext context;

    private MockMvc user;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        user = TestAuth.asUser(context, TestAuth.register(context, mvc, "ayse@std.ieu.edu.tr"));
    }

    private ResultActions save(String json) throws Exception {
        return user.perform(put("/api/auth/profile").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void nameIsEmptyUntilSet() throws Exception {
        user.perform(get("/api/auth/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ayse@std.ieu.edu.tr"))
                .andExpect(jsonPath("$.displayName").isEmpty())
                .andExpect(jsonPath("$.admin").value(false));
    }

    @Test
    void nameIsSavedTrimmedAndCanBeCleared() throws Exception {
        save("{\"displayName\": \"  Ayşe   Nur  \"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("Ayşe Nur"));
        user.perform(get("/api/auth/me")).andExpect(jsonPath("$.displayName").value("Ayşe Nur"));

        save("{\"displayName\": \"   \"}").andExpect(status().isOk()).andExpect(jsonPath("$.displayName").isEmpty());
        save("{}").andExpect(status().isOk()).andExpect(jsonPath("$.displayName").isEmpty());
    }

    @Test
    void nameIsAtMostFiftyCharacters() throws Exception {
        save("{\"displayName\": \"%s\"}".formatted("a".repeat(51)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.displayName").value("Ad en fazla 50 karakter olabilir"));
        save("{\"displayName\": \"%s\"}".formatted("a".repeat(50))).andExpect(status().isOk());
    }

    @Test
    void targetIsSavedRoundedAndCanBeCleared() throws Exception {
        user.perform(get("/api/auth/me")).andExpect(jsonPath("$.targetGpa").isEmpty());
        saveTarget("{\"targetGpa\": 3.256}").andExpect(status().isOk()).andExpect(jsonPath("$.targetGpa").value(3.26));
        user.perform(get("/api/auth/me")).andExpect(jsonPath("$.targetGpa").value(3.26));
        saveTarget("{\"targetGpa\": null}").andExpect(status().isOk()).andExpect(jsonPath("$.targetGpa").isEmpty());
    }

    @Test
    void targetIsBetweenZeroAndFourAndNeedsLogin() throws Exception {
        saveTarget("{\"targetGpa\": 4.5}").andExpect(status().isBadRequest());
        saveTarget("{\"targetGpa\": -1}").andExpect(status().isBadRequest());
        mvc.perform(put("/api/auth/target").contentType(MediaType.APPLICATION_JSON).content("{\"targetGpa\": 3}"))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions saveTarget(String json) throws Exception {
        return user.perform(put("/api/auth/target").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void tourIsUnseenUntilMarked() throws Exception {
        user.perform(get("/api/auth/me")).andExpect(jsonPath("$.tourSeen").value(false));
        user.perform(put("/api/auth/tour-seen")).andExpect(status().isNoContent());
        user.perform(get("/api/auth/me")).andExpect(jsonPath("$.tourSeen").value(true));
        mvc.perform(put("/api/auth/tour-seen")).andExpect(status().isUnauthorized());
    }

    @Test
    void needsLogin() throws Exception {
        mvc.perform(put("/api/auth/profile").contentType(MediaType.APPLICATION_JSON).content("{\"displayName\": \"X\"}"))
                .andExpect(status().isUnauthorized());
    }
}
