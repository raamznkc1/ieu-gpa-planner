package edu.ieu.gpaplanner.push;

import java.net.URI;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import edu.ieu.gpaplanner.common.BadRequestException;
import edu.ieu.gpaplanner.common.ConflictException;
import edu.ieu.gpaplanner.common.NotFoundException;
import edu.ieu.gpaplanner.common.TooManyRequestsException;
import edu.ieu.gpaplanner.stats.StatMetric;
import edu.ieu.gpaplanner.stats.StatsService;
import edu.ieu.gpaplanner.user.AppUser;
import edu.ieu.gpaplanner.user.CurrentUser;
import edu.ieu.gpaplanner.user.SessionsRevoked;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** Cihaz abonelikleri, tercihler ve gönderim. Misafirler bildirim kullanamaz. */
@Service
public class PushService {

    static final int MAX_DEVICES = 10;
    private static final Duration TEST_COOLDOWN = Duration.ofSeconds(10);

    /** Sunucu bu adreslere istek atar; bu yüzden yalnızca bilinen tarayıcı bildirim servisleri kabul edilir. */
    private static final List<String> PUSH_HOSTS = List.of("fcm.googleapis.com", ".push.services.mozilla.com",
            ".notify.windows.com", ".push.apple.com");

    private final PushDeviceRepository devices;
    private final PushPreferencesRepository preferences;
    private final PushSender sender;
    private final CurrentUser currentUser;
    private final StatsService stats;
    private final JsonMapper json;
    private final Clock clock;
    private final Map<Long, Instant> lastTest = new ConcurrentHashMap<>();

    public PushService(PushDeviceRepository devices, PushPreferencesRepository preferences, PushSender sender,
            CurrentUser currentUser, StatsService stats, JsonMapper json, Clock clock) {
        this.devices = devices;
        this.preferences = preferences;
        this.sender = sender;
        this.currentUser = currentUser;
        this.stats = stats;
        this.json = json;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PushController.Overview overview() {
        AppUser user = currentUser.getRegistered();
        return new PushController.Overview(sender.publicKey(), preferencesOf(user),
                devices.findByUserOrderById(user).stream().map(PushController.Device::from).toList());
    }

    PushPreferences.Values preferencesOf(AppUser user) {
        return preferences.findByUser(user).map(PushPreferences::values).orElse(PushPreferences.Values.DEFAULTS);
    }

    @Transactional
    public PushPreferences.Values savePreferences(PushPreferences.Values values) {
        AppUser user = currentUser.getRegistered();
        PushPreferences saved = preferences.findByUser(user).orElseGet(() -> new PushPreferences(user));
        saved.update(values);
        preferences.save(saved);
        return values;
    }

    /**
     * Cihazı kaydeder; aynı tarayıcı başka hesaba bağlıysa bu hesaba geçer.
     *
     * @param refresh yalnızca zaten kayıtlıysa güncelle (listeden kaldırılan cihaz kendiliğinden geri gelmesin)
     */
    @Transactional
    public void subscribe(PushController.SubscribeRequest request, boolean refresh) {
        AppUser user = currentUser.getRegistered();
        validate(request);
        PushDevice device = devices.findByEndpoint(request.endpoint()).orElse(null);
        if (refresh && (device == null || !device.getUserId().equals(user.getId()))) {
            return;
        }
        boolean isNew = device == null || !device.getUserId().equals(user.getId());
        if (isNew && devices.findByUserOrderById(user).size() >= MAX_DEVICES) {
            throw new ConflictException("En fazla 10 cihaz kaydedilebilir; önce birini kaldır");
        }
        if (device == null) {
            device = new PushDevice(request.endpoint(), clock.instant());
        }
        device.update(user, request.p256dh(), request.auth(), request.deviceName().strip(), request.lang());
        devices.save(device);
        if (isNew) {
            stats.record(StatMetric.PUSH_SUBSCRIBE, null);
        }
    }

    @Transactional
    public void unsubscribe(String endpoint) {
        AppUser user = currentUser.getRegistered();
        devices.findByEndpoint(endpoint)
                .filter(d -> d.getUserId().equals(user.getId()))
                .ifPresent(devices::delete);
    }

    @Transactional
    public void remove(Long id) {
        AppUser user = currentUser.getRegistered();
        devices.delete(devices.findById(id)
                .filter(d -> d.getUserId().equals(user.getId()))
                .orElseThrow(() -> new NotFoundException("Cihaz bulunamadı")));
    }

    /** Her yerden çıkışta ve şifre sıfırlamada kayıtlı cihazlara artık bildirim gitmez. */
    @EventListener
    @Transactional
    public void forgetDevices(SessionsRevoked event) {
        devices.deleteByUserId(event.userId());
    }

    /** Kullanıcının tüm cihazlarına deneme bildirimi; sessiz saatler uygulanmaz. */
    public int sendTest() {
        AppUser user = currentUser.getRegistered();
        List<PushDevice> own = devices.findByUserOrderById(user);
        if (own.isEmpty()) {
            throw new ConflictException("Kayıtlı cihaz yok; önce bildirimleri aç");
        }
        Instant now = clock.instant();
        Instant last = lastTest.get(user.getId());
        if (last != null && now.isBefore(last.plus(TEST_COOLDOWN))) {
            throw new TooManyRequestsException("Yeni bir deneme için birkaç saniye bekle", TEST_COOLDOWN);
        }
        lastTest.put(user.getId(), now);
        return deliver(own, english -> new PushMessage(
                english ? "Test notification" : "Deneme bildirimi",
                english ? "Notifications work on this device." : "Bildirimler bu cihazda çalışıyor.",
                "/ayarlar", "test", null), Duration.ofMinutes(5)).sent();
    }

    record Delivery(int sent, int failed) {
    }

    /** Her cihaza kendi dilinde gönderir; geçersizleşen abonelikleri siler. */
    Delivery deliver(List<PushDevice> targets, java.util.function.Function<Boolean, PushMessage> message,
            Duration ttl) {
        int sent = 0;
        int failed = 0;
        for (PushDevice device : targets) {
            String payload = json.writeValueAsString(message.apply(device.isEnglish()));
            switch (sender.send(device, payload, ttl)) {
                case SENT -> {
                    sent++;
                    device.delivered(clock.instant());
                    devices.save(device);
                    stats.record(StatMetric.PUSH_SENT, null);
                }
                case GONE -> devices.delete(device);
                case FAILED -> failed++;
            }
        }
        return new Delivery(sent, failed);
    }

    private static void validate(PushController.SubscribeRequest request) {
        URI uri;
        try {
            uri = URI.create(request.endpoint());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Geçersiz bildirim adresi");
        }
        String host = uri.getHost();
        boolean known = host != null && "https".equals(uri.getScheme()) && uri.getUserInfo() == null
                && uri.getPort() == -1
                && PUSH_HOSTS.stream().anyMatch(h -> h.startsWith(".") ? host.endsWith(h) : host.equals(h));
        if (!known || !hasBytes(request.p256dh(), 65) || !hasBytes(request.auth(), 16)) {
            throw new BadRequestException("Geçersiz bildirim adresi");
        }
    }

    private static boolean hasBytes(String base64Url, int length) {
        try {
            return Base64.getUrlDecoder().decode(base64Url).length == length;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
