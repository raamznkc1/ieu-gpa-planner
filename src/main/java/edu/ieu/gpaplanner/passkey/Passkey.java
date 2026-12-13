package edu.ieu.gpaplanner.passkey;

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

/** Bir kullanıcının passkey'i. Özel anahtar cihazda kalır; burada yalnızca açık anahtar durur. */
@Entity
@Table(name = "passkey")
public class Passkey {

    public static final int MAX_NAME = 50;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    /** base64url; standart en fazla 1023 bayta izin verir. */
    @Column(nullable = false, unique = true, length = 1400)
    private String credentialId;

    /** Kimlik bilgisi verisi (AAGUID, id ve COSE açık anahtarı). */
    @Column(nullable = false, length = 4096)
    private byte[] publicKey;

    @Column(nullable = false)
    private long signCount;

    @Column(nullable = false, length = MAX_NAME)
    private String name;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant lastUsedAt;

    protected Passkey() {
    }

    public Passkey(AppUser user, String credentialId, byte[] publicKey, long signCount, String name, Instant createdAt) {
        this.user = user;
        this.credentialId = credentialId;
        this.publicKey = publicKey;
        this.signCount = signCount;
        this.name = name;
        this.createdAt = createdAt;
    }

    public void used(long newSignCount, Instant when) {
        this.signCount = newSignCount;
        this.lastUsedAt = when;
    }

    public void rename(String newName) {
        this.name = newName;
    }

    public Long getId() {
        return id;
    }

    public AppUser getUser() {
        return user;
    }

    public String getCredentialId() {
        return credentialId;
    }

    public byte[] getPublicKey() {
        return publicKey;
    }

    public long getSignCount() {
        return signCount;
    }

    public String getName() {
        return name;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getLastUsedAt() {
        return lastUsedAt;
    }
}
