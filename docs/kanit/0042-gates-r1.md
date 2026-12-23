# 0042 — ön imza kapı turu 1: bulgu → değişen bölüm

Kaynak raporlar (head 51d5ad2): spec-critic FAIL (1 HIGH), appsec PASS (3 MEDIUM), architecture-board CONDITIONAL APPROVE. Tek turda spec metnine katlandı (routing: ön imza kapısı tek tur). Ana oturum kararları: critic F-1 seçenek (a) Type 1; critic F-3 = board F-1 = appsec S-02 tek tema; `agency.js` gerekçeyle kaldı; `plan` bilgi amaçlı kaldı; S-09 kapsam dışı.

| Bulgu | Önem | Değişen bölüm / AC |
|---|---|---|
| critic F-1 | HIGH | Summary; REQ-1, REQ-2; §6 "Named profile's models"; §7.1 (`custom` katmanı); §7.4 (taban = `balanced`); AC-1 (`audit-heavy` + `balanced`/`economic`); AC-5 (kaynak `profile audit-heavy`); AC-6 (`audit-heavy` satırı); §10 rollback; T1-1 (Type 1, düzeltilmiş öncül); R-1 |
| critic F-2 | MEDIUM | §7.2 adım 4 (hook durumu `none`/`present`/`other` yazmadan önce), adım 7 (beklenen installer çıkışı); AC-9 (`.claude` düz dosya → `hooks: failed`) |
| critic F-3 | MEDIUM (güvenlik) | §7.2 adım 7 (`present` için `~/.config/agency/**` deny girdileri); REQ-11; AC-8 (deny yok → `merge by hand`); §8 satır 2 ve bilinen sınırlar |
| critic F-4 | MEDIUM | AC-7 (önce/sonra snapshot: yazılan yollar = gösterilen hedefler); §8 "Consent" satırı |
| critic F-5 | MEDIUM | AC-3 ve AC-6: beklenen cevap/çıktı test içinde literal; merge-base karşılaştırması bir kez `docs/kanit/0042-qa.md`; AC-11 tabanı `git merge-base main HEAD` |
| critic F-6 | MEDIUM | §7.4 (grup sırası, `all` kuralı, şeride göre listeleme, birim sırası, çift sayımı); AC-6 fixture `mobile-studio` |
| critic F-7 | LOW | §7.5 E-2 `--lane <the job's lane>` |
| critic F-8 | LOW | §7.2 çıkış kodları; AC-2 (`mode custom qa-engineer=haiku` → 2); AC-4 (custom dışı mod + çift → 2) |
| critic F-9 | LOW | §7.2 `models`; AC-5 (`--all` tanımı ve danışma ana oturum modeli) |
| critic F-10 | LOW | Summary; REQ-3 (`VERIFYING_UNITS`, `agency-floor.js`) |
| critic F-11 | LOW | §7.2 `onboard` sırası (usage, adım 1, terminal, sorular); AC-10 "terminal kontrolünden önce" |
| critic F-12 | LOW | Assumptions A-2 (Type 3; kaynak lane 3 zinciri, alternatif `spec-critic`) |
| critic F-13 | LOW | AC-12 (`site-data.js` `guard.js` ve `session-start.js` girdileri, `site/index.html`) |
| critic F-14 | INFO | Başlık `Self-critique:` satırı; §14 bu dosyaya işaret ediyor |
| critic F-15 | INFO | §9 (`HOME` taze `mkdtemp`, `os.homedir()` değil) |
| appsec S-01 | MEDIUM | §7.2 (`agency.js` hiçbir şey export etmez, yazıcı export yok, enjekte edilebilir terminal yok); §7.3 madde 1–2 (`models` yalnız script operandı; inline/stdin program reddi); AC-3 (iki `node -e` durumu) |
| appsec S-02 | MEDIUM | §7.2 adım 7 (tam komut, tam matcher, `|| exit 2`, loop.js, deny, `disableAllHooks` yok, `settings:` satırı); AC-8 (üç yeni `merge by hand` durumu) |
| appsec S-03 | MEDIUM | A-1 alias kaldırıldı, yalnız çalıştırılabilir wrapper; §7.3 madde 3 (çıplak `agency` kuralı); AC-3 (üç komut); AC-11 README |
| appsec S-04 | LOW | §7.4 (`lstat`, sahip, izin, 4 KB, `O_NOFOLLOW|O_NONBLOCK`); AC-6 (symlink, FIFO) |
| appsec S-05 | LOW | §7.2 (`models` yol almaz, salt okur); AC-5 (başka argüman → 2; geçersiz profil sabit kod) |
| appsec S-06 | LOW | §7.2 adım 5 (korunan config özeti), adım 6 (adım 1 her yazmadan önce tekrar); AC-8 özet; AC-10 swap durumu |
| appsec S-07 | LOW | §7.2 (git `-c core.fsmonitor= -c core.hooksPath=/dev/null`, pager yok, boş ortam; `deskHoldsRecords` dahil); AC-10 fsmonitor işaret durumu |
| appsec S-08 | INFO | §8 bilinen sınırlar (`COMPANY_LOOP_MAX=0`, fail open) |
| appsec S-09 | INFO | Katlanmadı: 0042 dışı (bugünkü `agency-config.js` inline ve `tt init` stdin-shell açıkları). §13'te ayrı spec olarak not edildi |
| board F-1 | MEDIUM | critic F-3 ile aynı: §7.2 adım 7, §8 satır 2 ve bilinen sınırlar ("yalnız CEO'nun kullanıcı ayarları"), AC-8, AC-11 README |
| board F-2 | MEDIUM | §6 "Command home" satırı (gerekçe + maliyet); §8 "Guard matches too much" maliyeti; R-6 |
| board F-3 | LOW | §7.1 (`plan` yalnız önerilen mod); Summary; AC-4 (`models --all` yalnız `plan` alanında farklı); R-7 (AGNCY-3, notes §1) |
| board F-4 | LOW | AC-11 (ADR 0010, ADR 0008'i genişlettiğini söyler); Work packets notu: ADR `docs/` altında, `policy.js` satır 220 row 5, `Unlocks:` büyümedi |
| board F-5 | LOW | §10 rollback (`install-project.sh --unlink`, elle silinecekler); AC-11 README |
| board F-6 | INFO | Değişiklik yok: AC-1 E-1 ↔ `balanced` bağ testi korundu |
| board F-7 | INFO | R-1 güncellendi (tasarruf iddia edilmiyor) |
| board F-8 | INFO | Değişiklik yok: §10 ve AC-6 zaten karşılıyor |
| critic r2 L-1 → §7.5 E-2 | LOW | §7.5 E-2: only the Lane 3 line is tied to `modes.yml`; lanes 1 and 2 keep frontmatter |
| critic r2 L-2 → §6 | LOW | §6 "Named profile's models", rejected column: "would lower four units on `audit-heavy`" |
