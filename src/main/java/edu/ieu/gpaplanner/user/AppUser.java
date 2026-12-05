package edu.ieu.gpaplanner.user;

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

    protected AppUser() {
        // JPA için gerekli boş yapıcı
    }

    public AppUser(String email, String passwordHash) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.createdAt = Instant.now();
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
