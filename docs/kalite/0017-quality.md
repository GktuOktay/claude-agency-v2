# Kalite ve uyum kaydı: spec 0017 (desk rollout)

Kod head: 38d52598cf55f13d3b2a661984627ccfa6190773 | PR head: 74eb969 (yalnız docs: `0017-appsec.md`, `0017-qa.md`) | PR #63 | Lane 3 | Spec: signed, delta 4 | Tarih: 2026-12-07
CI: 38d5259 run 47756212082 success; 74eb969 run 47759200531 success (denetim raporundan; ben `gh` çalıştırmadım).
Girdiler: `specs/active/0017-desk-rollout.md`, `docs/kanit/0017-qa.md` (round 3), `0017-appsec.md` (round 1-4, round 4 PASS), `0017-folds.md`, `0017-notes.md`, denetim metni (scratchpad, `0017-audit.md` henüz diskte değil; round 2 CLEAN).
QA tablosu tekrarlanmadı; QA'nın AC kanıtına referans verilir. Bu kayıt zinciri (REQ → AC → kanıt) ve kopuk halkaları gösterir.

## 1. İzlenebilirlik (REQ → AC → kanıt)

REQ → AC eşlemesi: spec'te açık bir eşleme tablosu yok; aşağıdaki bağ REQ metni ile AC metninin karşılaştırılmasından çıkarıldı (zayıf halka, INFO).

| REQ | AC | Kanıt (QA round 3, kod head 38d5259) | Durum |
|---|---|---|---|
| REQ-1 (P-5a, desk kaydı) | AC-1 | `docs/desk/drafts/0017-migration.md` yok; P-5a main merge sonrası | UNPROVEN (P-5 ile tasarım gereği) |
| REQ-2 (md freeze) | AC-2 | lint.js md-freeze, lint-rules.sh 689/0 (CI); 4 mutasyon (M1-M4) kırmızı; check.yml `+main:refs/remotes/origin/main` | MET (kural ve CI bağlantısı); gerçek dosya pointer'ı P-5b ile gelir |
| REQ-3 (anayasa) | AC-3, AC-7 | CLAUDE.md `texts-0004` ok (CI lint 87 ok); questions-bookstack.md değişmedi | MET |
| REQ-4 (kullanıcı kapsamı detector) | AC-5, AC-4 | rollout.test.js 72/0; canary p95 81 ms (sınır 2.1 s); N-2 sha256 repo testi | MET |
| REQ-5 (settings güvenliği) | AC-4 | settings.test.js 27/0, rollout 72/0 | MET |
| REQ-6 (core-only, install-project) | AC-6 | rollout.test.js AC-6, girdi değişmedi | MET |
| REQ-7 (questions-bookstack) | AC-7 | QA AC-7 PASSED | MET |
| REQ-8 (metinler desk'e) | AC-8 | §7.4 grep, loop.js, company-run.sh değişmedi | MET |
| REQ-9 (footprint, geri alınabilir) | AC-9 | `docs/kanit/0017-footprint.md` var (core <= full, undo satırları); CEO adımı sonrası digest satır sayısı P-6 | MET (footprint/undo); UNPROVEN (CEO adımı sonrası digest, P-5/P-6 ile tasarım gereği) |
| REQ-10 (200/30 gün prune) | AC-10 | retention.test.js 58/0 (CI); round-1 sınır probları (30 gün, cap 200, özet 1000) | MET |
| REQ-11 (queue) | AC-11 | retention.test.js; round-1 probları (unlink-before-write) | MET |
| REQ-12 (karantina) | AC-12 | retention.test.js; round-1 TTY probu | MET |
| REQ-13 (prune yalnız steward) | AC-13 | retention.test.js; lstat probu; `desk-policy.json` değişmedi | MET |
| REQ-14 (yol/kullanıcı adı reddi) | AC-14, AC-15 | paths.test.js 83/0; hook.test.js 51/0; detector 43/0 | MET |
| REQ-15 (kayıtlarda yol yok) | AC-15 | hook.test.js 51/0 (`hook.log` `scanPaths` testi); AppSec round 4 PASS | MET |

Tam `harness/bin/check` (full profil) CI'da 38d5259 üzerinde: LINT 87 ok, LINT RULE TESTS 689/0, HARNESS TESTS 178/0, HOST GATE 314/0, GUARD 1868/0, POLICY 819/0, TOOL-WATCH 250/0 vb. (QA satır 6). CI 74eb969 üzerinde de success (docs-only fark).

## 2. Kopuk halka kontrolleri
- Orphan test: yok. Yeni/değişen testler (paths, retention, hook, rollout, settings, lint-rules) bir AC'ye bağlı (spec §9 test tablosu).
- AC'siz REQ: yok. REQ-1..15 hepsi en az bir AC'ye bağlı; eşleme çıkarımsal (§1 notu).
- Testsiz AC: AC-1 (P-5a sonrası), AC-9 CEO adımı sonrası digest (P-6). Bunlar kasıtlı bekleyen; main merge + CEO adımı olmadan kanıtlanamaz. Spec bunu "CEO step after install" ile yazıyor.
- Eski commit kanıtı: QA raporu 38d5259'a bağlı. AC-3, AC-7, AC-8, AC-10..13 için girdi dosyaları ecd3ecd..38d5259 farkında yok (QA satır 39); QA desk-hook.js/CLAUDE.md farkını Bash guard yüzünden doğrudan çalıştıramadı, iddia `--stat` listesine dayanıyor (QA INFO). 74eb969 yalnız docs; kod kanıtı bayat değil.
- Round-1 AC-5 (Q1/Q2) ve AC-14 mutasyon probları tamamlanmadı (QA INFO, UNPROVEN-probe); 43 detector + 83 paths testi kırılmadı.
- Rule 7 (test zayıflatma): `git diff 6ed1bb3 38d5259 -- harness/test` denetimde assertion silinmemiş/beklenen değer değişmemiş. Tek değişen beklenti ("CI, no pointer anywhere, no main ref": ok → exit 1) delta-4 AC-2 metnini izliyor (daha sıkı); hook.test.js kullanıcı adı vakası sabit `fixtureuser42` ile aynı assert. Sayı 677 → 689. Ben bu diff'i kendim koşmadım; QA (satır 31-33) ve denetim raporuna dayanıyorum.
- Folds izi: `0017-folds.md` tek satır: `Residual: I-3 [INFO]` → AppSec round 3. AppSec round 4 I-3'ün 38d5259'da (+ refspec) düzeltildiğini kaydetti; folds'ta kapanış satırı henüz YOK (denetim I-1, A-5). Kapanış satırının eklenmesi bu görevde istendi ama yazma alanım dışında (§4 madde 1).
- Spec dışı dosya: denetim "tüm değişen dosyalar Unlocks ve P-2/P-4'te" diyor. Çalışma ağacında commit edilmemiş ilgisiz dosyalar var (`docs/architecture/STACK.md`, `specs/active/0027`, `specs/draft/0019`, `0026`, `docs/kanit/0026-surfaces.md`); head'de değil, kanıt değil.

## 3. Uyum kontrol listesi

| Madde | Durum | Kanıt/kaynak |
|---|---|---|
| Kişisel veri: kullanıcı adı ve mutlak yollar desk yüküne (DESK satırı, `tt` argümanı, kuyruk, kayıt, log) giriyor mu | MET (engelleniyor): kullanıcı adı ve ev/mutlak yol içeren yük reddedilir (`path_in_payload`, `username_in_payload`); karantina gövdesi yerelde 600, TabTab'a gitmez; kayıt/özet/log yol ve kullanıcı adı taşımaz (REQ-14, 15) | AC-14 paths.test.js 83/0; AC-15 hook.test.js 51/0; AppSec round 4 PASS |
| Kişisel veri: yerel karantina gövdesi (reddedilen bayt, 30 gün) | Veri işlenir (reddedilen yük, muhtemel yol/kullanıcı adı), amaç: CEO incelemesi, saklama 30 gün veya CEO `--quarantine-clear`, yalnız yerel, üçüncü tarafa aktarım yok. Hukuki değerlendirme avukata ait; ayrı bir bildirim gerekip gerekmediği kararı bende değil | spec §7.2, AC-12; hukuk değerlendirmesi gerekirse LAWYER REQUIRED değil, CEO'nun iç kararı olarak işaretlendi (tek kullanıcılı şirket içi aracı; üçüncü taraf kullanıcı verisi yok) |
| Özel alan (kimlik, sağlık, ödeme, konum, çocuk) | NOT APPLICABLE (harness araçları; son kullanıcı verisi yok) | spec §3, §7 |
| Bağımlılık lisansları | NOT APPLICABLE (yeni bağımlılık yok): `git -c core.quotePath=true diff --raw --no-renames main...74eb969` içinde package/csproj/lock dosyası yok; detector yalnız kendi dizini ve Node built-in'lerini kullanır (spec §7.2); AppSec "dependencies (none changed)". Lisans taraması çalıştırılmadı, gerek yok | `0017-appsec.md` satır 26, 51 |
| Rule 7: sırlar repo/chat/log'a girmez | MET (diff düzeyinde): hook secret'ı path'ten önce tarar (`secret_in_payload`), log yol/kullanıcı adı taşımaz (AC-15), AppSec round 4 temiz. Sır geçmişi taramasını ben yapmadım | `0017-appsec.md`; AC-15 |
| Rule 7: test zayıflatma yok | MET (QA ve denetim kanıtı; ben `harness/test` diff'ini koşmadım) | `0017-qa.md` satır 31-33; denetim Round 2 evidence |
| Mağaza kuralları | NOT APPLICABLE (mobil iş yok) | spec |
| Erişilebilirlik (axe) | NOT APPLICABLE (UI yok, spec §4 "No screen") | spec §4 |
| Güvenlik referansı | MET: AppSec round 4 PASS, HIGH+ açık yok; denetim round 2 CLEAN. Açık: I-3 INFO kapanış kaydı (folds), I-2 INFO routing | `0017-appsec.md`; denetim |
| Hukuki değerlendirme | Hukuk görüşü gerektiren madde bulunmadı | - |

## 4. Açık maddeler
1. `0017-folds.md` kapanış satırı (`Closed: I-3 [INFO] — ... fixed in 38d5259 (+ refspec); residual entry above superseded`) yazılmadı: docs/kanit benim yazma alanım dışında; folds'u gate birimi veya BA ekler (CLAUDE.md Folds). Aynı nedenle `docs/kanit/0017-audit.md` (denetim metni scratchpad'de) internal-auditor tarafından yazılmalı.
2. AC-1 ve AC-9 (CEO adımı sonrası digest) UNPROVEN: main merge, CEO'nun `hooks.SessionStart` bloğunu elle silmesi, P-5a/P-5b/P-6 ve QA yeniden kanıtı gerekir (denetim A-7).
3. Main merge CEO'ya gider (denetim I-2: `harness/test` satırları ve `.github/workflows` değişti; CLAUDE.md kural 4).
4. PR head 74eb969 kod head 38d5259'dan farklı (docs-only); main için karar CEO'nun (denetim I-3).
5. Sır geçmişi taraması yapılmadı (AppSec kapsamı dışı, ben de koşmadım).

Sonuç: OPEN ITEMS (5). Teslimi durdurmuyorum; CEO'ya bildiriyorum.
