package edu.ieu.gpaplanner.push;

import java.time.Instant;

import edu.ieu.gpaplanner.user.AppUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/** Bildirim açılmış bir tarayıcı/cihaz (Push API aboneliği). */
@Entity
@Table(name = "push_subscriptions")
public class PushDevice {

    public static final int MAX_ENDPOINT = 1000;
    public static final int MAX_NAME = 80;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private AppUser user;

    @Column(nullable = false, unique = true, length = MAX_ENDPOINT)
    private String endpoint;

    @Column(nullable = false, length = 120)
    private String p256dh;

    @Column(nullable = false, length = 40)
    private String auth;

    @Column(nullable = false, length = MAX_NAME)
    private String deviceName;

    /** Bildirim metinlerinin dili: tr ya da en. */
    @Column(nullable = false, length = 2)
    private String lang;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant lastSuccessAt;

    protected PushDevice() {
        // JPA için gerekli boş yapıcı
    }

    PushDevice(String endpoint, Instant createdAt) {
        this.endpoint = endpoint;
        this.createdAt = createdAt;
    }

    void update(AppUser user, String p256dh, String auth, String deviceName, String lang) {
        this.user = user;
        this.p256dh = p256dh;
        this.auth = auth;
        this.deviceName = deviceName;
        this.lang = lang;
    }

    void delivered(Instant at) {
        this.lastSuccessAt = at;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return user.getId();
    }

    public String getEndpoint() {
        return endpoint;
    }

    public String getP256dh() {
        return p256dh;
    }

    public String getAuth() {
        return auth;
    }

    public String getDeviceName() {
        return deviceName;
    }

    public boolean isEnglish() {
        return "en".equals(lang);
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getLastSuccessAt() {
        return lastSuccessAt;
    }
}
