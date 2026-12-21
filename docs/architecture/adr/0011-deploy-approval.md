# ADR 0011 — İmzalı dağıtım onayı: ayrı parolalı anahtar; tek sürüm, commit ve hedefe bağlı; 24 saat, tek kullanım

- Status: Accepted (spec 0043, CEO imzası 54f1aba75e8d)
- Date: 2026-12-20
- Decider: CEO (spec 0043 imzası bu ADR'yi kabul sayar); öneren: Architecture board
- Spec: `specs/active/0043-deploy-approval.md` §6, §7.2, §8, "Assumptions and rulings" (A-2, A-3, A-4, A-5, A-6, R-2). Spec bu ADR'den üstündür.
- Not: ADR 0009 ve 0010 numaraları 0029 ve 0042 için ayrılmıştır (spec §6); bu ADR 0011'dir.

## Context (Bağlam)

Bugün bir dağıtım onayı, bir metin dosyasındaki imzasız bir kutudur; hiçbir şeye bağlı değildir (spec Summary). Anayasa kuralı 4 her dağıtım için CEO onayı ister, ama onayın hangi hedefe, sürüme ve commit'e verildiğini hiçbir şey kanıtlamaz.

CEO'nun mevcut imza anahtarının parolası yoktur (spec Summary). Parolasız anahtarla, makinedeki herhangi bir program dağıtım imzalayabilir; onay bir niyet notu olur, kanıt olmaz. Spec §6 onay biçimini değiştirilmesi pahalı bir karar sayar; bu yüzden ADR zorunludur.

## Decision (Karar)

- **Kendi parolalı anahtarı.** Dağıtımlar, spec ve desk olay imzalarından ayrı, kendi parola korumalı anahtarıyla imzalanır (A-2). Açık anahtar her zaman çalışan `approval.js`'in yanındaki `keys/deploy.pub.pem`'dir; eksikse ya da CEO anahtarıyla aynıysa (anahtarlar karşılaştırılır, dosya baytları değil) sonuç `no deploy key`'dir. Özel anahtarı yalnız `sign-deploy` okurken terminal denetiminden sonra okur.
- **Onay tek bir sürüme, commit'e ve hedefe bağlıdır.** Kayıt (`format` 1) şu alanları imzalar: `app`, `version`, `target`, `commit`, `package`, `packageSha256`, `signedAt`, `expiresAt`, `nonce`. Paket yolu ve özeti dahildir, böylece paketin adımları ve imaj digest'i de kapsanır. İmza ed25519'dur ve `company-deploy-approval-v1\n` alan öneki ile `canonicalJson` üzerinden alınır; böylece spec, desk ve dağıtım imzaları birbirinin yerine doğrulanmaz (REQ-6). Her hedef ayrı imza ister: test sunucusu, canlı sunucu ve geri alma (rollback) ayrı paket ve ayrı imzadır (A-5, A-6, REQ-9). Onay tam commit'e bağlıdır; daha sonraki bir commit onayı geçersiz kılmaz (A-4).
- **24 saat, tek kullanım.** `signedAt` ile `expiresAt` tam 24 saat arayla olmalıdır. `signed-deploy`, `approvals/<app>__<nonce>.used.sig.json` işaretini exclusive create ile oluşturur, sonra kaydı siler; ikisinden biri başarısız olursa onay yoktur. Başarısız ya da geç kalan bir dağıtım yeni imza ister (A-3).
- **Yer.** Üç alt komut (`sign-deploy`, `verify-deploy`, `signed-deploy`) `approval.js` içindedir: mevcut yazma koruması onlara da uygulanır. Kullanımı tüketen komutun adı `sign` ile başlar, böylece mevcut guard kuralı onu kapsar; `verify-deploy` hiçbir şey yazmaz ve ajanlar çalıştırabilir.

## Consequences (Sonuçlar)

Artılar:
- Dağıtım onayı kanıt olur: hedef, sürüm, commit ve paket baytlarına bağlıdır; `--expect` imzayı CEO'nun okuduğu baytlara bağlar; `sign-deploy` paket metnini kendi tamponundan, kontrol karakterleri kaçışlanmış olarak, sürüm sorusundan önce gösterir (spec §8).
- Yeni bağımlılık, servis ya da depo yoktur (spec §6).
- Anahtar için mevcut `keygen` ve dosya adları yeniden kullanılır (R-2).

Maliyetler:
- CEO bir kez kendi terminalinde yeni anahtarı üretir, en az 5 rastgele kelimelik, başka yerde kullanılmayan bir parola seçer ve `harness/keys/deploy.pub.pem` dosyasını kendi dalında ve PR'ında birleştirir (spec §10). `keygen` var olan dizinin üstüne yazar; yeni dizin kullanılmalıdır.
- Parola yalnız bir kez sorulur; ilk imzayla denenmelidir.
- Her dağıtım, test ve canlı dahil, ayrı bir imza ve bir terminal oturumu ister; bir sürümü test ve canlıya almak iki imzadır (A-5).
- Anahtar kaybolur ya da başkalarınca bilinebilirse eski dizin yeniden adlandırılır ve kurulum aynı yolla tekrarlanır. `deploy.pub.pem` değişimi açık tüm onayları geçersiz kılar. Açık paketler, geri alma (revert) sonrası yeniden yazılmalıdır: onların 1. adımı bilinmeyen bir komut olur.
- `Build checkout: none` ile commit karşılaştırması döngüseldir ve imajı kanıtlamaz (spec §8).

Kalan riskler, kabul edilmiş (spec §8):
- Pseudo-terminal'li bir ajan, guard'ın okuyamadığı bir betikle `signed-deploy` çalıştırıp bir onayı tüketebilir; maliyet yeni bir imzadır.
- Guard görünen kelimeleri okur: çalışma anında kurulan ya da kelime içinde bölünen bir alt komut görülmez (README G-23). Kaza durdurur, kararlı bir ajanı durdurmaz. Bu yüzden `guard.js`'e bir satır eklenir: tırnak içindeki bir imza komutu tırnaksız olanla aynı yakalanır (REQ-8).
- CEO'yu 1. adımı çalıştırmaya hiçbir şey zorlamaz. Çalışma ağacından derleyen bir adım araç tarafından algılanmaz.
- Tek kullanım, `approvals/` dizini başına geçerlidir. Yalnız işareti silmek bir şey geri getirmez, çünkü kayıt gitmiştir; ama işaret silindikten sonra kaydın bir kopyası geri konursa süresi dolana dek çalışır. 24 saat yerel saate dayanır.
- `deploy.pub.pem`'i değiştirebilen onay verebilir; `policy.js` yolu ajanlara kilitler.

## Alternatives considered (Reddedilen seçenekler)

| Seçenek | Neden reddedildi |
|---|---|
| CEO anahtarı, parolasız (spec'in "alternatif (b)"si) | Makinedeki herhangi bir program bununla dağıtım imzalayabilir; onay niyet notu olur, kanıt olmaz. |
| Yeni, korumasız bir betik | `approval.js`'in yazma koruması uygulanmaz. |
| Paketi spec gibi imzalamak | Süre sonu yoktur; onay sonsuza dek geçerli kalır. |
| Desk ya da sohbette "OK" | Hiçbir şeye bağlı değildir, imzasızdır; bugünkü sorun budur. |
| Tüketmeyi `verify-deploy` seçeneği yapmak | `verify-deploy`'u ajanlar çalıştırabilir; ad `sign` ile başlamaz, guard kuralı kapsamaz. Bu yüzden ayrı `signed-deploy`. |
| Guard açığını yalnız sınır olarak yazmak | Tırnaklı imza komutu bugün tırnaksız olanla aynı yakalanmıyor; tek satırlık düzeltme varken yalnız adlandırmak yetersiz bulundu. |
| Desk arka ucu `none` için destek (AGNCY-7) | Yapılmadı: git yoksa bağlanacak commit yoktur (A-7). |

## Reopening triggers (Yeniden açma koşulları)

- Parolalı anahtarın gerçekte korunmadığı ya da CEO'nun parolayı terminal dışında verdiği görülürse.
- `verify-deploy` çıktısının ya da paket biçiminin (§7.1) değişmesi gerekirse: biçim `format` alanıyla sürümlenir, `1` dışı `record malformed`'dur.
- Kalıcı (süresiz) bir onay ihtiyacı doğarsa: bu spec'te hiçbir şey kalıcı değildir (spec Summary).
