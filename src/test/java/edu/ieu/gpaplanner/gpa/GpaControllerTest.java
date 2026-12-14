package edu.ieu.gpaplanner.gpa;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ieu.gpaplanner.support.TestAuth;
import edu.ieu.gpaplanner.support.TestPlan;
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

    /** Giriş yapmış bir öğrenci olarak istek atar. */
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        mockMvc = TestAuth.asUser(context, TestAuth.register(context, anonymous, "ogrenci@std.ieu.edu.tr"));
    }

    /**
     * Bilgisayar Mühendisliği 2025 planı. 1. dönem: MATH 153 FF (6), SE 115 AA (6), IUE 100 S (2).
     * 2. dönem: MATH 153 tekrar (ekstra satır) CC (6).
     */
    private void seed() throws Exception {
        TestPlan.choose(mockMvc, "ce", "2025");
        TestPlan.grade(mockMvc, 1, "MATH 153", "FF");
        TestPlan.grade(mockMvc, 1, "SE 115", "AA");
        TestPlan.grade(mockMvc, 1, "IUE 100", "S");
        TestPlan.addTaken(mockMvc, 2, "MATH 153", 6, "CC");
    }

    @Test
    void emptySummary() throws Exception {
        mockMvc.perform(get("/api/gpa"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cumulativeGpa").isEmpty())
                .andExpect(jsonPath("$.countedEcts").value(0))
                .andExpect(jsonPath("$.completedEcts").value(0))
                .andExpect(jsonPath("$.requiredEcts").value(0))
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
                .andExpect(jsonPath("$.terms", hasSize(8)))
                .andExpect(jsonPath("$.terms[0].semester").value(1))
                .andExpect(jsonPath("$.terms[0].label").value("1. Dönem"))
                // 1. dönem DNO: (0*6 + 4*6)/12 = 2.00
                .andExpect(jsonPath("$.terms[0].termGpa").value(2.0))
                .andExpect(jsonPath("$.terms[0].cumulativeGpa").value(2.0))
                .andExpect(jsonPath("$.terms[1].termGpa").value(2.0))
                .andExpect(jsonPath("$.terms[1].cumulativeGpa").value(3.0))
                // notlu dersi olmayan dönemde ortalama yok
                .andExpect(jsonPath("$.terms[2].termGpa").isEmpty())
                .andExpect(jsonPath("$.terms[2].cumulativeGpa").isEmpty());
    }

    @Test
    void retakenCourseCountsWithItsNewGradeAndOldTermAverageStays() throws Exception {
        TestPlan.choose(mockMvc, "ce", "2025");
        TestPlan.grade(mockMvc, 1, "MATH 153", "FF");
        TestPlan.grade(mockMvc, 1, "SE 115", "BB");
        mockMvc.perform(post("/api/plan/courses/{id}/retake", TestPlan.courseId(mockMvc, 1, "MATH 153"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"semester\": 3}"))
                .andExpect(status().isCreated());
        TestPlan.grade(mockMvc, 3, "MATH 153", "BA");

        mockMvc.perform(get("/api/gpa"))
                // GNO: SE 115 BB (3.0*6) + MATH 153 son alınış BA (3.5*6) = 39/12 = 3.25
                .andExpect(jsonPath("$.cumulativeGpa").value(3.25))
                .andExpect(jsonPath("$.countedEcts").value(12))
                // geçilen: SE 115 (6) + MATH 153 tekrarı (6)
                .andExpect(jsonPath("$.completedEcts").value(12))
                .andExpect(jsonPath("$.requiredEcts").value(240))
                .andExpect(jsonPath("$.termCount").value(8))
                // 1. dönem DNO'su FF ile kalır: (0*6 + 3.0*6)/12 = 1.50
                .andExpect(jsonPath("$.terms[0].termGpa").value(1.5))
                .andExpect(jsonPath("$.terms[0].cumulativeGpa").value(1.5))
                .andExpect(jsonPath("$.terms[2].termGpa").value(3.5))
                .andExpect(jsonPath("$.terms[2].cumulativeGpa").value(3.25));
    }

    @Test
    void ungradedRowsDoNotHideAnEarlierGrade() throws Exception {
        TestPlan.choose(mockMvc, "ce", "2025");
        // MATH 154 (2. dönem) 1. dönemde üstten alındı; 2. dönemdeki müfredat satırı "Almadım" duruyor
        TestPlan.addTaken(mockMvc, 1, "MATH 154", 6, "BB");
        // MATH 153 FF; tekrarı 3. dönemde "Alıyorum" (henüz notu yok)
        TestPlan.grade(mockMvc, 1, "MATH 153", "FF");
        mockMvc.perform(post("/api/plan/courses/{id}/retake", TestPlan.courseId(mockMvc, 1, "MATH 153"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"semester\": 3}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/gpa"))
                // (3.0*6 + 0*6) / 12 = 1.50: notsuz satırlar önceki notu silmez
                .andExpect(jsonPath("$.cumulativeGpa").value(1.5))
                .andExpect(jsonPath("$.countedEcts").value(12));
    }

    @Test
    void onlyTakenCoursesCount() throws Exception {
        TestPlan.choose(mockMvc, "ce", "2025");
        TestPlan.grade(mockMvc, 1, "SE 115", "BA");
        // "Alıyorum" ve "Almadım" dersler ortalamaya girmez
        mockMvc.perform(put("/api/plan/courses/{id}", TestPlan.courseId(mockMvc, 1, "MATH 153"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"IN_PROGRESS\"}"));

        mockMvc.perform(get("/api/gpa"))
                .andExpect(jsonPath("$.cumulativeGpa").value(3.5))
                .andExpect(jsonPath("$.countedEcts").value(6));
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
                .andExpect(jsonPath("$.terms", hasSize(8)));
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

    @Test
    void multiTermSimulationGivesTermAndCumulativeGpa() throws Exception {
        seed(); // mevcut GNO 3,00 (SE 115 AA, MATH 153 CC)
        mockMvc.perform(post("/api/gpa/simulate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"terms": [
                                  {"semester": 4, "courses": [
                                    {"courseCode": "SE 116", "ects": 6, "grade": "AA"},
                                    {"courseCode": "SE 117", "ects": 6, "grade": null},
                                    {"courseCode": "CEST 400", "ects": 5, "grade": "AA"}]},
                                  {"semester": 5, "courses": [
                                    {"courseCode": "MATH 153", "ects": 6, "grade": "BB"}]}
                                ]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.terms", hasSize(2)))
                .andExpect(jsonPath("$.terms[0].semester").value(4))
                .andExpect(jsonPath("$.terms[0].termGpa").value(4.0))
                .andExpect(jsonPath("$.terms[0].termEcts").value(6))
                .andExpect(jsonPath("$.terms[0].cumulativeGpa").value(3.33))
                // MATH 153 yeniden alındı (CC yerine BB): SE115 AA, SE116 AA, MATH153 BB (staj hesaba girmez)
                .andExpect(jsonPath("$.terms[1].termGpa").value(3.0))
                .andExpect(jsonPath("$.simulatedGpa").value(3.67));
    }
}
