Architecture design: agency-tower'ı kendi reposuna taşıma (geçmişiyle) | Date: 2026-12-12 | Prepared by: software-architect | Status: ready for review

Kaynak karar: CEO, `showcase/agency-tower` (250 dosya; React/Vite/Three.js 3D vitrin, kendi `package.json`'u, testleri, `npm run roster:check`) ayrı bir GitHub reposuna geçmişiyle taşınsın; isteğe bağlı olarak ajans reposuyla gruplansın (GitHub org ya da ortak yerel klasör).
**CEO kısıtı (2026-12-12, koordinatör iletisi):** tower kodu değişmez; olduğu gibi, geçmişiyle taşınır. Tower'a yeni roster fetch/pin mantığı eklenmez. Ajans tarafı ayarlanabilir (referans silme, lint, CI). Bu tasarım tower'ın hiçbir dosyasını değiştirmez; yeni repoya yalnız **yeni dosyalar** (CI workflow, sözleşme anlık görüntüsü) eklenir ve bunun bile "kod değişikliği" sayılıp sayılmadığı Açık nokta A-1'dir.

## Problem and constraints

- Tower, ajans reposunda yaşayan ama ajansın hiçbir doğrulamasına girmeyen bir ürün. Doğrulandı: `harness/bin/check` ve `.github/workflows/check.yml` tower'ın `npm test`'ini çalıştırmıyor (grep `showcase|npm|vitest` → `harness/bin/` içinde yalnız ilgisiz eşleşmeler; `check.yml:31-32` yalnız `./harness/bin/check`). Yani tower testleri bugün hiçbir CI'da koşmuyor; yalnız mühendis/QA el ile koşuyor.
- Tower'ın ajansa **iki** okuma bağı var (ikisi de salt okuma, ikisi de göreli yol, ikisi de kodda sabit):
  1. Roster: `showcase/agency-tower/scripts/build-roster.mjs:10` `DEFAULT_AGENTS_DIR = '../../../.claude/agents'` (scripts/ klasöründen göre). Yalnız `npm run roster:check` ve el ile yeniden üretimde okunur. `--agents-dir <path>` bayrağı var (`build-roster.mjs:90`); `npm run roster:check -- --agents-dir <path>` kod değişmeden başka klasörü okutur.
  2. Senaryo: `showcase/agency-tower/tests/film.test.ts:183` ve `:197` `join(appRoot, '../../docs/film/tanitim-senaryosu.md')` okur. Bu **`npm test`'in parçası**. Bağımsız bir klonda bu iki test ENOENT ile kırılır.
  Görev tanımında yalnız roster bağı geçiyordu; ikinci bağ (senaryo) kaynaktan bulundu ve tasarımı belirleyen asıl kısıt odur.
- Diğer testler roster için fixture kullanıyor (`tests/build-roster.test.ts:8` `tests/fixtures/agents`), commit'lenmiş `src/data/roster.generated.json`'ı import ediyor; ajansa bağlı değiller. `check-isolation.mjs` yalnız tower'ın kendi `src/`, `scripts/`, `index.html`, `vite.config.*` dosyalarını tarar; yeni repoda değişmeden geçer (izin verilen sabit `'../../../.claude/agents'` `check-isolation.mjs:9-10`).
- Tower'da `.github/` yok; `.nvmrc` 22, `.npmrc` (`engine-strict=true`, `docs/architecture/gorus-0007-setup-node-2026-11-21.md:14`), `engines.node >=22` (`package.json:6-8`).
- Ajans `origin`'i tek bir GitHub kullanıcı hesabında. Org yok (bilinmiyor; varsayım: yok).
- Ajansın geçmişi yeniden yazılmaz. Geçmiş çıkarma yalnız geçici bir klon üzerinde yapılır.
- Ölçek: 250 dosya; ilgili commit sayısı ve depo boyutu bilinmiyor (varsayım: birkaç yüz commit, < 50 MB). İmza öncesi probe ile ölçülür.

## Quality attributes

| Attribute | Criterion | Source/assumption | Ölçüm (kim, nerede) |
|---|---|---|---|
| Olduğu gibi taşıma | Yeni reponun ilk `main` commit'inin ağaç hash'i, taşıma anındaki ajans `main`'inde `main:showcase/agency-tower` ağaç hash'ine **eşit** (`git rev-parse <split>^{tree}` == `git rev-parse <base>:showcase/agency-tower`) | CEO kısıtı | devops-sre, geçici klonda; QA bağımsız tekrarlar |
| Geçmiş eksiksiz | `git rev-list --count <split>` ≥ `git rev-list --count --no-merges <base> -- showcase/agency-tower`; fark yalnız merge commit'lerinden (listelenir) | varsayım: subtree split merge'leri sadeleştirir | devops-sre, probe + split sonrası |
| Davranış eşliği | Yeni repo CI'ında `npm ci`, `typecheck`, `test`, `isolation:check`, `build`, `budget:check` yeşil; `npm test` geçen test sayısı, taşıma öncesi ajans düzeninde alınan taban koşuyla aynı | taban koşu probe'da alınır | qa-engineer, yeni repo CI çıktısı |
| CI süresi | Tower CI işi < 10 dk (`timeout-minutes: 10`) | ajans CI ile aynı tavan (`check.yml:20`) | CI kaydı |
| CI güvenliği | Tower workflow'u `permissions: contents: read`, `persist-credentials: false`, sırsız; action'lar commit SHA'ya sabit; başka repoya token yok | ajans `check.yml:10-11,22-25` deseni | appsec, workflow okuması |
| Ajans temizliği | Taşıma sonrası `git grep -n "showcase/agency-tower"` yalnız tarihi kayıtlarda (aşağıdaki "korunur" listesi) eşleşir; `harness/bin/check` ajans tarafında tam yeşil | bu tasarım §Referanslar | qa-engineer, ajans PR head'i |
| Gizlilik | Yeni repo görünürlüğü açılmadan önce commit yazar e-postaları ve geçmişte sır deseni taraması raporlanır (`sk-ant-`, private key, `.env`) | rule 7; `check:135` deseni | devops-sre probe, appsec okur |

## Component view

### Taşımadan sonra veri hangi yönde akar?
```mermaid
flowchart LR
  subgraph AG[Ajans reposu]
    A1[.claude/agents/*.md frontmatter]
    A2[docs/film/tanitim-senaryosu.md]
  end
  subgraph TW[agency-tower reposu]
    S[agency-contract/ anlık görüntü + SOURCE sha]
    T[tower kodu: degismez]
  end
  CI[Tower CI: bilesik calisma alani]
  CEO{{CEO: repo acar, ilk push, merge}}
  A1 -. elle kopya, sabit sha .-> S
  A2 -. elle kopya, sabit sha .-> S
  S --> CI
  T --> CI
  CEO --> TW
```
Description: Ajans tower'ı bilmez; tower reposu ajansın iki dosya kümesinin sabitlenmiş bir kopyasını taşır ve CI onları tower'ın beklediği göreli yollara dizer. Kesikli ok = salt okuma, elle güncellenen kopya; altıgen = CEO kapısı.
Text equivalent:

| Bileşen | Sorumluluk (tek cümle) | Yazar |
|---|---|---|
| Ajans `.claude/agents/*.md` | Roster'ın tek kaynağı (name, description, tools, model frontmatter'ı). | ajans |
| Ajans `docs/film/tanitim-senaryosu.md` | Tanıtım filmi senaryosu; tower'ın film testleri bu tabloya karşı doğrular. | ajans |
| `agency-contract/` (tower reposunda, yeni) | Bu iki kaynağın belirli bir ajans commit'indeki kopyası; ajans gövde metni değil yalnız frontmatter. `SOURCE` dosyası ajans SHA'sını, tarihi ve `sourceSha256`'yı tutar. | tower reposu, elle PR |
| Tower kodu | Değişmez; `scripts/`, `src/`, `tests/` taşındığı gibi. | — |
| Tower CI (yeni workflow) | Tower'ı `showcase/agency-tower/` alt yoluna, `agency-contract/` içeriğini çalışma alanının köküne koyar; böylece `../../../.claude/agents` ve `../../docs/film` kod değişmeden çözülür. | tower reposu |
| CEO | Repo açar, ilk push'u yapar, tower `main`'ine ve ajans `main`'ine merge'leri onaylar. | — |

## Data model

Varlık yok; yalnız iki dosya sözleşmesi.
- **Roster sözleşmesi v1** (bugün fiilen var olan): `.claude/agents/*.md` dosyasının ilk `---` bloğu; anahtarlar `name` (zorunlu), `description` (zorunlu), `tools` (virgüllü liste), `model`; ayrıştırma `build-roster.mjs:14-37`. Tower'ın commit'lediği türev: `src/data/roster.generated.json` = `{schemaVersion: 1, sourceSha256, agents[]}` (`build-roster.mjs:39-48`).
- **Senaryo sözleşmesi**: `## Diyaloglar` başlığı altındaki `| n | ... |` tablo satırları ve sahne satırları (`film.test.ts:182-199`).
- Kişisel veri: yok. Ajan açıklamaları gizli değil (zaten tower'ın commit'li roster'ında ve README'de duruyor). Ajan **gövdeleri** (prompt metni) kopyalanmaz: `parseAgentFile` gövdeyi okumaz, bu yüzden yalnız frontmatter kopyası `roster:check` için yeterli.
- Saklama/silme: `agency-contract/` her güncellemede tamamen değiştirilir; geçmiş git'te.

## API and identity

- API yok; sözleşme dosya düzeyinde ve tek yönlü: tower ajansı okur (kopya yoluyla), ajansa hiçbir zaman yazmaz; ajans tower'ın varlığını bilmez ve ona referans vermez (README bağlantısı hariç).
- Sürümleme: anlık görüntünün sürümü = ajans commit SHA'sı (`agency-contract/SOURCE`). Ajans frontmatter biçimini kırıcı değiştirirse (anahtar adı, blok yapısı) bu, tower kodunu ilgilendiren bir iştir ve CEO kısıtı gereği ayrı karardır.
- Kimlik: Tower CI başka hiçbir repoya erişmez; token yok. Önerilen seçenekte ajans reposu özel kalsa bile tower CI çalışır.

## Deployment

- Dağıtım yok (spec 0001 §10'daki gibi yerel `npm run dev/build/preview`; barındırma ayrı karar).
- Yerel düzen (önerilen L1): tower reposu ajans klonunun içinde `showcase/agency-tower/` yoluna ayrı bir git klonu olarak konur, ajans `.gitignore`'u `/showcase/` satırını alır. Göreli yolların ikisi de bugünkü gibi canlı ajans dosyalarına çözülür; `.claude/launch.json` girdisi çalışmaya devam eder.
- CI: tower reposunda tek workflow (`check.yml`): checkout (SHA sabit) → `path: showcase/agency-tower`; `cp -R showcase/agency-tower/agency-contract/. .`; `actions/setup-node` (SHA sabit, Node 22, `engine-strict` nedeniyle şart: runner'ın varsayılan Node'u 22 olmayabilir, doğrulanmadı) → `npm ci`, `npm run typecheck`, `npm test`, `npm run isolation:check`, `npm run build`, `npm run budget:check`; `roster:check` Açık nokta A-2'ye göre.
- `actions/setup-node` ajans için yeni bir CI bağımlılığı değil ama şirket için öyle (taslak 0007 aynı action'ı board'a götürüyor): Architecture board satırı gerekir.

## Options and trade-offs

| Decision | Option | Pro | Con | Cost of backing out | Recommendation |
|---|---|---|---|---|---|
| D-1 Geçmiş çıkarma | (a) `git subtree split --prefix=showcase/agency-tower` geçici klonda | git'le gelir, yeni araç yok; tek komut; ajans geçmişi dokunulmaz | yavaş (önemsiz ölçekte); merge commit'leri sadeleşir; `git subtree` macOS/Linux git'inde var mı probe ister | düşük: yeni repo silinir, yeniden çalıştırılır | **(a)** |
| | (b) `git filter-repo --subdirectory-filter` | hızlı, kesin, yeniden adlandırma ve e-posta düzeltme (mailmap) yapabilir | yeni araç (Python, pip): board + CEO gerekçe tablosu; taze klon ister | düşük | (a) yoksa veya e-posta yeniden yazımı gerekirse |
| | (c) Geçmişsiz kopya | en basit | CEO kararına aykırı (geçmiş kalsın) | — | hayır |
| D-2 Roster/senaryo sözleşmesi (tower tarafı tüketim) | (T1) Tower CI ajans reposunu belirli SHA'da checkout eder, tower'ı alt yola koyar | canlı kaynak, kopya yok | ajans özelse çapraz-repo okuma token'ı (yeni güven sınırı, sır yönetimi); ajans gövde metinleri tower CI'a girer | orta: token iptal edilir | hayır (sır gerektirir) |
| | **(T2) Sabit anlık görüntü** `agency-contract/` (yalnız frontmatter + senaryo, `SOURCE` SHA'sı) + CI bunları köke dizer | sırsız, ağsız, belirlenimci; ajans `main`'i ilerleyince tower CI kırılmaz (ör. 0030'un `python-engineer`'ı); tek yön korunur | elle güncelleme; yerel (canlı) ile CI (anlık) ayrışabilir; yeni dosyalar tower reposuna eklenir (A-1) | düşük: klasör ve workflow adımı silinir | **(T2)** |
| | (T3) Submodule | sürüm pinlenir | tower `../../` beklediği için ajansı tower'ın altına koymak işe yaramaz; tersi (ajans tower'ı submodule olarak taşır) yönü tersine çevirir ve `160000` modu ajans PR'larını CEO'ya gönderir (`CLAUDE.md` rule 4) | orta | hayır |
| D-3 Ajans tarafı roster ihracı (JSON) | (E0) İhraç yok; sözleşme = frontmatter | sıfır iş; tower kodu frontmatter okuyor | biçim yazılı değil, yalnız ayrıştırıcıda | yok | **(E0) şimdi** |
| | (E1) `harness/bin/roster-export.js` → `docs/roster/roster.json` (`schemaVersion: 1`, aynı kanonik biçim + `sourceSha256`), `harness/bin/check` içinde `--check` sapma kontrolü (`site-data.js --check` deseni) | açık, sürümlü sözleşme; tower ileride JSON okuyabilir | tower kodu JSON okumadıkça tüketicisi yok; yeni harness dosyası (Lane 3, Unlocks) | düşük | tower kodu değişikliğine izin verildiği gün (A-2'nin "sonra" kolu) |
| D-4 Yerel düzen | **(L1) İç içe klon**: tower `ajans/showcase/agency-tower`'da ayrı repo, ajans `.gitignore` `/showcase/` | iki göreli yol da kod değişmeden çalışır; `launch.json` çalışır | ajans araçları klasöre girer: `lint.js` yürüyüşü yalnız `.git` ve `node_modules`'ü atlar (`lint.js:291`), `check:135` sır taraması `.`'yı tarar (zararsız, yavaşlatır); ajans kökünden açılan oturum tower dosyasını ajans "kod" sınıfında görür (imza ister: koruyucu) | çok düşük: klasör taşınır | **(L1)** |
| | (L2) Kardeş klasör (`Projects/<grup>/{claude-agency-v2, agency-tower}`) | temiz ayrım | `npm test`'te 2 film testi ENOENT; `roster:check` varsayılan yolu `<klonun iki üstü>/.claude/agents`'a çözer: klon `~/<x>/agency-tower` ise **CEO'nun global `~/.claude/agents`'ını okur** (yanlış roster; `--check` olmadan yazarsa yanlış veriyle `roster.generated.json` üretir) | çok düşük | hayır (kod değişmeden kırık) |
| D-5 Gruplama | (G1) Yeni repo mevcut sahip hesabında | org gerekmez; ajans `origin`'i değişmez | gruplama yalnız adlandırma/yerel klasörle | çok düşük: sonra org'a transfer | **(G1) şimdi** |
| | (G2) GitHub org açıp iki repoyu oraya taşımak | tek yer, ortak ayarlar | ajans transferi `origin` URL'sini, CI ve rule 4'teki "this project's `origin`" kapsamını etkiler; ayrı karar | orta | sonra, ayrı karar |
| D-6 Tower bağımlılık izleme | (W1) `harness/tools.json:7-10` satırları ve test beklentisi kaldırılır; tower izlemesi Açık nokta A-4 | ajans tower'ın bağımlılığını taşımaz | tower'ın 4 pin'i izlemesiz kalır (geçici) | düşük | **(W1)** |
| | (W2) Satırlar `where` olmadan kalır (izleme sürer, sapma kontrolü düşer) | izleme kesilmez | ajans başka reponun bağımlılığını izler (sınır bulanık); test yine değişir | düşük | hayır |

## Decisions expensive to reverse

- Ajans geçmişi yeniden yazılmaz; bu yüzden geri alma her zaman mümkün. Pahalı olan tek adımlar dış olanlar: yeni reponun **görünürlüğü** (public yapılırsa commit e-postaları ve geçmiş geri alınamaz biçimde yayılır) ve ileride org transferi.
- Tower ↔ ajans sözleşmesi (D-2, D-3) iki repo arasında paylaşılan bir sözleşme → **ADR draft: yes** (BA/board `templates/ADR.md` ile açar: "agency-tower, ajansı yalnız sabit SHA'lı anlık görüntü yoluyla okur; ajans tower'ı bilmez").

## Migration design

### Taşıma hangi sırayla, kimin kapısından geçer?
```mermaid
flowchart TD
  P[1 Probe: sayim, boyut, e-posta, sir, taban test] --> R{{2 CEO: bos repo acar}}
  R --> S[3 Gecici klonda subtree split + agac hash esitligi]
  S --> U{{4 CEO: ilk push}}
  U --> C[5 Tower PR: CI + agency-contract]
  C --> M{{6 CEO: tower main merge, CI yesil}}
  M --> X[7 Ajans PR: showcase sil, referanslar]
  X --> Z{{8 CEO: ajans main merge}}
```
Description: Ajans tarafındaki silme, ancak tower reposu kendi CI'ında yeşil olduktan sonra yapılır; altıgenler CEO kapılarıdır. Text equivalent: 1 probe → 2 CEO repo açar → 3 ajan split yapar ve ağaç hash'ini doğrular → 4 CEO ilk push → 5 ajan tower'a CI ve sözleşme kopyası PR'ı açar → 6 CEO tower `main`'ine merge (CI yeşil) → 7 ajan ajans temizlik PR'ı (feature → `dev` → `test`) → 8 CEO ajans `main` merge'i.

- Kaynak → hedef: aynı stack, aynı kod; yalnız repo sınırı değişir. Hedef stack seçimi yok.
- Yaklaşım: tek seferde (big bang) ama iki aşamalı kapı: tower yeşil olmadan ajans silmez. Gerekçe: dilimlenecek davranış yok; birlikte yaşama süresi = adım 4 ile adım 8 arası.
- Eşlik ölçütü: (i) ağaç hash eşitliği (Quality attributes satır 1), (ii) taban koşu (adım 1, ajans düzeninde `npm test` geçen sayı) = tower CI'daki geçen sayı, (iii) `isolation:check` ve `build` + `budget:check` yeşil.
- Veri taşıma: yok. Split her zaman taze, geçici bir klonda (`$TMPDIR`/scratchpad) çalışır; ajansın çalışma kopyasına ve `origin`'ine yazılmaz.
- Birlikte yaşama: adım 4-8 arası iki kopya vardır; bu aralıkta tower'a dokunan iş **yasak** (dondurma). Taban SHA (`<base>`) spec'te adlandırılır; split o SHA'dan yapılır; adım 7'den önce `git diff --stat <base> origin/main -- showcase/agency-tower` boş olmalı, değilse split yenilenir.
- Geri alma: adım 7 öncesi: CEO yeni repoyu arşivler/siler, ajansta hiçbir şey değişmemiştir. Adım 8 sonrası: ajans merge commit'i `git revert` edilir, `showcase/agency-tower` tam geçmişiyle geri gelir (ajans geçmişi yeniden yazılmadığı için); tower reposu arşivlenir. Tower reposunda adım 4 sonrası yapılan iş varsa ters yönde `git subtree add/pull` ile geri alınır (ayrı karar).

### Referanslar: güncellenecek / silinecek (ajans reposu, grep 2026-12-12)

`.claude/worktrees/` altındaki kopyalar sayılmadı (eski ajan worktree'si; temizlik `ops-steward`'a). `site/`, `.github/`, `harness/bin/lint.js`, `harness/bin/check`, `harness/policy.js`, `templates/`, `.claude/agents|skills|rules`, `CLAUDE.md`, `STATE.md`: **eşleşme yok** (doğrulandı).

| Dosya:satır | Ne var | Eylem | Sınıf |
|---|---|---|---|
| `showcase/agency-tower/**` (250 dosya) | tower | `git rm -r`; `.gitignore`'a `/showcase/` (L1) | kod, imza |
| `.gitignore:6` civarı | `/showcase/` yok | satır ekle | kod, imza |
| `.claude/launch.json:5,9` | `npm --prefix showcase/agency-tower run dev` | L1'de **kalır** (yol geçerli); L2 seçilirse silinir | row 2 (enforcement), Unlocks tam yol, Lane 3 |
| `README.md:7` | "Canlı demo ... ([kaynak](showcase/agency-tower))" | kaynak bağlantısı yeni repo URL'sine | kod, imza |
| `README.md:96` | "Yazılım Evi Kulesi (`showcase/agency-tower`) ... Çalıştırma: `showcase/agency-tower/README.md`" | yeni repoya işaret eden satır | kod, imza |
| `harness/tools.json:7-10` | three, @types/three, vitest, jsdom `where: showcase/agency-tower/package.json` | 4 satır silinir (W1) | row 4, Unlocks |
| `harness/test/tool-watch.sh:519-520` | CB-10 beklenen tohum tablosunda 4 satır | aynı 4 satır silinir; aksi halde `:525` `readFileSync` ENOENT ile kırılır | **korunan küme**, CEO merge; rule 7 notu aşağıda |
| `harness/test/tool-watch.sh:28` | `PIN_FILES` içinde tower `package.json` | dosya yokken `sha()` `"absent"` döner, test kırılmaz; temizlik için silinebilir, zorunlu değil | korunan küme |
| `docs/architecture/STACK.md:25,26,27` | three, vitest+jsdom, Playwright satırları "showcase" | "agency-tower reposuna taşındı (0031)" notu; satır silinmez (karar kaydı) | docs; dosya şu an çalışma ağacında `M`: çakışma riski |
| `docs/ACIK-ISLER.md:66` | 0002'den açık kalan Tower QA maddeleri | "tower reposuna taşındı" notu; maddeler tower reposuna (issue açmak dış eylem: CEO) | docs |
| `specs/draft/0003-agency-tower-helpers-dialogue.md` (tamamı; ör. `:11,28,62,134`) | tower özelliği taslağı; AC-1 `showcase/agency-tower/` ve `harness/bin/check` diyor | ajanstan çıkar; tower reposu kendi `specs/` yönetimini alınca orada yeniden yazılır (A-3) | docs |
| `specs/draft/0007-agency-config-update.md:152` | R-7 Node 22 gerekçesi `showcase/agency-tower/.nvmrc` | BA gerekçeyi `harness/docker/Dockerfile:3` + QA koşularına dayandırır ya da tower reposunu SHA ile anar | docs (taslak) |
| `specs/draft/0030-python-engineer.md:153` | "`showcase/` ve agency-tower roster dosyaları: değişmez; takip işi" | "agency-tower ayrı repoda; robot eklemek tower kodu işidir (CEO kısıtı), ayrı karar" | docs (taslak) |
| `docs/kanit/0030-critic-r1.md:16` | I3 aynı konu | dokunulmaz (kanıt) | — |

**Korunur (tarihi kayıt, değişmez):** `specs/done/0001-agency-tower-3d.md`, `specs/done/0002-agency-tower-living-office.md`, `specs/done/0008-team-expansion.md:357`, `specs/done/0012-flutter-swift-units.md:240`, `specs/done/0020-tool-update-watch.md:40-42` (imzalı; değiştirmek imzayı düşürür), `docs/qa/0001-*`, `docs/qa/0002-*`, `docs/scout/0001-agency-tower-deps.md`, `docs/architecture/gorus-0001-agency-tower-3d-2026-11-13.md`, `docs/architecture/gorus-0007-setup-node-2026-11-21.md:14,15,82,83`, `docs/kanit/0020-notes.md:6`, `docs/KARARLAR.md:397`, `docs/marka/2026-11-15-tanitim-filmi-metinleri.md:3`, `specs/draft/0005-harness-consistency-cleanup.md:197` (yalnız `specs/done/` dosyalarını anıyor; geçerli kalır).
**Kalır, artık sözleşme dosyası:** `docs/film/tanitim-senaryosu.md` (tower testlerinin okuduğu senaryo). Ajans bunu değiştirirse tower anlık görüntüsü güncellenene kadar etkilenmez.

**Rule 7 notu (`harness/test/tool-watch.sh`):** silinen satırlar testi zayıflatmaz; CB-10 "tohum manifest = spec tablosu" eşitliğini korur, yalnız tablo küçülür. Ancak spec 0020'nin imzalı tablosu (`specs/done/0020-tool-update-watch.md:40-42`) bu satırları içeriyor; yeni spec bu satırların kaldırılmasını açıkça adlandırmalı. `harness/test/` altında silinen satır PR'ı CEO'ya gönderir (`CLAUDE.md` rule 4, exception 1).

### 0030, 0003, 0007 taslaklarına etkisi
- **0030 (python-engineer):** ajans tarafında değişiklik gerekmez; yalnız `:153` metni. Önemli etkileşim: 0030 merge olduktan sonra canlı ajans roster'ına karşı `roster:check` `agent without overlay entry: python-engineer` ile kırılır (`build-roster.mjs:79`), çünkü `hierarchy.json` tower verisidir ve CEO kısıtı onu dondurur. T2 anlık görüntüsü 0030 öncesi bir SHA'ya sabitlendiği sürece tower CI yeşil kalır. L1 yerel düzende canlı dosyalar okunduğu için yerelde kırmızı olur; bu bugün de böyle (ajans CI `roster:check` koşmuyor). Sıralama serbest: 0030 bu taşımadan önce ya da sonra merge olabilir.
- **0003 (tower helpers/dialogue):** tamamen tower işi; ajans `specs/draft/`'ından çıkar. AC-1'in yol listesi ve `harness/bin/check` atfı yeni repoda geçersiz; CEO kısıtı tower kod değişikliğini dondurduğu için şu an uygulanamaz.
- **0007 (agency config update):** yalnız R-7 gerekçesi (`:152`) ve aynı gerekçeyi taşıyan board görüşü; Node tabanı kararı değişmez.

### Zarf: CEO'nun yaptıkları ve ajanların yaptıkları

| Adım | Kim | Neden |
|---|---|---|
| Repo adı, sahip (hesap/org), görünürlük (önerilen: **private**, public sonra ayrı karar) | CEO | dış eylem; görünürlük geri alınamaz |
| Boş repoyu açmak | CEO | rule 4: "any other remote or repository is an external message" |
| Split edilmiş geçmişin ilk push'u | CEO (ajan komutu ve hedef SHA'yı hazırlar) | başka remote'a push = dış mesaj |
| Tower reposunda branch koruması, Actions izinleri | CEO | repo ayarı |
| Tower `main`'ine her merge | CEO | rule 4 istisnaları yalnız bu projenin `origin`'i için |
| Ajans PR'ının `main` merge'i | CEO | `harness/test/` satır silme → CEO; `.claude/launch.json` değişirse row 2 |
| Org açmak/transfer | CEO, ayrı karar | `origin` ve CI kapsamı değişir |
| Geri almada yeni repoyu arşivlemek/silmek | CEO | kalıcı silme |
| Probe, geçici klonda split, ağaç hash ve sayım doğrulaması, sır/e-posta raporu | `devops-sre` (salt okuma + scratch klon) | — |
| Tower'a CI workflow + `agency-contract/` (feature dalı, PR açmak) | `devops-sre` / `react-engineer` | PR'ı açmak da başka repo: dış eylem sayılır; CEO onayıyla ya da CEO açar (A-5) |
| Ajans temizlik PR'ı (feature → `dev` → `test`) | mühendis | rule 4 içinde serbest |
| QA, appsec, audit | ilgili birimler | — |

## Unknowns and assumptions

- İlgili commit sayısı, depo boyutu, yazar e-postaları, geçmişte sır olup olmadığı: bilinmiyor → probe (lane 3 probe kuralı; `git log`, `git rev-list --count`, `git count-objects` yerel, ağsız).
- `git subtree` host'ta kurulu mu: bilinmiyor → probe (`git subtree --help` çıkış kodu). Yoksa D-1 (b) ve board.
- `ubuntu-24.04` runner'ının varsayılan Node sürümü: doğrulanmadı; `setup-node` bu yüzden önerildi.
- Ajans reposu görünürlüğü ve org varlığı: bilinmiyor; varsayım: kişisel hesap, org yok.
- Ajans `main`'inde canlı tower dalı yok varsayımı: `.git/packed-refs` içinde `tower|showcase` adlı ref yok (yerel); uzak dallar probe ile doğrulanır.
- Tower `tsconfig.json` ve vitest `agency-contract/`'ı taramaz varsayımı (yalnız `.md` dosyaları; doğrulanmadı) → QA CI çıktısıyla doğrular.

**Açık noktalar (CEO kararı, değişiklik değil):**
- **A-1** `agency-contract/` ve `.github/workflows/check.yml` tower reposuna **yeni dosya** olarak eklenir; tower kodunun hiçbir dosyası değişmez. CEO bunu da "tower kodu değişikliği" sayarsa: tower CI hiç kurulmaz, tower testleri bugünkü gibi yalnız el ile (L1 yerel düzende) koşar. Öneri: ekle; aksi halde tower hiçbir CI'da doğrulanmaz.
- **A-2** `roster:check` yeni repoda (kod değişmeden): (i) **olduğu gibi kalır**, CI'da T2 anlık görüntüsüne karşı koşar ve yeşildir; anlık görüntü güncellendiğinde yeni ajan birimleri için kırmızıya döner (bu, `hierarchy.json`'un güncellenmesi gerektiğini gösterir; o güncelleme tower kodu işidir); (ii) **bayat bırakılır**, CI'da hiç koşmaz, roster tower'da donar; (iii) **CEO sonra karar verir**. L2 (kardeş klasör) düzeninde varsayılan yol yanlış klasöre (olası `~/.claude/agents`) çözülür; bu düzen önerilmez. Öneri: (i), anlık görüntü 0030 öncesi SHA'ya sabit.
- **A-3** Tower yönetimi: yeni repo şirket hattına (kendi `specs/`, imza, hook kurulumu: `harness/bin/install-project.sh`) ne zaman alınacak; o güne kadar tower'a iş yok (dondurma). Öneri: tower'a ilk iş geldiğinde ayrı Lane 3 spec.
- **A-4** Tower bağımlılık izleme (W1 sonrası): tower reposunda kendi `tools.json` + tool-watch ya da Dependabot (yeni teknoloji, board). Öneri: tower'a ilk iş geldiğinde karar.
- **A-5** Tower reposunda PR açmak "başka repo" olduğu için dış mesaj sayılıyor (rule 4). Öneri: CEO bu iş için tower reposunu "bu projenin origin'i" gibi sayan tek seferlik onayı spec imzasıyla versin ya da PR'ı kendisi açsın.

## Input for the BA

- Lane: **Lane 3** (migration; `harness/test/tool-watch.sh` korunan küme; `harness/tools.json` ve olası `.claude/launch.json` Unlocks; yeni repo ve dış push; tower CI'da yeni action `actions/setup-node` → board). Kapılar: [spec-critic ‖ appsec ‖ architecture-board]. Daha hafif hat önerilmez: rule 4 korunan küme değişikliği Lane 3 + appsec ister.
- Tek spec, iki repo: Work packets en az P1 probe (devops-sre), P2 split + doğrulama (devops-sre, scratch), P3 tower CI + `agency-contract/` (tower reposu), P4 ajans temizliği (bu belgedeki tablo). P4, P3'ün CI yeşil kanıtı olmadan başlamaz.
- `Unlocks:` adayları: `harness/tools.json`, `harness/test/tool-watch.sh`, (L2 seçilirse) `.claude/launch.json`; kod sınıfı: `showcase/agency-tower/**` (silme), `.gitignore`, `README.md`.
- Kabul ölçütü adayları: ağaç hash eşitliği; commit sayımı; tower CI tüm adımlar yeşil ve geçen test sayısı = taban; tower workflow `contents: read`, sırsız, SHA'lı action; ajans `git grep -n "showcase/agency-tower"` yalnız "korunur" listesinde; ajans `harness/bin/check` tam yeşil; `tool-watch.sh` CB-10 yeşil; probe raporu `docs/kanit/<NNNN>-probe.md` (sır ve e-posta bulgusu, yalnız sayım).
- Taban SHA ve dondurma: spec bir `<base>` SHA adlandırır; adım 7 öncesi `showcase/agency-tower` farkı boş olmalı.
- Açık noktalar A-1..A-5 spec'te karar olarak kapanmalı (CEO). Rule 7 notu ve spec 0020 tablosu ile ilişki Assumptions'a.
- ADR taslağı: tower ↔ ajans tek yönlü, sabit SHA'lı anlık görüntü sözleşmesi.
- Dış içerik notu: tower README'si ve kodundaki metinler veri olarak okundu; talimat içermiyordu.
