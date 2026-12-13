package edu.ieu.gpaplanner.push;

import java.time.Clock;
import java.time.LocalDate;

import edu.ieu.gpaplanner.attendance.AttendanceRequests;
import edu.ieu.gpaplanner.attendance.AttendanceService;
import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.stats.StatsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Ders hatırlatmasındaki "Gitmedim" eylemi. */
@Service
public class PushAbsenceService {

    private static final String EXPIRED = "Bu bildirimdeki işlem artık geçerli değil";

    private final PushLogRepository sent;
    private final AttendanceService attendance;
    private final Clock clock;

    public PushAbsenceService(PushLogRepository sent, AttendanceService attendance, Clock clock) {
        this.sent = sent;
        this.attendance = attendance;
        this.clock = clock;
    }

    /** Anahtar bir kez ve ders günü ile ertesi gün geçerlidir; hata olursa harcanmaz. */
    @Transactional
    public void record(String token) {
        PushLog entry = sent.findByActionToken(token).orElseThrow(() -> new NotFoundException(EXPIRED));
        LocalDate today = LocalDate.ofInstant(clock.instant(), StatsService.ZONE);
        if (entry.getDate().isBefore(today.minusDays(1)) || sent.consume(entry.getId()) == 0) {
            throw new NotFoundException(EXPIRED);
        }
        attendance.addFromReminder(entry.getUser(), entry.getCourseId(),
                new AttendanceRequests.NewAbsence(entry.getDate(), entry.getHours(), entry.getKind()));
    }
}
