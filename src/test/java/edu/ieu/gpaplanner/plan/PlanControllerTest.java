package edu.ieu.gpaplanner.plan;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import com.jayway.jsonpath.JsonPath;
import edu.ieu.gpaplanner.support.TestAuth;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@AutoConfigureMockMvc
class PlanControllerTest {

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

    private ResultActions choose(MockMvc mvc, String department, String curriculum) throws Exception {
        return mvc.perform(put("/api/plan").contentType(MediaType.APPLICATION_JSON)
                .content("{\"department\": \"%s\", \"curriculum\": \"%s\"}".formatted(department, curriculum)));
    }

    /** Plandaki, verilen ders koduna sahip ilk satırın id'si. */
    private long courseId(String code) throws Exception {
        String body = mockMvc.perform(get("/api/plan")).andReturn().getResponse().getContentAsString();
        List<Number> ids = JsonPath.read(body, "$.courses[?(@.courseCode == '%s')].id".formatted(code));
        return ids.getFirst().longValue();
    }

    private ResultActions update(long id, String json) throws Exception {
        return mockMvc.perform(put("/api/plan/courses/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions add(String json) throws Exception {
        return mockMvc.perform(post("/api/plan/courses").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void noPlanYet() throws Exception {
        mockMvc.perform(get("/api/plan")).andExpect(status().isNoContent());
        anonymous.perform(get("/api/plan")).andExpect(status().isUnauthorized());
    }

    @Test
    void choosingACurriculumCreatesAllEightSemesters() throws Exception {
        choose(mockMvc, "ce", "2025")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.departmentName").value("Bilgisayar Mühendisliği"))
                .andExpect(jsonPath("$.curriculumLabel").value("2025 ve sonrası girişliler"))
                .andExpect(jsonPath("$.courses", hasSize(46)))
                .andExpect(jsonPath("$.courses[0].courseCode").value("SE 115"))
                .andExpect(jsonPath("$.courses[0].semester").value(1))
                .andExpect(jsonPath("$.courses[0].status").value("NOT_TAKEN"))
                .andExpect(jsonPath("$.courses[0].curriculumRow").value(true))
                .andExpect(jsonPath("$.courses[0].editable").value(false))
                .andExpect(jsonPath("$.courses[45].semester").value(8))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'ELEC 001')].editable").value(true))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'ELEC 001')].poolKey").value("ELECTIVE"));

        mockMvc.perform(get("/api/plan")).andExpect(jsonPath("$.courses", hasSize(46)));
    }

    @Test
    void choosingTheSameCurriculumAgainKeepsProgress() throws Exception {
        choose(mockMvc, "ce", "2025");
        update(courseId("SE 115"), "{\"status\": \"TAKEN\", \"grade\": \"AA\"}").andExpect(status().isOk());

        choose(mockMvc, "ce", "2025").andExpect(jsonPath("$.courses[0].grade").value("AA"));
    }

    @Test
    void switchingCurriculumRebuildsThePlan() throws Exception {
        choose(mockMvc, "ce", "2025");
        add("{\"semester\": 2, \"courseCode\": \"X 101\", \"courseName\": \"Ekstra\", \"ects\": 5}");

        choose(mockMvc, "se", "2020")
                .andExpect(jsonPath("$.departmentCode").value("se"))
                .andExpect(jsonPath("$.courses", hasSize(47)))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'X 101')]", hasSize(0)));
    }

    @Test
    void planOnAWithdrawnCurriculumKeepsItsNames() throws Exception {
        choose(mockMvc, "ce", "2025");
        context.getBean(JdbcTemplate.class)
                .update("update study_plans set department_code = 'law', curriculum_code = '2013'");

        mockMvc.perform(get("/api/plan"))
                .andExpect(jsonPath("$.departmentName").value("Hukuk"))
                .andExpect(jsonPath("$.curriculumLabel").value("2015 ve öncesi girişliler"));
        choose(mockMvc, "law", "2013").andExpect(status().isNotFound());
    }

    @Test
    void unknownCurriculumIsRejected() throws Exception {
        choose(mockMvc, "xx", "2025").andExpect(status().isNotFound());
        choose(mockMvc, "", "2025").andExpect(status().isBadRequest());
    }

    @Test
    void statusAndGradeCanBeChanged() throws Exception {
        choose(mockMvc, "ce", "2025");
        long id = courseId("MATH 153");

        update(id, "{\"status\": \"TAKEN\", \"grade\": \"BA\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("TAKEN"))
                .andExpect(jsonPath("$.grade").value("BA"));

        // "Aldım" dışındaki durumlarda not tutulmaz
        update(id, "{\"status\": \"IN_PROGRESS\", \"grade\": \"BA\"}")
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.grade").value(nullValue()));
    }

    @Test
    void compulsoryCourseDetailsCannotBeChanged() throws Exception {
        choose(mockMvc, "ce", "2025");
        update(courseId("SE 115"), "{\"status\": \"TAKEN\", \"courseCode\": \"SE 116\"}")
                .andExpect(status().isConflict());
        // aynı değerleri göndermek sorun değil
        update(courseId("SE 115"),
                "{\"status\": \"TAKEN\", \"courseCode\": \"se 115\", \"courseName\": \"Introduction to Programming I\", \"ects\": 6}")
                .andExpect(status().isOk());
    }

    @Test
    void electiveSlotCanBeFilledWithTheActualCourse() throws Exception {
        choose(mockMvc, "ce", "2025");
        update(courseId("ELEC 001"),
                "{\"status\": \"TAKEN\", \"grade\": \"BB\", \"courseCode\": \"ce 477\", \"courseName\": \"Data Science\", \"ects\": 5}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slotCode").value("ELEC 001"))
                .andExpect(jsonPath("$.courseCode").value("CE 477"))
                .andExpect(jsonPath("$.courseName").value("Data Science"));
    }

    @Test
    void extraCoursesCanBeAddedAndDeleted() throws Exception {
        choose(mockMvc, "ce", "2025");

        String body = add("{\"semester\": 3, \"courseCode\": \" math  153 \", \"courseName\": \"Calculus I\", \"ects\": 6}")
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.courseCode").value("MATH 153"))
                .andExpect(jsonPath("$.semester").value(3))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.curriculumRow").value(false))
                .andExpect(jsonPath("$.editable").value(true))
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(body, "$.id")).longValue();

        // aynı dönemde aynı ders ikinci kez eklenemez
        add("{\"semester\": 3, \"courseCode\": \"MATH 153\", \"courseName\": \"Calculus I\", \"ects\": 6}")
                .andExpect(status().isConflict());

        mockMvc.perform(delete("/api/plan/courses/{id}", id)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/plan")).andExpect(jsonPath("$.courses", hasSize(46)));
    }

    @Test
    void takingAPoolCourseEarlyDropsTheLaterSlotAndDeletingItBringsTheSlotBack() throws Exception {
        choose(mockMvc, "ce", "2025");

        String body = add("{\"semester\": 6, \"courseCode\": \"CE 477\", \"courseName\": \"Data Science\", \"ects\": 5}")
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(body, "$.id")).longValue();

        // 7. dönemdeki ilk boş seçmeli yeri (ELEC 001) kalktı
        mockMvc.perform(get("/api/plan"))
                .andExpect(jsonPath("$.courses", hasSize(46)))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'ELEC 001')]", hasSize(0)))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'ELEC 002')]", hasSize(1)));

        mockMvc.perform(delete("/api/plan/courses/{id}", id)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/plan"))
                .andExpect(jsonPath("$.courses", hasSize(46)))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'ELEC 001')].semester").value(7));
    }

    @Test
    void curriculumCoursesCannotBeDeleted() throws Exception {
        choose(mockMvc, "ce", "2025");
        mockMvc.perform(delete("/api/plan/courses/{id}", courseId("SE 115"))).andExpect(status().isConflict());
    }

    @Test
    void invalidCourseIsRejected() throws Exception {
        choose(mockMvc, "ce", "2025");
        add("{\"semester\": 13, \"courseCode\": \"\", \"courseName\": \"X\", \"ects\": 0}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.semester").exists())
                .andExpect(jsonPath("$.errors.courseCode").exists())
                .andExpect(jsonPath("$.errors.ects").exists());
        update(courseId("SE 115"), "{\"grade\": \"AA\"}").andExpect(status().isBadRequest());
    }

    @Test
    void otherStudentsPlanIsInvisible() throws Exception {
        choose(mockMvc, "ce", "2025");
        long id = courseId("SE 115");

        MockMvc other = TestAuth.asUser(context, TestAuth.register(context, anonymous, "baska@std.ieu.edu.tr"));
        choose(other, "se", "2025");
        other.perform(put("/api/plan/courses/{id}", id).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"TAKEN\", \"grade\": \"FF\"}"))
                .andExpect(status().isNotFound());
        other.perform(delete("/api/plan/courses/{id}", id)).andExpect(status().isNotFound());
    }

    private ResultActions retake(long id, int semester) throws Exception {
        return mockMvc.perform(post("/api/plan/courses/{id}/retake", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"semester\": %d}".formatted(semester)));
    }

    @Test
    void failedCourseCanBeRetakenInALaterSemester() throws Exception {
        choose(mockMvc, "ce", "2025");
        long math = courseId("MATH 153");
        update(math, "{\"status\": \"TAKEN\", \"grade\": \"FF\"}");

        retake(math, 3)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.semester").value(3))
                .andExpect(jsonPath("$.courseCode").value("MATH 153"))
                .andExpect(jsonPath("$.courseName").value("Calculus I"))
                .andExpect(jsonPath("$.ects").value(6))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.curriculumRow").value(false));

        // aynı döneme ikinci kez eklenemez, eski satır yerinde
        retake(math, 3).andExpect(status().isConflict());
        mockMvc.perform(get("/api/plan"))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'MATH 153')]", hasSize(2)))
                .andExpect(jsonPath("$.courses[?(@.courseCode == 'MATH 153' && @.semester == 1)].grade").value("FF"));
    }

    @Test
    void withdrawnAndAbsentCoursesCanBeRetaken() throws Exception {
        choose(mockMvc, "ce", "2025");
        update(courseId("SE 115"), "{\"status\": \"TAKEN\", \"grade\": \"W\"}");
        update(courseId("PHYS 100"), "{\"status\": \"TAKEN\", \"grade\": \"NA\"}");
        update(courseId("ENG 101"), "{\"status\": \"TAKEN\", \"grade\": \"FD\"}");
        retake(courseId("SE 115"), 2).andExpect(status().isCreated());
        retake(courseId("PHYS 100"), 12).andExpect(status().isCreated());
        retake(courseId("ENG 101"), 9).andExpect(status().isCreated());
    }

    @Test
    void lowPassingGradesCanBeRetakenToRaiseThem() throws Exception {
        choose(mockMvc, "ce", "2025");
        update(courseId("SE 115"), "{\"status\": \"TAKEN\", \"grade\": \"DD\"}");
        update(courseId("MATH 153"), "{\"status\": \"TAKEN\", \"grade\": \"DC\"}");
        retake(courseId("SE 115"), 3).andExpect(status().isCreated());
        retake(courseId("MATH 153"), 2).andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    }

    @Test
    void onlyFailedWithdrawnOrLowGradedCoursesCanBeRetaken() throws Exception {
        choose(mockMvc, "ce", "2025");
        long se = courseId("SE 115");
        retake(se, 2).andExpect(status().isConflict()); // "Almadım"
        update(se, "{\"status\": \"TAKEN\", \"grade\": \"CC\"}");
        retake(se, 2).andExpect(status().isConflict()); // DC'nin üstündeki geçer not

        update(se, "{\"status\": \"TAKEN\", \"grade\": \"FF\"}");
        retake(se, 1).andExpect(status().isBadRequest()); // dönem en az 2
        long ce = courseId("CE 221"); // 3. dönem
        update(ce, "{\"status\": \"TAKEN\", \"grade\": \"FF\"}");
        retake(ce, 2).andExpect(status().isConflict()); // önceki döneme olmaz
        retake(ce, 13).andExpect(status().isBadRequest());
    }
}
