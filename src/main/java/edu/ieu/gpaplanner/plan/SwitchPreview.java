package edu.ieu.gpaplanner.plan;

import java.util.List;

/**
 * Müfredat ya da alan değişikliğinin özeti (onay penceresi için).
 *
 * @param reset   bölüm değişiyor: tüm durumlar ve notlar silinir
 * @param carried durumu ve notu yeni müfredattaki yerine taşınacak ders sayısı
 * @param extra   yeni müfredatta yeri olmayan, ek ders olarak kalacak derslerin kodları
 */
public record SwitchPreview(boolean reset, int carried, List<String> extra) {
}
