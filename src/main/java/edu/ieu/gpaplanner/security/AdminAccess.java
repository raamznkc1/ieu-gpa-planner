package edu.ieu.gpaplanner.security;

import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import edu.ieu.gpaplanner.common.ForbiddenException;
import edu.ieu.gpaplanner.user.AppUser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Yöneticiler: {@code app.admin-emails} (ADMIN_EMAILS) içindeki, virgülle ayrılmış e-postalara sahip doğrulanmış
 * hesaplar. Liste yalnızca sunucuda tutulur; hiçbir cevapta gösterilmez. Boşsa kimse yönetici değildir.
 */
@Component
public class AdminAccess {

    private final Set<String> emails;

    public AdminAccess(@Value("${app.admin-emails:}") String emails) {
        this.emails = Arrays.stream(emails.split("[,;\s]+"))
                .map(e -> e.trim().toLowerCase(Locale.ROOT))
                .filter(e -> !e.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }

    public boolean isAdmin(AppUser user) {
        return user.isEmailVerified() && emails.contains(user.getEmail().toLowerCase(Locale.ROOT));
    }

    public void require(AppUser user) {
        if (!isAdmin(user)) {
            throw new ForbiddenException("Bu sayfaya erişimin yok");
        }
    }
}
