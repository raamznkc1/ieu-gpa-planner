package edu.ieu.gpaplanner.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import com.jayway.jsonpath.JsonPath;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Testlerde plan kurma yardımcıları. */
public final class TestPlan {

    private TestPlan() {
    }

    public static void choose(MockMvc mvc, String department, String curriculum) throws Exception {
        mvc.perform(put("/api/plan").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"department\": \"%s\", \"curriculum\": \"%s\"}".formatted(department, curriculum)))
                .andExpect(status().isOk());
    }

    /** Verilen dönemde, verilen koda sahip satırın id'si. */
    public static long courseId(MockMvc mvc, int semester, String code) throws Exception {
        String body = mvc.perform(get("/api/plan")).andReturn().getResponse().getContentAsString();
        List<Number> ids = JsonPath.read(body,
                "$.courses[?(@.semester == %d && @.courseCode == '%s')].id".formatted(semester, code));
        return ids.getFirst().longValue();
    }

    /** Satırı "Aldım" yapıp notunu girer. */
    public static void grade(MockMvc mvc, int semester, String code, String grade) throws Exception {
        mvc.perform(put("/api/plan/courses/{id}", courseId(mvc, semester, code))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"TAKEN\", \"grade\": \"%s\"}".formatted(grade)))
                .andExpect(status().isOk());
    }

    /** Döneme "Aldım" durumunda ekstra ders ekler. */
    public static void addTaken(MockMvc mvc, int semester, String code, int ects, String grade) throws Exception {
        mvc.perform(post("/api/plan/courses").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"semester": %d, "courseCode": "%s", "courseName": "Ders", "ects": %d,
                                 "status": "TAKEN", "grade": "%s"}
                                """.formatted(semester, code, ects, grade)))
                .andExpect(status().isCreated());
    }
}
