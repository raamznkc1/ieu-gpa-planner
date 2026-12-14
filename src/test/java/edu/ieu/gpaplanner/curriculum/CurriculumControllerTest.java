package edu.ieu.gpaplanner.curriculum;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class CurriculumControllerTest {

    @Autowired
    private MockMvc anonymous;

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() throws Exception {
        mockMvc = TestAuth.asUser(context, TestAuth.register(context, anonymous, "mufredat-" + System.nanoTime() + "@std.ieu.edu.tr"));
    }

    @Test
    void requiresLogin() throws Exception {
        anonymous.perform(get("/api/curricula")).andExpect(status().isUnauthorized());
    }

    @Test
    void listsDepartmentsSortedByTurkishName() throws Exception {
        mockMvc.perform(get("/api/curricula"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(63)))
                .andExpect(jsonPath("$[0].name").value("Bankacılık ve Sigortacılık"))
                .andExpect(jsonPath("$[?(@.code == 'ce')].curricula[0].code").value("2025"))
                .andExpect(jsonPath("$[?(@.code == 'ce')].curricula[1].label").value("2025 öncesi (2020–2024)"))
                .andExpect(jsonPath("$[?(@.code == 'ce')].curricula[0].totalEcts").value(240));
    }

    @Test
    void returnsCoursesAndPoolsOfACurriculum() throws Exception {
        mockMvc.perform(get("/api/curricula/ce/2025"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.departmentName").value("Bilgisayar Mühendisliği"))
                .andExpect(jsonPath("$.curriculum.code").value("2025"))
                .andExpect(jsonPath("$.courses[0].code").value("SE 115"))
                .andExpect(jsonPath("$.courses[0].semester").value(1))
                .andExpect(jsonPath("$.courses[0].type").value("COMPULSORY"))
                .andExpect(jsonPath("$.courses[?(@.code == 'ELEC 001')].poolKey").value("ELECTIVE"))
                .andExpect(jsonPath("$.pools[*].key", hasItem("ELECTIVE")))
                .andExpect(jsonPath("$.pools[?(@.key == 'ELECTIVE')].courses[*].code", hasItem("CE 304")));
    }

    @Test
    void returnsGeneralEducationPoolsOfOldCurriculum() throws Exception {
        mockMvc.perform(get("/api/curricula/ce/2020"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.curriculum.lastYear").value(2024))
                .andExpect(jsonPath("$.pools[?(@.key == 'POOL 003')].name").value("GEC-Social Sciences A: Economics"));
    }

    @Test
    void unknownCurriculumIsNotFound() throws Exception {
        mockMvc.perform(get("/api/curricula/xx/2025")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/curricula/ce/1999")).andExpect(status().isNotFound());
    }
}
