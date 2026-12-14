package edu.ieu.gpaplanner.plan;

import java.util.Map;

import edu.ieu.gpaplanner.curriculum.CurriculumService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Transkriptteki (Türkçe) adla kaydedilmiş müfredat derslerine açılışta müfredattaki adı verir. */
@Component
public class CourseNameFixer {

    private static final Logger log = LoggerFactory.getLogger(CourseNameFixer.class);

    private final StudyPlanRepository plans;
    private final CurriculumService curricula;

    public CourseNameFixer(StudyPlanRepository plans, CurriculumService curricula) {
        this.plans = plans;
        this.curricula = curricula;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void fix() {
        int renamed = 0;
        for (StudyPlan plan : plans.findAll()) {
            Map<String, String> names = CourseNames.of(
                    curricula.findListed(plan.getDepartmentCode(), plan.getCurriculumCode()).orElse(null));
            for (PlanCourse course : plan.getCourses()) {
                String name = names.get(course.getCourseCode());
                if (name != null && !name.equals(course.getCourseName())) {
                    course.rename(name);
                    renamed++;
                }
            }
        }
        if (renamed > 0) {
            log.info("{} dersin adı müfredattakiyle değiştirildi", renamed);
        }
    }
}
