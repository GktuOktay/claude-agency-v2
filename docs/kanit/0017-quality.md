# 0017 Kalite ofisi kaydı: izlenebilirlik ve uyum kontrol listesi

Spec: 0017 desk rollout (Lane 3) | PR #72 spec/0017-p5 -> dev | Başlık: 427923d | Kodu gate'lerin gördüğü başlık: 98e480a (sonraki 2 commit yalnız docs/kanit metni; `git diff --name-status 98e480a..427923d`: 0017-appsec.md M, 0017-folds.md M, 0017-qa.md M, 0017-teslim.md A)
Tarih: 2026-12-11 | Yazan: kalite ofisi (hukuki görüş içermez)
Girdi: `docs/kanit/0017-qa.md` (tur 1-3), `docs/kanit/0017-appsec.md` (tur 1-7), `docs/kanit/0017-folds.md` (bağlayıcı, 50 `Fold:` satırı), `docs/kanit/0017-teslim.md`, spec §3 ve §5. Bu kayıt QA tablosunu kopyalamaz; QA tablosuna bağlanır ve zincirdeki kırıkları arar.

## 1. İzlenebilirlik: REQ -> AC -> test -> kanıt

Kanıt dosyaları: QA = `docs/kanit/0017-qa.md`, AS = `docs/kanit/0017-appsec.md`, AC1 = `docs/kanit/0017-ac1.md`, FP = `docs/kanit/0017-footprint.md`. Test yolu spec §9'dan. Başlık sütunu kanıtın ait olduğu commit.

| REQ | AC | Test (spec §9) | Kanıt | Kanıt başlığı | Durum |
|---|---|---|---|---|---|
| REQ-1 | AC-1 | `tt.js` okumaları, git diff (QA) | QA "AC-1" satırı + AC1 (34 satır, base 1cb23c9); canlı sunucu okuması fd784f7'de yapıldı | fd784f7 | MET (eski başlık, aşağıda B-1) |
| REQ-2 | AC-2 | `lint-rules.sh` | AS tur 2-3 (S-02 repro, lint-rules 689/0); QA tur 1 "değişmedi" | f3e0bfd / 38d5259 | MET (kod değişimi sonrası QA turu 3 lint 87/0 ve full check yeşil, 98e480a) |
| REQ-3 | AC-3, AC-7 | `lint-rules.sh` texts-0004 | QA: "AC-2, others unchanged from round 1"; QA r3 full check GREEN | 98e480a | MET (dolaylı: full check; AC-3/AC-7 için ayrı satır QA'da yok, B-2) |
| REQ-4 | AC-4, AC-5 | `rollout.test.js` | QA r3: rollout 72/0, "AC-5 still no marker after 20 runs"; kırma testi (inert filter -> 71/1) | 98e480a | MET |
| REQ-5 | AC-4 | `rollout.test.js` | aynı koşu; AS tur 2 S-06 CLOSED | 98e480a | MET |
| REQ-6 | AC-6 | `rollout.test.js` | aynı koşu; AS tur 2 S-05 CLOSED; QA r3 "AC-6 --unlink ok" (r2 satırı) | 98e480a | MET |
| REQ-7 | AC-7 | `lint-rules.sh` | QA r1 (değişmedi) + full check yeşil | 98e480a | MET (dolaylı, B-2) |
| REQ-8 | AC-8 | `lint-rules.sh`, §7.4 grep | QA r1 (değişmedi) + full check yeşil | 98e480a | MET (dolaylı, B-2) |
| REQ-9 | AC-9 | `rollout.test.js` | QA r2 "AC-9" (full=6340 core=5330, M-6 4003, 72/0); FP | e68d68a (m=h); r3'te rollout 72/0 | MET (FP dosyasını BA yeniden yazdı mı: B-3) |
| REQ-10 | AC-10 | `retention.test.js` | QA full check: retention 60/0 (r2 koşusu); r3 full GREEN | 98e480a | MET |
| REQ-11 | AC-11 | `retention.test.js` | aynı | 98e480a | MET |
| REQ-12 | AC-12 | `retention.test.js` | aynı | 98e480a | MET |
| REQ-13 | AC-13 | `retention.test.js` | aynı; AS: prune hardened | 98e480a | MET |
| REQ-14 | AC-14, AC-15 | `paths.test.js`, hook.test.js | QA r2 paths 83/0; AS tur 1 S-01 CLOSED 353631b; tur 4 hook.test.js | 98e480a | MET |
| REQ-15 | AC-14, AC-15 | `paths.test.js` | QA Q2-F6 grep (0 isabet); bu kayıt §2 | 427923d | MET |
| (okuma yüzeyi) | AC-16 | `tt-read.test.js` | QA r2: 64/0, allowed-diff 5 hunk, mutantlar; AS tur 6 | e68d68a, r3'te değişmedi | MET |

Not: spec §5 AC-16'da biter; AC-17 ve üzeri yok (grep).

## 2. Kırık kontrolü

| Kontrol | Sonuç |
|---|---|
| Testi olmayan REQ | Yok. REQ-1..15 her biri en az bir AC'ye bağlı. |
| REQ'siz test (orphan) | Yok tespit edilmedi. Sınırlama: kalite ofisi test dosyalarını tek tek REQ'e eşlemedi, QA/§9 eşlemesine güvendi. |
| Eski commit kanıtı (stale) | B-1: AC-1 canlı okuma fd784f7'de; QA r2 "AC-1 live re-run not run" (sunucu çağrısı yasak, girdiler değişmedi). Aynı AC için AC1 dosyası "PR head re-run UNPROVEN" ve gerçek `--cursor` değerlerini UNPROVEN işaretler. Kabul: QA bunu AC metni dışı sayıyor. Karar CEO'da. |
| B-2 | AC-2, AC-3, AC-7, AC-8 için QA r3'te ayrı satır yok; QA r1 sonrası değişmedi + 98e480a'da full check GREEN (lint 87/0, lint-rules grubu dahil). Kanıt dolaylı. |
| B-3 | QA r2, FP dosyasının e68d68a'ya göre BA tarafından yeniden yazılmasını istedi (F-4). Bu kayıt FP içeriğinin güncel olduğunu doğrulamadı (dosyayı okumadım). AS tur 6 S-R5-02 CLOSED dosyayı repo-göreli komutla gördü. Doğrulama: UNPROVEN (kalite ofisi). |
| Kod sonrası commit | 98e480a..427923d yalnız docs/kanit (4 dosya). Kod/test değişmedi; QA r3 ve AS r7 kodu kapsıyor. Folds'ta açık gate bulgusu yok. |

## 3. Bulgu durumu (gate raporlarından)

- QA: F-1..F-7 CLOSED (F-7 MEDIUM r3'te CLOSED, CEO geriye dönük onay 2026-12-11, teslim kaydı). F-8 INFO ve açık kalan (fold adayı, kabul edilmiş kalıntı).
- AppSec: S-01..S-07 (tur 1) CLOSED; S-02 MEDIUM tur 3'te CLOSED; I-3 CLOSED tur 4; tur 6 ve 7 PASS; CRITICAL/HIGH/MEDIUM/LOW açık yok.
- Kabul edilmiş kalıntı: S-R5-02 LOW, S-R5-04, S-R5-05, S-R6-01, F-8 (INFO). LOW sayısı 1 (sınır 3 altında).
- Fold izi: S-R7-01 (AS tur 7) -> `qa.md:36` `<username>` ile değişti (teslim kaydı, QA r3 tablosu). Fold satırı sayısı 50, bu kayıt her birini tek tek izlemedi; yalnız teslim kaydındaki 5 kalıntıyı AS/QA raporlarındaki kimliklerle eşledim (eşleşti).

## 4. Uyum kontrol listesi

| Alan | Durum | Kanıt / kaynak |
|---|---|---|
| Kişisel veri: spec §11 "username and home layout stay off the backend (REQ-14)"; spec yeni kullanıcı verisi toplamıyor, dahili araç | NOT APPLICABLE (son kullanıcı verisi yok: dahili araç, spec §2). Dahili: OS kullanıcı adı ve ev yolu REQ-14/15 ile korunuyor | Spec §2, §11 |
| Commit edilmiş docs'ta kişisel veri / ev yolu | MET | `grep` (`/Users/`, `/home/`, OS kullanıcı adı) docs/kanit/0017-*.md ve docs/desk/drafts/0017-migration.md: kullanıcı adı 0 isabet; yol isabetleri yalnız uydurma fixture (`/Users/bob` appsec.md:6, `/Users/x` notes.md:53). QA Q2-F6 ve AS tur 6/7 aynı sonucu raporladı. Kalıntı: S-R5-02, eski fd784f7 blob'unda ev yolu geçmişte (force push zarf eylemi, CEO bilgili) |
| Üçüncü taraf aktarım / gizlilik bildirimi | NOT APPLICABLE (kişisel veri aktarımı yok, spec) | Spec §11. Hukuki değerlendirme gerekirse avukata bırakılır; bu spec için işaret yok |
| Bağımlılık lisansları | MET (yeni bağımlılık yok) | `git diff --name-only main...HEAD` içinde package.json, lock, csproj, requirements, go.mod yok; spec §11 "no dependency"; AS tur 1 "no dependency", tur 6 "no new dependency". Mevcut paketlerin lisansı bu işte taranmadı (kapsam dışı) |
| Gizli bilgi (secret) | MET | main...HEAD diff'inde `ghp_`, `sk-`, `Bearer`, özel anahtar başlığı deseni 0 gerçek isabet (yalnız desen listesi ve "bulunamadı" metni olan satırlar); AS "diff hygiene" temiz, QA Q2-F6 0 isabet. Fixture token'ları uydurma (AC-11 testi) |
| Mağaza kuralları | NOT APPLICABLE (mobil iş yok) | Spec kapsamı |
| Erişilebilirlik | NOT APPLICABLE (ekran yok, spec §4) | Spec §4 |
| Güvenlik referansı | MET | AS tur 7 PASS, 98e480a, CRIT/HIGH/MED/LOW 0 |
| CI (427923d) | MET | §6: run 48765311244 success |

Hukuki görüş: yok. Avukat gerektiren madde: yok işaretlendi.

## 5. Sonuç

COMPLIANCE READY (NOT MET: 0, LAWYER REQUIRED: 0) kapsamında, şu açık notlarla: B-1 (AC-1 canlı okuma eski başlıkta), B-2 (AC-2/3/7/8 dolaylı kanıt), B-3 (FP dosyası doğrulanmadı). CI 427923d üzerinde yeşil (§6). Kalite ofisi teslimi durdurmaz; açık maddeleri CEO'ya bildirir.

## 6. CI (427923d)

`gh pr checks 72`: check pass (7m4s); `gh run view 48765311244 --json`: conclusion success, headSha 427923d6d2ad5701861b9e78a8db85af3dae4ea4. Tek check, atlanan veya eksik check yok.
