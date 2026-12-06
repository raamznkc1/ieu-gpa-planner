package edu.ieu.gpaplanner.plan;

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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

/** Planın başlangıç yılı (1. dönemin akademik yılı). */
@SpringBootTest
@AutoConfigureMockMvc
class StartYearTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    private MockMvc mvc;

    @BeforeEach
    void setUp() throws Exception {
        TestAuth.cleanDatabase(context);
        mvc = TestAuth.asUser(context, TestAuth.register(context, anonymous, "ogrenci@std.ieu.edu.tr"));
    }

    private ResultActions setYear(String value) throws Exception {
        return mvc.perform(put("/api/plan/start-year").contentType(MediaType.APPLICATION_JSON)
                .content("{\"startYear\": %s}".formatted(value)));
    }

    private static final String IMPORT = """
            {"courses": [{"semester": 1, "courseCode": "MATH 153", "courseName": "Calculus I", "ects": 6,
                          "grade": "BB", "replacesCode": null}]%s}
            """;

    @Test
    void startYearIsEmptyUntilSetAndCanBeCleared() throws Exception {
        TestPlan.choose(mvc, "ce", "2020");
        mvc.perform(get("/api/plan")).andExpect(jsonPath("$.startYear").isEmpty());

        setYear("2023").andExpect(status().isOk()).andExpect(jsonPath("$.startYear").value(2023));
        mvc.perform(get("/api/plan")).andExpect(jsonPath("$.startYear").value(2023));

        setYear("null").andExpect(status().isOk()).andExpect(jsonPath("$.startYear").isEmpty());
    }

    @Test
    void startYearIsKeptWhenTheCurriculumChanges() throws Exception {
        TestPlan.choose(mvc, "ce", "2020");
        setYear("2022").andExpect(status().isOk());
        TestPlan.choose(mvc, "se", "2025");
        mvc.perform(get("/api/plan")).andExpect(jsonPath("$.startYear").value(2022));
    }

    @Test
    void startYearMustBeReasonable() throws Exception {
        TestPlan.choose(mvc, "ce", "2020");
        setYear("1989").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.startYear").value("Başlangıç yılı 1990 ile 2100 arasında olmalı"));
        setYear("2101").andExpect(status().isBadRequest());
    }

    @Test
    void needsAPlan() throws Exception {
        setYear("2023").andExpect(status().isNotFound());
    }

    @Test
    void transcriptImportSetsTheStartYearWhenGiven() throws Exception {
        TestPlan.choose(mvc, "ce", "2020");
        setYear("2021").andExpect(status().isOk());

        // Yıl verilmezse eskisi kalır
        mvc.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON).content(IMPORT.formatted("")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startYear").value(2021));
        mvc.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON)
                        .content(IMPORT.formatted(", \"startYear\": 2023")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startYear").value(2023));
        // Önizleme yılı değiştirmez
        mvc.perform(post("/api/plan/import/preview").contentType(MediaType.APPLICATION_JSON)
                        .content(IMPORT.formatted(", \"startYear\": 2019")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/plan")).andExpect(jsonPath("$.startYear").value(2023));
        mvc.perform(post("/api/plan/import").contentType(MediaType.APPLICATION_JSON)
                        .content(IMPORT.formatted(", \"startYear\": 1900")))
                .andExpect(status().isBadRequest());
    }
}
