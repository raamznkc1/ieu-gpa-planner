package edu.ieu.gpaplanner.stats;

/** Görüntülenen sayfanın adı (ör. "overview"); izin listesinde olmayan adlar yok sayılır. */
public record PageViewRequest(String page) {
}
