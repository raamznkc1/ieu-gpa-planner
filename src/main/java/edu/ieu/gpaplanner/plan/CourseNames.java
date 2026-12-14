package edu.ieu.gpaplanner.plan;

import java.util.HashMap;
import java.util.Map;

import edu.ieu.gpaplanner.curriculum.Curriculum;

/** Müfredattaki (zorunlu ve havuz) derslerin koda göre resmi adları. */
final class CourseNames {

    private CourseNames() {
    }

    /** Aynı kod hem programda hem havuzda varsa programdaki ad geçerlidir. */
    static Map<String, String> of(Curriculum curriculum) {
        Map<String, String> names = new HashMap<>();
        if (curriculum != null) {
            curriculum.getPoolCourses().forEach(c -> names.put(c.getCode(), c.getName()));
            curriculum.getCourses().forEach(c -> names.put(c.getCode(), c.getName()));
        }
        return names;
    }
}
