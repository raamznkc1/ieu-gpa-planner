package edu.ieu.gpaplanner.attendance;

/** Devamsızlık hakkının ne kadarının kullanıldığı; sıra önemlidir (sonraki daha kötü). */
public enum AttendanceStatus {
    /** Yarısından azı kullanıldı. */
    RAHAT,
    /** %50–80 kullanıldı. */
    YAKLASIYOR,
    /** %80'inden fazlası kullanıldı ama sınır aşılmadı. */
    SON_HAK,
    /** Sınır aşıldı. */
    NA_RISKI
}
