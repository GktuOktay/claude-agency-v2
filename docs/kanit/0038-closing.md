# Kapanış denetimi: spec 0038 (budget brake), Lane 3

Kaynak: `usage-report.js --job 0038` (`<scratchpad>/usage-0038.txt`, 22 satır, 30 atlandı), `docs/kanit/0038-audit.md` Scorecard, `docs/kalite/0038-quality.md`. Yalnız öneri; hiçbir şeyi bloklamaz.

## Staffing
- Eksik birim: yok. Zincir tam; devops-sre 2 koşu (44 çağrı) installer/ayar işini taşıdı.
- Süreç deliği: `general-purpose` (haiku, 22 çağrı, cache_read 1.66M) kadro dışı bir tip; bir koşu roster'daki hiçbir birime bağlanmadan çalıştı. Öneri: bu tür iş (mekanik toplama) için `haiku` ile adlı bir birim kullanılsın ve brief'i spec numarasını taşısın.
- Fazla birim: yok.

## Performance
| Birim | Koşu | Çağrı | Not |
|---|---|---|---|
| polyglot-engineer | 5 | 196 | en çok çağrı; bir koşu 70 çağrı |
| business-analyst | 4 | 119 | 2 opus (60, 52), 2 haiku (3, 4) |
| appsec | 3 | 70 | 2 tur (r1, r2) |
| qa-engineer | 2 | 78 | bir koşu 69 çağrı |
| devops-sre | 2 | 44 | |
| internal-auditor | 1 | 34 | brake `warned` |
| architecture-board, spec-critic, delivery-manager, quality-office | 1 her biri | 36, 31, 7, 19 | |
- Fix round kartı: 1 düzeltme commit'i (5d3ae9c); QA 2 tur, AppSec 2 tur. Spec revizyonu 0. Bulgu: gerçek 5 (S-01, S-03, S-05, A-1, A-2), folded 3 (F-1, S-04, S-06), ertelenmiş 4. Regresyon 0, kaçan hata 0 bilinen.
- Brake: `warned` 3 satır (polyglot-engineer 30 çağrı, internal-auditor 34, general-purpose 22), `ok` 19.
- Audit bütçesi: audit notu Lane 3 audit için 50+ bütçe önerdi (internal-auditor p95 39; 40 bütçede 32'de uyarı). Bu veriyle uyumlu: bu koşuda 34 çağrı.
- Model: architecture-board ve spec-critic burada opus, 0037'de sonnet; tutarsız (karar CEO'nun).

## Token root cause
Toplam: cache_read 21.6M, cache_creation 1.9M (yaklaşık), output 354k.
1. polyglot-engineer (a1bea9...): cache_read 4.92M (işin en büyüğü), 70 çağrı (~70k/çağrı), input 112. Neden: tek koşuda uzun paket, bağlam 100k'ya yakın. Kesim: paketi 35 çağrıyı geçmeyecek iki taze koşuya böl; her biri excerpt ve dosya listesi alır.
2. qa-engineer (ac8187...): cache_read 2.72M, 69 çağrı, cache_creation 160k. Neden: tek koşuda tam tur ve tekrar okuma. Kesim: ikinci tur yalnız diff ve fold tablosu (routing.md zaten söylüyor); brief bütçesi dosya başına 15.
3. appsec (af1851...): cache_read 1.89M, 32 çağrı, input 56. Neden: round 1 tam okuma. Kesim: dosya listesi ve AC kimlikleri brief'te; ikinci tur ayrı taze koşu (`af1bd2...`, 20 çağrı) zaten daha ucuz, bu kalıbı koru.
- Tam okunan dosyalar: not measurable.
- Not: general-purpose haiku 22 çağrıda 1.66M cache_read (75k/çağrı), mekanik iş için orantısız; kesim: grep ile hedefli okuma, çıktı üst sınırı.

## Language
- Derin tarama yapılmadı: not measured. `docs/kalite/0038-quality.md` okunan kısımda (satır 1-11) ihlal yok.
- Süreç notu (0043 ile aynı): gate raporu birden çok dosyaya bölünmüş (`0038-appsec.md`, `0038-appsec-r2.md`, QA tur 2 ve 2b ayrı bölümler, `0038-measure.md`, `0038-folds.md`). Rule 4 tek rapor okur; gate başına tek dosya, tur başlıkları altında.
