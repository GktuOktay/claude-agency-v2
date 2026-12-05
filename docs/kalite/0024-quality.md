# Kalite ve uyum kaydı: spec 0024 (onay azaltma)

Head: 85aa6181f90bcf65222382f8328ea40de4bb0372 | PR #57 → dev | Lane 3 | Tarih: 2026-12-05
Girdiler: `docs/kanit/0024-qa.md` (85aa618), `0024-appsec.md`, `0024-audit.md`, `0024-teslim.md`, `docs/KARARLAR.md`. Folds dosyası (`docs/kanit/0024-folds.md`) yok; spec'te imza sonrası fold kaydı yapılmamış.
QA tablosu tekrarlanmadı; QA'nın AC kanıtına referans verilir. Bu kayıt zinciri (REQ → AC → kanıt) ve kopuk halkaları gösterir.

## 1. İzlenebilirlik (REQ → AC → kanıt)

| REQ | AC | Kanıt (QA raporu satırı, 85aa618) | Durum |
|---|---|---|---|
| REQ-1 (fold kaydı) | AC-3, AC-7, AC-8, AC-9 (T-4/T-12b/T-13) | AC-3, AC-7..AC-9 PASSED, metin EXACT | MET |
| REQ-2 (scope change = delta plan) | AC-1 (T-1), AC-8 | AC-1 PASSED (CLAUDE.md:28, numstat 2/1) | MET |
| REQ-3 (kapılar fold'u okur) | AC-8, AC-9 (T-13a..e) | PASSED (spec-criticism:39-41; qa:42, audit:46, appsec:62, qc:47) | MET |
| REQ-4 (HIGH+ durdurur) | AC-1 (T-2), AC-4, AC-10 | PASSED (CLAUDE.md:31; routing:40; T-14/T-14b 7 dosya) | MET |
| REQ-5 (en çok 2 tur) | AC-4 (T-5) | PASSED (routing.md:36) | MET |
| REQ-6 (LOW kalıntı riski) | AC-4 (T-6), AC-9 | PASSED (routing.md:40) | MET |
| REQ-7 (5 lane-1 tek imza) | AC-3, AC-7 (T-3, T-12a) | PASSED (routing:29; spec-hizli:6) | MET |
| REQ-8 (salt-okunur probe) | AC-3 (T-4), AC-7 | PASSED (routing:33; spec şablonları) | MET |
| REQ-9 (boyut istisnası yok) | AC-5, AC-11 | PASSED (routing:53, 57; eski metin sıfır hit) | MET |
| REQ-10 (AC ajanla kanıtlanır) | AC-7, AC-8 | PASSED (spec-tam:79, spec-hizli:31; spec-criticism) | MET |
| REQ-11 (ayar girdisi yalnız CEO) | AC-3 (T-4b), AC-6 (T-9) | PASSED (routing:34; README:325). Bkz. appsec S-01 | MET (S-01 ertelendi, §3) |
| REQ-12 (diff gösterme şartı kalktı) | AC-6, AC-11, AC-14 | PASSED (README bullet silindi; KARARLAR geri çekme) | MET |
| REQ-13 (değişmeyenler) | AC-2, AC-12, AC-13 | PASSED (kural 1 satırı diff dışı; lint ok texts-0004; harness/keys/test/.github/settings dokunulmadı) | MET (2 bayrak, §3) |

AC-15 (tam `harness/bin/check`):
- 89d2b8b: CI run 47503908897 success, log `CHECK GREEN (full)`. MET.
- 85aa618: CI run 47505206756, sorgu anında `status=in_progress`, sonuç yok. UNPROVEN until completed. 89d2b8b..85aa618 farkı yalnız docs (KARARLAR.md +1 bullet, 4 docs/kanit raporu), QA bunu kaydetti. Ben bunu doğrulamadım; yalnız QA'nın raporuna dayanıyorum.

## 2. Kopuk halka kontrolleri
- Orphan test: yok (spec test eklemiyor, yalnız metin; harness testlerine dokunulmadı, AC-12).
- AC'siz REQ: yok; REQ-1..13 hepsi en az bir AC'ye bağlı. REQ-1, 2, 3, 5, 6, 8, 10 doğrudan AC'ye değil metin kimlikleri (T-n) üzerinden bağlı: spec'te REQ → AC eşleme tablosu yok; bağ T-n üzerinden çıkarıldı (zayıf halka, LOW).
- Eski commit kanıtı: QA AC-1..AC-13 sonuçlarını 9e6665a'dan taşıdı (89d2b8b/85aa618 farkı yalnız docs). 9e6665a'daki raporlar void; AC-14 85aa618'de yeniden koşuldu. AC-15 85aa618 üzerinde bekliyor.
- Spec dışı dosyalar (AC-12 kapalı liste): `site/index.html` (üretilmiş node-map satırı) ve `specs/done/0019-penpot-setup.md` taşıma. QA F-2/F-3 ve appsec S-02 (LOW): CEO karar verir. Bu, spec'in kendi T-1 kuralıyla scope sorusu; CEO'ya açık.
- Önemli: `git diff --stat main...HEAD` 74 dosya gösterir (ben koştum); bu, dev dalının main'e göre geride kalmasından gelebilir. PR #57 hedefi dev; AC-12 `main...HEAD` diye yazılmış, QA `origin/main...9e6665a` kullandı. Taban farkı kanıt kapsamını etkiler, QA'dan teyit gerekir.
- Folds izi: folds dosyası yok. Kapı bulguları (appsec S-01..S-04, QA F-1..F-3) QA/appsec raporlarında izlenebilir; S-01 kararı KARARLAR.md son 0024 bullet'ı ve `0024-teslim.md`'de.

## 3. Uyum kontrol listesi

| Madde | Durum | Kanıt/kaynak |
|---|---|---|
| Kişisel veri | NOT APPLICABLE (veri toplama/işleme yok; yalnız süreç metni) | spec §1-§3, appsec: "text only" |
| Özel alan (kimlik, sağlık, ödeme, konum, çocuk) | NOT APPLICABLE | aynı |
| Bağımlılık lisansları | NOT APPLICABLE (yeni bağımlılık yok) | appsec "adds no dependencies"; lisans taraması çalıştırılmadı, gerek yok |
| Sırlar | MET (repo'ya sır girmedi) / kapsam sınırı: appsec "secret history scan not run" | appsec Not scanned notu; ben ayrıca taramadım, MET yalnız metin-diff düzeyinde değil, doğrulanmadı: NOT VERIFIED |
| Mağaza kuralları | NOT APPLICABLE (mobil iş yok) | spec |
| Erişilebilirlik (axe) | NOT APPLICABLE (UI yok) | spec |
| Güvenlik referansı | MET: appsec PASS (HIGH+ yok). Açık: S-01 MEDIUM (CEO 2026-12-05 erteledi, KARARLAR + teslim), S-02 LOW, S-03 INFO | `0024-appsec.md`, `0024-audit.md` |
| Hukuki değerlendirme | Gerek yok; hukuk görüşü gerektiren madde bulunmadı | - |

Not: Sır satırında net durum NOT VERIFIED (appsec secret-history taraması yapmadığını yazıyor; ben ağ/araç ile tarama yapmadım).

## 4. Açık maddeler
1. CI 47505206756 (85aa618) tamamlanmadı: AC-15 85aa618 için UNPROVEN. Merge öncesi `conclusion=success` doğrulanmalı.
2. S-01 MEDIUM: CEO tarafından ertelendi (kayıtlı); settings-patch.js Lane 3 spec'ine bağlayıcı gereksinim olarak taşınır.
3. S-02 LOW / QA F-2, F-3: `site/index.html` ve `specs/done/0019` kapalı listenin dışında; CEO kararı.
4. Taban farkı (74 dosya) ve `origin/main...` vs `main...` kullanımı: QA teyidi.
5. Sır geçmişi taraması yapılmadı.

Sonuç: OPEN ITEMS (5). Teslimi durdurmuyorum; CEO'ya bildiriyorum.
