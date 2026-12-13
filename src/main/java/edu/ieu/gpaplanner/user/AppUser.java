package edu.ieu.gpaplanner.user;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Uygulama kullanıcısı. Şifre düz metin olarak değil, BCrypt özeti olarak saklanır.
 */
@Entity
@Table(name = "users")
public class AppUser {

    public static final int MAX_DISPLAY_NAME = 50;
    public static final int MAX_GRADE_TABLE = 500;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(nullable = false, length = 100)
    private String passwordHash;

    @Column(nullable = false)
    private Instant createdAt;

    /** E-posta doğrulandığı an; null ise hesap henüz aktif değil. */
    private Instant emailVerifiedAt;

    /**
     * Oturum sürümü: token'lara "ver" olarak yazılır. Şifre değişince ya da "her yerden çık" denince artar;
     * böylece eski token'lar geçersiz olur.
     */
    @Column(nullable = false, columnDefinition = "integer default 0 not null")
    private int tokenVersion;

    /** Selamlamada kullanılan ad ("Merhaba Ayşe"); isteğe bağlı. */
    @Column(length = MAX_DISPLAY_NAME)
    private String displayName;

    /** Kullanıcının hedef GNO'su; belirlenmemişse null (misafirinki yalnızca tarayıcıda durur). */
    @Column(precision = 3, scale = 2)
    private BigDecimal targetGpa;

    /** Ürün turunu gördü (ya da atladı); misafirinki yalnızca tarayıcıda durur. */
    @Column(nullable = false, columnDefinition = "boolean default false not null")
    private boolean tourSeen;

    /** Not hesaplayıcıdaki kendi varsayılan harf tablosu (arayüzün metni); yoksa null. */
    @Column(length = MAX_GRADE_TABLE)
    private String gradeTable;

    /** Takvim aboneliği bağlantısındaki gizli anahtar; abonelik açılmadıysa null. */
    @Column(unique = true, length = 64)
    private String calendarToken;

    /** Kayıt olmadan deneyen geçici kullanıcı; sekme kapanınca ya da 2 saat hareketsiz kalınca silinir. */
    @Column(nullable = false, columnDefinition = "boolean default false not null")
    private boolean guest;

    /** Misafirin son etkinliği (silme için); kayıtlı kullanıcıda null. */
    private Instant lastActiveAt;

    /** Misafirin sekmesinin kapandığı bildirildiği an; yeni bir istek gelirse (sayfa yenileme) temizlenir. */
    private Instant endRequestedAt;

    protected AppUser() {
        // JPA için gerekli boş yapıcı
    }

    public AppUser(String email, String passwordHash) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.createdAt = Instant.now();
    }

    /** Geçici misafir kullanıcı: e-postası rastgele, şifresiyle giriş yapılamaz. */
    public static AppUser guest(String email, Instant now) {
        AppUser user = new AppUser(email, "!");
        user.guest = true;
        user.lastActiveAt = now;
        return user;
    }

    public boolean isGuest() {
        return guest;
    }

    public Instant getEndRequestedAt() {
        return endRequestedAt;
    }

    public void requestEnd(Instant now) {
        endRequestedAt = now;
    }

    public Instant getLastActiveAt() {
        return lastActiveAt;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public BigDecimal getTargetGpa() {
        return targetGpa;
    }

    public void setTargetGpa(BigDecimal targetGpa) {
        this.targetGpa = targetGpa;
    }

    public String getCalendarToken() {
        return calendarToken;
    }

    public void setCalendarToken(String calendarToken) {
        this.calendarToken = calendarToken;
    }

    public String getGradeTable() {
        return gradeTable;
    }

    public void setGradeTable(String gradeTable) {
        this.gradeTable = gradeTable;
    }

    public boolean isTourSeen() {
        return tourSeen;
    }

    public void markTourSeen() {
        this.tourSeen = true;
    }

    public boolean isEmailVerified() {
        return emailVerifiedAt != null;
    }

    public int getTokenVersion() {
        return tokenVersion;
    }

    /** Yeni şifre; açık oturumların hepsi kapanır. */
    public void changePassword(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
        this.tokenVersion++;
    }

    /** Bütün cihazlardaki oturumları kapatır. */
    public void invalidateSessions() {
        this.tokenVersion++;
    }

    public void markEmailVerified(Instant now) {
        if (emailVerifiedAt == null) {
            emailVerifiedAt = now;
        }
    }
}
