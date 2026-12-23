# Kapanış denetimi: spec 0037 (okuma maliyeti), Lane 3

Kaynak: `usage-report.js --job 0037` (`<scratchpad>/usage-0037.txt`, 22 satır, 30 atlandı), `docs/kanit/0037-audit.md` Scorecard, `docs/kalite/0037-quality.md`. Yalnız öneri; hiçbir şeyi bloklamaz.

## Staffing
- Eksik birim: yok. Lane 3 zinciri (architecture-board, spec-critic, delivery-manager, engineer, qa, appsec, internal-auditor, quality-office) koştu.
- Fazla: yok. Tek şüphe: business-analyst 5 koşu, 208 çağrı (en kalabalık birim); Part A ve Part B ölçümde FAIL verip kaldırıldı, yani spec işinin büyük kısmı gönderilmeyen parçaya gitti. Bu bir kadro değil süreç bulgusu (aşağıda).

## Performance
| Birim | Koşu | Çağrı | Not |
|---|---|---|---|
| business-analyst | 5 | 208 | 3 koşu opus, 1 haiku, 1 sonnet; spec revizyonu 1 (Delta 1) |
| polyglot-engineer | 5 | 116 | 3 düzeltme commit'i ölçümden önce |
| qa-engineer | 4 | 98 | QA 2 tur |
| appsec | 2 | 47 | 1 tur |
| internal-auditor | 1 | 36 | 1 tur |
| spec-critic, architecture-board, delivery-manager (2), quality-office | 1, 1, 2, 1 | 23, 15, 19, 16 | |
- Fix round kartı: mühendislik 3, QA 2, AppSec 1, audit 1. Bulgu: 0 gerçek, 1 gürültü, 5 ertelenmiş, 1 araştır. Regresyon 0, kaçan hata 0.
- Brake: `warned` 0 satır (22 satırın hepsi `ok`).
- Model tutarsızlığı: architecture-board ve spec-critic bu işte sonnet; 0038'de aynı birimler opus. routing.md Lane 3 listesinde ikisi yok. Karar CEO'nun; gate için daha ucuz model önerilmez, yalnız tutarlılık için tek satır açıklık önerilir.

## Token root cause
Toplam: cache_read 19.8M, cache_creation 2.56M, output 484k.
1. polyglot-engineer (ae7d9a...): cache_read 2.66M, 33 çağrı (~80k/çağrı), output 49k. Neden: bağlam şişmesi, tek koşuda birden çok iş. Kesim: packet başına 15 çağrı sınırı, tek koşu ~20 çağrıyı geçmesin; taze koşu ve excerpt.
2. appsec (a3c83d...): cache_read 1.94M, 33 çağrı, input 64. Neden: tam spec ve tüm diff'i turda okur. Kesim: brief'e dosya listesi ve AC kimlikleri; ikinci turda yalnız fold tablosu ve diff.
3. qa-engineer (a8b139...): cache_creation 342k (işin en yüksek ilk yüklemesi), cache_read 1.58M, 28 çağrı. Neden: ilk adımda geniş okuma. Kesim: brief'te dosya listesi; log ve testler `--fast` çıktısı olarak.
- Tam okunan dosyalar: not measurable (kullanım dosyasında dosya düzeyi veri yok).
- Süreç kökü: Part A ve B kaldırıldığı için business-analyst ve engineer çalışmasının bir kısmı atıldı (3 ölçüm turu). Kesim: büyük paketten önce küçük bir ölçüm (probe) spec'e kapı olsun; FAIL ise paket spec'e hiç girmesin.

## Language
- `docs/kanit/0037-closing.md` dışındaki dosyalarda derin tarama yapılmadı: not measured.
- Kalite kaydı `docs/kalite/0037-quality.md` Türkçe, 84 satır; ihlal bulunmadı (örnek okuma: satır 1-84).
- Süreç notu (0043 ile aynı): 0037 kanıtı çok dosyaya yayılmış (`-measure`, `-baseline`, `-superseded-0027`, `-notes`, `-folds`, ayrı qa/appsec/audit = 9 dosya). Rule 4 tek rapor okur; gate başına tek dosya, turlar eklenerek.
