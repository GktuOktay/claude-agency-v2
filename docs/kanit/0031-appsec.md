# AppSec raporu: spec 0031 agency-tower ayrımı (teslim öncesi, tur 1)

Durak: B (kod) · PR #76 `spec/0031-docs` → `dev` · Head: `e15eb40ab8199dd681a81ae2cbaff7457b669e6f` · Diff: `ecc1fff^..e15eb40` · Split tabanı: `5a5d7303923c393fad8d9cda2102c713f69dd191`
Özet: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 0 · INFO 3
**Karar: PASS (head `e15eb40ab8199dd681a81ae2cbaff7457b669e6f`)**

Yeni repoya ve incelenen dosyalara yazılmadı. Testler scratch klonlarda koştu, klonlar silindi. Raporda sır ya da e-posta adresi yok.

## 1. İtilen geçmişte sır, kişisel yol veya beklenmeyen kimlik var mı? Hayır
Split'i kendi klonumda yeniden ürettim: `147521b395074b4f72d46893c34bc2f79dfb88bb`. Uzaktaki `main` ile aynı SHA, yani taranan içerik itilen içeriktir. Ağaç `93ed30f93c00c9611e2e76839b967403f30cc915`, tabandaki kule ağacına eşit.

| Kontrol (166 commit, `git log -p -m`, 183.013 satır) | Sonuç |
|---|---|
| §8'in 13 deseni | 0 eşleşme; karmaşık 9 desen sahte örnekle denendi, 9/9 yakaladı |
| Ek desenler (genel `sk-`, Stripe, GitLab, SendGrid, HF, Bearer, parola ataması, `/Users`, `/private/tmp`, `localhost:port`, CEO kullanıcı adı) | 0 |
| `/home/...` | 1: `d38648aa` commit mesajında `/home/coffee`; kişisel yol değil |
| `.local` benzeri iç ad | 6: hepsi `tests/film-staging.test.ts` içinde kod özelliği (`s.local`, `x.local`) |
| Yazar ve committer adresleri | 332/332 `users.noreply.github.com`; tek ad, repo sahibinin adı |
| Trailer | 158 `Co-Authored-By`, hepsi `noreply@anthropic.com` |
| Yol sınıfı (`.env`, `.npmrc`, `.pem`, `.key`, `.p12`, `.pfx`) | 1 `.npmrc`, tek sürüm; anahtarları `save-exact`, `registry`, `ignore-scripts`, `engine-strict`; kimlik bilgisi yok |
| İkili dosya, 200 KB üstü blob, symlink, submodule | 0 (250 girdinin hepsi `100644`) |
| `package-lock.json` | 124/124 kaynak `registry.npmjs.org`, hepsi `integrity` taşıyor |

- AC-2: geçti.
- AC-3: 133 = 133 satır, sha256 eşit (`616965cbb5c98dd4…`).
- AC-4: ref özeti benim split koşumun öncesinde ve sonrasında aynı (`44b53ee07546fc9e…`). `origin/main` hâlâ tabanın kendisi. P2'nin kendi önce/sonra ölçümü geriye dönük tekrarlanamaz; `docs/kanit/0031-split.md` beyanına dayanır.

## 2. Repo hâlâ PRIVATE ve yalnız `refs/heads/main` mi? Evet
- `git ls-remote`: yalnız `HEAD` ve `refs/heads/main`, ikisi de `147521b3…`. İnceleme başında ve sonunda aynı.
- `gh repo view`: `PRIVATE`, varsayılan dal `main`.
- 1 ortak çalışan, 0 deploy key, 0 webhook, 0 fork, Pages yok.
- AC-5 bu head'de geçti. Spec gereği QA `<T>`'de tekrarlar.

## 3. Harness değişikliği bir şeyi zayıflatıyor mu? CEO kararının dışında hayır
- `harness/tools.json` `0 4`: çıkan satırlar yalnız `three`, `@types/three`, `vitest`, `jsdom`.
- `harness/test/tool-watch.sh` `1 2`: değişiklik §7.2 ile birebir. `<P4>^` ve `<P4>` çıktılarının farkında yalnız bu dört `CB-10 drift` satırı eksik. Sayı 250 → 246. Kalan satırlar hâlâ tam eşitlikle denetleniyor.
- Sürüm izleme kaybı yalnız bu dört pinde; imzayla kabul edildi (§13, §14 Q-1).
- `.gitignore:22` köke bağlı ve dar: `showcase/other`, `showcase/agency-tower.txt` ve alt klasördeki aynı ad gizlenmiyor. Kuralın gizlediği izlenen dosya 0.
- AC-15: `showcase/` altında 250 `D`, dışında 8 `M`. `.github/`, `.claude/`, `approvals/`, `CLAUDE.md` değişmedi. İmzalı spec'in sha256'sı imza kaydındakiyle aynı (`7e30d074d90b…`).
- CI bu head'de `success`: `CHECK GREEN (full)`, `TOOL-WATCH TESTS GREEN: 246 passed, 0 failed`.

## 4. Eski yoldan çalıştıran veya kuran referans kaldı mı? Bir tane, bilinçli
- `.claude/launch.json:9` (F-02).
- `harness/test/tool-watch.sh:28` yalnız hash okur; çalıştırmaz, kurmaz. Spec §7.2 bırakıyor.
- CI, `harness/bin`, `site/` ve `templates/` içinde referans yok. Kalan metin geçişleri §7.4 listesinde.

## İmza öncesi bulguların durumu
| Bulgu | Durum | Kanıt |
|---|---|---|
| S-01 iç içe `.git/` | İndi | `harness/README.md` bilinen boşluk maddesi; iddia `policy.js` satır 1 koduyla uyumlu; §8, §13 |
| S-02 hedef koruması | İndi | `docs/kanit/0031-split.md` C-3: `PRIVATE true` testi push'tan hemen önce |
| S-03 REQ-4 yalnız talimat | İndi | §8, AC-5 tekrarı; düzeltme §7.5'te 4. masa işi |
| S-04 taban erişimi | İndi | §7.6: `git fetch` ve `git cat-file -e` |
| S-05 tarama kapsamı | İndi | AC-2, §8; yukarıda yeniden koşuldu |
| S-06 üzerine yazma | İndi | `README.md` "Yazılım Evi Kulesi" maddesi, §10 C-5 |
| S-07 npm öncesi HEAD | Spec'e indi | AC-14; koşumu QA'da |
| I-01 pin izleme | Spec'e indi | §7.5'te 2. masa işi |

S-01, S-03 ve I-01'in takip işlerinin masada açıldığını doğrulamadım. QA, AC-12 ile `list_issues` çıktısında dört başlığı da görmeli.

## Bulgular
- **F-01 [INFO] Kule kodu ve geçmişi ajans reposunda herkese açık kalıyor.** Kanıt: `gh repo view GktuOktay/claude-agency-v2` → `PUBLIC`. Bu bilinçli bir CEO kararı (`docs/KARARLAR.md:205-206`). Tasarım kaydı ise ajans reposunun görünürlüğünü "bilinmiyor" yazmış (`docs/architecture/tasarim/0031-agency-tower-split.md:184`). Etki: yeni reponun gizliliği bugüne kadarki 166 commit'i gizlemez, yalnız sonrakileri korur. Geçmişte sır olmadığı için yeni bir sızıntı yok. `README.md:7` ve `:96` bağlantıları yabancı okura 404 verir (spec'te kabul edilmiş). Öneri: kod değişikliği yok; CEO'ya tek satır bilgi, teslim kaydına not.
- **F-02 [INFO] `.claude/launch.json:5-14` hâlâ `npm --prefix showcase/agency-tower run dev` çalıştırıyor.** Kanıt: klon yokken denedim, `npm error code ENOENT`; başka bir şey çalışmıyor. C-5'ten sonra ajans CI'ının ve incelemesinin görmediği kodu çalıştırır. Yeni repoya yalnız CEO yazdığı için risk düşük. Spec §7.4 dosyayı bilerek bırakıyor. Öneri: şimdi değişiklik yok; kule repoya başka yazar eklenirse yeniden değerlendirilsin.
- **F-03 [INFO] `tool-watch.sh` yük altında kararsız; bu diff'ten kaynaklanmıyor.** Yerel sonuçlar (yük ortalaması 7-13):

  | Commit | Yeşil / koşu |
  |---|---|
  | `ecc1fff^` | 5/6 |
  | `ecc1fff` | 4/8 |
  | `e15eb40` | 3/6 |

  Düşen yalnız iki zamanlama testi: `CB-5 two parallel runs` (satır 371) ve `Time: silent-path overhead` (satır 685). CB-5 değişiklikten önceki commit'te de düştü. `Time` testi `ecc1fff^`'te düşmedi. İkisi de sahte manifest kullanıyor (satır 369, 678-680), değişen `tools.json`'ı okumuyor; nedensel yol görmedim. Oran farkını yüke bağlıyorum, ama örnek küçük. Etki: AC-9 "0 failures" yerel koşuda yanlış kırmızı verebilir. Öneri: QA, AC-9'u boşta bir makinede koşsun ve CI sonucunu eklesin; kalıcı düzeltme ayrı bir harness işi. Test gevşetilmesin.

Accepted: F-01, F-02, F-03. Diff `harness/` dosyası değiştirdiği için kabul edilen INFO'lar da `CLAUDE.md` kural 4 açısından açık sayılır. PR `harness/test/` satırı değiştirdiğinden `main` merge'i zaten CEO'da.

## Taranmadı
- `npm audit`: ajansa yeni bağımlılık gelmiyor, kule kapsam dışı (as-is).
- gitleaks ve trufflehog: koşulmadı, desen taraması yapıldı.
- AC-12 (masa işleri) ve AC-14 (L1 düzeninde npm testleri): QA kapsamında.
- Dinamik tarama: çalışan servis yok.
- S-06'nın git davranışı: yeniden üretilmedi.
- `<T>` head'i henüz yok. Head değişirse bu rapor geçersizdir; `test` → `main` PR head'i için yenilenmeli.
