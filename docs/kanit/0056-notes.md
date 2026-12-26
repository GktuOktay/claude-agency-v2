# Spec 0056 — notlar

Normatif değildir. Kaynak: Plane AGNCY-43. Hiçbir komut çalıştırılmadı; ürün deposu açılmadı. Aşağıdakiler kaynak okunarak yazıldı. Kapı bulguları: `docs/kanit/0056-gates-r1.md`.

## Kim yazabiliyor, kim kabuk kullanabiliyor (`.claude/agents/*.md`)
| Birim | Write | Bash | Yazma alanı |
|---|---|---|---|
| software-architect | var | yok | yalnız `docs/architecture/tasarim/` |
| database-engineer | var | yok | yalnız `docs/data/` |
| appsec | yok | var | yok |
| qa-engineer | var | var | yalnız başarısız yeniden üretim testi |
| business-analyst | var | yok | `specs/`, `docs/` |
| ops-steward | var | var | `docs/desk/drafts/**`, yoksa `.agency/project.yml` |

Sonuç: `docs/adopt/` altındaki beş dosyayı ve bu spec'in kapı raporlarını `business-analyst` yazar; `adopt-review.md` dosyasını `database-engineer` yazar.

## `agency-config.js` ve kanca
- `--config` diye bir seçenek yok; bilinmeyen `--` seçeneği kullanım hatası verir (`harness/bin/agency-config.js:999`, çıkış 2).
- `init --answers <dosya>` JSON okur, `--out` yoksa metni ekrana basar (1015-1028). Hatalı cevap: `bad_answer <soru>:1`, çıkış 1 (`:715`, satır 0 verilse de `Reject` 1 yazar, `:22`). `other:` ile başlayan cevap: `needs_mapping <soru>`, çıkış 4.
- `--repo-name` verilmezse proje kodu çalışılan klasörün adından türetilir (`:1022`); bu yüzden komut ürün kökünden çalışır.
- ops-steward için açık alt komutlar: `validate, effective, summary, init, answers, detect, optout` (`harness/guard.js:81`, `:2080`). `init` ve `validate` listede; `apply` yalnız CEO'nun.
- `harness/policy.js`: `docs/` ve `specs/` imzasız yazılabilir, yani `docs/adopt/` sınırını kanca uygulamaz.
- `harness/policy.js:522-524`: kod, önyükleme istisnasında imzalı spec olup olmadığına bakmıyor; `CLAUDE.md` kural 1 metni ise "imzalı spec yokken" diyor. Bu spec metne uyar ve dosyayı `Unlocks:` ile açar. Kod ile metin arasındaki fark ayrı bir iştir.

## `graph-refresh.sh`: ikinci dizin birinci grafiği ezer mi?
Hayır (`harness/bin/graph-refresh.sh`):
- Çıktı `<depo>/<dizin>/graphify-out/` altına yazılır (185, 243-247). Farklı dizinlerin grafikleri ayrı durur; yalnız aynı dizinin eski grafiği yenisiyle değişir.
- Kökteki `graphify-out/` ortaktır: tek `.stamp` (223, 249) ve her turda silinen `stage/` (228). Tek sonuç: önceki dizin yeniden çalıştırılırsa "up to date" denmez, baştan kurulur. Veri kaybı yok.
- `--status` komut satırındaki dizini değil, ajansın `harness/graph-paths.txt` dosyasını okur (156-163, 270); üründe anlamlı değildir.
- Kök dizin (`.`) reddedilir (169); kökte duran kaynak dosyalar grafiğe girmez.
- Yalnız macOS (`sandbox-exec`), sabit graphify sürümü 0.9.54; `graphify-out/` yok sayılmıyorsa reddeder (400). `.env*`, anahtar ve `credentials*` dosyaları listeye alınmaz (74), kod dosyasının içindeki gizli değer alınır: bu yüzden gizli bilgi bulunan dizinde grafik kurulmaz.

## Gizli bilgi komutları
**Geçersiz: aşağıdaki iki komut eski taslaktandır, yerini spec'teki ADP-6 komutları aldı.**
- `git grep -nIE '<desen>' | cut -d: -f1,2`: eşleşen satır ekrana gelmez, yalnız dosya ve satır numarası.
- `git log --all --format=%h --name-only -G'<desen>'`: commit ve dosya; satır numarası vermez, fark metni basılmaz.
- Denenmedi; ilk denemede bakılacak.

## Karttan ayrılan noktalar
- "5 dakikanın altında" sözü verilmedi: adımların çoğu sıralı, CEO arada imza atıyor ve cevap veriyor, hiçbir çalıştırma ölçülmedi.
- `database-engineer` paralel çalışmıyor: Dispatch kuralı, yanında başka yazan olursa çalışmayı geçersiz sayıyor.
- Eski komut `SKILL.md` dışında `.claude/agents/ops-steward.md:12` ve `README.md:88` içinde de var; üçü birden düzeltiliyor.

## İlk gerçek kullanım (deneme)
100 veya daha fazla kaynak dosyası olan bir depoda yapılır ve şunları gösterir: yalnız ADP-4 dosyaları oluştu; rota sayısı, CEO'nun çalıştırdığı çerçeve listesiyle karşılaştırıldı; `undetermined` oranı; örneklemde yanlış `protected` satırı yok; grafik dizin başına kuruldu; süre ve token ölçüldü; geri verilen metinler eksiksiz geldi.

## Bayt hesabı (elle)
- `routing.md`: satır +63, `**Every lane:**` satırında -18, net +45. 0055 sonrası toplam 33.522 + 490 + 45 = 34.057, sınır 34.060. AC-3 ölçer.
- Büyüyen playbook'lar (0057 tavanları için): `software-architecture` yaklaşık +50, `business-analysis` yaklaşık +90 (geçersiz: yerini spec 7.2 madde 4'teki metin aldı, elle sayımla yaklaşık +110), `ops-stewardship` yaklaşık +280.
