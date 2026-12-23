# Kapanış denetimi: spec 0043 (deploy approval), Lane 3

Kaynak: `usage-report.js --job 0043` (`<scratchpad>/usage-0043.txt`, 38 koşu satırı, 30 atlandı), `docs/kanit/0043-audit.md` Scorecard (tur 1 ve 2), `docs/kanit/0043-quality.md`. Yalnız öneri; hiçbir şeyi bloklamaz.

## Staffing
- Eksik birim: yok. Zincir tam (architect, BA, spec-critic, architecture-board, delivery-manager, polyglot-engineer, devops-sre, qa, appsec, internal-auditor, quality-office).
- Süreç deliği: `general-purpose` (opus, 21 çağrı, cache_read 1.34M, çıktı 32k) kadro dışı tip; 0038'de de vardı (iki işte tekrar). Öneri: bu iş için adlı bir birim ve spec numaralı brief; opus gerekçesi yoksa `sonnet`.
- Süreç deliği: 4 polyglot-engineer satırında model `?` (karışık/okunamayan); brief'te `model` açıkça verilsin.
- Fazla birim: yok.

## Performance
| Birim | Koşu | Çağrı | Not |
|---|---|---|---|
| qa-engineer | 5 | 171 | 3 tur; koşular 60, 51, 30, 22, 8 çağrı |
| polyglot-engineer | 6 | 162 | en büyük cache_creation (3.80M) |
| appsec | 7 | 140 | 3 tur (r3 CEO onaylı); 1 `stopped`, 1 `warned` |
| devops-sre | 4 | 124 | 2 `warned` |
| business-analyst | 6 | 101 | 2 haiku, 2 sonnet, 2 opus (53 çağrılık koşu dahil) |
| internal-auditor | 2 | 73 | 2 tur (43 ve 30 çağrı) |
| architecture-board, software-architect, spec-critic, quality-office, delivery-manager | 2, 1, 1, 1, 2 | 51, 38, 26, 18, 11 | |
- Fix round kartı: 3 düzeltme commit'i (3303eaa, c6486e5, 7b65290) + 1 docs/merge paketi (9cdfc7a, 0d78acc). QA 3 tur, AppSec 3 tur, denetim 2 tur. Spec delta 1 (yeniden imza).
- Bulgu: denetim tur 1 gerçek 3, araştırılacak 1, ertelenmiş 3; tur 2 gerçek 2, ertelenmiş 2. QA F-1 HIGH (delta ile kapandı), F-2 MEDIUM (= A-2, sonra kapandı), F-5 MEDIUM tur 3'te kapandı. AppSec S-01, S-04 LOW ve S-R3-01 INFO fold. Kalite ofisi: OPEN ITEMS 5, uyum NOT MET 0.
- Kaçan hata: 1 (A-8, tüm kapılar ve denetim tur 1 kaçırdı). AC-14 önce yanlış tabana (`main...HEAD`) karşı ölçüldü; kalite raporunda hâlâ UNPROVEN.
- Brake: `ok` 32, `warned` 5 (appsec 1, devops-sre 2, qa-engineer 2), `stopped` 1 (appsec, 24 çağrı).
- Model: architecture-board bir koşu sonnet, bir koşu opus; BA üç model katmanında. Tutarsız (karar CEO'nun).

## Token root cause
Toplam: cache_read 28.0M, cache_creation 6.25M, output 515k (38 koşu).
1. qa-engineer (aa94..., a509...): cache_read 2.82M (51 çağrı) ve 2.27M (60 çağrı, `warned`); sınıf toplamı 6.79M, işin en büyüğü. Neden: tur başına tam yeniden okuma; üç tur. Kesim: tur 2 ve 3 yalnız diff ve fold tablosu (routing.md zaten söylüyor); brief bütçesi dosya başına 15.
2. polyglot-engineer (a75c..., a3d2..., a2a4...): cache_creation 1.45M, 1.40M, 0.52M (sınıf 3.80M = toplamın %61'i), input 110 ve 62. Neden: başlangıçta büyük bağlam yüklemesi (tek koşuda geniş okuma), a75c çıktı 53k. Kesim: paket başına dosya listesi ve AC kimlikleri brief'te; paket 3 dosyayı aşmasın, taze koşu.
3. appsec (aaf4..., a12b...): cache_read 1.74M (25 çağrı) ve 1.52M (31 çağrı, `warned`); sınıf 5.14M, 7 koşu. Neden: dağınık tur koşuları, her biri yeniden bağlam kurdu. Kesim: tur 2/3 tek taze koşu, diff + fold tablosu; secret taraması `check --fast`'te çalışsın (literal PEM başlığı üçüncü turu doğurdu).
- Tam okunan dosyalar: not measurable.
- Not: general-purpose opus 21 çağrıda 1.34M cache_read (64k/çağrı) ve 32k çıktı; kesim: adlı birim, hedefli okuma.

## Language
- Derin tarama yapılmadı: not measured. `docs/kanit/0043-quality.md` satır 1-45 okundu; `writing-standards` ihlali görülmedi.
- Süreç notu (0038 ile aynı, ikinci iş): gate raporu çok dosyaya bölünmüş, sonra `0043-appsec.md` altında tek dosyada birleştirildi (0d78acc). Rule 4 tek rapor okur; gate başına tek dosya, tur başlıkları altında baştan.
- Süreç notu: rapor kendi head'ini taşıyamaz (audit r2 notu); PR head'inde tek kapanış yeniden kontrolü gerekir (kalite B-1).
