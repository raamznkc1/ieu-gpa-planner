package edu.ieu.gpaplanner.gpa;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.term.TermRepository;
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
class GpaControllerTest {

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

    private void addGrade(long termId, String code, int ects, String grade) throws Exception {
        mockMvc.perform(post("/api/terms/{id}/grades", termId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courseCode": "%s", "courseName": "Ders", "ects": %d, "grade": "%s"}
                                """.formatted(code, ects, grade)))
                .andExpect(status().isCreated());
    }

    /** 1. dönem: MATH 153 FF (6), SE 115 AA (6), TURK 101 S (2). 2. dönem: MATH 153 tekrar CC (6). */
    private void seed() throws Exception {
        long fall = createTerm(2024, "FALL");
        addGrade(fall, "MATH 153", 6, "FF");
        addGrade(fall, "SE 115", 6, "AA");
        addGrade(fall, "TURK 101", 2, "S");
        long spring = createTerm(2024, "SPRING");
        addGrade(spring, "MATH 153", 6, "CC");
    }

    @Test
    void emptySummary() throws Exception {
        mockMvc.perform(get("/api/gpa"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cumulativeGpa").isEmpty())
                .andExpect(jsonPath("$.countedEcts").value(0))
                .andExpect(jsonPath("$.terms", hasSize(0)));
    }

    @Test
    void summaryUsesLatestAttemptForRepeatedCourse() throws Exception {
        seed();
        mockMvc.perform(get("/api/gpa"))
                .andExpect(status().isOk())
                // (AA 4.0*6 + CC 2.0*6) / 12 = 3.00 — eski FF artık sayılmıyor, S ortalamaya girmiyor
                .andExpect(jsonPath("$.cumulativeGpa").value(3.0))
                .andExpect(jsonPath("$.countedEcts").value(12))
                .andExpect(jsonPath("$.terms", hasSize(2)))
                // 1. dönem DNO: (0*6 + 4*6)/12 = 2.00
                .andExpect(jsonPath("$.terms[0].termGpa").value(2.0))
                .andExpect(jsonPath("$.terms[0].cumulativeGpa").value(2.0))
                .andExpect(jsonPath("$.terms[1].termGpa").value(2.0))
                .andExpect(jsonPath("$.terms[1].cumulativeGpa").value(3.0));
    }

    @Test
    void simulationDoesNotSaveAnything() throws Exception {
        seed();
        mockMvc.perform(post("/api/gpa/simulate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"courses": [
                                  {"courseCode": "SE 116", "ects": 6, "grade": "AA"},
                                  {"courseCode": "math 153", "ects": 6, "grade": "BB"}
                                ]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentGpa").value(3.0))
                .andExpect(jsonPath("$.currentEcts").value(12))
                // SE 115 AA, SE 116 AA, MATH 153 BB (tekrar, CC'nin yerine geçer): (24+24+18)/18 = 3.67
                .andExpect(jsonPath("$.simulatedGpa").value(3.67))
                .andExpect(jsonPath("$.simulatedEcts").value(18))
                .andExpect(jsonPath("$.difference").value(0.67));

        // Kayıtlı veri değişmedi
        mockMvc.perform(get("/api/gpa"))
                .andExpect(jsonPath("$.cumulativeGpa").value(3.0))
                .andExpect(jsonPath("$.terms", hasSize(2)));
    }

    @Test
    void simulationWithoutHistory() throws Exception {
        mockMvc.perform(post("/api/gpa/simulate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courses\": [{\"courseCode\": \"SE 115\", \"ects\": 6, \"grade\": \"BA\"}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentGpa").isEmpty())
                .andExpect(jsonPath("$.simulatedGpa").value(3.5))
                .andExpect(jsonPath("$.difference").isEmpty());
    }

    @Test
    void invalidSimulationReturnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/gpa/simulate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courses\": []}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/gpa/simulate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courses\": [{\"courseCode\": \"\", \"ects\": 0, \"grade\": null}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors['courses[0].grade']").exists());
    }
}
