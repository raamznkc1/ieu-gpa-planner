#!/usr/bin/env bash
# Geçici ağ hatalarına (429, 5xx, zaman aşımı) karşı verilen komutu en çok 3 kez dener; denemeler arasında bekler.
# Kullanım: bash "$GITHUB_WORKSPACE/.github/retry.sh" npm ci
attempt=1
max=3
delay=20
until "$@"; do
  status=$?
  if [ "$attempt" -ge "$max" ]; then
    echo "::error::Komut $max denemede de başarısız oldu: $*"
    exit "$status"
  fi
  echo "::warning::Deneme $attempt başarısız (çıkış kodu $status); $delay sn sonra yeniden denenecek: $*"
  sleep "$delay"
  attempt=$((attempt + 1))
  delay=$((delay * 2))
done
