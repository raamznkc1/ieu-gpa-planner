package edu.ieu.gpaplanner.gpa;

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

/** Kullanıcının kaydettiği, adı olan not simülasyonu senaryosu. İçeriği (dönemler ve notlar) JSON metnidir. */
@Entity
@Table(name = "simulation_scenarios")
public class SimulationScenario {

    public static final int MAX_NAME = 60;
    public static final int MAX_DATA = 30_000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private AppUser owner;

    @Column(nullable = false, length = MAX_NAME)
    private String name;

    @Column(nullable = false, length = MAX_DATA)
    private String data;

    @Column(nullable = false)
    private Instant updatedAt;

    protected SimulationScenario() {
    }

    SimulationScenario(AppUser owner, String name, String data, Instant now) {
        this.owner = owner;
        this.name = name;
        this.data = data;
        this.updatedAt = now;
    }

    void update(String data, Instant now) {
        this.data = data;
        this.updatedAt = now;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getData() {
        return data;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
