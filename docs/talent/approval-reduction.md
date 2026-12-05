Kapasite raporu: CEO onay noktaları azaltma | Tarih: 2026-12-04 | Veri: 1 vaka (spec 0019), kural metinleri; scorecard yok

> Yalnız öneri. Hiçbir kural, ajan, playbook ya da harness dosyası değiştirilmedi. Karar CEO'nundur.
> Eğilim iddiası yok: tek vaka (n=1). Lane başına sayılar 0019 ve kural metninden türetilmiş tahmindir; ölçüm için "insufficient data (n=1)".
> Hiçbir öneri bir ajana spec imzası ya da `approvals/` yazma yetkisi vermez.

## 0. Vaka: spec 0019'da CEO'nun eline düşen işler

| # | CEO işi | Kaynak | Adet |
|---|---|---|---|
| V-1 | İlk imza | `docs/kanit/0019-plan.md:3` | 1 |
| V-2 | Bölme sorusu (6 paket / 4 dalga) | `docs/kanit/0019-plan.md:6`, `:63` | 1 |
| V-3 | Delta 1 yeniden imza (4 madde; biri `Unlocks:` ekliyor) | `docs/kanit/0019-delta-1.md:4`, `:71`, `:86` | 1 |
| V-4 | Delta 1b (yalnız sıkılaştırma, `Unlocks:` değişmiyor) | `docs/kanit/0019-delta-1b.md:5`, `:7` | 1 (CEO beyanı; dosyada açık "re-sign" satırı yok) |
| V-5 | Delta 2 yeniden imza (1 MEDIUM, 3 LOW, 5 not/info; `Unlocks:` değişmiyor) | `docs/kanit/0019-delta-2.md:3`, `:10-18`, `:22` | 1 |
| V-6 | Boyut istisnası (25 KB üstü) | `docs/kanit/0019-delta-1b.md:7`, `docs/kanit/0019-delta-2.md:5` | 1 |
| V-7 | `.claude/settings.json` deny girdilerini CEO terminalinde betikle uygulama | `harness/README.md:325`, `docs/kanit/0019-qa.md:10`, `docs/kanit/0019-delta-2.md:79` | 2 |
| V-8 | PB-1 kanıtı: CEO terminalinde sha256 | `docs/kanit/0019-audit.md:8`, `docs/kanit/0019-pb1.md` | 1 |
| V-9 | `main` birleştirme onayı (`dev`/`test` origin'de yok; `harness/test` değişimi) | `docs/kanit/0019-plan.md:51`, `docs/kanit/0019-audit.md:16` | 1 (bekliyor) |
| | **Toplam CEO dokunuşu (pipeline)** | | **10** |

Kapı turları (CEO dokunuşu değil, süreyi uzatan): imza öncesi 1 tur x 3 kapı (`docs/kanit/0019-gates.md:5`), delta 1 appsec yeniden denetim (`0019-delta-1.md:83`), delta 1b appsec katlama (`0019-delta-1b.md:1`), teslim sonrası qa+appsec @1235e69 (`0019-delta-2.md:1`), qa+appsec @f8174c8 (commit f14a292), audit tur 1 + PB-1 yeniden denetim (`0019-audit.md:1`, `:22`). appsec en az 4 kez, audit 2 kez; `quality-office` daha koşmadı.

Kök nedenler (0019):
1. Probe'lar imzadan sonra koştu (W-1); gerçek sistemle çelişen metin delta 1'i doğurdu (`0019-delta-1.md:9-13`).
2. LOW/INFO bulgular imzalı spec metnine katlandı; SHA'ya bağlı imza her katlamada düştü (`CLAUDE.md:6`, `0019-delta-2.md:11-18`).
3. Ajan kendi izin dosyasına yazamıyor (`harness/README.md:325`); deny girdileri ayrı CEO adımı oldu.
4. Kabul kriteri (PB-1) ajanın kendi eklediği deny kurallarıyla okuyamadığı dosyaya bağlandı (`harness/README.md:320`, `0019-audit.md:8`).
5. `dev`/`test` origin'de yok; istisna 1 hiç uygulanamıyor (`0019-plan.md:51`).

## 1-2. Envanter ve karar

Ölçüt: KEEP = prod deploy, `main` birleştirme/sürüm, mağaza, dış mesaj, para, kalıcı silme, HIGH+ güvenlik / secret / veri kaybı, anayasa değişikliği. Diğerleri REMOVE/AUTOMATE.

| # | CEO dokunuşu | Kaynak | Karar | Yerine |
|---|---|---|---|---|
| A-1 | Lane 1 quick spec imzası (her iş) | `.claude/rules/routing.md:29`, `CLAUDE.md:6` | AUTOMATE (kısmi) | Toplu imza: birden çok lane 1 işi tek "batch" quick spec'te (en çok 5 iş, her biri kendi `Unlocks:` satırı, yalnız ürün kodu yolları). Bir imza = bir parti. İmzasız lane 1 önerilmez: hook lane'i ayırt edemez, imzasız kod yolu açmak her lane'i açar (`harness/README.md:90`). |
| A-2 | Lane 2/3 ilk imza | `routing.md:30-31`, `CLAUDE.md:6` | KEEP | Kapsam ve güven sınırı kararı. |
| A-3 | Delta yeniden imza (her spec değişiminde) | `CLAUDE.md:6`, `CLAUDE.md:24`, `CLAUDE.md:27` | REMOVE (koşullu) | Yeniden imza yalnız: `Unlocks:` büyürse, lane değişirse, bir AC kaldırılır/gevşetilirse, HIGH+ bulgu kapsamı değiştirirse. LOW/MEDIUM/INFO katlamaları ve sıkılaştırmalar imzalı spec'e yazılmaz; `docs/kanit/<NNNN>-folds.md` dosyasına "Ruling" olarak gider, QA ve audit onu bağlayıcı okur. 0019'da V-4 ve V-5 düşerdi; V-3 yalnız `site/index.html` yüzünden kalırdı. |
| A-4 | Probe sonrası düzeltme deltası | `0019-delta-1.md:9-13` | AUTOMATE | Lane 3'te dış sistem bilinmeyeni varsa salt-okur probe paketi imzadan ÖNCE koşar (çıktısı yalnız `docs/kanit/`, kod değil; imza gerekmez). |
| A-5 | Boyut istisnası | `routing.md:51`, `0019-delta-1b.md:7` | REMOVE | Normatif olmayan metin otomatik `docs/kanit/<NNNN>-notes.md`'ye taşınır (0019 zaten yaptı, `0019-notes.md:3`); hâlâ büyükse bölme kuralı. CEO'ya sorulmaz. |
| A-6 | Büyük iş bölme sorusu | `routing.md:55`, `0019-plan.md:63` | REMOVE | Varsayılan: `delivery-manager` planı uygulanır, Type 2 Ruling + CEO'ya tek satır bilgi. Soru yalnız tahmini toplam token "tek ajan" tahminini %50'den fazla aşarsa. |
| A-7 | `.claude/settings.json` girdilerini CEO betikle uygular (2 kez) | `harness/README.md:325`, `0019-delta-2.md:79` | AUTOMATE (birleştir) | Ajanın çalıştırdığı, izin dosyasına yazan betik ÖNERİLMEZ: ajan kendi izin yapılandırmasını değiştirmiş olur (güvenlik sınırı). Yerine: spec başına tek, commit edilmiş, appsec'in incelediği `settings.patch` betiği; CEO onu `main` birleştirme onayıyla aynı anda tek komutla çalıştırır. 2 dokunuş -> 0 ek dokunuş (A-10'a biner). |
| A-8 | CEO'nun koşturduğu kanıt (PB-1 hash) | `0019-audit.md:8` | AUTOMATE | Kural: her AC ajanca kanıtlanabilir olmalı; `spec-critic` bunu denetler. 0019 için: salt-okur, yalnız sha256 basan bir alt komut (ör. `detect --hashes`) ajan oturumuna açık. |
| A-9 | Uygulamadan sonra zorlama dosyası farkını CEO'ya gösterme | `harness/README.md:348` | REMOVE | Fark zaten appsec (lane 3) ve `main` birleştirmede CEO önüne gelir; commit öncesi gösterim yürürlükten sonra (G-1) olduğundan koruma eklemiyor. |
| A-10 | `main` birleştirme (harness/korumalı küme değişimi) | `CLAUDE.md:9-12`, `0019-plan.md:51` | KEEP | Kritik. Ek öneri: `origin`'de `dev` ve `test` dallarını bir kez açmak (tek seferlik CEO işi); böylece harness'e dokunmayan lane 1-2 teslimleri istisna 1 ile otomatik birleşir. |
| A-11 | Prod deploy, sürüm | `CLAUDE.md:9`, `routing.md:12` | KEEP | |
| A-12 | Mağaza imza ve gönderimi | `routing.md:19`, `harness/README.md:180` | KEEP | |
| A-13 | Dış mesaj, para, kalıcı silme | `CLAUDE.md:9` | KEEP | |
| A-14 | İmza/anahtar/kurulum komutları CEO terminalinde | `harness/README.md:90`, `:109`, `:180` | KEEP | Ajan imzalamaz, `approvals/` yazmaz. |
| A-15 | Güvenlik bulgusunda dur ve raporla | `CLAUDE.md:30`, `CLAUDE.md:15` | KEEP (daralt) | Yalnız HIGH+ / secret / veri kaybı CEO'ya durur. LOW/MEDIUM: katla (A-3), en çok 2 tur; kalan LOW "kabul edilen artık risk" olarak `folds.md` ve README boşluk listesine. |
| A-16 | Teslim sonrası kapı turları (sınırsız) | `routing.md:34`, `routing.md:58` | AUTOMATE (sınır) | Kapı başına en çok 2 tur. 3. tur yalnız HIGH+ için. Tur 2 sonrası LOW/INFO tekrar tur açmaz. |
| A-17 | Re-sign öncesi CEO'nun adım listesini başlıkla karşılaştırması | `harness/README.md:350` | REMOVE (kendiliğinden) | A-3 ile yeniden imza seyrekleşir; kalan durumda `approve.sh --preview` zaten `Unlocks:` ve lint gösterir (`harness/README.md:130`). |
| A-18 | Type 1 kararlar | `CLAUDE.md:24` | KEEP (değişiklik yok) | Zaten soru değil, tek satır bilgi. |
| A-19 | Ürün çalışma anı: Penpot konteyner onayı `/dev/tty`, token girişi | `0019-notes.md:9-10`, `harness/README.md:319` | KEEP | Host'ta konteyner başlatma ve kimlik bilgisi; pipeline onayı değil. |
| A-20 | Lane 0 kod düzenlemesi hook'ta imzasız reddedilir | `routing.md:28` | KEEP + A-1 | Lane 0 kod işi fiilen lane 1 partisine biner; doküman/ayar dışı kod için ayrı imza açılmaz. |

## 3. Önerilen metin değişiklikleri (diff biçimi)

Eksi satırlar alıntı değil, `dosya:satır` referansıdır (girdi metni alıntılanmaz). Artı satırlar önerilen yeni metindir; modelin okuduğu dosyalar İngilizce kalır.

### 3.1 `CLAUDE.md` (KORUMALI / zorlama: `harness/README.md:248-249`, `CLAUDE.md` row 2)
```diff
@@ CLAUDE.md:6 (rule 1, last sentence about a changed signed spec)
- [CLAUDE.md:6 sentence beginning "If a signed spec changes"]
+ If a signed spec must change in scope (its `Unlocks:` grows, its lane changes, an acceptance criterion is removed or weakened, or a HIGH+ finding changes scope), the signature drops: stop, write a delta plan, get it re-signed. Tightening a criterion, adding a test case or folding a LOW/MEDIUM/INFO finding never edits the signed file: it goes to `docs/kanit/<NNNN>-folds.md` as a Ruling that QA and audit read as binding.
@@ CLAUDE.md:24 (Type 1, "Never for ... a change to a signed spec")
- [CLAUDE.md:24 clause "a change to a signed spec (that is a delta plan and a re-sign)"]
+ a scope change to a signed spec (rule 1: delta plan and re-sign)
@@ CLAUDE.md:30 (Stop and report)
- [CLAUDE.md:30 item "security finding"]
+ security finding of severity HIGH or above, a secret leak or a data-loss risk
```

### 3.2 `.claude/rules/routing.md` (`.claude/` altında; gate korumalı yol: `harness/README.md:8`)
```diff
@@ routing.md:29 (lane 1)
- [routing.md:29 phrase "quick spec → CEO signs in chat"]
+ quick spec (several lane-1 jobs may share one batch quick spec, at most 5, each with its own Unlocks line, product code paths only) → CEO signs once per batch
@@ routing.md:31 (lane 3), append
+ If the spec depends on facts of an external system, a read-only probe packet (output under `docs/kanit/` only) runs before signature.
@@ routing.md:34 (Fix rounds), append
+ Each gate runs at most 2 rounds after signature; a third round only for a HIGH+ finding. After round 2, open LOW/INFO findings are recorded as accepted residual risk in `docs/kanit/<NNNN>-folds.md`, no further round.
@@ routing.md:51 (size cap)
- [routing.md:51 clause "or the CEO names a `Size exception:` in the header"]
+ (no size exception; move non-normative text to `docs/kanit/<NNNN>-notes.md`, then split)
@@ routing.md:55 (Dispatch, "Before splitting a large job the main session asks the CEO")
- [routing.md:55 sentence beginning "Before splitting a large job"]
+ A large job is split per the `delivery-manager` plan as a Type 2 Ruling with one line to the CEO stating packet and wave count and estimated tokens split versus one agent. Ask the CEO only if the split estimate exceeds the one-agent estimate by more than 50%.
@@ new bullet under "Every lane"
+ Every acceptance criterion must be provable by an agent; evidence that only the CEO's terminal can produce is a spec defect (`spec-critic` checks it).
```

### 3.3 `harness/README.md` (harness altı; 0019 bunu `Unlocks:` ile açtı: `0019-delta-2.md:22`)
```diff
@@ harness/README.md:325
- [harness/README.md:325 sentence about CEO applying settings entries]
+ Settings entries are applied by the CEO, never by an agent (an agent never edits its own permission configuration). Each spec ships at most one committed, appsec-reviewed, idempotent patch script; the CEO runs it once, in the same terminal step as the `main` merge approval.
@@ harness/README.md:348
- [harness/README.md:348 bullet "every enforcement-file diff shown to the CEO before commit"]
+ (removed: the diff reaches the CEO through appsec and the `main` merge; showing it after it takes effect adds no guard, G-1)
```

### 3.4 Şablonlar ve birim metinleri (imza gerektirir; aynı spec'e eklenir)
- `templates/spec-hizli.md`: "batch" biçimi (iş başına `Unlocks:` satırı, en çok 5 iş).
- `templates/spec-tam.md`: "Probe before signature" bölümü; "Folds" referansı `docs/kanit/<NNNN>-folds.md`.
- `.claude/agents/spec-critic.md` ve playbook'u: "her AC ajanca kanıtlanabilir mi" denetim maddesi.
- `.claude/agents/appsec.md`, `qa-engineer.md`, `internal-auditor.md`: `folds.md`'yi bağlayıcı okuma; tur sınırı.
- `docs/KARARLAR.md`: 2026-11-22 kaydının (zorlama farkı gösterimi) kaldırılması kayda geçer (insan dokümanı).

### 3.5 Hangi dosya imzalı spec ister
| Dosya | Sınıf | Kaynak |
|---|---|---|
| `CLAUDE.md` | zorlama + istisna 1 korumalı küme | `harness/README.md:248-249`, `CLAUDE.md:10` |
| `.claude/rules/routing.md`, `.claude/agents/*`, `.claude/skills/*` | gate korumalı `.claude/` | `harness/README.md:8` |
| `harness/README.md` | harness altı; `Unlocks:` ile açılır | `0019-delta-2.md:22` |
| `templates/*` | kod/ürün sınıfı (imzalı aktif spec) | `harness/README.md:90` |
| `harness/bin/approve.sh` | DOKUNULMAZ bu öneride | `harness/README.md:249` |

Öneri: hepsi tek bir **Lane 3** spec'te (anayasa değişikliği; istisna 1 korumalı küme için Lane 3 + appsec ister, `CLAUDE.md:10`). Bir imza, bir teslim. `approve.sh`, `policy.js`, `approvals/` değişmez.

## 4. Lane başına CEO dokunuşu: önce / sonra

### Lane 3'te CEO nerede dokunur (sonra)?
```mermaid
flowchart LR
  P[Probe, imza öncesi] --> S{{CEO imza}}
  S --> E[Mühendis + kapılar, en çok 2 tur]
  E --> F[folds.md: LOW/MEDIUM]
  F --> M{{CEO: main birleştirme + ayar yaması}}
  E -. yalnız HIGH+ veya Unlocks büyürse .-> R{{CEO yeniden imza}}
```
Açıklama: sonra lane 3'te CEO iki sabit noktada (çift kenarlı düğümler) ve yalnız kapsam/HIGH+ durumunda (kesikli ok) üçüncü noktada dokunur. Metin karşılığı: probe -> imza (CEO) -> iş ve kapılar -> katlamalar dosyaya -> birleştirme + ayar yaması (CEO); koşullu: yeniden imza (CEO).

| Lane | Önce | Sonra | Dayanak |
|---|---|---|---|
| 0 | 0 (kod düzenlemesi imzasız reddedilir: fiilen 1) | 0 (kod işi lane 1 partisine biner) | `routing.md:28` |
| 1 | 2: imza + `main` birleştirme (`dev`/`test` yok) | ~0,2-1: parti başına 1 imza; `dev`/`test` açılırsa birleştirme istisna 1 ile otomatik | `routing.md:29`, `CLAUDE.md:10`, `0019-plan.md:51` |
| 2 | 3-5: imza + 0-2 yeniden imza + birleştirme + 0-1 soru | 1-2: imza (+ yalnız kapsam değişirse yeniden imza); birleştirme istisna 1 | `routing.md:30`, `CLAUDE.md:6` |
| 3 (0019 ölçülen) | 10 (V-1..V-9) | 2-3: imza, birleştirme+ayar yaması (tek adım), koşullu 1 yeniden imza (0019'da `site/index.html` `Unlocks:` eklemesi; probe imzadan önce koşsaydı 0) | bölüm 0, A-3, A-4, A-7, A-8 |

Lane 1-2 "önce" sayıları kural metninden türetildi; ölçüm verisi yok: insufficient data (n=0 lane 1-2 vaka).

## Öneriler (sıralı, en çok 5)
1. LOW/MEDIUM/INFO katlamalarını imzalı spec'ten `folds.md`'ye taşı; yeniden imzayı kapsam/HIGH+ ile sınırla | kanıt: V-4, V-5 (`0019-delta-2.md:10-22`) | etki: 0019'da 3 yeniden imzadan 2'si düşer.
2. Dış sistem probe'unu imzadan önce koştur | kanıt: `0019-delta-1.md:9-13` | etki: delta 1 türü düzeltmeler imza öncesine kayar.
3. `origin`'de `dev` ve `test`'i bir kez aç | kanıt: `0019-plan.md:51` | etki: harness'e dokunmayan teslimlerde `main` onayı istisna 1 ile otomatik.
4. Ayar yamasını birleştirme onayıyla tek CEO adımında birleştir; ajan izin dosyasına yazmasın | kanıt: V-7 (`harness/README.md:325`) | etki: 2 ayrı dokunuş 0 ek dokunuşa iner, güvenlik sınırı korunur.
5. Boyut istisnası, bölme sorusu ve CEO-kanıtı (PB-1) kalksın; AC ajanca kanıtlanabilir olsun | kanıt: V-2, V-6, V-8 | etki: lane 3'te 3 dokunuş daha düşer.

## Doğrulanmadı / yetersiz veri
- Delta 1b'nin ayrı bir yeniden imza olduğu yalnız CEO beyanına dayanır; dosyada açık satır yok.
- `.claude/settings.json` yazma engelinin kaynağı (uygulamanın kendi koruması mı, policy satırı mı) okunmadı; `harness/README.md:325` yalnız sonucu söyler.
- Süre (1 hafta) ve token maliyeti için ölçüm verisi yok: insufficient data.
- Lane 1-2 vakası yok; trend yok (n=1).
