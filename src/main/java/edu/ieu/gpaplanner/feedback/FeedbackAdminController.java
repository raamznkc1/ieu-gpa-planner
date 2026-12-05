package edu.ieu.gpaplanner.feedback;

import java.util.List;

import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.security.AdminAccess;
import edu.ieu.gpaplanner.user.CurrentUser;
import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Yönetici sayfası: gelen geri bildirimleri listeler ve siler. Yalnızca {@link AdminAccess} yöneticileri. */
@RestController
@RequestMapping("/api/admin/feedback")
public class FeedbackAdminController {

    /** Sayfada gösterilen en fazla mesaj (en yeniler). */
    static final int MAX_LIST = 500;

    private final FeedbackRepository feedback;
    private final CurrentUser currentUser;
    private final AdminAccess admins;

    public FeedbackAdminController(FeedbackRepository feedback, CurrentUser currentUser, AdminAccess admins) {
        this.feedback = feedback;
        this.currentUser = currentUser;
        this.admins = admins;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<FeedbackView> list() {
        admins.require(currentUser.get());
        return feedback.findAllByOrderByCreatedAtDescIdDesc(Limit.of(MAX_LIST)).stream().map(FeedbackView::of).toList();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable long id) {
        admins.require(currentUser.get());
        if (!feedback.existsById(id)) {
            throw new NotFoundException("Mesaj bulunamadı");
        }
        feedback.deleteById(id);
    }
}
