# 0024 teslim notları

## CEO kararları
- 2026-12-05 (sohbet): CEO, Unlocks/iş paketi listesi dışındaki iki değişikliği kabul etti: `site/index.html` (yeniden üretilmiş node-map verisi, 5 satır sayısı; 9e6665a) ve `specs/active/0019-penpot-setup.md` → `specs/done/` taşıması (ff6e253). Yeniden imza gerekmez. (QA AC-12 bayrakları, AppSec S-02.)

## Rulings
- Ruling: `site/index.html` ayrı commit ile yeniden üretildi — lint `site-data.js --check` istiyor; P-2 beceri satır sayılarını değiştirdi — yanlışsa maliyet: bir revert commit.
- Ruling: AppSec S-01 (T-4b komutu yalnız ataya bakıyor) 0024'te yeniden imza gerektirmez; `settings-patch.js`'i oluşturan Lane 3 spec'inde bağlayıcı gereksinim olur (rapor `git show origin/main:...` ile okunur, sha `Delivers: <NNNN>` merge'ünün ikinci ebeveyni olmalı, sembolik bağlı `.claude/` reddedilir) — yanlışsa maliyet: o spec'e bir gereksinim.
- Ruling: S-03 (`.claude/settings.json` LOCKED değil) önceden var; sonraki Lane 3 spec'e not.

## Assumptions
- P-3 ilk teslimde atlandı (ana oturum hatası); 89d2b8b ile tamamlandı, kapılar yeni head'de yeniden koştu.

## AC-15 kanıtı
- CI run 47503908897, PR #57, headSha 89d2b8b42c82e5c7d81d431b9366c64cb4a0b825, job `check` success (5m48s), log sonu `CHECK GREEN (full)` (denetim A-1 raporunda doğrulandı). Yerel tam kontrol yalnız CB-17'de (0019 penpot testi, :9001'de gerçek Penpot) kırmızıydı; denetim A-4, backlog.

## CEO kararı: S-01
- 2026-12-05 (sohbet): S-01 / A-1 ertelendi; bağlayıcı gereksinim `docs/KARARLAR.md` 0024 girdisinin son maddesinde.
