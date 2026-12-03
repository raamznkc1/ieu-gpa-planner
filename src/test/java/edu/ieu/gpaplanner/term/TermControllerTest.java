package edu.ieu.gpaplanner.term;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class TermControllerTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private TermRepository repository;

    @Autowired
    private AppUserRepository users;

    /** Giriş yapmış bir öğrenci olarak istek atar. */
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(repository, users);
        mockMvc = TestAuth.asUser(context, TestAuth.register(anonymous, "ogrenci@std.ieu.edu.tr"));
    }

    private long createTerm(int year, String season) throws Exception {
        String body = mockMvc.perform(post("/api/terms")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"academicYear\": %d, \"season\": \"%s\"}".formatted(year, season)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private static String grade(String code, String name, int ects, String grade) {
        return """
                {"courseCode": "%s", "courseName": "%s", "ects": %d, "grade": %s}
                """.formatted(code, name, ects, grade == null ? "null" : "\"" + grade + "\"");
    }

    @Test
    void termAndGradeCrudFlow() throws Exception {
        long termId = createTerm(2025, "FALL");

        // Ders ekle (kod normalize edilir)
        String body = mockMvc.perform(post("/api/terms/{id}/grades", termId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(grade(" se  115 ", "Introduction to Programming I", 7, "BA")))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.courseCode").value("SE 115"))
                .andExpect(jsonPath("$.grade").value("BA"))
                .andReturn().getResponse().getContentAsString();
        long gradeId = ((Number) JsonPath.read(body, "$.id")).longValue();

        mockMvc.perform(post("/api/terms/{id}/grades", termId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(grade("MATH 153", "Calculus I", 6, null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.grade").isEmpty());

        // Dönem: etiket, dersler, dönem ortalaması (notsuz ders sayılmaz)
        mockMvc.perform(get("/api/terms/{id}", termId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.label").value("2025-2026 Güz"))
                .andExpect(jsonPath("$.grades", hasSize(2)))
                .andExpect(jsonPath("$.gpa").value(3.5))
                .andExpect(jsonPath("$.countedEcts").value(7));

        // Notu güncelle
        mockMvc.perform(put("/api/terms/{t}/grades/{g}", termId, gradeId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(grade("SE 115", "Introduction to Programming I", 7, "AA")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grade").value("AA"));

        // Dersi sil
        mockMvc.perform(delete("/api/terms/{t}/grades/{g}", termId, gradeId))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/terms/{id}", termId))
                .andExpect(jsonPath("$.grades", hasSize(1)));

        // Dönemi güncelle ve sil
        mockMvc.perform(put("/api/terms/{id}", termId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"academicYear\": 2025, \"season\": \"SPRING\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.label").value("2025-2026 Bahar"));
        mockMvc.perform(delete("/api/terms/{id}", termId)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/terms/{id}", termId)).andExpect(status().isNotFound());
    }

    @Test
    void termsAreListedChronologically() throws Exception {
        createTerm(2025, "SUMMER");
        createTerm(2024, "SPRING");
        createTerm(2025, "FALL");
        createTerm(2024, "FALL");
        mockMvc.perform(get("/api/terms"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].label").value("2024-2025 Güz"))
                .andExpect(jsonPath("$[1].label").value("2024-2025 Bahar"))
                .andExpect(jsonPath("$[2].label").value("2025-2026 Güz"))
                .andExpect(jsonPath("$[3].label").value("2025-2026 Yaz"));
    }

    @Test
    void duplicateTermAndDuplicateCourseAreRejected() throws Exception {
        long termId = createTerm(2025, "FALL");
        mockMvc.perform(post("/api/terms")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"academicYear\": 2025, \"season\": \"FALL\"}"))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/terms/{id}/grades", termId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(grade("SE 115", "Prog I", 7, "AA")))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/terms/{id}/grades", termId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(grade("se 115", "Prog I", 7, "BB")))
                .andExpect(status().isConflict());
    }

    @Test
    void invalidInputReturnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/terms")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"academicYear\": null, \"season\": null}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.academicYear").exists())
                .andExpect(jsonPath("$.errors.season").exists());

        long termId = createTerm(2025, "FALL");
        mockMvc.perform(post("/api/terms/{id}/grades", termId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(grade("", " ", 0, null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.courseCode").exists())
                .andExpect(jsonPath("$.errors.courseName").exists())
                .andExpect(jsonPath("$.errors.ects").exists());

        // Bilinmeyen harf notu
        mockMvc.perform(post("/api/terms/{id}/grades", termId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(grade("SE 115", "Prog I", 7, "A+")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void missingRecordsReturnNotFound() throws Exception {
        mockMvc.perform(get("/api/terms/{id}", 9999)).andExpect(status().isNotFound());
        mockMvc.perform(post("/api/terms/{id}/grades", 9999)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(grade("SE 115", "Prog I", 7, "AA")))
                .andExpect(status().isNotFound());
        long termId = createTerm(2025, "FALL");
        mockMvc.perform(delete("/api/terms/{t}/grades/{g}", termId, 9999))
                .andExpect(status().isNotFound());
    }
}
