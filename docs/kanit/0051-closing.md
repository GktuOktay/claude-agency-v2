# Closing audit: spec 0051 (harness open items), Lane 3

Teslim: PR 149, `main` üzerinde merge 3c926e9. Yalnız öneridir; bu dosya hiçbir şeyi engellemez.

Kaynaklar: `usage-report.js --job 0051` çıktısı (25 ajan satırı, 30 atlanan), `0051-teslim.md`, `0051-qa.md`, `0051-appsec.md`, `0051-audit.md`, `0051-quality.md`, `0051-folds.md`, `0051-gates-r1.md` (eşleşen satırlar). "(çıkarım)" hiçbir kaynağın açıkça söylemediği okumadır. "ölçülmedi" hiçbir kaynakta olmayan sayıdır.

## Staffing

Birim başına ajan sayısı: business-analyst 8, node-engineer 5, appsec 3, spec-critic 3, internal-auditor 2, qa-engineer 2, architecture-board 1, quality-office 1. Toplam 25.

- Eksik birim: görülmedi. software-architect çalışmadı; iş mevcut harness üzerinde açık maddeler (çıkarım).
- Fazla birim: görülmedi. architecture-board 1 kez çalıştı; diff yeni bağımlılık eklemiyor (`0051-quality.md`, Compliance).
- delivery-manager çalışmadı; paketleri ana oturum dağıttı (çıkarım).

## Performance

| Birim | Koşu | Çağrı | Uyarı / durdurma | Modeller (koşu) | Lane 3 kuralı |
|---|---|---|---|---|---|
| business-analyst | 8 | 297 | 2 / 1 | opus 4, sonnet 3, haiku 1 | opus (4 koşu altında) |
| node-engineer | 5 | 255 | 2 / 0 | sonnet 5 | frontmatter |
| qa-engineer | 2 | 138 | 1 / 0 | sonnet 2 | frontmatter |
| spec-critic | 3 | 101 | 2 / 0 | sonnet 3 | frontmatter |
| internal-auditor | 2 | 90 | 0 / 1 | opus 2 | opus |
| appsec | 3 | 83 | 0 / 0 | opus 3 | opus |
| architecture-board | 1 | 27 | 0 / 0 | sonnet 1 | frontmatter |
| quality-office | 1 | 20 | 0 / 0 | sonnet 1 | frontmatter |

Fren: ok 16, warned 7, stopped 2. Hiçbir gate `sonnet` altında çalışmadı.

Turlar:

| Aşama | Gate | Tur | Sonuç |
|---|---|---|---|
| İmza öncesi | spec-critic | 3 | tur 1'de 1 HIGH, tur 2'de 1 CRITICAL |
| Kod | appsec | 2 | S51-1 ile S51-4; S51-2 düzeltildi, S51-3 kısmen |
| Kod | qa-engineer | 2 | 4 LOW, hepsi kapandı |
| Kod | internal-auditor | 1 (2 koşu) | ilk koşu INCOMPLETE (51/50 çağrı), tekrar CLEAN; 5 bulgu, hepsi kapandı |
| Kod | quality-office | 1 | 2 INFO |

İmzadan sonra düzeltme turu: 1 (`d196130`). Spec değişikliği: 0. Fold: 7.

Sapma: F1-T2 ve F1-T3, plan sırasına karşı F1-T1 sürerken hazırlandı (`0051-teslim.md`, Deviation). Zarar görülmedi (`0051-audit.md`, A51-3). Kazanılan süre ölçülmedi.

Açık kalan: S51-1 LOW, S51-4 LOW, S51-3 (benzer harfler) INFO. S51-4, imzadan sonra bir fold ile eklenen README cümlesinden doğdu.

## Token root cause

Sayım: raporun dört sütunu (`input`, `cache_creation`, `cache_read`, `output`) fiyat ağırlığı olmadan toplandı.

| Birim | Toplam |
|---|---|
| node-engineer | 8.791.074 |
| business-analyst | 7.887.618 |
| qa-engineer | 4.548.895 |
| spec-critic | 3.462.726 |
| internal-auditor | 2.102.272 |
| appsec | 1.604.313 |
| architecture-board | 840.187 |
| quality-office | 394.509 |
| **Toplam** | **29.631.594** |

Ana oturum raporda yok (ölçülmedi).

En pahalı üç koşu (hangi pakete ait oldukları raporda yok):

1. node-engineer, sonnet, warned: 4,15M (cache_read 3,99M, 94 çağrı). Neden: çok çağrı boyunca taşınan büyük bağlam (çıkarım). Kesinti: brief satır aralığı versin, uzun suite çıktısı log dosyasına gitsin.
2. qa-engineer, sonnet, warned: 4,01M (cache_read 3,85M, 112 çağrı). Muhtemelen tur 1: tüm kriterler ve kırma koşuları (çıkarım). Kesinti: uzun suite'ler baştan arka planda, tek seferde okunsun.
3. business-analyst, opus, warned: 3,31M (cache_read 2,91M, 95 çağrı, çıktı 60k). Muhtemelen spec yazımı (çıkarım). Kesinti: düzeltme turlarında taze ajan ve alıntı.

Birden fazla kez tam okunan dosyalar: ölçülemez; raporda dosya verisi yok.

Kaçınılabilir maliyet:

- İlk iç denetim INCOMPLETE: 1,40M'lik koşu (çıkarım: durdurulan satır) ve ardından tekrar. Neden: `guard.sh` 3 dakikadan uzun sürüyor ve 50 çağrılık bütçe beklerken bitti (`0051-audit.md`).
- İmza öncesi tur 3: tur 2'deki CRITICAL (N-1), tur 1 düzeltmesinin mevcut PB-1 testiyle çakışmasından geldi (`0051-gates-r1.md`, Round 2).
- business-analyst'te 1 koşu bütçede durdu (opus, 1,05M). Kaybın ne kadarı tekrarlandı: ölçülmedi.

## Language

Tam tarama yapılmadı; `file:line` ihlalleri: ölçülmedi.

## Ertelenen işler

| Madde | Seviye | Nereye |
|---|---|---|
| S51-4: README cümlesi `signed-deploy` satırını belirtmiyor | LOW | spec 0055 (taslak, imzasız); düşerse başka spec |
| S51-1: yarıda kesilen `signed-deploy` kullanılmış görünebilir | LOW | kabul edilen kalıntı risk |
| S51-3: benzer harfler | INFO | kabul edilen kalıntı risk |

## Öneriler

1. Gate ve engineer brief'leri uzun suite'leri (`guard.sh`) baştan arka planda, scratchpad log'una yönlendirerek başlatsın; bütçe buna göre verilsin. Kanıt: iç denetim 51/50'de durdu. Beklenen etki: tekrar koşusu olmaz.
2. business-analyst, mevcut koda satır ekleyen veya çıkaran bir düzeltme yazmadan önce o satırları sabitleyen testleri arasın. Kanıt: N-1 (CRITICAL, PB-1). Beklenen etki: bir imza öncesi tur daha az.
3. Her business-analyst çağrısında `model`, `routing.md` Lane 3 satırına göre verilsin; küçük fold işleri için daha küçük model isteniyorsa kural bunu söylesin. Kanıt: 8 koşunun 4'ü opus altında (0045 closing'de 11 koşunun 5'i). Beklenen etki: koşular kuralla uyumlu olur.
