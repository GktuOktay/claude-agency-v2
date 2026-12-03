# Kalite ofisi: spec 0016 (desk bridge), PR #46, head e85efeb

> Bu belge `docs/kanit/0016-quality.md` (head 182af64, denetimden once yazildi) belgesinin yerini alir. Duzeltme F1: AC-40 zamanlama MET.
> Ek kaynaklar: `docs/kanit/0016-appsec.md`, `docs/kanit/0016-audit.md` (round 2 CLEAN @e85efeb), `docs/kanit/0016-teslim.md` (rulings, saklama maddesi 0017'ye).

Tarih: 2026-12-03. Yazan: quality-office. Kod ve test dosyalarina dokunulmadi.
Kaynaklar: `specs/active/0016-desk-bridge.md` (§3, §5, §11), `docs/kanit/0016-ekler.md` (E-6, E-7), `docs/kanit/0016-qa.md` (QA, son re-check 205a9ec), AppSec final PASS (S-03 LOW: bilinen bosluk, CEO karari).
Bu belge QA tablosunu kopyalamaz; QA'nin kriter-kanit tablosuna (`0016-qa.md`, "Criterion to evidence") atif yapar ve REQ -> AC zincirini ekler.

Sonuc: **OPEN ITEMS (3)**. Teslimi durdurmaz; CEO'ya bildirilir. Hukuki gorus verilmez.

## 1. Izlenebilirlik: REQ -> AC -> test / kanit

Eslestirme notu: spec REQ -> AC eslemesini acikca vermiyor; asagidaki esleme REQ ve AC metinlerinden benim cikarimimdir. Kanit sutunu QA tablosuna atiftir; "PILOT" = Phase 2'ye ertelenmis, calistirilmadi.

| REQ | AC | Test / kanit (QA tablosu) | Durum |
|---|---|---|---|
| 1 port | AC-1 | core.test.js AC-1 | MET (QA PASSED) |
| 2 op listesi | AC-1, AC-3 | core.test.js; parity | MET |
| 3 yazma tek satir | AC-2 | core.test.js AC-2 | MET |
| 4 okuma kesme/untrusted | AC-2 | core.test.js AC-2 | MET |
| 5 hata tek satir | AC-3 | core.test.js AC-3 | MET |
| 6 idempotency | AC-4 | core.test.js; tabtab tarafi P-7'ye bagli | MET local; tabtab PILOT (P-7) |
| 7 secret reddi | AC-5 | core.test.js (16 desen, S-1 kapandi) | MET |
| 8 kuyruk | AC-6 | core.test.js, tabtab.test.js | MET (fake TabTab) |
| 9 spec okuma git'ten | AC-8 | core.test.js | MET |
| 10 envelope floor | AC-17 | tabtab.test.js | MET (fake) |
| 11 floor enforcement dosyasinda | AC-19, AC-22, AC-26, AC-28 | core.test.js, policy.sh; S-2 kapandi | MET |
| 12 local event store | AC-9 | core.test.js | MET |
| 13 yabanci dal reddi | AC-9 | core.test.js nonce | MET |
| 14 CEO imza | AC-11 | core.test.js 17 vaka; S-3 (AGENCY_TEST_TTY seam) appsec'e gitti | MET (S-3 not below) |
| 15 view/bildirim | AC-12 | core.test.js | MET |
| 16 es zamanli yazma | AC-10 | core.test.js (8 paralel) | MET |
| 17 TabTab adaptor | AC-14 | tabtab.test.js | MET (fake) |
| 18 proje baglama | AC-15 | tabtab.test.js | MET (fake) |
| 19 gate kimligi | AC-16 | tabtab.test.js, 205a9ec ile hook claim | MET (fake) |
| 20 rate/conflict | AC-7 | tabtab.test.js | MET (fake) |
| 21 parity | AC-18 | parity.test.js, `parity ok 68 rows` | MET; canli kisim PILOT (T-9) |
| 22 hook uygular | AC-20 | hook.test.js | MET |
| 23 CEO/port-only asla | AC-20, AC-22 | hook.test.js | MET |
| 24 verdict esleme | AC-21 | hook.test.js | MET |
| 25 config yoksa uygulama yok | AC-23 | hook.test.js | MET |
| 26 yalniz DESK/ops-steward yazar | AC-30, AC-24 | guard.sh `dk` matrisi | MET |
| 27 ops-steward birimi | AC-33 | okuma ile (tekrarlanabilir test yok) | MET by inspection |
| 28 ops-steward yasaklari | AC-33, AC-30, AC-16 | guard.sh, 205a9ec testleri | MET |
| 29 config katmanlari | AC-25, AC-35 | agency.sh, helper.js | MET |
| 30 config reddi | AC-25, AC-26 | agency.sh; S-2 kapandi | MET |
| 31 gate kapaliysa imza blok | AC-27 | detector.test.js, lint-rules.sh | MET |
| 32 project.yml yalniz imzali yol | AC-28, AC-29, AC-30 | policy.sh, host-gate.sh, guard.sh | MET |
| 33 session-start <= 6 satir | AC-39, AC-40 | detector.test.js (AC-40 warm/cold yerel, goreli kanit) | MET (CI, AC-40) |
| 34 config yoksa tek satir | AC-39 | detector.test.js | MET |
| 35 opt-out | AC-39 | detector.test.js | MET |
| 36 en cok 9 soru | AC-38 | agency.sh | MET |
| 37 ilk olusturma imzasiz | AC-29 | host-gate.sh | MET |
| 38 local/tabtab hazir | AC-42, AC-43 | calistirilmadi | PILOT |
| 39 yeniden yapilandirma | AC-41 | agency.sh | MET |
| 40 tabtab karar okuma | AC-14 (genel) | ozel AC yok; D-5 TabTab'a bagli | UNPROVEN (AC-43 PILOT) |
| 41 local KARARLAR.md | AC-13 | core.test.js | MET |
| 42 md dondurma yok | PB-3, AC-34 | `git diff --stat` + okuma | MET by inspection |
| PB-1 | PB-1 | core.test.js PB-1 (base 05c5520 sonrasi sertlestirildi) | MET |
| PB-2 | PB-2 | numstat harness/test: 0 silme | MET |
| PB-3 | PB-3 | git diff --stat | MET |
| PB-4 | PB-4 | yalniz okuma, test yok | UNPROVEN (okumayla) |
| AC-40 olcum | AC-40 | detector.test.js:173-195; CI run 47058769495 @205a9ec, adim "desk timing (AC-40, serial, last)" gecti: warm p95 62-66 ms (<=150), cold 107-112 ms (<=300). Kod 0cb5a89'dan beri degismedi; 205a9ec..e85efeb farki yalniz dokuman (audit round 2) | MET (CI kaniti) |
| AC-42/43/44/45, P-2/P-4/P-7, T-9 | AC-42..45 | calistirilmadi | PILOT |

### Kirik kontrolleri
- Requirement ama test yok: REQ-40 (ozel AC yok), PB-4 (test yok), REQ-27 ve AC-33/34/36 (tekrarlanabilir test yok, QA okudu).
- REQ'siz kriterler (yapi/altyapi): AC-31, AC-32, AC-36, AC-37; REQ'e bagli olmayan ama gecerli kapsama. Not, dusuk risk.
- Yetim test: tespit edilmedi (QA'da yetim test bildirimi yok; kaynak tabloyla karsilastirmadim, tum test dosyalari bir AC'ye bagli).
- Eski commit kaniti: QA ana tablosu head 05c5520, re-check'ler 03d46df ve 205a9ec. QA kaniti 205a9ec'te kosuldu; 205a9ec..e85efeb farki yalniz dokuman (audit round 2 bunu dogruladi), kanit gecerli.
- Kirik 3 (KAPANDI, F1): AC-40 zamanlama CI run 47058769495 @205a9ec'te kosuldu ve gecti (degerler yukarida). 0cb5a89'dan beri kod degismedi; 0cb5a89..e85efeb farki yalniz dokuman (audit round 2: 7 dosya). Kanit gecerli.
- Tum QA ve AppSec raporlarinin ayni head'i (182af64 veya docs-only farki) kapsadigi, CLAUDE.md kural 4 geregi, delivery oncesi dogrulanmali.

## 2. Uyum kontrol listesi

Hukuki gorus yoktur. "Kisisel veri" ifadeleri siniflandirmadir; hukuki degerlendirme avukata aittir.

### 2.1 Kisisel veri
Spec §11 ve E-7: "none new; CEO'nun e-postasi TabTab'da kalir". Kod okumasi bunu bir noktada daraltir:

| Yer | Icerik | Kisisel veri olabilir mi | Retention / silme | Durum |
|---|---|---|---|---|
| Desk event (`events/<ULID>.json`, `agency/desk` dali) | op, args (serbest metin: soru, cevap, gorev basligi), actor, agent_type, session id, zaman, CEO imzasi | Serbest metin repo yolu, kullanici adi, isim icerebilir; CEO imzasi bir kimlik baglar. Git commit kimligi sabit `agency-desk <desk@agency.invalid>` (kisisel e-posta yok, local.js:14) | Git dali, silme yolu yok (olaylar degismez, "no deletion" tasarim). Dal push'u envelope (CEO onayi) | MET (identity); serbest metin icin LAWYER REQUIRED degil, CEO karari: metne yol/kullanici adi yazilmasini kural yap |
| `hook.log` (`~/.cache/agency/<repo-id>/`) | Yalniz `op key status` (desk-hook.js:126; "payload never logged"), 600/700 | Hayir (anahtar ve durum kodu). Dizin adi `repo-id` = calisma agaci yolunun sha12'si (tek yonlu ozet) | Pruning kodu bulunmadi, sinirsiz buyur | OPEN (bkz. 2.5) |
| `rejected/<ULID>.json` | Reddedilen DESK satiri, secret taramasindan sonra, payload dahil (tarama basarisizsa yalniz `{op,key,code}`) | Evet olabilir: payload serbest metin (yol, kullanici adi). 700/600, kullanici disi okuma yok | Pruning kodu bulunmadi; yalniz ops-steward uzlastirir | OPEN (bkz. 2.5) |
| Kuyruk (`queue/`) | Ertelenmis yazma, rol etiketi, HMAC; payload | Ayni: serbest metin olabilir | Basarili flush sonrasi silme davranisi bu kosuda dogrulanmadi (guard bazi dosya adlarini okumaya kapatti); tasarim "tam bir kez gonder" diyor | NOT VERIFIED |
| TabTab senkronu | Her op TabTab'a JSON-RPC ile gider, serbest metin dahil; TabTab CEO'nun kendi urunu, yerel Docker `localhost:7300`, adres yalniz loopback veya `*.home.arpa` | Serbest metin yol/kullanici adi tasiyabilir; ucuncu tarafa aktarim yok (loopback) | TabTab'in gunluk yedegi (spec §10) | MET (loopback sinirli); uzak TabTab kullanilirsa LAWYER REQUIRED |
| `projects.json`, `counts.json`, `optout/` | proje kodu, repo-id, nonce, sayac; opt-out isaretcisi `sha12(yol)` | Dolayli (yol ozeti), dusuk | Kullanici tarafi, 600 | MET |
| `view/DESK.md` | Acik soru/onay ozeti, dalda | Serbest metin | Event ile ayni | bkz. event |

Ozel alanlar (kimlik, saglik, odeme, konum, cocuk): spec'te veri tablosu yok, E-7 "none new" diyor. Yetkili (CEO) imza anahtari ed25519 gizli anahtardir, kisisel veri degil kimlik bilgisidir (2.2). Ozel alan bulunmadi.
Gizlilik bildirimi gerekli mi: bu is kisi-ici (CEO kendi makinesi), son kullaniciya veri toplamiyor. Bildirim kararinin hukuki degerlendirmesi avukata aittir; sonuc: NOT APPLICABLE (kendi makinesinde kendi verisi, ucuncu kisi verisi toplanmiyor), serbest metin kuralina CEO kararı gerekir.

### 2.2 Gizli bilgi (secrets)
| Madde | Kanit | Durum |
|---|---|---|
| Token yalniz `~/.config/tabtab/<role>.token`, mod 600; baska mod `config_invalid token-mode` ile reddedilir | tabtab.js:61 `(st.mode & 0o777) !== 0o600`; tabtab.test.js:156-159 (644 reddi) | MET |
| Token argv/env'de degil, yardimci surece **stdin** ile gider | tabtab.js:6 ve :94 (`input: JSON.stringify({url,token,body})`); tabtab.test.js:58 spy argv+env kaydeder, :347 token degeri HOME altinda arama (queue, cache, hook.log yok) | MET |
| Token ne repoda, ne sohbette, ne logda | AC-14 testi + no-secrets taramasi (check) | MET |
| Token yasi uyarisi | tabtab.js:225-229 `warn: token_age` (> 90 gun), TTL <= 90 gun D-5 | MET (uyari); TTL = D-5 acik |
| Queue anahtari 32 bayt, 600 | AC-6, common.js queueKey | MET |
| CEO ed25519 anahtari 600 | approval.js:62 | MET (mevcut davranis, PB-1) |
| Secret taramasi yazmadan once (iki backend) | AC-5, 16 desen, S-1 kapandi | MET |
| Token dosyasi okuma kapali (Read/Grep/Glob/Edit/Write deny + guard) | AC-31 settings.test.js, AC-30 guard.sh | MET (bilinen bosluk: ayni OS kullanicisi `node -e` ile okuyabilir, §8 ve README'de belgeli) |
| AppSec S-03 (LOW, guard metin atlatma) | CEO karariyla bilinen bosluk | MET as documented gap |

### 2.3 Lisanslar
| Madde | Kanit | Durum |
|---|---|---|
| Yeni ucuncu taraf bagimlilik yok | `git diff main...HEAD --name-only` (72 dosya): paket manifest, lock, csproj, requirements, go.mod degisikligi yok; spec §11 "Node built-ins, git"; repoda `package.json` yok | MET |
| Lisans turu cikarimi (npm/dotnet) | yeni paket olmadigi icin cikarilacak liste yok | NOT APPLICABLE |
| TabTab agent kit metni kopyalanmadi | spec §11 beyani; ben metin karsilastirmasi yapmadim | MET (beyan), dogrulanmadi |

### 2.4 Loglama
| Madde | Kanit | Durum |
|---|---|---|
| hook.log yalniz `op key status`; payload loglanmaz | desk-hook.js:4, :126; tabtab.test.js:288 | MET |
| Token/secret log'ta yok | AC-14 HOME-grep testi | MET |
| Log dosyasi 600, dizin 700 | desk-hook.js:110, :126 | MET |
| Log dondurme / boyut siniri | bulunmadi | OPEN (2.5) |
| TabTab denetim kaydi | TabTab tarafinda (kapsam disi) | NOT APPLICABLE |

### 2.5 Saklama (retention)
Spec ve E-7'de rejected/, queue/, hook.log icin saklama suresi veya temizlik yolu yazili degil; kodda otomatik silme bulunmadi (rm/unlink kullanimi yalniz kilit, gecici dizin, view cache'inde).
- `rejected/` sinirsiz birikir, payload icerir: OPEN, karar gerekli (oneri: ops-steward uzlastirma sonrasi silme + 30 gun ust sinir; bu bir spec degisikligi, delta plan).
- `queue/`: basarili gonderim sonrasi silinme kaniti yok: NOT VERIFIED.
- `hook.log`, `counts.json`: sinirsiz buyur; dusuk risk, sadece anahtar ve durum.
- `agency/desk` dali: olaylar kalici, geri alma/silme yolu tanimli degil; silme istegi (ornegin serbest metindeki kisisel veri) icin yol yok. Hukuki yukumluluk varsa LAWYER REQUIRED.

## 3. Acik maddeler (3)
1. OPEN: `rejected/` ve `queue/` saklama/temizlik kurali yok; payload serbest metin (yol, kullanici adi) icerebilir. Takip: `0016-teslim.md` bunu spec 0017'ye tasidi (saklama kurali + metinde yol yazmama kurali). CEO karari, imzali spec degistigi icin delta plan/yeni spec.
2. OPEN, LAWYER REQUIRED (dusuk): `agency/desk` dalinda serbest metin degismez, silinemez; kisisel veri icerirse silme yolu yok. Hukuki yukumluluk var mi: avukata aittir.
3. UNPROVEN: REQ-40 ve PB-4 test yok; AC-43/44/45 ve P-2/P-4/P-7/T-9 PILOT (Phase 2). Ek: kuyruk girdisinin basarili flush sonrasi silinmesi NOT VERIFIED.

Kapanan: AC-40 zamanlama (F1, MET, CI); 205a9ec..e85efeb docs-only dogrulandi (audit round 2). AppSec final PASS, audit CLEAN.

Son satir: `OPEN ITEMS (3)`
