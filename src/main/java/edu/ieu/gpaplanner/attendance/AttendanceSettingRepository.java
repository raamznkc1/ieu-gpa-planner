package edu.ieu.gpaplanner.attendance;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AttendanceSettingRepository extends JpaRepository<AttendanceSetting, Long> {

    Optional<AttendanceSetting> findByCourse_Id(Long courseId);

    List<AttendanceSetting> findByCourse_IdIn(Collection<Long> courseIds);
}
