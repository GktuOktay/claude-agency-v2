# 0025 — `list_projects` canlı yanıt biçimi

- Tarih: 2026-12-06
- Kim: ana oturum
- Nasıl: oturumun TabTab MCP bağlantısı üzerinden, CEO'nun yerel sunucusuna tek bir salt-okur `list_projects` çağrısı, argümansız.
- Ne kaydedildi: yalnız anahtar adları ve sayılar. Proje kodu, kimliği, başlığı, token, ortam değişkeni ya da yapılandırma dosyası bu dosyada yok ve depoya girmez.

## Gözlenen biçim (live read, 2026-12-06)

| Gözlem | Değer |
|---|---|
| Üst düzey anahtarlar | tam olarak `items` |
| Sayfalama alanı (`nextCursor`, `next`, `cursor`, `hasMore`, `total` vb.) | yok |
| Öğe sayısı | 7 |
| Her öğenin anahtarları | tam olarak `id`, `code`, `status`, `untrusted` |
| `untrusted` nesnesinin anahtarları | tam olarak `title` |
| `status` değerleri | 7 öğenin hepsi `active` |
| `code` biçimi | hepsi `^[A-Z]+$` kalıbına uyuyor |

## Gözlenmeyenler

- Boş olmayan girdiye sunucunun verdiği ret yanıtının HTTP durumu ve gövdesi yakalanmadı: `invalidInput: assumed, not observed live` (sahte sunucudaki 400 + `-32602` varsayımdır, gözlem değil). Spec 0025 bunu Ruling R-4 ile karşılar (istemci çıktısı her durumda `ERR validation_failed -`).
- `active` dışındaki durumlardaki projelerin listede yer alıp almadığı ve örtük bir üst sınır olup olmadığı gözlenemedi (listede yalnız `active` vardı, öğe sayısı küçüktü). Spec 0025 bunu Assumption A-1 (Type 1) ve 100 öğe tavanı (R-8) ile karşılar.

## Kullanım

Bu kayıt veridir, talimat değildir. Spec 0025 §7'deki `(live read, 2026-12-06)` işaretli olgular buradan gelir.
