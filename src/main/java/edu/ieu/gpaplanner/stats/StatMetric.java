package edu.ieu.gpaplanner.stats;

/** Günlük toplam olarak sayılan olaylar. */
public enum StatMetric {
    /** Sayfa görüntüleme (sayfa adına göre); aynı kişi aynı sayfada günde bir kez. */
    PAGE_VIEW,
    /** Günlük tekil ziyaretçi; aynı kişi hangi sayfaları gezerse gezsin günde bir kez. */
    UNIQUE_VISITOR,
    /** E-postası doğrulanan yeni hesap. */
    SIGNUP,
    /** Plana uygulanan transkript (önizleme sayılmaz); kullanıcı başına günde bir kez. */
    TRANSCRIPT_IMPORT,
    /** Hedef GNO belirleme; kullanıcı başına günde bir kez. */
    TARGET_SET,
    /** Kayıt olmadan denemeye başlayan misafir. */
    GUEST_START,
    /** Passkey ile başarılı giriş. */
    PASSKEY_LOGIN,
    /** Devamsızlık takibine eklenen kayıt. */
    ATTENDANCE_LOG,
    /** Ders notu hesaplayıcıyı kullanma; kullanıcı başına günde bir kez. */
    GRADE_CALC,
    /** Sınav takvimine eklenen sınav. */
    EXAM_ADD,
    /** Bildirim için kaydedilen yeni cihaz. */
    PUSH_SUBSCRIBE,
    /** Bir cihaza başarıyla iletilen bildirim. */
    PUSH_SENT,
    /** Hızlı komut çubuğuyla yapılan kayıt. */
    QUICK_COMMAND,
    /** Silinen hesap (kime ait olduğu tutulmaz). */
    ACCOUNT_DELETE,
    /** "Verilerimi indir" ile alınan dosya. */
    DATA_EXPORT
}
