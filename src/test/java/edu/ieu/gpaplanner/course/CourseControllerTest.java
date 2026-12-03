package edu.ieu.gpaplanner.course;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class CourseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CourseRepository repository;

    @BeforeEach
    void cleanDatabase() {
        repository.deleteAll();
    }

    private static String json(String code, String name, Integer ects) {
        return """
                {"code": %s, "name": %s, "ects": %s}
                """.formatted(quote(code), quote(name), ects);
    }

    private static String quote(String value) {
        return value == null ? "null" : "\"" + value + "\"";
    }

    private long createCourse(String code, String name, int ects) throws Exception {
        String body = mockMvc.perform(post("/api/courses")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(code, name, ects)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    @Test
    void fullCrudFlow() throws Exception {
        // Oluştur
        mockMvc.perform(post("/api/courses")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(" se  115 ", "Introduction to Programming I", 7)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.code").value("SE 115"))
                .andExpect(jsonPath("$.ects").value(7));

        long id = repository.findAll().getFirst().getId();

        // Listele ve tekini getir
        mockMvc.perform(get("/api/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
        mockMvc.perform(get("/api/courses/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Introduction to Programming I"));

        // Güncelle
        mockMvc.perform(put("/api/courses/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("SE 116", "Introduction to Programming II", 6)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("SE 116"))
                .andExpect(jsonPath("$.ects").value(6));

        // Sil
        mockMvc.perform(delete("/api/courses/{id}", id))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/courses/{id}", id))
                .andExpect(status().isNotFound());
    }

    @Test
    void duplicateCodeIsRejected() throws Exception {
        createCourse("MATH 153", "Calculus I", 6);
        mockMvc.perform(post("/api/courses")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("math 153", "Başka ders", 5)))
                .andExpect(status().isConflict());
    }

    @Test
    void updateToAnotherCoursesCodeIsRejected() throws Exception {
        createCourse("MATH 153", "Calculus I", 6);
        long id = createCourse("MATH 154", "Calculus II", 6);
        mockMvc.perform(put("/api/courses/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("MATH 153", "Calculus II", 6)))
                .andExpect(status().isConflict());
    }

    @Test
    void invalidInputReturnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/courses")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("", "  ", 0)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.code").exists())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.ects").exists());
    }

    @Test
    void missingCourseReturnsNotFound() throws Exception {
        mockMvc.perform(get("/api/courses/{id}", 9999)).andExpect(status().isNotFound());
        mockMvc.perform(put("/api/courses/{id}", 9999)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("SE 115", "X", 5)))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/courses/{id}", 9999)).andExpect(status().isNotFound());
    }
}
