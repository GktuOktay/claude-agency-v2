# Spec 0035 teslim kaydı: desk yazmaları TabTab'a ulaşıyor

Durum: teslim edildi, 2026-12-20. Spec 0035, Lane 1. Mühendis paketi (`devops-sre`). Birleştirme CEO'nun (`harness/` ve `harness/test/**` korumalı küme).

## Commit'ler
- `2c0a8b3` test(0035): sıkı sahte sunucu (`strict`), şema fixture'ı, kırmızı vakalar.
- `807dc75` fix(0035): altı op için anahtar izin listesi, yerel retler, 409 kararı, digest ve kod satırı.
- `7b7b269` test(0035): AC-16 gate kimliği kontrolleri elle yapılmış kuyruk girdisiyle, `tt-read.test.js` iki kontrol.
- Bu dosya ve `.claude/rules/desk.md` (CB-10): `docs(0035)` commit'i.

## Rulings (Type 2)
- R-1: `rejected_codes` satırındaki `,+<k>`: k, gösterilmeyen **farklı kod adı** sayısıdır (kayıt sayısı değil). Spec bunu belirtmiyor.
- R-2: Kapalı ad olmayan (`[a-z_]{1,40}` dışı) veya okunamayan kayıt kodu `unreadable` sayılır; metin hiç basılmaz. Kuyruk girdisi geçersizse `queue_invalid` sayılır (digest'in `rejected` sayısıyla tutarlı).
- R-3: Yerel ret sırası: bağlama kontrolü (`requireBinding`), sonra `not_supported` veya `usage`, sonra token. Böylece reddedilen satır token okumadan, istek atmadan ve kuyruğa girmeden biter. `create_issue` sırası aynen kalır (PB-1).
- R-4: Tam sayı alanları (`probability`, `impact`) yalnızca `^[0-9]{1,3}$` biçimini kabul eder, sonra 1 ile 5 aralığına bakılır (`2.5`, ` 3`, `+3` ret).
- R-5: Cevapta `key` yoksa basılan anahtar `keyLabel(ilk kelime)` olur: başlık gibi serbest metin `?` basılır, ham metin basılmaz.
- R-6: 409 (A-6): `ERR version_conflict <keyLabel>`, yeniden okuma ve yeniden deneme yok. `REREAD` tablosu kaldırıldı.
- R-7: Adaptör sınırları `tabtab.js` içinde `MAPPED` olarak durur (dışa aktarılır) ve testte fixture ile alan alan karşılaştırılır; adaptör test klasörünü okumaz.

## Assumptions
- A-2 geçerli: fixture canlı sunucudan değil, tanı belgesi bölüm 4.1'den yazıldı; sunucu cevabının biçimi (JSON-RPC `error`, `isError`, HTTP 400/422) görülmedi, adaptör üçünü de ret sayar.
- A-3 geçerli: ret anında birim bir şey görmez; ana oturum sayıyı ve kodları `tt digest` ile görür.
- Type 3: sahte sunucu `strict` iken `get_project` ve `create_*` cevaplarına `structuredContent` ekler (gerçek sunucu cevabı varsayımı, `create_issue` eşlemesiyle aynı biçim).

## Mevcut test satırlarında değişen veya taşınan (silinen kontrol yok; tek kapsam kaybı AC-16 maddesinde)
Dosyalar: `harness/test/fixtures/desk/tabtab.test.js`, `harness/test/fixtures/desk/tt-read.test.js`.
- AC-7, 409 vakası (2 kontrol): `update_issue` yerine `comment` ve `save_work_summary`; beklenti A-6'ya göre "tek istek, yeniden okuma yok, yeniden deneme yok, `ERR version_conflict DEM-7`".
- AC-17 (4 kontrol): `request_approval` ve `request_git_action` artık `ERR not_supported <op>` ve istek yok (CB-6). Zemin davranışı (`requires_ceo`, `auto`) önceden sunucuya giden istekte okunuyordu; şimdi `envelopeFloor` doğrudan çağrılıp aynı alanlar kontrol ediliyor. Böylece kapsam aynı, ölçülen yer farklı.
- AC-16 (delta `docs/kanit/0035-delta.md` ve A-6 alt maddesiyle kapandı): `record_gate_result` ve `close_finding` artık `not_supported`; `chooseIdentity` kontrolleri duruyor, hook'tan gelen iki gate op'u için "reddedildi, kuyrukta yok, istek yok" kontrolleri eklendi. Geri gelen eski kontroller, desteklenen `comment` op'u ve elle yapılmış kuyruk girdisiyle (`role: hook:qa-engineer`, `tokenRole: agency-gate`; girdi, test sürecinin HOME'unu paylaşan bir alt süreçte `COMMON.queueAdd` ile yazılır, aynı kuyruk anahtarı ve önbellek): (1) girdi tt'nin okuduğu önbelleğe girer, (2) gate tokenı yok: `flush` girdiyi tutar (`sent=0 kept=1`), istek yok, (3) token geri gelir: `flush` gönderir ve sahte sunucu rolü `agency-gate` kaydeder, kuyruk boş. Eski altı kontrolden üçü (hook'tan gate op'unun gate kimliğiyle gönderilmesi, `close_finding`, hook'un gate tokenı yokken kuyruğa alması) geri gelmedi; bunlar tek kapsam kaybıdır: bir hook çalışmasının gate op'u üzerinden gate tokenına uçtan uca ulaşması artık sınanmıyor, çünkü iki gate op'u token bakılmadan reddediliyor (CB-6, A-6). Parçalar ayrı kapsanıyor: hook reddi, `chooseIdentity`, kuyruktan gate kimliğiyle gönderim.
- `tt-read.test.js` (A-6 alt maddesi, yalnız iki kontrol): S-07 kontrolü genel read şekline (`get_context --upTo 5`, `{upTo, project, limit}`, `get_project` yok) çevrildi; S-02 kontrolü `update_issue`, `move_issue`, `ack_answers` için `ERR not_supported`, istek yok, `get_project` yok oldu.

## Önceki açık sorun: kapandı (delta, yeniden imza sha12 3c8071d6e343)
`tt-read.test.js` iki kontrolü CB-6 ile çelişiyordu ve dosya `Unlocks:` içinde değildi. `docs/kanit/0035-delta.md` dosyayı `Unlocks:` listesine ekledi, PB-3'ü "iki kontrolle (A-6), başka düzenleme yok" yaptı ve AC-16 gate kimliği kontrollerini A-6'ya bağladı. Spec yeniden imzalandı; iki kontrol yukarıdaki gibi düzeltildi, başka satıra dokunulmadı.

## Kanıt
Kırmızı (commit 1, eski adaptörle): `tabtab.test.js` 133 geçti, 71 FAIL. CB-9(a) altı vaka (`ask_question`, `create_delivery`, `create_report`, `create_risk`, `comment`, `save_work_summary` tt üzerinden, sıkı sahte sunucuda): her biri `ERR validation_failed -` ile kırmızı.
Yeşil (commit 2): `tabtab.test.js` 204 geçti, 0 FAIL. Delta sonrası (`7b7b269`): 207 geçti, 0 FAIL (üç gate kimliği kontrolü eklendi).

`harness/test/desk.sh`, taban çizgisi (değişiklikten önce): core 93/0, tabtab 117/0, parity 16/0, hook 51/0, detector 43/0, settings 24 geçti 3 FAIL, round2 9/0, paths 83/0, retention 60/0, rollout 72/0, tt-read 68/0. Taban FAIL'leri: `settings.test.js` AC-31 üç kontrol (commit edilmemiş `.claude/settings.json`, başkasının işi).
`desk.sh`, son (temiz ayrık worktree, kod head'i `7b7b269`; sonraki commit yalnız docs): core 93/0, tabtab 207/0, parity 16/0, hook 51/0, detector 43/0, settings 27/0, round2 9/0, paths 83/0, retention 60/0, rollout 72/0, tt-read 68/0. Taban çizgisindeki settings FAIL'leri temiz worktree'de yok (commit edilmemiş ayar dosyası orada bulunmuyor).

QA raporu: `docs/kanit/0035-qa.md`, 14 kriterin hepsi geçti.
`harness/bin/check --fast`, `7b7b269` üzerinde temiz worktree'de: CHECK GREEN (fast), 0 FAIL; bu, QA bulgusu L-1'i kapatır.

Kontrolün başarısız olabildiği: atılabilir worktree'de `connection()` içinde `req.tokenRole || defaultRole()` yerine `defaultRole()` konunca tabtab 205 geçti, 2 FAIL ("gate token missing: flush keeps the entry and sends nothing", "gate token back: flush sends the entry as the gate identity"). Main checkout'a dokunulmadı, worktree silindi.

## Teslim yolu
- PR #92 -> `dev`, head `a36b019`, CI yeşil (8 dk 14 sn), birleştirme `ab5c180`.
- PR #93 `dev` -> `test`, head `ab5c180`, CI yeşil, birleştirme `2be97c7`.
- PR #94 `test` -> `main`, head `2be97c7`, CI yeşil; CEO imzanın geçerli olduğunu bildirdi ve birleştirmeyi sohbette onayladı, ana oturum birleştirdi: `f5845e7`.

## Sonradan kontrol (birleştirmeden sonra, 2026-12-20)
`ops-steward` raporundaki tek `ask_question` satırı TabTab'a ulaştı: AGNCY-S10, 13:35:36 (İstanbul), durum açık, başlık, öneri ve kaynak kendi alanlarında, tek kopya. `tt digest` önce ve sonra aynı: `queue 0 · rejected 2`, `rejected_codes validation_failed=2`; yeni ret yok. İki eski ret, 19 Aralık'ta kaybolan iki satırla sayı ve kod olarak uyuşuyor; kayıtların kendisi okunmadı. `create_delivery` ile gerçek deneme sonraki teslimde yapılacak.
