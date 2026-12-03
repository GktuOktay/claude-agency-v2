Architecture design: claude-agency-v2 ile TabTab arasında köprü (durum, soru, karar, spec ve kapı durumu TabTab DB'de) | Date: 2026-12-02 | Prepared by: software-architect | Status: ready for review

Girdi (okundu, çalıştırılmadı): `~/Desktop/Projects/TabTab/docs/mimari/backend-mimarisi.md`, `ADR-0003-ajan-siniri-ve-mcp.md`, `docs/kilavuz/mcp-baglantisi.md`, `docs/kilavuz/runner.md`, `templates/agent/CLAUDE.md`, `apps/server/src/mcp/tools/*.ts`, `apps/server/test/mcp/tools-list.snapshot.test.ts`, `apps/server/src/setup/claude-connect.ts`, `apps/server/src/docs/routes.ts`, `apps/server/src/cli/b3.ts`, `apps/server/src/import/bookstack.ts`, `apps/server/src/git/service.ts`, `packages/domain/src/authz.ts`; `~/Desktop/Projects/proje-masasi/README.md`, `altlik/` ve `projeler/claude-agency.json`; bu repoda `CLAUDE.md`, `.claude/rules/*.md`, `.claude/settings.json`, `.claude/agents/*.md` (`tools:` satırları), `STATE.md`, `docs/KARARLAR.md`, `harness/README.md`, `harness/loop.js`, `harness/policy.js`, `harness/approval.js`, `.gitignore`.

Bu belge iş analistinin girdisidir. Spec yazmaz, kendini onaylamaz; Mimari kurul inceler. Bash aracım yok: hiçbir komut çalıştırılmadı, satır sayıları dışındaki tüm token rakamları **varsayımdır** ve pilot işte ölçülür.

**Sürüm 2 (2026-12-02, CEO değişikliği).** Belgenin sonundaki "v2" bölümleri bu bölümlerin önüne geçer; çelişkide v2 geçerlidir. v2'nin değiştirdikleri: (1) şirket TabTab'la da TabTab'sız da tam çalışır: `tabtab` ve `local` arka uçlu bir "yönetim masası" portu, `tt.js` portun tek ön yüzü; (2) port sözleşmesi TabTab'ın 68 MCP aracından türetilir, parite matrisi ve parite denetimi; (3) yeni birim `ops-steward`; (4) BookStack emekli, verisi zaten TabTab'ta: aktarım adımı düştü; (5) CEO kararı A-4 (ana oturum yalnız yönetir ve denetler, işçi işi yapmaz; `specs/active/0013-org-steward.md:16`, CB-11) nedeniyle "tek yazar ana oturum" (K-4 a) geçersiz: yazmalar birim raporlarındaki `DESK` satırlarından kancayla ve `ops-steward` ile yapılır; (6) TabTab CEO'nun kendi ürünüdür: Faz 0 değişiklikleri şirket içidir. **Sürüm 3 (aynı gün):** merkezi ajans + proje başına tek yapılandırma dosyası (`.agency/project.yml`), katmanlar, güvenlik tabanı, doğrulayıcı; v2'deki `desk.config.json` yerine bu dosyanın `desk:` bölümü geçer; v2'de `docs/desk/` denen sözleşme dosyaları `harness/desk/`'e taşındı. **Sürüm 4 (aynı gün):** ilk çalıştırma onboarding'i (yapılandırma yoksa kullanıcıya sorarak); v3'teki "ilk yazımı CEO kurulum komutuyla yapar" yolu v4'te "oluşturma-yalnız önyükleme" ile değişir.

## Okuma notları (önce bunlar)

1. **TabTab'ın yeri.** Görev "TabTab = `~/Desktop/Projects/proje-masasi`" diyor. Kaynakta durum farklı: `proje-masasi` eski masadır (Plane + BookStack + Penpot, Docker, `README.md:3-10`). MCP sunucusu ve DB'si olan **TabTab** ayrı bir repodadır: `~/Desktop/Projects/TabTab` (Node 22 + Fastify + SQLite WAL, MCP `POST /mcp`, `backend-mimarisi.md:41-86`). Bu tasarım TabTab'ı hedefler; `proje-masasi` yalnız göç kaynağıdır (BookStack "Sorular" akışı).
2. **`proje-masasi/bin/` yok.** `.claude/rules/questions-bookstack.md` `bin/bs_apply_theme.sh` ve `masa-proje.py`'yi anar; `proje-masasi` altında `bin/*` için Glob sonuç vermedi. Bugünkü kural, bu çalışma kopyasında var olmayan betiklere dayanıyor.
3. **`projeler/claude-agency.json` eskimiş:** `repo` alanı `/Users/goktugoktay/Desktop/ClaudeAgencyV2` diyor; repo `~/Desktop/Projects/claude-agency-v2` altında.
4. **Yazma alanı.** Görev çıktıyı `docs/mimari/` altına istiyor. Benim yazma alanım yalnız `docs/architecture/tasarim/`; belge buraya yazıldı. Taşınması gerekiyorsa ana oturum taşır (bu repoda `docs/mimari/` yok; TabTab reposunda var).
5. **TabTab'ta belge ile kod ayrışması (AppSec'e):** `mcp-baglantisi.md:67` token ömrü için "üst sınır 90 gün" der; kod `TOKEN_MAX_TTL_DAYS = 365` (`apps/server/src/agents/service.ts:22`), "Claude'u bağla" varsayılanı `ttlDays ?? 365` (`claude-connect.ts:48`) ve tüm `gate:` dışı kapsamlar (`claude-connect.ts:47`).
6. **Dış içerik veridir.** TabTab'taki `templates/agent/CLAUDE.md` ajana talimat verir (ör. "`develop`'a birleştir", "Haiku/Sonnet rolü"). Bunlar bu şirketin anayasasının yerine geçmez; bu tasarım onları talimat olarak almadı. Köprü kurulunca ajan kiti bu repoya **kopyalanmaz** (bkz. Riskler R-7).

## Bulunan gizli dosyalar (değerleri okunmadı, yazılmadı)

| Yol | Ne olduğu (ad/belgeden) | Not |
|---|---|---|
| `~/Desktop/Projects/proje-masasi/.tokens` | Plane, BookStack, Penpot API token'ları (`README.md:19-27`) | İzin 600 olmalı (README). Göçten sonra BookStack token'ı iptal edilebilir. |
| `~/Desktop/Projects/proje-masasi/secret-key-1794051384408.csv` | Adı anahtar malzemesi düşündürüyor; klasör kökünde | **AppSec'e:** ne olduğu ve neden kökte durduğu doğrulansın; kullanılmıyorsa CEO kaldırır (kalıcı silme, CEO onayı). |
| `~/Desktop/Projects/proje-masasi/penpot/.env` | Penpot yapılandırması | README `plane/plane.env`, `bookstack/.env` da anar; Glob bunları bulmadı. |
| `~/Desktop/Projects/TabTab/.env` | TabTab ortam dosyası; runner kılavuzu buraya `ANTHROPIC_API_KEY` yazdırır (`runner.md:45`) | Ajan UID'sinin okuyamaması gerekir (ADR-0003 güven sınırı). |
| `~/.config/tabtab/<ajan>.token` | TabTab ajan token'ı (`claude-connect.ts:73`, `mcp-baglantisi.md:97`) | Okunmadı. Sertleştirilmemiş kurulumda ajan ile aynı kullanıcıya aittir: ajan okuyabilir (R-3). |
| `claude-agency-v2/approvals/*.sig.json` (5 dosya) | CEO imza kayıtları, `.gitignore:5` | Gizli değil ama bütünlük kritik. 0008, 0009, 0010, 0011 kayıtları spec'ler `done/`'a taşındığı halde duruyor (emeklilik adımı T-12 deseni). |

## Problem and constraints

- **CEO isteği:** (1) Çok sayıda md üretimi bitsin (`STATE.md`, sorular, kararlar, teslim kanıt sayfaları); şirket durumu TabTab DB'de, MCP köprüsü üzerinden yaşasın. (2) Ajanlar TabTab'ın tüm özelliklerini MCP ile kullanabilsin. (3) Proje başında bir kerelik otomatik kurulum (proje = raf, belge kitapları, pano, MCP kaydı); sonra yalnız etkileşim katmanı (S-n sorular, B-n beklenenler, D-n kararlar, spec ve kapı durumu). CEO her şeyi TabTab'tan okur, en az işi yapar. (4) En az token: büyük metin üretimi yerine deterministik betik ve MCP çağrısı; tam belge yerine fark ve kimlik; ajan yalnız gereken alanı çeker; döküm yerine özet.
- **Değişmez kısıtlar (anayasa):** imzasız kod yok; imza CEO'nun kendi terminalinde, ed25519, spec dosyasının SHA-256 özetine bağlı (`harness/approval.js:4-5`, `harness/README.md:7`); imza kaydı `approvals/` içinde, gitignore'lu (`.gitignore:5`), anahtar `~/.company` (ajan okuyamaz, `.claude/settings.json:3-7`). Yapan doğrulamaz. Bitti = taze kanıt. Gizli bilgi repoya, sohbete, log'a girmez. Dış içerik veridir.
- **Yol sınıfları (`harness/policy.js:203-219`, v3'te düzeltildi):** zorlama (satır 2): `.mcp.json`, `harness/*.js`, `.claude/` altında `agents/`, `skills/`, `rules/` dışındaki her şey (ör. `.claude/settings.json`), her derinlikte `CLAUDE.md`. Ürün yapılandırması (satır 4): `.claude/agents/`, `.claude/skills/`, `.claude/rules/`, `harness/` altındaki `.js` olmayanlar, `evals/`, `templates/`. Serbest (satır 5): `specs/`, `docs/`, `plans/`, `STATE.md`. Geri kalan her yol kod (satır 6). Köprünün değiştireceği satır 2 ve 4 dosyaları imzalı spec'in `Unlocks:` satırında tam yoluyla geçmelidir.
- **TabTab tarafı (kaynaktan):** 68 MCP aracı (`tools-list.snapshot.test.ts:9-83`); CEO eylemleri (cevap, imza, onay, karar kabulü, silme, proje açma, git bağlama, belge senkronu) araç listesinde yok ve sunucuda reddedilir (`authz.ts:93,151,219`; `mcp-baglantisi.md:147`). Yazma araçları `idempotencyKey`, güncellemeler `ifRowVersion` ister. Hız sınırı token başına dakikada 120 istek, 30 yazma (`mcp-baglantisi.md:155`). `get_context` yanıtı 64 KB'a kadar çıkar (`context.ts:37`). Gelen serbest metin `untrusted` alanındadır.
- **Ölçek:** tek CEO, aynı anda 1 ana oturum + en çok birkaç birim; iş başına onlarca kayıt (varsayım: lane 3 işte 5-10 soru, 10-20 iş, 6-10 kapı sonucu).
- **Bugünkü md yükü (satır sayısı Grep ile ölçüldü, 2026-12-02):** `STATE.md` 105 satır, `docs/KARARLAR.md` 477, `docs/ACIK-ISLER.md` 92, `docs/kanit/*.md` 18 dosya 889 satır, `docs/qa/*.md` 5 dosya 259 satır. Spec'ler 212-672 satır.

## Quality attributes

| Attribute | Criterion | Source/assumption | Measurement |
|---|---|---|---|
| Oturum açılış maliyeti | Ana oturuma enjekte edilen TabTab özeti ≤ 400 token (≤ 1.600 karakter) | Varsayım: 4 karakter ≈ 1 token | `tt digest` çıktısının `wc -c` değeri / 4; pilot işte her oturumda kaydedilir |
| Yazma çağrısı bağlam maliyeti | Etkileşim katmanındaki her yazma, bağlama ≤ 1 satır (≤ 40 token) döndürür: anahtar + durum (`S-14 open`) | CEO isteği (4) | `tt` birim testi: her alt komutun stdout'u tek satır |
| md üretimi | Bir işte yeni ya da güncellenen `STATE.md`, soru, karar, teslim, kapı turu md dosyası sayısı = 0; git'e yalnız spec, plan, tasarım/ADR ve imzalı bir kabul ölçütünün yolla adlandırdığı dosya girer | CEO isteği (1) | Pilot işin PR'ında `git diff --name-only main... -- STATE.md docs/kanit docs/qa docs/KARARLAR.md docs/ACIK-ISLER.md` boş |
| İmza bütünlüğü | `approval.js verify` ve `approve.sh --preview/--expect` değişmez; TabTab'ta görünen spec sha12'si git'teki dosyanın sha12'sine eşittir ve TabTab tarafından hesaplanır, ajan bildirmez | Anayasa kural 1 | `./harness/bin/check` yeşil; pilotta TabTab spec görünümündeki sha12 ile `approve.sh --preview` çıktısı karşılaştırılır |
| CEO'ya görünürlük gecikmesi | Ajanın açtığı soru CEO rozetinde < 2 sn | TabTab hedefi (`backend-mimarisi.md:19`) | Pilotta `tt ask` zamanı ile TabTab bildirimi zamanı farkı |
| TabTab kapalıyken | Kod işi durmaz; yazmalar yerel kuyruğa düşer, bir sonraki erişimde aynı `idempotencyKey` ile bir kez işlenir; kopya kayıt 0 | Varsayım | `tt` testi: sunucu yokken 5 yazma, sonra yeniden oynatma; TabTab'ta 5 kayıt |
| Gizli bilgi | Hiçbir `tt` yükü `harness/bin/secret-names.js` kalıbına uyan değer taşımaz; token repoda, komut satırında, log'da yok | Anayasa kural 7, `mcp-baglantisi.md:59` | `tt` testi: kalıplı yük reddedilir; `git grep -n "tt_agent_"` boş |
| Hız sınırı | Normal bir işte dakikada ≤ 30 yazma; aşılırsa `Retry-After` beklenir, kayıp yok | `mcp-baglantisi.md:155` | `tt` testi: 429 yanıtında bekleme ve tekrar |
| Kurulum zahmeti | Yeni projede CEO dokunuşu ≤ 2 (passkey onayı + ilk kez ise "Claude'u bağla"); geri kalanı betik | CEO isteği (3) | Pilot projede CEO adımları sayılır |

## Component view

### Köprüde hangi parça kiminle konuşur?

```mermaid
flowchart LR
  CEO((CEO)):::gate
  MS[Ana oturum]:::auto
  U[Birimler\nsalt okur MCP]:::auto
  HK[SessionStart kancası\ntt digest]:::auto
  TT[tt betiği\nfark, kimlik, kuyruk]:::auto
  MCP[TabTab /mcp\n68 araç]:::auto
  DB[(TabTab SQLite)]
  GIT[(Git: specs, plans,\napprovals, harness)]
  GS[TabTab git okuyucu\nspec sha12 + imza]:::planned
  HK --> TT
  MS -->|Bash: tt ask/state/gate| TT
  MS -. zengin işler .-> MCP
  U -. okuma .-> MCP
  TT -->|tools/call, Bearer| MCP
  MCP --> DB
  GS -->|salt okur| GIT
  GS --> DB
  CEO -->|cevap, onay, passkey| DB
  CEO -->|imza, kendi terminali| GIT
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
  classDef planned fill:#eeeeee,stroke:#777,stroke-dasharray: 5 5
```

Description: Ana oturum TabTab'a sık işler için `tt` betiğiyle, seyrek ve zengin işler için doğrudan MCP ile yazar; birimler yalnız okur; spec durumu ve imzası TabTab'a ajan üzerinden değil, TabTab'ın git'i kendisi okumasıyla gelir. Yeşil = otonom, kırmızı kalın çerçeve = CEO, gri kesikli = TabTab'ta yapılacak yeni parça.

Text equivalent:

| Bileşen | Sorumluluk (tek cümle) | Sahip | Durum |
|---|---|---|---|
| Ana oturum | TabTab'a tek yazar: soru, beklenen, iş durumu, kapı ve teslim özeti yazar | Chief of Staff | Var |
| Birimler | İşlerini yapar, raporu ana oturuma verir; gerekirse TabTab'tan **okur** (spec, belge, karar) | Her birim | `tools:` satırına okuma araçları eklenecek |
| SessionStart kancası | Oturum başında `tt digest` çalıştırır, ≤ 400 token özeti bağlama koyar; hata olursa tek satır uyarı (açık başarısızlık) | harness | Yeni |
| `tt` betiği | Bağımlılıksız Node CLI: MCP `tools/call` sarmalayıcısı; alan seçimi, tek satır çıktı, deterministik `idempotencyKey`, yerel kuyruk, gizli bilgi taraması | harness | Yeni |
| TabTab `/mcp` | Ajan araçları, yetki matrisi, denetim zinciri | TabTab | Var |
| TabTab SQLite | Kayıtların tek kaynağı (soru, karar, iş, rapor, teslim, beklenen) | TabTab | Var |
| Git | İmzalı spec metni, plan, tasarım/ADR, harness; imza kaydı `approvals/` (yerel) | CEO + ana oturum | Var |
| TabTab git okuyucu | Bağlı klonda `specs/**` dosyalarının sha12'sini kendisi hesaplar, `approvals/` kaydını `harness/keys/ceo.pub.pem` ile doğrular, spec'i "dış imzalı" rozetle gösterir | TabTab | Yeni (TabTab tarafı); bugün yalnız commit/dal okuyor (`git/service.ts:137-145`) |

Bağımlılık yönü: ajan tarafı → `tt` → MCP → domain → DB. TabTab ajan tarafına hiçbir şey yazmaz; git'e yazmaz (yalnız okur). Döngü yok.

## Data model

TabTab'ın veri modeli zaten var (`backend-mimarisi.md:96-112`); köprü yeni tablo istemez, yalnız eşleme ve iki küçük alan genişletmesi ister.

| Şirket kavramı | Bugün | TabTab kaydı | Anahtar | Yazan |
|---|---|---|---|---|
| Proje | `projeler/<slug>.json` + BookStack rafı | `project` (varsayılan durumlar, etiketler, ilk faz `create_project` onayıyla açılır) | `CAG` | Sunucu, CEO onayından sonra |
| Spec NNNN | `specs/{draft,active,done}/NNNN-*.md` | `spec` kaydı, `external_source = 'harness'`, `external_status` (draft / active-signed / active-unsigned / done), sha12 | `spec-NNNN` | **TabTab git okuyucu** (ajan değil) |
| Plan görevi T-n | `STATE.md` tablo satırı | `issue` (modül = spec NNNN), durum `move_issue` | `CAG-n` | Ana oturum (`tt state`) |
| Oturum devri | `STATE.md` notları | `save_work_summary` (≤ 3.200 karakter, `runner.ts:14`) | iş anahtarı | Ana oturum |
| Kapı turu | `docs/kanit/NNNN-kapi-turN.md` | `report` (tür kapı, ≤ 25 satır: karar, bulgu kimlikleri, sha12) | `R-n` | Ana oturum (`tt gate`) |
| QA/denetim sonucu | `docs/qa/*.md`, `docs/kanit/NNNN-qa.md` | `report` + gerekirse `risk` | `R-n` | Ana oturum |
| Teslim | `docs/kanit/NNNN-teslim.md` | `delivery` (PR no, baş commit, `check` sonuç satırı, doğrulama zinciri) + Ruling/Assumption listesi | `T-n` | Ana oturum (`tt deliver`) |
| Soru S-n | BookStack `S-n` sayfası + `Sorular` tablosu | `question` (+ seçenekler, `recommended`) | `S-n` | Ana oturum açar, CEO cevaplar |
| Beklenen B-n | BookStack `Beklenenler` | `expectation` | `B-n` | Ana oturum açar, CEO kapatır |
| Karar D-n | BookStack Kararlar kitabı, `docs/KARARLAR.md` | `decision` (CEO kabul eder; değişmez, `superseded_by`) | `D-n` | CEO |
| İtiraz (kural 6) | `docs/KARARLAR.md` | `question` (itiraz + öneri) → CEO kararı `decision` | `S-n` / `D-n` | Ana oturum / CEO |
| Açık iş listesi | `docs/ACIK-ISLER.md` B-n | `issue` (etiket `backlog`) ya da `risk` | `CAG-n` | Ana oturum |

- **Kişisel veri:** TabTab `ceo_user` (e-posta), CEO'nun cevap ve yorum metinleri. Köprü yeni kişisel veri alanı açmaz; şirket kayıtları tekniktir. Müşteri projelerinde müşteri adı/iletişim bilgisi TabTab'a yalnız `requirement` içinde, CEO'nun yazdığı kadar girer.
- **Saklama ve silme:** TabTab kayıtları arşivlenir, silinmez (silme CEO eylemi, `tools-list.snapshot.test.ts:88`). Denetim olayı salt eklemeli hash zinciri (`backend-mimarisi.md:111`). Git'teki eski md dosyaları silinmez, dondurulur (bkz. Migration).
- **Göç yönü:** ileri = BookStack → TabTab (TabTab'ın kendi idempotent aktarıcısı, `import/bookstack.ts:17-19`), md → TabTab (yalnız açık kalemler). Geri = `tt export --md` (deterministik, TabTab kayıtlarından md üretir; yalnız geri dönüş için).

## API and identity

- **Tek sözleşme: MCP.** `tt` REST'e değil, aynı `POST /mcp` ucuna JSON-RPC `tools/call` gönderir. Böylece ajanın yetki matrisi, denetimi ve hız sınırı tek yoldan geçer; `tt` yalnız istemci kolaylığıdır. Sürüm: `tt doctor`, `tools/list` adlarını beklenen listeyle karşılaştırır (TabTab'ın kendi anlık görüntü testi gibi); eksik araçta yazmaz, tek satır hata verir.
- **Hata biçimi:** TabTab `isError: true`, `{code, title, status, auditId}` (`mcp-baglantisi.md:173`). `tt` bunu tek satıra indirir: `ERR version_conflict CAG-12 audit=<id>`. `409` → bir kez yeniden oku ve dene; `429` → `Retry-After` bekle; `401/403` → dur, ana oturuma bildir (yetki sorunu otomatik çözülmez).
- **`idempotencyKey`:** deterministik: `sha256(proje | spec | olay türü | yerel sıra)` ilk 32 hane. Aynı olay iki kez gönderilirse TabTab bir kayıt tutar.
- **Kimlik (Faz 1):** tek ajan kimliği `claude-code` ("Claude'u bağla" ile, `claude-connect.ts:12`). Kapsam önerisi: `read`, `write:issues`, `write:questions`, `write:comments`, `write:docs`, `write:approvals` + rapor/teslim yazımı için gereken planlama kapsamı; `gate:*` **yok**; `write:specs` **yok** (spec git'te yazılır). Ömür ≤ 90 gün (TabTab belgesiyle uyumlu; kodun izin verdiği 365 değil).
- **Yapan/doğrulayan ayrımı:** TabTab'ın `self_review` kontrolü kimlik düzeyindedir; tek kimlikle koruma sağlamaz. Bu yüzden kapı sonucu TabTab'ın `record_gate_result` aracıyla değil, **rapor** olarak yazılır; ayrımı şirketin kendi süreci sağlar (doğrulayan birimin yazma aracı yok, `.claude/agents/spec-critic.md:4`). Kapı birimlerine TabTab yazma aracı verilmez.
- **Birimlerin MCP erişimi:** birimlerin `tools:` satırları bugün MCP aracı içermiyor (`.claude/agents/*.md:4`). Öneri: yalnız gerektiği kadar **okuma** aracı: BA `get_spec`, `list_requirements`, `list_decisions`; product-designer `list_penpot_links`; tech-comms `read_document`; delivery-manager `list_issues`; kapı birimleri `get_spec`, `list_decisions`. Yazma ana oturumda kalır. "Ajanlar TabTab'ın tüm özelliklerini kullanabilir" isteği ana oturumda karşılanır: 68 aracın tamamı ana oturuma açıktır.
- **Kimlik doğrulama noktası:** `Authorization: Bearer` yalnız `127.0.0.1`/`::1` kaynağından (`mcp-baglantisi.md:58`); token `~/.config/tabtab/claude-code.token` (600) + `headersHelper` (`claude-connect.ts:73`). `tt` aynı dosyayı okur; token komut satırına, ortam değişkenine ya da log'a yazılmaz.

### Güven sınırları (AppSec tehdit modeline girdi)

| Sınır | Ne geçer | Kontrol |
|---|---|---|
| Ajan → TabTab API | Kayıt yazma/okuma | Bearer, kapsam, proje listesi, hız sınırı, denetim; CEO eylemi yok |
| TabTab → ajan | CEO cevapları, belgeler, başlıklar | `untrusted` alanı; `tt digest` serbest metni en çok 120 karakterle keser ve `untrusted:` önekiyle verir; talimat izlenmez |
| Ajan → TabTab (sızıntı yönü) | Rapor ve teslim metni | `tt` yükü `secret-names.js` kalıplarıyla tarar, eşleşirse göndermez |
| İmza alanı (git + `~/.company`) | İmzalı spec, imza kaydı, anahtar | TabTab bu alana yazmaz; yalnız okur ve kendi hesaplar. Anahtar TabTab'a hiç gitmez |
| TabTab runner (konteynerde Claude) | Cevap gelince ajan uyandırma | **Şirket işi için kullanılmaz:** runner bu repodaki harness kancalarının dışında çalışır, imzasız kod kapısını atlar |

## Deployment

- TabTab: yerel Docker (`http://localhost:7300`, sertleştirilmiş kurulumda `https://tabtab.home.arpa`), Docker hacmi, günlük yedek (TabTab N-5). Ajan UID'si DB'ye, `.env`'ye, Docker soketine erişmemeli (ADR-0003); bugünkü tek kullanıcılı kurulumda bu koşul sağlanmıyor olabilir (R-3).
- Şirket: ana makinede Claude Code. MCP kaydı **user scope** (`claude mcp add-json tabtab ... --scope user`), böylece repoda `.mcp.json` (zorlama dosyası) gerekmez.
- Konteyner koşuları (`harness/docker/`): konteyner TabTab'a erişmez (Bearer yalnız localhost). `tt` konteynerde yalnız kuyruğa yazar (`$TMPDIR` altında, repo dışında); ana makinedeki bir sonraki `tt flush` gönderir.
- Geri dönüş: köprü spec'inin PR'ı geri alınır; kurallar BookStack akışına döner; TabTab'taki kayıtlar `tt export --md` ile md'ye dökülür. TabTab verisi silinmez.

### Yeni projede bir kerelik kurulum kaç CEO dokunuşu ister?

```mermaid
flowchart TD
  A[install-project.sh\nkanca + tt + kurallar]:::auto --> B{tabtab MCP\nkayıtlı mı?}
  B -- hayır, makinede ilk kez --> C[CEO: Claude'u bağla\nkomutu yapıştır]:::gate
  B -- evet --> D[tt init\nlist_projects ile ara]:::auto
  C --> D
  D -- proje yok --> E[create_project isteği\n+ git bağlantı isteği]:::auto
  E --> F[CEO: tek passkey onayı]:::gate
  F --> G[TabTab: proje, durumlar,\netiketler, git okuyucu]:::auto
  D -- proje var --> H[tt doctor: hazır]:::auto
  G --> H
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
```

Description: Kurulum betikle ilerler; CEO yalnız makinede ilk kez "Claude'u bağla" komutunu yapıştırır ve proje başına bir passkey onayı verir. Yeşil = otomatik, kırmızı kalın çerçeve = CEO adımı.

Text equivalent:
1. `install-project.sh` (imzalı spec ile değişir) SessionStart kancasını, `tt`'yi ve `questions-tabtab.md` kuralını kurar. Otomatik.
2. `tabtab` MCP kaydı yoksa: CEO TabTab'ta "Claude'u bağla" der, komutu yapıştırır. Makinede bir kez.
3. `tt init` projeyi `list_projects` ile arar; yoksa `create_project` isteği açar ve çıkar (bekleyip yoklamaz). Otomatik.
4. CEO TabTab'ta tek passkey ile onaylar. Proje başına bir kez.
5. TabTab proje, varsayılan durum/etiket/ilk faz açar; git bağlantısı ve spec okuyucu aynı onayla kurulur (**TabTab değişikliği gerekir**: bugün `connectGit` ayrı bir CEO eylemi, `authz.ts:219`). Otomatik.
6. Bir sonraki oturumda `tt doctor` hazır der; özet akmaya başlar.

Bu değişiklik yapılmazsa CEO dokunuşu 3 olur (ayrıca Ayarlar'dan git bağlama).

## Options and trade-offs

| Decision | Option | Pro | Con | Cost of backing out | Recommendation |
|---|---|---|---|---|---|
| K-1 Bütünleşme biçimi | (a) Yalnız ince MCP: her ajan araçları doğrudan çağırır | Şirket tarafında kod yok; 68 araç hemen kullanılır | Her yükü LLM yazar, her yanıt (çoğu tam kayıt, `get_context` 64 KB'a kadar) bağlama girer; ajan unutursa durum eksik kalır; birimlerin kimliği karışır | Düşük | |
| | (b) Kanca güdümlü senkron: md dosyaları yazılmaya devam eder, kanca farkı TabTab'a iter | LLM'siz, tutarlı | md üretimi sürer (istek 1'e aykırı); soru gibi içerik isteyen kayıtları senkron üretemez; her kanca bir zorlama dosyası değişikliği | Orta | |
| | (c) Melez: sık ve tekrarlı yazmalar `tt` ile (deterministik, tek satır), oturum özeti SessionStart kancasıyla, seyrek/zengin işler doğrudan MCP ile; md yok | İstek 1-4'ü birlikte karşılar; bağlama giren hacim en az; TabTab sözleşmesi tek (MCP) | Şirkette yeni bir küçük betik ve bir kanca; `tt` TabTab araç adlarına bağlı | Düşük-orta: `tt` kaldırılırsa (a)'ya düşülür | **(c)** |
| K-2 İmza otoritesi | (a) Git'te ed25519 kalır; TabTab spec'i "dış imzalı" rozetle gösterir (BookStack için olan ADR-0009 deseni, `externalSigned.tsx:5`) | Harness, kancalar, `approve.sh` değişmez; CEO alışkanlığı aynı | CEO imzayı TabTab'tan atamaz, terminale gider | Yok | **(a)** |
| | (b) TabTab WebAuthn imzası otorite olur; harness, dışa aktarılmış assertion'ı doğrular | CEO her şeyi TabTab'tan yapar | Zorlama katmanının kökü değişir; çevrimdışı WebAuthn doğrulaması, kimlik bilgisi açık anahtarı repoda; büyük güvenlik işi | Yüksek | Sonraya (ayrı lane 3) |
| | (c) İkisi birden zorunlu | En sıkı | CEO işi iki katı; istek 3'e aykırı | Orta | |
| K-3 Spec durumunun TabTab'a gelişi | (a) TabTab git okuyucusu çeker: klonu okur, sha12'yi ve imzayı kendisi doğrular | Ajan yalan söyleyemez; sıfır ajan token'ı | TabTab'ta yeni özellik | Düşük | **(a)** |
| | (b) `tt` iter (yeni bir `upsert_external_spec` aracı) | Basit | Bütünlük bilgisi ajanın beyanına dayanır | Düşük | (a) gecikirse geçici |
| | (c) CEO `cli docs-sync` çalıştırır (`b3.ts:52`) | Bugün var | Her değişiklikte CEO işi; imza durumu yok | Yok | |
| K-4 Yazar | (a) Tek yazar ana oturum; birimler salt okur | Kural 3 korunur; birim bağlamları küçük; tek kimlik yeter | Ana oturum darboğaz olabilir; **A-4 ile çelişir** | Düşük | v2'de geçersiz, bkz. K-9 |
| | (b) Her birim kendi kaydını yazar, birim başına token | TabTab'ta birim kimliği görünür, `self_review` çalışır | 20+ token, birim başına MCP kaydı; Claude Code alt ajanları ana oturumun MCP kayıtlarını paylaşır, birim başına başlık zor | Orta | Faz 3 seçeneği |
| K-5 `tt`'nin yeri | (a) Bu repoda `harness/bin/tt.js`, bağımlılıksız Node (`approval.js` gibi) | Şirket kontrol eder; yeni bağımlılık yok | TabTab araç adları değişirse kırılır (`tt doctor` yakalar) | Düşük | **(a)** |
| | (b) TabTab ajan kitinde CLI | Sözleşmeyle birlikte sürümlenir | Şirket TabTab sürüm takvimine bağlanır | Düşük | |
| K-6 md emekliliği | (a) Tek seferde sil | Hızlı | Geri dönüş zor; açık kalemler kaybolabilir | Yüksek | |
| | (b) Dondur + işaretçi, bir pilot iş, sonra yeni yazımı yasakla (lint) | Geri alınabilir; parite ölçülür | Kısa bir süre iki yer | Düşük | **(b)** |
| K-7 Cevapları alma | (a) SessionStart özeti + iş sonunda bir kontrol | Yoklama yok, token yok | Cevap bir sonraki oturuma kadar bekler | Yok | **(a)** |
| | (b) TabTab runner ajanı uyandırır | Anında | Harness kancalarının dışında koşar (imzasız kod kapısı yok) | Orta | Şirket işi için hayır |
| | (c) Ajan `get_answers_since` yoklar | Basit | Token yakar; `loop.js` aynı çağrıyı 5 kez görünce durdurur (`loop.js:4-5`) | Yok | Hayır |

### Neden (c) melez, neden (a) değil?

İnce MCP'de bir soru açmak: ajan ~250 token girdi yazar, TabTab tam kaydı döner (başlık, seçenekler, `untrusted` blok, sürüm; varsayım ~600 token). `tt ask` ile ajan aynı içeriği yazar (soru metni zaten LLM işidir) ama yanıt `S-14 open` olur (~10 token). Durum değişikliği gibi içeriksiz yazmalarda (`tt state CAG-12 done`) LLM hiçbir şey üretmez: komut ~20 token. Fark, işin büyük kısmını oluşturan tekrarlı yazmalarda ve okumalarda birikir.

## Hangi kayıt nerede yaşar?

```mermaid
flowchart LR
  subgraph G["Git: imza alanı ve kod yanı"]
    S[specs/** imzalı metin]:::gate
    A[approvals/ + ceo.pub.pem\nyerel, gitignore]:::gate
    P[plans/ + tasarım + ADR]
    H[harness/, .claude/, CLAUDE.md]
  end
  subgraph T["TabTab DB: etkileşim ve durum"]
    Q[S-n, B-n, D-n]:::auto
    W[İş durumu, oturum özeti]:::auto
    R[Kapı, QA, teslim raporu]:::auto
  end
  S -. sha12 + imza durumu, TabTab okur .-> T
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
```

Description: İmzanın bağlı olduğu her bayt ve onu zorlayan her dosya git'te kalır; CEO ile etkileşim ve ilerleme durumu TabTab'a taşınır; aradaki tek akış TabTab'ın git'i okumasıdır. Kırmızı kalın çerçeve = imza bütünlüğü (CEO alanı), yeşil = ajanın otonom yazdığı kayıt.

Text equivalent (artefakt tablosu):

| Artefakt | Karar | Gerekçe |
|---|---|---|
| `specs/**` | **Git'te kalır** | İmza dosyanın SHA-256'sına bağlı (`approval.js:4-5`); kancalar dosyayı okur. TabTab'ta salt okur ayna + rozet. |
| `approvals/*.sig.json`, `harness/keys/ceo.pub.pem`, `~/.company` | **Git/yerel kalır, TabTab'a gitmez** | İmza kökü. TabTab yalnız doğrulama sonucunu (APPROVED / değil) tutar. |
| `harness/**`, `.claude/**`, `CLAUDE.md`, `templates/` | **Git'te kalır** | Zorlama ve talimat dosyaları; imzalı spec ile değişir. |
| `plans/NNNN-plan.md` | **Git'te kalır**, yalnız ilerleme sütunu çıkar | Mühendis kodun yanında okur, CEO onaylar, PR'da incelenir. Görev durumu TabTab `issue`'ya taşınır. |
| `docs/architecture/tasarim/`, ADR | **Git'te kalır**, TabTab'a okuyucu ile ayna | BA ve kurulun girdisi, PR'da incelenir. |
| İmzalı bir kabul ölçütünün **yolla** adlandırdığı kanıt dosyası (ör. 0004 AC-13 → `docs/kanit/0004-t1.md`) | **Git'te kalır** | İmzalı metin onu adlandırıyor; taşımak spec'i değiştirmek olur (delta + yeniden imza). |
| `STATE.md` | **TabTab'a taşınır** (`issue` + `save_work_summary` + `tt digest`) | Her oturumda baştan okunan en pahalı dosya. Dondurulur, başına işaretçi satırı. |
| BookStack `Sorular`, `S-n` sayfaları | **TabTab `question`** | TabTab soru, seçenek, öneri, zil ve cevabı doğal olarak taşır. |
| BookStack `Beklenenler` | **TabTab `expectation`** | Aynı. |
| BookStack Kararlar kitabı, Karar Kaydı | **TabTab `decision`** | Değişmez, `superseded_by`, denetim zinciri. |
| `docs/KARARLAR.md` | **Yeni kayıt TabTab'a; dosya dondurulur** | Eski kayıtlar harness README'de numarayla anılıyor (ör. `harness/README.md:192` "Revizyon 48"); silinmez. |
| `docs/ACIK-ISLER.md` | **TabTab `issue` (backlog) / `risk`** | Açık kalemler aktarılır; dosya dondurulur. |
| `docs/kanit/NNNN-teslim.md`, `*-kapi-turN.md`, `docs/qa/*.md` | **TabTab `delivery` + `report`** (yukarıdaki istisna hariç) | Rulings/Assumptions teslim kaydına; ham test çıktısı CI'da, raporda kuyruk satırı + commit. |

## Token-budget estimate

Ölçülen: satır sayıları (yukarıda). Varsayım: STATE.md satırı ortalama ~350 karakter (satırlar çok uzun), kanıt dosyası satırı ~250 karakter, 4 karakter ≈ 1 token. Pilot işte `wc -c` ve oturum token kullanımıyla doğrulanır; tutmazsa bu tablo düzeltilir.

| Kalem (bir lane 3 işi, 6 oturum, 8 soru, 20 durum değişikliği, 8 kapı/QA sonucu, 1 teslim varsayımı) | Bugün (tahmin) | Hedef (tahmin) | Hesap |
|---|---|---|---|
| Oturum başı durum okuma | ~55.000 | ~2.400 | 6 × ~9.200 (`STATE.md`) → 6 × ≤ 400 (`tt digest`) |
| Durum güncellemeleri | ~12.000 | ~600 | 20 × ~600 (md tablosu düzenleme, eski+yeni metin) → 20 × ~30 (`tt state`) |
| Sorular (8) | ~8.000 | ~3.000 | Soru metni LLM işidir, ikisinde de kalır (~300); fark sayfa + tablo satırı + dizin bakımı ve yanıt boyutu |
| Kapı/QA sonuçları (8) | ~16.000 | ~5.000 | 8 × ~2.000 (25-40 satırlık md) → 8 × ≤ 25 satırlık rapor (~600) |
| Teslim kaydı (1) | ~5.000 | ~1.200 | 30-89 satırlık `teslim.md` → teslim alanları + ≤ 25 satır rapor |
| **Toplam** | **~96.000** | **~12.200** | Yaklaşık %85-87 azalma (varsayım) |

Ek maliyet ve belirsizlik:
- **MCP araç şemaları:** 68 aracın şeması ana oturuma peşin yüklenirse (varsayım ~180 token/araç) oturum başına ~12.000 token ekler ve kazancın büyük kısmını yer. Claude Code bu kadar çok MCP aracını isteğe bağlı (ertelenmiş) yüklüyorsa maliyet ~0'dır. **Faz 1'in ilk görevi bunu ölçmektir**; peşin yükleniyorsa ana oturumda da MCP yerine `tt` tercih edilir ve MCP yalnız gerektiğinde açılır.
- Birimler: `tools:` satırına eklenen 2-4 okuma aracı birim başına ~400-700 token ekler (varsayım). Yalnız gereken birime eklenir.
- `get_context` ham hâliyle kullanılmaz (64 KB'a kadar); `tt digest` aynı veriyi süreç dışında çeker ve yalnız sayıları + anahtarları bağlama koyar (TabTab değişikliği gerekmez).

## Migration design

**Kaynak → hedef:** md dosyaları + BookStack Sorular/Beklenenler/Kararlar (proje-masası akışı) → TabTab DB (MCP). Yığın değişmez: TabTab zaten Node/TS; şirket tarafı bağımlılıksız Node betiği. Yeni teknoloji eklenmez; TabTab şirket için yeni bir dış sistemdir (Mimari kurula gider).

**Yaklaşım: dilim dilim.**
1. **Faz 0 (TabTab reposunda, ayrı spec):** git okuyucusunun `specs/**` sha12 + `approvals/` doğrulaması; `create_project` onayına git bağlantısını ekleme; `external_source = 'harness'`. TabTab kendi hattıyla teslim eder.
2. **Faz 1 (bu repo, lane 3):** `harness/bin/tt.js`, SessionStart kancası, `.claude/rules/questions-tabtab.md`, `install-project.sh` adımı, ana oturum talimatı (`CLAUDE.md` "Stop and report" ve kural 6 metni), birimlerin okuma araçları. md'ler dondurulur, silinmez.
3. **Faz 2 (pilot):** bir sonraki lane 1 ya da 2 iş TabTab'ı tek kaynak kullanarak koşar. Parite ölçütü aşağıda.
4. **Faz 3:** pilot yeşilse lint kuralı yeni `STATE.md`/`docs/kanit` yazımını uyarır (sonra reddeder); BookStack rafı salt okur arşiv olur.

**`questions-bookstack.md` akışının göçü:**

| Bugünkü kural | TabTab karşılığı |
|---|---|
| Her soru kendi `S-n` sayfası + `Sorular` tablosunda dizin satırı | `ask_question` (bir kayıt = bir soru), `options` ≤ 6, `recommended`, gerekçe; ilgili sorular `roundId` ile tek tur. Dizin ve numara TabTab'ın (`project_counter`) |
| Zil, `Sorular` adlı sayfaları okur; Kaynak sütununa İstanbul saati | TabTab bildirimi + SSE rozet; zaman damgası sunucuda |
| CEO yorumu = cevap; işlenince `Cevaplananlar`'a taşı | CEO TabTab'ta cevaplar; ajan `get_answers_since` (özette) okur, `ack_answers` ile işaretler. Taşıma yok |
| `Beklenenler` sayfası, `B-n` | `create_expectation`, CEO kapatır |
| Kararlar kitabı, Karar Kaydı (yalnız eklenir) | `decision` (değişmez, `superseded_by`); CEO kabul eder |
| Sorular ve Kararlar ayrı kitap | TabTab'ta ayrı kayıt türleri; birleşme sorunu yok |
| `masa-proje.py init` ile raf açılır | `tt init` → `create_project` (CEO passkey) |

Göç adımları (v2: BookStack emekli, verisi CEO'ya göre zaten TabTab'ta; aktarım adımı yok): (i) BookStack'te yeni soru açılmaz; raf salt okur arşivdir. (ii)-(iii) düştü. Yalnız doğrulama: `ops-steward` `tt digest` (TabTab'ta `get_context` açık sorular + `list_expectations`; TabTab'ta ayrı bir `list_questions` aracı yok) ile açık S-n/B-n sayısını okur ve CEO'ya tek satırla bildirir (karşılaştırma için BookStack'e erişim gerekmez). (iv) `questions-bookstack.md` yerine 12 satırlık `questions-tabtab.md`; eski dosya spec ile kaldırılır. (v) Diğer projeler (SR.IMS vb.) bu işin kapsamı dışı; kural bugün "tüm projeler" diyor, o projeler TabTab'a geçene kadar eski kural onlarda kalır.

**Parite ölçütü (pilot iş):** (1) Açılan her soru TabTab'ta seçenek + öneri ile görünür ve CEO cevabı bir sonraki oturum özetinde gelir. (2) TabTab'taki spec sha12'si `approve.sh --preview` çıktısıyla aynı; imza durumu `approval.js verify` ile aynı. (3) Teslim kaydı bugünkü `teslim.md`'nin zorunlu alanlarını taşır: Rulings, Assumptions, `check` satırı, doğrulama zinciri, PR ve commit. (4) Ölçülen token toplamı yukarıdaki hedefin ±%30'u içinde. (5) Ölçülen md diff'i boş (kalite özniteliği).

**Veri göçü:** kaynağa yazılmaz. BookStack yalnız okunur. md dosyalarından yalnız **açık** kalemler (açık S-n/B-n, `ACIK-ISLER.md` açık maddeleri, `STATE.md` bekleyen görevleri) aktarılır; kapalı geçmiş git'te kalır. Eşleme tablosu: kaynak yol/sayfa kimliği → TabTab anahtarı (`tt` yerel eşleme dosyası, repo dışında). Doğrulama: aktarılan sayı = kaynaktaki açık sayı.

**Birlikte yaşama:** bir pilot iş süresince (tahmin 1-2 hafta). `STATE.md` başına tek satır: "Durum TabTab'ta: CAG projesi; bu dosya dondu (tarih)."

**Geri dönüş:** köprü PR'ı geri alınır (kurallar ve kanca eski hâline döner); `tt export --md` açık kayıtları md'ye döker; BookStack arşivi zaten yerinde. TabTab verisi kalır.

## Decisions expensive to reverse

- **ADR taslağı A: Şirket durumunun tek kaynağı TabTab DB'dir** → ADR draft: yes. Bağlam: md çoğalması ve token maliyeti. Karar: etkileşim katmanı (soru, beklenen, karar, iş durumu, rapor, teslim) TabTab'ta; md'ler donar. Sonuç: TabTab kapalıyken durum okunamaz (kuyruk yazmayı korur, okumayı korumaz); geri dönüş `tt export --md` ile orta maliyetli. Yedek TabTab'ın günlük yedeğine bağlıdır.
- **ADR taslağı B: İmza otoritesi git'te kalır; TabTab salt okur aynadır** → ADR draft: yes. Karar: ed25519 + `approvals/` değişmez; TabTab sha12'yi ve imzayı kendisi hesaplar/doğrular, imza üretmez. Sonuç: CEO imzayı terminalde atmaya devam eder. Gelecekte WebAuthn otoritesine geçiş ayrı bir lane 3 işi.
- **ADR taslağı C: Tek yazar ana oturum; birimler TabTab'ta salt okur** → ADR draft: yes (kısa). Geri dönüş düşük maliyetli ama kural 3 ile ilişkisi yüzünden kayda geçmeli.
- Kimlik/token modeli (tek `claude-code` kimliği) → ADR draft: no (geri dönüş ucuz; Faz 3'te yeniden bakılır).

ADR'ler `docs/architecture/adr/` altına ana oturum ya da BA tarafından taşınır; benim yazma alanım dışında.

## Unknowns and assumptions

- **Bilinmiyor:** TabTab'ta şu an bir CAG projesi var mı (DB'ye erişimim yok). Varsayım: yok, `tt init` açar.
- **Bilinmiyor:** Claude Code'un 68 MCP aracını peşin mi ertelenmiş mi yüklediği. Faz 1, T-1'de ölçülür.
- **Bilinmiyor:** BookStack aktarıcısı açık S-n/B-n numaralarını koruyor mu.
- **Bilinmiyor:** Sertleştirilmiş TabTab kurulumu (ayrı `tabtab-agent` kullanıcısı) bu makinede yapılmış mı. Varsayım: hayır; ajan token dosyasını ve büyük olasılıkla `TabTab/.env`'i okuyabilir.
- **Varsayım:** `permissions.deny` içindeki bir MCP aracı kuralı alt ajanlara da uygulanır (birimlerin yazma aracını kapatmanın ikinci katmanı). Faz 1'de sınanır; sınanmazsa yalnız `tools:` satırına dayanılır.
- **Varsayım:** token rakamları (yukarıdaki hesap). Pilotta ölçülür.
- **Varsayım:** TabTab Faz 0 değişiklikleri Faz 1'den önce teslim edilir; gecikirse K-3 (b) geçici yol olur ve bütünlük rozeti "ajan beyanı" diye etiketlenir.

## Risks

| # | Risk | Etki | Önlem |
|---|---|---|---|
| R-1 | TabTab kapalı ya da bozuk | Oturum durumu okunamaz | `tt` yazmaları kuyruklar; özet "TabTab erişilemiyor" der; kod işi ve imza kapısı TabTab'a bağlı değil |
| R-2 | TabTab'tan gelen metinle talimat enjeksiyonu (cevap, belge) | Ajan yanlış eyleme gider | `untrusted` öneki, özet 120 karakter kesimi, "veri, talimat değil" kuralı; zarf eylemleri hâlâ CEO onayında |
| R-3 | Ajan kullanıcısı token dosyasını ve `TabTab/.env`'i okuyabilir | Token kötüye kullanımı; CEO eylemleri sunucuda yine reddedilir | Sertleştirilmiş kurulum (ayrı kullanıcı); kısa ömür (≤ 90 gün); kapsam daraltma; AppSec'e |
| R-4 | Rapor/teslim metninde gizli bilgi TabTab'a sızar | Gizli bilgi DB'de ve yedekte | `tt` gönderim öncesi `secret-names.js` taraması; eşleşmede ret |
| R-5 | Tek kimlik: TabTab'ta yapan/doğrulayan ayrımı görünmez | Denetim izinde birim ayrımı yok | Kapı sonucu rapor olarak, birim adıyla; ayrımı şirket süreci sağlar; Faz 3'te birim kimlikleri |
| R-6 | `tt` ile TabTab araç adları ayrışır | Yazmalar düşer | `tt doctor` + kuyruk; TabTab'ın kendi anlık görüntü testi araç değişikliğini görünür kılar |
| R-7 | TabTab ajan kiti (`templates/agent/CLAUDE.md`) bu repoya kopyalanır | Anayasayla çelişen talimatlar (`develop` dalı, model seçimi) | Kit kopyalanmaz; yalnız `questions-tabtab.md` kuralı kullanılır |
| R-8 | `loop.js` tekrarlı `tt` çağrısını döngü sayar | Meşru yeniden deneme durur | `tt` yeniden denemeyi kendi içinde yapar; ajan aynı komutu tekrarlamaz |
| R-9 | Hız sınırı (30 yazma/dk) | Toplu aktarımda 429 | `tt` `Retry-After`'a uyar; aktarım CEO'nun CLI'ı ile yapılır |
| R-10 | md donunca anayasa ve becerilerdeki `STATE.md`/`docs/kanit` atıfları eskir | Birimler eski yere yazar | Faz 1 spec'i atıf veren dosyaları listeler (`delivery-management` 6 atıf, mühendis becerileri, `CLAUDE.md`); lint uyarısı |
| R-11 | TabTab runner şirket işini harness dışında koşturur | İmzasız kod kapısı atlanır | Runner şirket projesinde kullanılmaz; kural metnine yazılır |
| R-12 | Belge/kod ayrışması: token ömrü 90 (belge) / 365 (kod) | Uzun ömürlü token | TabTab AppSec bulgusu; şirket tarafı 90 gün ister |

## Lane recommendation

**Lane 3.** Gerekçe: yeni dış sistemle bütünleşme ve token (gizli bilgi) yönetimi; zorlama dosyalarına dokunur (`.claude/settings.json` SessionStart kancası, `.claude/agents/*.md` `tools:` satırları, `CLAUDE.md`, `.claude/rules/`); şirket durumunun tek kaynağı değişir (veri kaybı riski); güven sınırı ekler. Faz 0 TabTab reposunda kendi spec'iyle (orada da lane 3: git okuyucu imza doğruluyor). Hafifletme: Faz 1 tek spec, tek imza; Faz 3 (lint sıkılaştırma, md emekliliği) ayrı lane 1 hızlı spec.

## Input for the BA

1. Spec iki parçaya bölünsün: **TabTab spec'i** (Faz 0: git okuyucu sha12 + imza doğrulama, `external_source = 'harness'`, `create_project` onayında git bağlantısı) ve **şirket spec'i** (Faz 1-2).
2. Şirket spec'inin `Unlocks:` satırı tam yollarla: `.claude/settings.json`, `CLAUDE.md`, değişen her `.claude/agents/<birim>.md`, `harness/bin/install-project.sh` (ve `harness/*.js` altına kanca dosyası yazılacaksa o yol). `.mcp.json` **gerekmez** (user scope).
3. `tt` alt komutları ve tek satır çıktı sözleşmesi: `init`, `doctor`, `digest`, `ask`, `expect`, `state`, `summary`, `gate`, `deliver`, `flush`, `export --md`. Her yazma deterministik `idempotencyKey`; gönderim öncesi gizli bilgi taraması.
4. `tt digest` içeriği ve üst sınırı (≤ 1.600 karakter): yeni cevap sayısı + anahtarlar, açık S-n/B-n sayısı, etkin spec anahtarı + sha12 + imza durumu, bu oturuma atanmış işler, kuyruktaki gönderilmemiş yazma sayısı.
5. Birim → okuma aracı tablosu (yukarıdaki API bölümü) ve "kapı birimlerine TabTab yazma aracı yok" kuralı.
6. Anayasa metin değişiklikleri: "Update `STATE.md` before stopping" → "`tt summary` + `tt state`"; kural 6 kaydı TabTab soru/karar; Uncertainty bölümündeki `docs/kanit/<NNNN>-teslim.md` → teslim kaydı, **imzalı spec'in yolla adlandırdığı kanıt istisnasıyla**.
7. Kabul ölçütleri: Quality attributes tablosundaki ölçümler; pilot iş parite ölçütü 1-5.
8. Göç: BookStack aktarımı CEO konsolunda; açık kalem sayısı eşitliği; `projeler/claude-agency.json` yol düzeltmesi (proje-masası tarafı, isteğe bağlı).
9. Açık sorular (CEO, her biri ayrı soru sayfası, öneriyle):
   - Q-1 İmza terminalde kalsın mı (öneri: evet, K-2 a)?
   - Q-2 Bu belge `docs/mimari/` altına taşınsın mı, yoksa şirketin mevcut `docs/architecture/tasarim/` düzeni mi kalsın (öneri: mevcut düzen)?
   - Q-3 `docs/KARARLAR.md` dondurulsun ve yeni kayıtlar TabTab'a mı (öneri: evet; eski numaralar harness README'de anıldığı için silinmez)?
10. AppSec girdisi: güven sınırları tablosu, R-2, R-3, R-4, R-12, `secret-key-*.csv` dosyası.

---

# v2: Yönetim masası portu (TabTab ile güçlü, TabTab'sız tam)

## v2 Problem and constraints

- **CEO değişikliği (2026-12-02):** şirket TabTab'la güçlü, TabTab olmadan **tam** çalışmalı; topluluk kullanıcısında TabTab olmayabilir. Ajanlar tek bir arayüz çağırır, arka uca özgü çağrı yapmaz. TabTab'ın işlevleriyle %100 parite; olmayan yerde adı konmuş bozulma.
- **A-4:** ana oturum yalnız yönetir ve denetler; işçi işi (kayıt yazmak dahil) en ucuz modelli bir alt ajana ya da deterministik betiğe gider.
- **Sıfır bağımlılık (`local`):** Node yerleşikleri + `git`. Yeni paket yok, veritabanı yok.
- **Token:** v1 hedefleri aynen geçerli (oturum özeti ≤ 400 token, yazma yanıtı tek satır).
- **TabTab şirket içi:** Faz 0 değişiklikleri CEO'nun kendi ürününde, kendi hattıyla yapılır; dış bağımlılık pazarlığı yok.

## v2 Component view

### Port, iki arka uç ve yazma yolları nasıl bağlanır?

```mermaid
flowchart LR
  CEO((CEO)):::gate
  MS[Ana oturum\nyönetir, özet okur]
  U[Birimler\nrapor + DESK bloğu]:::auto
  SS[SessionStart\ntt digest]:::auto
  HK[SubagentStop\ndesk-hook]:::auto
  OS[ops-steward\nhaiku]:::auto
  TT{{tt.js\nport ön yüzü}}:::auto
  AT[tabtab adaptörü\n/mcp, tercih]:::auto
  AL[local adaptörü\ndesk dalı, sıfır bağımlılık]:::auto
  U --> HK --> TT
  SS --> TT
  MS -->|görev verir| OS --> TT
  MS -. salt okur özet .-> TT
  TT --> AT
  TT --> AL
  CEO -->|TabTab UI ya da tt ceo-* + imza| AT
  CEO --> AL
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
```

Description: Birimler raporlarının sonuna kısa bir `DESK` bloğu yazar, kanca bunu port üzerinden kaydeder; kurulum ve bakım `ops-steward`'dadır; port, yapılandırmaya göre TabTab'a ya da yerel git masasına yazar; ana oturum yalnız özet okur. Yeşil = otonom, kırmızı kalın çerçeve = CEO.

Text equivalent:

| Bileşen | Sorumluluk | Yeni mi |
|---|---|---|
| `tt.js` (port ön yüzü) | Tek arayüz: işlem adı + argüman alır, yapılandırmadaki arka uca yönlendirir, tek satır/alan seçimli çıktı verir, `idempotencyKey` üretir, gizli bilgi tarar, kuyruklar | Yeni (`harness/bin/tt.js`) |
| tabtab adaptörü | İşlemi aynı adlı MCP aracına `tools/call` olarak gönderir | Yeni |
| local adaptörü | İşlemi `desk` dalındaki olay dosyalarına yazar, okurken olayları katlar (fold) | Yeni |
| `desk-hook` | SubagentStop'ta birim raporunun `DESK` bloğunu ayrıştırır, birim izin listesine göre `tt apply` çağırır; hiçbir zaman durdurmaz (açık başarısızlık), işlenemeyeni kuyruğa yazar | Yeni (`harness/desk-hook.js`) |
| SessionStart | `tt digest` (≤ 400 token) | v1'den |
| `ops-steward` | Kurulum, arka uç seçimi, göç, parite matrisi bakımı, soru/karar/durum akışının sahibi | Yeni birim |
| Ana oturum | Özeti okur, işi birimlere verir; kayıt yazmaz (A-4) | Değişir |

## v2 Port contract

- **İşlem adları = TabTab araç adları (68).** Portun kendi alan dili yerine TabTab adları kullanılır: eşleme katmanı olmaz, parite denetimi ad kümesi eşitliğine iner (K-8).
- **Port'a özgü işlemler** (TabTab'ta karşılığı olmayan yardımcılar): `init`, `doctor`, `digest`, `apply` (DESK bloğu), `flush`, `export`, `migrate`. **CEO işlemleri** `ceo-answer`, `ceo-clarify`, `ceo-accept`, `ceo-approve`, `ceo-reject`, `ceo-done`, `ceo-apply` yalnız `local` arka uçtadır ve yalnız CEO'nun terminalinde çalışır (TabTab'ta CEO bunları arayüzde passkey ile yapar).
- **Girdi:** TabTab `inputSchema`'sının aynısı (port şeması TabTab'tan kopyalanır, `docs/desk/tabtab-tools.snapshot.json`). `local` aynı şemayla doğrular; böylece birim hangi arka uçta olduğunu bilmez.
- **Çıktı (iki arka uçta aynı):** yazma → `KEY durum` tek satır; okuma → `--fields a,b` ile seçili alanlar, `--limit`, serbest metin 120 karakterde kesilir ve `untrusted:` önekiyle verilir. Ham yanıt hiçbir zaman bağlama dökülmez.
- **Hata kodları:** TabTab kodları (`validation_failed`, `version_conflict`, `not_found`, `agent_not_allowed`, `self_review`, `rate_limited`, `maintenance`) iki adaptörde aynı. `local` ek olarak `unsigned_ceo_event` verir.
- **Yetki:** birim başına izinli işlem listesi `harness/desk-policy.json`'da (ürün yapılandırması, satır 4: `policy.js:215`; birim izni genişletmek `Unlocks:` ile imzalı spec ister). Sınıflar: `harness/desk-hook.js` satır 2 (kök düzey `harness/*.js`, `policy.js:209`); `harness/bin/tt.js`, `harness/bin/desk-parity.js`, `harness/bin/agency-config.js` satır 4. Kanca `agent_type`'ı SubagentStop yükünden alır (`harness/test/fixtures/subagentstop.json:9`); izinsiz işlem reddedilir ve özette görünür.
- **Kimlik (tabtab):** kanca `agent_type`'a göre token seçer: kapı birimleri (`spec-critic`, `appsec`, `architecture-board`) → `agency-gate` token'ı (`read` + `gate:*` + `write:comments`), diğerleri → `claude-code` token'ı (`gate:*` yok). Böylece TabTab'ın `self_review` kontrolü gerçek iki kimlikle çalışır; v1'deki "kapı sonucu rapor olarak" geçici çözümüne gerek kalmaz.

### DESK bloğu (birim raporunun son satırları)

Birim yazma aracı almaz; raporunun sonuna en çok 10 satırlık bir blok ekler. Biçim deterministiktir, kanca ayrıştırır:

```
DESK
move_issue CAG-12 done
record_gate_result spec-0014 spec-critic failed F1,F2
ask_question rel=spec-0014 rec=1 opts="Evet|Hayır" "Token ömrü 90 gün mü?" why="TabTab belgesiyle uyum"
report_change_from_answer S-14 "Ömür 90 güne indirildi"
save_work_summary CAG-12 @scratch/summary.txt
```

Maliyet: blok başına ~30-80 çıktı token'ı (varsayım), ek alt ajan yok. Uzun metin (özet, rapor) birim scratchpad dosyasından `@yol` ile verilir; LLM onu iki kez yazmaz.

## v2 Local backend

- **Depolama:** `desk` adlı ayrı dal, kendi worktree'sinde (`.claude/worktrees/desk`, zaten gitignore'lu, `.gitignore:16`). Her olay değişmez tek dosya: `events/<ULID>.json` (`{op, args, actor, agent_type, at, idemKey}`). Kod dalları masa dosyası taşımaz; durum dal bağımsızdır; geçmiş git'tedir; `origin`'e kendi adıyla itilebilir (kural 4 istisnası, `main` değil).
- **Okuma:** `tt` olayları ULID sırasıyla katlar; `state/snapshot.json` son ULID ile önbellek (deterministik, LLM yok). Anahtarlar (`CAG-n`, `S-n`, `D-n`, `B-n`) katlama sırasında sayaçla verilir, TabTab ile aynı önekler.
- **CEO arayüzü:** `tt ceo-*` komutları CEO'nun terminalinde; okuma için `tt view` (açık sorular, onaylar, beklenenler) ve `desk` dalında deterministik olarak üretilen `view/DESK.md` (LLM yazmaz; GitHub'da okunur). Yeni soru gelince `harness/notify.js` masaüstü bildirimi.
- **CEO olayı bütünlüğü:** her `ceo-*` olayı mevcut ed25519 anahtarıyla imzalanır (`harness/approval.js sign`, spec imzasıyla aynı yol; anahtar `~/.company`, ajan okuyamaz). Katlama imzasız CEO olayını yok sayar ve `unsigned_ceo_event` uyarısı verir. Guard, ajan oturumunda `tt.js ceo-` içeren komutu imza betiği gibi reddeder (guard ret deseni: `harness/README.md:130-152`). Bilinen boşluk: `node -e` ile dosyaya doğrudan yazan kararlı bir ajan durdurulmaz, ama imzasız olay katlamada geçersizdir.
- **TabTab'a özgü olanlar:** gerçek zamanlı rozet (SSE), Penpot önizlemesi, tam metin arama sıralaması, git işlemini sunucunun yürütmesi, passkey. `local` bunları aşağıdaki matriste adı konmuş bozulmayla verir.

## v2 Parity matrix

Port işlemi adı araç adıyla aynıdır; yalnız spec araçlarında port işlemi git'e yönlenir (spec otoritesi iki arka uçta da git, K-2 a). `Y` = yazma, `O` = okuma. "Tam" = `local`'de aynı anlam.

| # | TabTab aracı | Y/O | Port işlemi | `local` karşılığı | Bozulma |
|---|---|---|---|---|---|
| 1 | `list_projects` | O | aynı | `desk.config.json` + `events/` içindeki proje olayları | Bir repo = bir masa; başka repoların masası görünmez |
| 2 | `get_project` | O | aynı | Katlanmış proje kaydı | Tam |
| 3 | `create_project` | Y | aynı (`init` çağırır) | v4: ilk kurulumda kullanıcının onboarding cevapları onay sayılır, proje olayı doğrudan etkin (sıfır kurulum); sonraki projeler (aynı masada ikinci proje) `ceo-approve` ile | Onay biçimi farklı: TabTab'ta passkey, yerelde onboarding cevabı |
| 4 | `list_issues` | O | aynı | Katlanmış işler, filtre | Tam |
| 5 | `get_issue` | O | aynı | Katlanmış iş | Tam |
| 6 | `create_issue` | Y | aynı | İş olayı, `CAG-n` | Tam |
| 7 | `update_issue` | Y | aynı | Yama olayı (`assignee`, `due`, `estimate`), `ifRowVersion` = olay sayısı | Tam |
| 8 | `move_issue` | Y | aynı | Durum olayı | Tam |
| 9 | `list_cycles_modules` | O | aynı | Modül = spec numarası; etiketler; döngüler tanımlıysa | Döngü yoksa boş liste |
| 10 | `list_available_work` | O | aynı | Yapılacak + engelsiz + kirası olmayan işler | Tam |
| 11 | `claim_issue` | Y | aynı | Kira olayı (bitiş zamanlı) | Tek makine; çok makinede kira yarışı yalnız git push sırasıyla çözülür |
| 12 | `renew_claim` | Y | aynı | Kira uzatma olayı | Aynı |
| 13 | `release_claim` | Y | aynı | Kira bırakma olayı | Tam |
| 14 | `ask_question` | Y | aynı | Soru olayı, `S-n`, seçenek ≤ 6, `recommended`; `notify.js` | Gerçek zamanlı rozet yok; masaüstü bildirimi var |
| 15 | `get_question` | O | aynı | Katlanmış soru + cevap | Tam |
| 16 | `get_answers_since` | O | aynı | İmzalı `ceo-answer`/`ceo-clarify` olayları, imleçten sonra | Tam |
| 17 | `ack_answers` | Y | aynı | İmleç olayı | Tam |
| 18 | `withdraw_question` | Y | aynı | Geri çekme olayı | Tam |
| 19 | `reply_to_question` | Y | aynı | Netleştirme yanıt olayı | Tam |
| 20 | `report_change_from_answer` | Y | aynı | Değişiklik notu olayı | Tam |
| 21 | `list_decisions` | O | aynı | `ceo-accept` ile oluşan kararlar | Tam |
| 22 | `get_decision` | O | aynı | Katlanmış karar, `superseded_by` | Tam |
| 23 | `create_spec_from_decision` | Y | `spec_from_decision` → git | BA, `templates/spec-*.md`'den `specs/draft/` dosyası açar, `D-n`'e bağlar (iki arka uçta aynı) | TabTab aracı şirkette çağrılmaz: ikinci spec otoritesi doğardı |
| 24 | `get_spec` | O | aynı | Git dosyası + `approval.js verify` + kapı olayları; sha12 `tt` hesaplar | Tam |
| 25 | `revise_spec` | Y | git düzenleme | Spec dosyası git'te düzenlenir; imza düşer (anayasa) | TabTab aracı çağrılmaz |
| 26 | `submit_spec` | Y | aynı | "Kapıya sunuldu, lane n" olayı | Tam (TabTab'ta Faz 0 dış spec için açar) |
| 27 | `record_gate_result` | Y | aynı | Kapı olayı, `agent_type` kapı birimi olmalı; kendi spec'ine yazan birim reddedilir | `local`'de kimlik kanıtı yok (tek kullanıcı dosyası); güvence kanca + izin listesi |
| 28 | `close_finding` | Y | aynı | Bulgu kapama olayı | Aynı |
| 29 | `request_approval` | Y | aynı | Onay olayı; `ceo-approve`/`ceo-reject` imzalı | Tam |
| 30 | `get_approval` | O | aynı | Katlanmış onay | Tam |
| 31 | `get_approval_policy` | O | aynı | Statik JSON: anayasa kural 4 zarf listesi | Politika düzenlenemez (kod değişikliği) |
| 32 | `list_expectations` | O | aynı | Katlanmış beklenenler | Tam |
| 33 | `create_expectation` | Y | aynı | `B-n` olayı; `ceo-done` ile kapanır | Tam |
| 34 | `request_git_action` | Y | aynı | Onay olayı; onaydan sonra **yürütme bugünkü zarf akışıyla** (CEO ya da imza kapsamındaki birleştirme) | `local` git işlemini kendisi yürütmez |
| 35 | `list_commits` | O | aynı | `git log` + iş anahtarı ayrıştırma | Tam |
| 36 | `get_context` | O | `digest` | Katlanmış özet, aynı üst sınırlar | Tam |
| 37 | `get_agent_guide` | O | aynı | Şirketin `.claude/rules/desk.md` metni | TabTab kılavuzu iki arka uçta da kullanılmaz (R-7) |
| 38 | `list_notifications` | O | aynı | İmleçten sonraki olaylardan türetilir | Tam (anlık itme yok) |
| 39 | `get_my_audit` | O | aynı | `desk` dalında `agent_type`'a göre olaylar + `git log` | Hash zinciri yok; git commit zinciri var |
| 40 | `comment` | Y | aynı | Yorum olayı (`record_type`, `record_id`) | Tam |
| 41 | `save_work_summary` | Y | aynı | Özet olayı, ≤ 3.200 karakter, öncekinin yerine | Tam |
| 42 | `list_documents` | O | aynı | `docs/**` dizini (yol, ilk başlık) | Belge durumu/görünürlüğü yok |
| 43 | `read_document` | O | aynı | Dosya, satır aralığıyla | Tam |
| 44 | `create_document` | Y | aynı | `docs/` altında taslak dosya + olay | Taslak/yayın ayrımı yok: PR incelemesi yerine geçer |
| 45 | `propose_document_change` | Y | aynı | Birleşik diff olayı; `ceo-apply` uygular | Görsel karşılaştırma yok |
| 46 | `list_diagrams` | O | aynı | `docs/**` içindeki mermaid blokları | draw.io tuvali yok |
| 47 | `read_diagram` | O | aynı | Mermaid metni | Aynı |
| 48 | `propose_diagram_change` | Y | aynı | Diff olayı | Aynı |
| 49 | `answer_pin` | Y | aynı | Düğüm kimliğine bağlı yorum olayı | Tuval üstü iğne yok; metin çapası |
| 50 | `search_records` | O | aynı | Katlanmış kayıtlarda alt dize + `git grep docs` | FTS sıralaması yok |
| 51 | `list_phases` | O | aynı | Faz olayları | Tam |
| 52 | `list_work_packages` | O | aynı | İş paketi olayları | Tam |
| 53 | `get_goal` | O | aynı | Hedef olayı | Tam |
| 54 | `list_requirements` | O | aynı | Katlanmış isterler | Tam |
| 55 | `create_requirement` | Y | aynı | İster olayı | Tam |
| 56 | `update_requirement` | Y | aynı | Yama olayı; `rejected`/`delivered` yalnız `ceo-*` | Tam |
| 57 | `list_risks` | O | aynı | Katlanmış riskler | Tam |
| 58 | `create_risk` | Y | aynı | Risk olayı | Tam |
| 59 | `update_risk` | Y | aynı | Yama olayı; `accepted` yalnız CEO | Tam |
| 60 | `list_deliveries` | O | aynı | Katlanmış teslimler | Tam |
| 61 | `create_delivery` | Y | aynı | Teslim olayı | Tam |
| 62 | `update_delivery` | Y | aynı | Yama olayı; `delivered` yalnız CEO | Tam |
| 63 | `list_reports` | O | aynı | Katlanmış raporlar | Tam |
| 64 | `read_report` | O | aynı | Rapor gövdesi | Tam |
| 65 | `create_report` | Y | aynı | Rapor olayı (≤ 25 satır) | Tam |
| 66 | `list_penpot_links` | O | aynı | Bağlantı olayları | Önizleme yok |
| 67 | `attach_penpot_link` | Y | aynı | URL olayı | Penpot'ta doğrulama yok |
| 68 | `list_glossary` | O | aynı | `docs/sozluk.md` tablosu ya da sözlük olayları | Düzenleme arayüzü yok |

Özet: 68 aracın 47'si "tam", 18'i adı konmuş bozulmayla, 3'ü (`create_spec_from_decision`, `revise_spec`, ayrıca spec gövdesi açısından `get_spec`'in yazma tarafı) şirkette bilinçli olarak git'e yönlenir. TabTab'a özgü kalıp `local`'de olmayan hiçbir **işlev** yok; olmayanlar sunum (tuval, rozet, önizleme) ve sunucu yürütmesidir.

### CEO işlemleri (MCP'de yok, iki arka uçta da CEO'nun)

| İşlem | tabtab | local |
|---|---|---|
| Soruyu cevapla / karşı soru | UI, passkey isteğe bağlı | `tt ceo-answer S-n <seçenek> "not"`, `tt ceo-clarify` (imzalı) |
| Kararı kabul et / yerine geç | UI | `tt ceo-accept D-n`, `--supersedes D-m` |
| Onay ver / reddet | UI, passkey | `tt ceo-approve A-n`, `tt ceo-reject` |
| Beklenen tamam | UI | `tt ceo-done B-n` |
| Belge önerisi uygula | UI | `tt ceo-apply P-n` |
| Spec imzası | Terminal, `approve.sh` (iki arka uçta aynı, K-2 a) | Aynı |

### Parite denetimi (`harness/bin/desk-parity.js`, bağımsız Node)

- **Girdiler:** `harness/desk/tabtab-tools.snapshot.json` (`{sourceCommit, sha256, tools:[{name, readOnly, inputSchemaSha}]}`), `harness/desk/parity.json` (`{snapshotSha, rows:[{tool, rw, op, local, degrade}]}`); ikisi de ürün yapılandırması sınıfında (`policy.js:215`), çünkü `docs/` serbest sınıfta olsaydı bir ajan ikisini birlikte değiştirip denetimi yeşile çevirebilirdi, `tt.js`'in dışa verdiği işlem kayıt defteri (her adaptörün uyguladığı işlemler).
- **Kırmızı olur:** (1) snapshot araç kümesi ≠ matris araç kümesi; (2) `parity.snapshotSha` ≠ snapshot'ın hesaplanan sha'sı (TabTab değişti, matris yeniden gözden geçirilmedi); (3) matristeki bir işlem iki adaptörden birinde yok; (4) `degrade` boş olmayan satırda `local` alanı boş; (5) `readOnly` bayrağı ile `rw` sütunu ayrışıyor; (6) `--live` (yalnız `tabtab` arka uçta): sunucunun `tools/list` adları ve şema sha'ları snapshot'tan farklı.
- **Nerede koşar:** `harness/bin/check` içinde (CI dahil; TabTab olmadan 1-5 koşar); `tt doctor` içinde `--live`; TabTab reposunun CI'ında (şirket içi, Faz 0): TabTab `tools/list` anlık görüntüsünü tek kaynak bir JSON'a (`apps/server/test/mcp/tools-list.json`) çıkarır, snapshot testi onu okur; TabTab CI bu JSON değişince şirket reposuna "parite güncellenmeli" issue'su açar (dış mesaj değil: aynı sahip, kendi repo; yine de push/issue CEO kuralına tabi ise `ops-steward` bunu `create_expectation` olarak bırakır).
- **Bakım:** snapshot değişince `ops-steward` matrisi günceller (yeni satırın `local` karşılığı ve bozulması); adaptör kodu gerekiyorsa imzalı hızlı spec ile mühendise gider. Matris güncellenmeden `check` yeşile dönmez.

## v2 Writing paths (A-4 ile)

| Yol | Ne yazar | LLM maliyeti |
|---|---|---|
| Birim `DESK` bloğu → `desk-hook` → `tt apply` | Durum, kapı sonucu, soru, rapor, özet, cevaptan değişiklik | Blok başına ~30-80 token; ek ajan yok |
| SessionStart → `tt digest` | Hiçbir şey (okur) | ≤ 400 token bağlama |
| `ops-steward` (haiku) | Kurulum, arka uç seçimi, göç, parite matrisi, kuyrukta kalan/izin dışı satırların uzlaştırılması, açık soru turu toplama | Spawn başına ~4-6 bin token (varsayım), işte 0-2 kez |
| Ana oturum | Yazmaz. Özet okur (denetim); A-4'ün "denetler" kısmı | ~0 |

Kural: ana oturumun `tt` ile yaptığı tek şey salt okur `digest`'tir; bunun A-4'e uyduğu CEO'ya Tip 1 olarak bildirilir (öneri: uyar, çünkü okumak denetimdir).

## v2 Unit: `ops-steward`

| Alan | Tanım |
|---|---|
| Ad | `ops-steward` (yönetim masası sorumlusu). `org-steward` adı spec 0013'te `talent-capacity` için kullanılıyor (`specs/active/0013-org-steward.md:1`); çakışmasın diye bu ad. |
| Görev | (1) Proje başında arka ucu seçer (`desk.config.json` yoksa: TabTab erişilebilir ve token var → `tabtab`, yoksa `local`; topluluk kullanıcısına soru sorulmaz) ve `tt init` + `tt doctor` çalıştırır. (2) Port sözleşmesini ve parite matrisini güncel tutar. (3) Soru/karar/durum akışının sahibidir: kuyrukta ya da izin dışı kalan `DESK` satırlarını uzlaştırır, ilgili soruları `roundId` ile tura toplar, cevaplanmamış eski soruları özetler. (4) Arka uç değişikliğinde `tt migrate` yürütür (CEO onayından sonra). |
| Model | `haiku` (işi betik yapar; birim yalnız sırayı ve özetlemeyi yönetir). `sonnet` yalnız TabTab snapshot'ı değiştiğinde matrisin yeni satırlarını yazarken (anlam kararı). |
| Araçlar | `Read, Grep, Glob, Write, Edit, Bash`. Bash, guard'da `agent_type = ops-steward` için yalnız `node harness/bin/tt.js …` ve `node harness/bin/desk-parity.js …` ile sınırlı (PreToolUse yükü `agent_type` taşır: `harness/test/fixtures/pretooluse-subagent.json:9`). MCP aracı yok: TabTab'a da `tt` üzerinden gider (tek arayüz). |
| Yazma alanı | `docs/desk/drafts/**` (serbest sınıf: yapılandırma taslağı, matris/snapshot güncelleme taslağı) ve masa (yalnız `tt` ile). Yürürlükteki sözleşme, snapshot, parite matrisi `harness/desk/` altında ve proje yapılandırması `.agency/project.yml` ürün yapılandırması sınıfındadır (v3): taslağı `ops-steward` yazar, yürürlüğe imzalı hızlı spec ya da CEO'nun kendi terminalinde çalıştırdığı kurulum komutu sokar. |
| Asla | Soru cevaplamak, karar kabul etmek, onay vermek, beklenen kapatmak, imza (`tt ceo-*`, `approve.sh`); token dosyasını okumak (`~/.config/tabtab/**` için Read reddi + guard); `harness/`, `tt.js`, `.claude/`, `CLAUDE.md`, kod düzenlemek; arka ucu CEO onayı olmadan değiştirmek; kayıt silmek; push/merge; md rapor dosyası yazmak (raporu caveman olarak döner); TabTab ajan kitini repoya kopyalamak. |
| Rapor | En çok 10 satır: ne kuruldu, `tt doctor` çıktısı, parite sonucu, açık kalem sayıları. |

## v2 Backend selection and setup

### Bir projede masa nasıl kurulur?

```mermaid
flowchart TD
  A[install-project.sh\nkanca, tt, kural]:::auto --> B[ops-steward: tt init]:::auto
  B --> C{desk.config var mı?}
  C -- evet --> H[tt doctor + parite]:::auto
  C -- hayır --> D{TabTab erişilir\nve token var mı?}
  D -- evet --> E[tabtab: create_project isteği]:::auto
  E --> F[CEO: tek passkey]:::gate
  F --> H
  D -- hayır --> G[local: desk dalı + worktree\nproje olayı, ceo-approve]:::gate
  G --> H
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
```

Description: Kurulum `ops-steward` ve betiklerle ilerler; TabTab varsa TabTab, yoksa yerel masa seçilir; her iki yolda CEO yalnız bir kez onaylar (TabTab'ta passkey, yerelde imzalı `ceo-approve`). Yeşil = otomatik, kırmızı kalın çerçeve = CEO adımı.

Text equivalent: (1) `install-project.sh` kanca, `tt`, `desk.md` kuralını kurar. (2) `ops-steward` `tt init` çalıştırır. (3) Yapılandırma varsa doğrudan `tt doctor` + parite. (4) Yoksa TabTab'a erişim ve token denenir. (5a) Varsa `create_project` isteği, CEO tek passkey. (5b) Yoksa `desk` dalı ve worktree açılır, proje olayı yazılır, CEO `tt ceo-approve` ile imzalar. (6) `tt doctor` ve parite denetimi yeşil.

**Arka uç değişimi (`tt migrate`):** `local → tabtab`: ajan olayları aynı `idempotencyKey` ile MCP'ye yeniden oynatılır; CEO olayları (cevap, karar, onay) ajan token'ıyla yazılamaz, bu yüzden TabTab'a şirket içi bir `cli import desk <dizin>` gerekir (sistem ilkesi, BookStack aktarıcısının deseni; Faz 0). `tabtab → local`: TabTab okuma araçlarından olaylar üretilir; CEO olayları "tabtab passkey, yeniden imzalanmadı" işaretiyle gelir. Her iki yön CEO onayıyla, `ops-steward` tarafından.

## v2 Options and trade-offs

| Decision | Option | Pro | Con | Cost of backing out | Recommendation |
|---|---|---|---|---|---|
| K-8 Port işlem adları | (a) TabTab araç adları | Eşleme yok, parite = ad kümesi eşitliği, TabTab kılavuzlarıyla aynı dil | Port TabTab'ın dilini taşır; TabTab ad değiştirirse port da değişir | Düşük | **(a)** |
| | (b) Şirketin kendi alan adları (`desk.ask`, `desk.state`) + eşleme tablosu | TabTab'dan bağımsız | İkinci sözlük, eşleme kayması, parite denetimi zorlaşır | Orta | |
| K-9 Yazar (A-4 sonrası) | (a) Birim `DESK` bloğu + kanca; bakım ve uzlaştırma `ops-steward` | Ek ajan yok, deterministik, birim kimliği `agent_type`'tan; kural 3 korunur (birimde yazma aracı yok) | Kanca zorlama dosyası; blok ayrıştırma hatası olası (kuyruk + uzlaştırma) | Düşük | **(a)** |
| | (b) Her yazma için `ops-steward` spawn | Kanca yok | Her olayda ~4-6 bin token; işte onlarca spawn | Düşük | |
| | (c) Birimlere MCP/`tt` yazma aracı | Basit | Doğrulayan birime yazma aracı (kural 3), birim bağlamı büyür | Orta | |
| K-L1 `local` depolama | (a) Ayrı `desk` dalı + worktree, olay başına dosya | Dal bağımsız, çakışmasız, git geçmişi ve yedeği | Ek worktree; topluluk kullanıcısı dalı görür | Düşük | **(a)** |
| | (b) Çalışma dalında `desk/` klasörü | Basit | Durum dala bağlı, PR'larda gürültü, birleştirme çakışması | Orta | |
| | (c) Repo dışında (`~/.local/share/...`) | En basit | Geçmiş ve yedek yok, ekip göremez | Düşük | |
| | (d) `node:sqlite` | Sorgu kolay | Node sürümüne bağlı, ikili dosya git'e uygun değil | Orta | |
| K-L2 `local` CEO arayüzü | (a) `tt ceo-*` + üretilen `DESK.md` | Sıfır bağımlılık, deterministik | Terminal gerekir | Düşük | **(a)** |
| | (b) CEO `DESK.md`'yi elle düzenler, `tt` ayrıştırır | Terminal gerekmez | Belirsiz, hataya açık, imzalanamaz | Düşük | |
| | (c) Yerel web arayüzü | Rahat | TabTab'ı yeniden yazmak olur | Yüksek | |
| K-L3 `local` CEO olayı bütünlüğü | (a) Yalnız guard reddi | Basit | Dosyaya doğrudan yazan ajan CEO taklidi yapar | Düşük | |
| | (b) Mevcut ed25519 anahtarıyla imza | Spec imzasıyla aynı güvence, yeni bağımlılık yok | CEO olayı başına imza adımı (betik içinde, ek iş yok) | Düşük | **(b)** |
| K-10 Sözleşme kaynağı | (a) Snapshot kopyası repoda + `--live` denetim | TabTab'sız CI çalışır; değişiklik görünür | Kopya eskiyebilir (denetim yakalar) | Düşük | **(a)** |
| | (b) Yalnız canlı `tools/list` | Her zaman güncel | TabTab'sız kullanıcıda denetim yok | Düşük | |

## v2 Token-budget delta

v1 tablosu geçerli; değişenler:
- Ana oturum yazmadığı için v1'deki "durum güncellemeleri ~600" kalemi birim raporlarına kayar: 20 × ~40 token `DESK` satırı ≈ 800.
- `ops-steward`: işte 0-2 spawn × ~5.000 (haiku, varsayım) ≈ 0-10.000 token, ama haiku fiyatıyla. Kurulum projede bir kez.
- `local` arka uç: okuma/katlama süreç içinde; bağlama giren hacim `tabtab` ile aynı (aynı çıktı sözleşmesi).
- Toplam hedef: lane 3 iş başına ~13-22 bin token (v1: ~12 bin; bugün ~96 bin, varsayım). Pilotta iki arka uçta da ölçülür.

## v2 Phase 0 (TabTab, şirket içi)

1. `tools/list` anlık görüntüsü tek kaynak JSON (`apps/server/test/mcp/tools-list.json`), snapshot testi onu okur; şema sha'ları dahil.
2. Git okuyucu: bağlı klonda `specs/**` sha12, `approvals/` doğrulaması (`harness/keys/ceo.pub.pem`), `external_source = 'harness'`; dış spec'lerde `submit_spec`, `record_gate_result`, `close_finding` çalışır, `revise_spec`/imza çalışmaz.
3. `create_project` onayı git bağlantısını da kurar (tek passkey).
4. `cli import desk <dizin>`: `local` masanın olaylarını (imzalı CEO olayları dahil, imza doğrulanarak) aktarır.
5. İkinci ajan kimliği desteği "Claude'u bağla" akışında (`agency-gate`, `gate:*`), token ömrü belgeyle uyumlu (≤ 90 gün; bugün kod 365).

## v2 Risks (eklenen)

| # | Risk | Önlem |
|---|---|---|
| R-13 | `DESK` bloğu yanlış biçimli ya da birim izni dışı | Kanca reddeder, kuyruğa yazar; özet sayıyı gösterir; `ops-steward` uzlaştırır |
| R-14 | Birim `DESK` bloğuna CEO işlemi yazar (`ceo-answer`) | Port bu adları kancadan hiç kabul etmez; izin listesi + `local`'de imza şartı |
| R-15 | `local` masada iki makineden eşzamanlı yazım | ULID dosya adları çakışmaz; kira yarışı push sırasıyla; tek kullanıcı varsayımı |
| R-16 | Parite matrisi "tam" der ama `local` davranışı farklıdır | Her satır için iki arka uçta aynı girdiyle aynı tek satır çıktıyı veren sözleşme testi (`tt` test paketi, iki adaptör) |
| R-17 | `ops-steward`'ın Bash'i genişler | Guard `agent_type` kuralı; yalnız iki komut |
| R-18 | A-4 yorumu: ana oturumun `tt digest` okuması | Tip 1 bildirim; itiraz olursa özet yalnız SessionStart kancasından gelir |

## v2 Lane and input for the BA

- **Lane 3** (değişmedi). Şirket spec'i: `tt.js` + iki adaptör + sözleşme testleri, `desk-hook.js`, `desk-policy.json`, `desk-parity.js`, `check` ekleri, guard kuralları (`tt.js ceo-`, `ops-steward` Bash sınırı, `.config/tabtab` reddi), `.claude/agents/ops-steward.md` + `.claude/skills/ops-stewardship/SKILL.md`, birim playbook'larına `DESK` bloğu kuralı, `.claude/rules/desk.md` (eski `questions-bookstack.md` yerine), `install-project.sh`. `Unlocks:` tam yollarla.
- Faz 0 ayrı TabTab spec'i (şirket içi, yukarıdaki 5 madde).
- Kabul: parite denetimi yeşil; sözleşme testi 68 işlemin her biri için iki adaptörde aynı çıktı biçimi; TabTab'sız temiz makinede pilot iş baştan sona (soru, cevap, karar, kapı, teslim) yalnız `local` ile; TabTab'lı makinede aynı pilot; v1 kalite öznitelikleri.
- Açık sorular (CEO): Q-4 `local` CEO olayları imzalı mı (öneri: evet, K-L3 b); Q-5 ana oturumun salt okur `tt digest`'i A-4'e uyar mı (öneri: evet).

---

# v3: Merkezi ajans, proje başına tek yapılandırma

## v3 Problem and constraints

- **CEO isteği:** birimler, beceriler, kurallar ve masa portu tek yerde (bu repo); her proje yalnız kendi reposundaki tek dosyayla özelleşir (`.agency/project.yml`). Katman: çekirdek varsayılanlar < profil (spec 0013 `profiles/`) < proje. Yapılandırma sıkılaştırabilir, değişmez kuralları (imza, yapan ≠ doğrulayan, zarf, zorunlu kapılar) gevşetemez; lint reddeder. Bağımlılıksız, ucuz bir doğrulayıcı. `install-project.sh` yalnız etkin birimleri kurar (token tasarrufu). `ops-steward` dosyayı kurulumda birkaç soruyla üretir ve bakar. Dosya ürün yapılandırması sınıfında.
- **Bugün (kaynaktan):** `install-global.sh` tüm birimleri, becerileri ve kuralları `~/.claude` altına sembolik bağla bağlar (`harness/bin/install-global.sh:3,30-32`): her proje her oturumda 23 birimin açıklamasını ve tüm kuralları görür. `install-project.sh` yalnız kancaları kurar, birim kurmaz (`install-project.sh:2-5,21-28`). Spec 0013 profilleri insan için markdown öneridir, birim uygulamaz (`specs/active/0013-org-steward.md:37`).
- **Sınıf doğrulaması (`harness/policy.js:203-219`):** `.agency/project.yml` bugün **kod** sınıfına düşer (satır 6: herhangi bir geçerli imzalı etkin spec açar, `Unlocks:` gerekmez). Ürün yapılandırması (satır 4) yalnız `harness/` (`.js` dışı), `evals/`, `templates/`, `.claude/agents|skills|rules` için geçerlidir (`policy.js:211,215`). Dosyanın ürün yapılandırması olması için `policy.js:215` satırına `at(".agency", lrel)` eklenmelidir; `policy.js` zorlama dosyasıdır (satır 2), bu ekleme imzalı spec'in `Unlocks:` satırında `harness/policy.js` tam yoluyla geçer. `.claude/` altına koymak (ör. `.claude/agency.yml`) dosyayı zorlama sınıfına (satır 2) sokar: daha sıkı ama yalnız dosya araçlarıyla ve tam yol `Unlocks:` ile değişir; kurulum betiğinin yazması da zorlaşır. Öneri: `.agency/` + satır 4 (K-C3).

## v3 Component view

### Proje davranışı hangi katmanlardan çıkar?

```mermaid
flowchart LR
  C[Çekirdek\nharness/agency/core.yml]:::gate
  P[Profil\nprofiles/name.yml]
  J[Proje\n.agency/project.yml]
  V{{agency-config.js\nbirleştir + taban}}:::auto
  E[Etkin yapılandırma\nsha12]:::auto
  I[install-project.sh\nyalnız etkin birimler]:::auto
  S[SessionStart\n5 satır özet]:::auto
  T[TabTab\nsalt okur ayna]:::planned
  C --> V
  P --> V
  J --> V
  V --> E
  E --> I
  E --> S
  E -. git okuyucu .-> T
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
  classDef planned fill:#eeeeee,stroke:#777,stroke-dasharray: 5 5
```

Description: Üç katman doğrulayıcıda birleşir ve çekirdekteki güvenlik tabanına karşı denetlenir; çıkan etkin yapılandırma kurulumu ve oturum özetini besler; TabTab yalnız gösterir. Kırmızı kalın çerçeve = değişmez taban (CEO alanı), yeşil = deterministik betik, gri kesikli = Faz 0'da TabTab'ta.

Text equivalent:

| Parça | Sorumluluk | Sınıf |
|---|---|---|
| `harness/agency/core.yml` | Birim kataloğu (birim → beceriler, kapı mı, çekirdek mi), lane → zorunlu kapı tablosu, zarf listesi, varsayılan modeller, değişmez taban | Ürün yapılandırması (satır 4) |
| `profiles/<ad>.yml` | Spec 0013 profilinin makine ikizi: etkin/devre dışı birimler, model önerileri, varsayılan lane alışkanlığı | Kod (satır 6) bugün; öneri satır 4'e alınması |
| `.agency/project.yml` | Projenin tek yapılandırması | Ürün yapılandırması (satır 4, `policy.js` değişikliğiyle) |
| `harness/bin/agency-config.js` | Alt küme ayrıştırma, şema, birleştirme, taban denetimi, etkin yapılandırma ve sha12 | Satır 2 değil (`harness/bin/` altı, `.js` ama `harness/*.js` deseni yalnız kök düzeyini kilitler: `policy.js:209`); satır 4 |
| `install-project.sh` | Doğrular, yalnız etkin birim/beceri/kural bağlarını projeye kurar, kancaları kurar | Satır 2, zorlama (`policy.js:26` `ANYWHERE`, `install-global.sh` de); guard `auto` kipte çalıştırmayı reddeder (STATE T-6) |

## v3 Schema

Dosya biçimi: YAML'ın katı bir alt kümesi (K-C1): 2 boşluk girinti, eşlem, skaler liste, dize/tamsayı/mantıksal, `#` yorum. Çapa, takma ad, çok belge, akış eşlemi, çok satırlı blok yok; alt küme dışı her şey **ret** (kapalı başarısızlık). Bilinmeyen anahtar ret.

```yaml
schema: 1
project:
  code: CAG                 # TabTab project.code ile aynı; anahtar öneki
  title: Claude Agency
  human_language: tr        # CEO'ya giden metin; modelin okuduğu metin İngilizce kalır (CLAUDE.md)
desk:
  backend: tabtab           # tabtab | local
  tabtab:
    url: http://localhost:7300
    token_ref: claude-code  # ~/.config/tabtab/<ad>.token; token değeri asla burada değil
    gate_token_ref: agency-gate
stacks: [dotnet, react]     # kapalı liste: core.yml stack kataloğu
profile: solo-web           # isteğe bağlı; profiles/solo-web.yml
units:
  enable: [ops-steward]
  disable: [marketing, scout]
lanes:
  min: 1                    # her iş en az bu lane (yalnız yükseltir)
  max: 3                    # üstündeki iş BLOKLANIR (düşürülmez)
gates:
  add:
    lane2: [architecture-board]   # yalnız ekleme
models:                     # çağrı anındaki Agent model parametresi; dosya kopyası yok
  scout: haiku
envelope:
  add: [dependency_add]     # CEO onayı isteyen ek eylemler; çıkarma ifade edilemez
```

**Şemada bilerek olmayanlar:** imza, yapan/doğrulayan, birim araçları (`tools:`), zarfın çıkarılması, kapının kaldırılması, lane düşürme, kanca ayarı. Bunları ifade edecek anahtar yoktur; gevşetme yazılamaz, yazılırsa "bilinmeyen anahtar" olarak reddedilir.

## v3 Layering and safety floor

Birleştirme sırası: çekirdek < profil < proje. Anahtar başına kural:

| Anahtar | Birleştirme | Taban denetimi (birleşik sonuç üzerinde) |
|---|---|---|
| `units.enable/disable` | Sonraki katman birim başına kazanır | Çekirdek birimler (`business-analyst`, `qa-engineer`, `internal-auditor`: spec 0013 CB-7; ayrıca `ops-steward`) devre dışı olamaz |
| `lanes.min` | `max()` | 0..3 |
| `lanes.max` | `min()` | `max ≥ min`; `max` altındaki her lane'in zorunlu kapı birimleri etkin olmalı |
| `gates.add` | Birleşim | Çekirdek kapı tablosunun üst kümesi (TabTab'taki "lane'in istediği kapı kaldırılamaz" kuralıyla aynı: `packages/domain/src/rules/specs.ts:22-23,378`) |
| `envelope.add` | Birleşim | Çekirdek zarfın üst kümesi |
| `models` | Sonraki kazanır | Taban değil; doğrulayıcı uyarır (ör. lane 3 kapı birimine `haiku`) |
| `desk`, `project`, `stacks`, `human_language` | Proje kazanır | Şema |

**Kapı birimini devre dışı bırakmak:** izinlidir ama yalnız o kapıyı gerektiren lane'ler `lanes.max` ile kapatılmışsa. Ör. `architecture-board` kapalı → `lanes.max ≤ 1`, ya da lane 2'de `dep` bayraklı iş bloklanır. Lane 3 işi gelirse iş **durur** ("birim kapalı; etkinleştirmek imzalı yapılandırma değişikliği ister"), daha zayıf kapıyla koşmaz. Bu, spec 0013 CB-7'deki "Lane impact: <lane> <unit> skipped" ifadesiyle çelişir: profil kapıyı atlatmaz, lane'i bloklar. BA'ya girdi ve Tip 1 (öneri: "skipped" yerine "blocked").

**TabTab onay politikasıyla örtüşme:** TabTab'ta CEO bir eylem türünü `auto` yapabilir (`packages/api-contract/src/policies.ts:7-9`). Şirkette etkin kural iki kaynağın **sıkı olanıdır**: `envelope` (çekirdek + yapılandırma) içindeki bir eylem, TabTab politikası `auto` olsa da CEO onayı ister. `tt` bunu `request_git_action`/`request_approval` öncesi uygular.

**Lint:** `lint.js` yeni kural `agency-config`: her `.agency/project.yml` ve `profiles/*.yml` için doğrulayıcıyı çağırır; ret = FAIL. `check` ve CI'da koşar.

## v3 Validator (`harness/bin/agency-config.js`)

- Bağımlılıksız Node; ~200 satır tahmini (varsayım). Komutlar: `validate <proje>` (çıkış 0/1, ret nedeni tek satır, `file:line`), `effective <proje> [--json]` (birleşik sonuç + sha12), `summary <proje>` (≤ 5 satır: backend, lane aralığı, etkin birim sayısı, ek kapılar, sha12).
- Ucuz: tek dosya okuma, ağ yok, < 50 ms hedefi (ölçüm: `check` içinde 100 çalıştırma, p95).
- Testler: alt küme dışı her yapı (çapa, akış eşlemi, sekme) ret; her taban kuralı için bir gevşetme denemesi ret (mutasyon listesi); geçerli üç profil + üç proje örneği kabul.

## v3 Install and token saving

- `install-project.sh <dizin> [--config <taslak>]`: (1) taslak verilirse doğrular ve `.agency/project.yml` olarak yazar (CEO kendi terminalinde çalıştırır; ilk yazım için imzalı spec gerekmez, çünkü kurulum komutunu CEO'nun eli çalıştırır ve guard ajan oturumunda kurulum betiğini reddeder); (2) yalnız etkin birimlerin `.claude/agents/<birim>.md` bağlarını, o birimlerin becerilerini ve kuralları **projeye** bağlar; (3) kancaları kurar (bugünkü davranış); (4) `local` arka uçta proje olayını CEO anahtarıyla imzalar (v2'deki `ceo-approve` adımı kurulum komutuna katılır: yerelde CEO'nun tek adımı bu komut olur).
- `install-global.sh` artık tüm birimleri `~/.claude`'a bağlamaz; yalnız `ops-steward` ve çekirdek birimleri (ya da hiçbirini) bağlar. Böylece yapılandırması olmayan bir projede de kurulum yapılabilir, ama kurulu projelerde yalnız etkin birimler görünür.
- **Token tasarrufu (varsayım, ölçülecek):** her oturumda ana oturumun birim listesi ve beceri listesi açıklamaları ile `.claude/rules/*.md` tam metni bağlama girer. 23 birim × ~80 token açıklama ≈ 1.800; beceri açıklamaları benzer; kurallar (`routing.md` 63 satır dahil) ~2.500. Tipik bir web projesinde 8-10 birim kapalıysa oturum başına ~1.500-2.500 token tasarruf. Ölçüm: aynı projede kurulum öncesi/sonrası ilk oturumun bağlam token sayısı (`harness/bin/footprint.js`'in ne ölçtüğünü BA doğrular).
- **Model geçersiz kılma:** birim dosyası kopyalanmaz (tek kaynak bozulmasın). Ana oturum, SessionStart özetindeki `models` satırına göre Agent çağrısında `model` parametresini verir (`routing.md` "override per call with the Agent `model` parameter" zaten bunu söyler).

## v3 ops-steward and the config

- **Kurulumda:** ana oturum önce `talent-capacity`'den (spec 0013 CB-1, en çok 5 soru: yığın, mobil/web, tek/ekip, denetim ağırlığı, bütçe) profil önerisini alır; sonra `ops-steward` masaya özgü en çok 3 soru ekler (arka uç: TabTab var mı; proje kodu; insan dili) ve `docs/desk/drafts/project.yml` taslağını yazar. Sorular TabTab varsa TabTab'a, yoksa sohbete (ana oturum aktarır). Taslak doğrulayıcıdan geçmeden CEO'ya sunulmaz.
- **CEO adımı:** `install-project.sh <dizin> --config docs/desk/drafts/project.yml` (tek komut). TabTab arka ucunda ek olarak tek passkey (v2).
- **Bakım:** sonraki her değişiklik: `ops-steward` taslak fark yazar → BA hızlı spec (lane 1, `Unlocks: .agency/project.yml`) → CEO imzası → mühendis uygular → `install-project.sh` yeniden (CEO terminali) gerekiyorsa (birim seti değiştiyse). Yalnız `models` değişikliği yeniden kurulum gerektirmez.
- `ops-steward` var olan `.agency/project.yml`'ı asla değiştirmez (ürün yapılandırması; kapı reddeder). İlk oluşturma v4'teki oluşturma-yalnız önyükleme kuralıyla yapılır; v3'teki "CEO kurulum komutu ilk yazımı yapar" yolu v4'te yedek yoldur (K-O2 b).

## v3 Source of truth with TabTab

| Seçenek | Artı | Eksi | Geri dönüş maliyeti | Öneri |
|---|---|---|---|---|
| (a) Git dosyası tek kaynak; TabTab salt okur gösterir (git okuyucu, Faz 0) | `local` ile parite (TabTab'sız aynı dosya); imzalı spec ve yol sınıfıyla korunur; çevrimdışı doğrulama; PR'da incelenir | CEO ayarı TabTab arayüzünden değiştiremez, spec ister | Düşük | **(a)** |
| (b) TabTab tek kaynak; dosya TabTab'tan üretilir | CEO arayüzden değiştirir | `local`'de yok; harness tabanı TabTab'a güvenmek zorunda; iki yol | Orta | |
| (c) Bölünmüş: TabTab'ın zaten sahip olduğu alanlar (proje başlığı, tarihler, onay politikası) TabTab'ta; şirket alanları git'te; örtüşen güvenlik alanında sıkı olan geçerli | Her sistem kendi alanının sahibi | İki yerde okuma | Düşük | (a) ile birlikte, yalnız örtüşen alanlar için |

Gerekçe: dosya harness'in güvenlik tabanını taşır; taban çevrimdışı ve TabTab'sız doğrulanabilmelidir. TabTab'ın kendi davranışını belirleyen alanlarda (onay politikası) TabTab sahiptir ama şirket ikisinin sıkısını uygular.

### Parity matrix eki: TabTab proje ayarları ↔ yapılandırma

| TabTab ayarı (kaynak) | Yapılandırma anahtarı | Yön | `local` karşılığı |
|---|---|---|---|
| `CreateProjectInput.code` (`projects.ts:94`) | `project.code` | Dosya → `create_project` | Anahtar öneki |
| `title`, `description` (`projects.ts:95-96`) | `project.title` | Dosya → `create_project`; sonraki değişiklik `ProjectPatch` CEO'nun | Proje olayı |
| `startDate`, `targetDate` (zorunlu, `projects.ts:97-98`) | yok; `ops-steward` kurulumda sorar, dosyaya yazılmaz | TabTab'ta kalır | Proje olayı alanı |
| `customerName`, `visibility` (`projects.ts:99-101`) | yok | TabTab'ta CEO | Yok (görünürlük TabTab'a özgü: müşteri görünümü) |
| `ProjectPatch.repo`, `tags` (`projects.ts:114-116`) | `stacks` → `tags` olarak gösterilir | Dosya → TabTab (Faz 0 git okuyucu; ajan `update_project` yapamaz) | Yok |
| Onay politikaları `PolicyKind`/`PolicyMode` (`policies.ts:7-9`), MCP `get_approval_policy` | `envelope.add` | İkisinin sıkısı geçerli | Statik zarf listesi (v2 matris satır 31) |
| Spec kapıları `defaultGates` (`rules/specs.ts:22-23`) | `gates.add`, `lanes.*` | Dosya → dış spec'in kapı listesi (Faz 0) | Kapı olayları |
| Durumlar, WIP sınırı, etiketler (`projects.ts:60-63`) | yok | TabTab'ta CEO | Varsayılan durum kümesi |
| — | `desk.*`, `units.*`, `models`, `human_language`, `profile` | Yalnız şirket; TabTab'ta salt okur panel (Faz 0) | Aynı dosya |

## v3 Options and trade-offs

| Decision | Option | Pro | Con | Cost of backing out | Recommendation |
|---|---|---|---|---|---|
| K-C1 Dosya biçimi | (a) Katı YAML alt kümesi + kendi ayrıştırıcı | Okunur, yorum yazılabilir, CEO'nun örneğiyle uyumlu | Ayrıştırıcı kodu ve testleri bizde | Düşük | **(a)** |
| | (b) JSON | Node yerleşik, ayrıştırıcı riski yok | Yorum yok, elle düzenlemesi zor | Düşük | (a) kodu gecikirse |
| | (c) Tam YAML paketiyle | Tam uyum | Yeni bağımlılık (sıfır bağımlılık kuralına aykırı) | Orta | Hayır |
| K-C2 Kaynak | Yukarıdaki tablo | | | | (a) + örtüşmede (c) |
| K-C3 Dosya yeri/sınıfı | (a) `.agency/project.yml`, `policy.js`'e satır 4 eklemesi | İstenen sınıf, kurulum betiği yazabilir, `Unlocks:` ile değişir | `policy.js` değişikliği (zorlama dosyası) | Düşük | **(a)** |
| | (b) `.claude/agency.yml` (satır 2, bugün) | `policy.js` değişmez, daha sıkı | Dosya araçları dışında değişemez; kurulumun yazması guard'a takılabilir; birim/beceri bağlarıyla aynı klasörde karışır | Düşük | |
| | (c) `.agency/project.yml`, sınıf değişmeden (satır 6, kod) | Kod değişikliği yok | Herhangi bir imzalı spec açar; `Unlocks:` şartı yok: istenenden gevşek | Düşük | Hayır |
| K-C4 Model geçersiz kılma | (a) Çağrı anında `model` parametresi | Birim dosyası tek kaynak | Ana oturum özete uymazsa etkisiz (öneri: SessionStart özetinde açık satır) | Yok | **(a)** |
| | (b) Projeye birim dosyasının kopyası, `model:` değiştirilmiş | Kesin uygulanır | Kopyalar merkezden kopar | Orta | |
| K-C5 Kapı birimi kapatma | (a) Lane'i bloklar | Taban korunur | Lane 3 işi olan küçük projede birim açmak gerekir | Düşük | **(a)** |
| | (b) Lane'i kapısız koşturur (0013 "skipped") | Esnek | Zorunlu kapıyı gevşetir: CEO'nun tabanına aykırı | — | Hayır |

## v3 Risks

| # | Risk | Önlem |
|---|---|---|
| R-19 | YAML alt küme ayrıştırıcısında hata gevşetmeyi kaçırır | Kapalı başarısızlık; taban denetimi ayrıştırılmış nesne üzerinde; mutasyon testleri |
| R-20 | `profiles/*.yml` kod sınıfında: herhangi bir imzalı spec bir profili gevşetebilir | Taban birleşik sonuçta denetlenir (profil ne derse desin taban geçer); yine de `profiles/`'ı satır 4'e almak önerilir |
| R-21 | Merkezdeki birim değişikliği tüm projelere anında yansır (bağlar) | Bugünkü davranışla aynı (`install-global.sh` bağları); `core.yml` sürüm numarası, proje `schema` alanı uyuşmazsa SessionStart uyarır |
| R-22 | `install-global.sh` değişikliği eski kurulumlarda tüm birimleri bırakır | Kurulum betiği eski bağları listeler; kaldırma CEO terminalinde |
| R-23 | 0013 profil metni "skipped" diyor, taban "blocked" diyor | BA iki spec'i hizalar (Tip 1) |

## v3 Input for the BA

1. Yukarıdaki v2 şirket spec'ine eklenecekler: `harness/agency/core.yml`, `harness/bin/agency-config.js` + testleri, `lint.js` kuralı `agency-config`, `policy.js:215` satırına `.agency` (ve önerilen `profiles`) eklemesi, `install-project.sh --config` ve yalnız etkin birim bağları, `install-global.sh` daraltması, SessionStart özetine yapılandırma satırı. `Unlocks:`: `harness/policy.js`, `harness/bin/lint.js`, `harness/bin/install-project.sh`, `harness/bin/install-global.sh`, `harness/agency/core.yml`, `.claude/settings.json`.
2. Spec 0013 ile hiza: profillerin makine ikizi (`profiles/*.yml`) ve "skipped" → "blocked".
3. Kabul: her taban kuralı için gevşetme denemesi reddedilir (lint FAIL); geçerli yapılandırmada yalnız etkin birimler projede görünür; kurulum öncesi/sonrası oturum bağlamı ölçümü; TabTab'ta yapılandırma salt okur görünür, `local`'de aynı dosya.
4. Açık sorular (CEO): Q-6 dosya ürün yapılandırması sınıfına alınsın mı (`policy.js` değişikliği; öneri: evet, K-C3 a); Q-7 kapı birimi kapalıyken lane bloklansın mı (öneri: evet, K-C5 a); Q-8 `profiles/` satır 4'e alınsın mı (öneri: evet).

---

# v4: İlk çalıştırma onboarding'i

## v4 Problem and constraints

- **CEO isteği:** projede `.agency/project.yml` yoksa (yeni proje ya da ilk kullanım) yapılandırma kullanıcıya sorularak yapılır. Ucuz, deterministik bir algılayıcı tek satır verir. Sabit bir soru dosyası (≤ 8 soru, her birinde önerilen varsayılan ve seçenekler). Alt ajanlar kullanıcıyla konuşamaz: ana oturum kendi soru arayüzüyle sorar, cevapları aktarır. `ops-steward` (en ucuz model) cevaplardan yapılandırmayı üretir, doğrulayıcıyı çalıştırır, sonucu ≤ 10 satırda anlatır. `tabtab` seçimi entegrasyon kurulumunu tetikler; `local` sıfır kurulum. Yeniden yapılandırma komutu. Varsayılanlarla tek tıkta "hepsini kabul et".
- **Kısıtlar (kaynaktan):** `.claude/settings.json` ve `.claude/settings.local.json` her yerde zorlama sınıfında (`policy.js:24,26`); `install-project.sh` ve `install-global.sh` de (`policy.js:26`) ve guard `auto` kipte bunları çalıştırmayı reddeder (STATE T-6). `.agency/project.yml` v3 önerisiyle ürün yapılandırması: imzasız oturumda dosya araçlarıyla yazılamaz. Yeni bir projede ne kanca ne imzalı spec vardır.

## v4 Detector

| Seçenek | Artı | Eksi | Geri dönüş | Öneri |
|---|---|---|---|---|
| (a) SessionStart kancası, **kullanıcı kapsamında** (`install-global.sh` makinede bir kez `~/.claude/settings.json`'a ekler) | Hiç kurulmamış yeni projede de çalışır; her oturumda bir dosya `stat`'ı (< 10 ms hedefi) | `~/.claude/settings.json` zorlama sınıfı: ekleme imzalı spec + `Unlocks:` ile ve kurulumu CEO kendi terminalinde çalıştırır; ajans dışı repolarda da tek satır üretir | Düşük | **(a)** |
| (b) SessionStart kancası yalnız proje kapsamında | Ajans dışı repoya dokunmaz | Yeni projede proje ayarı yok: algılayıcı hiç çalışmaz (asıl durum kaçar) | Düşük | |
| (c) `install-project.sh` içinde denetim | Ek kanca yok | Kurulum ajan oturumunda reddedilir; yeni kullanıcı onu çalıştırmayı bilmez | Düşük | Ek olarak: kurulum yapılandırma yoksa aynı satırı basar |

Kanca: `harness/session-start.js` (kök düzey `harness/*.js`: zorlama, satır 2; `policy.js:209`). v2'deki `tt digest` ve v3'teki yapılandırma özeti aynı kancada birleşir; toplam çıktı ≤ 6 satır. Davranış:

| Durum | Tek satır |
|---|---|
| Git deposu değil ya da kullanıcı bu repoda vazgeçti (işaret repo dışında, `~/.cache/agency/optout/<repo-sha>`) | Çıktı yok |
| `.agency/project.yml` yok | `agency: no project config -> onboarding (harness/agency/onboarding.yml)` |
| Var ama doğrulayıcı reddediyor | `agency: config invalid (<neden>, file:line) -> onboarding --repair` |
| Geçerli | `agency: CAG tabtab lanes 1-3 units 14 sha12 <…>` + digest satırları |

Algılayıcı soruları sormaz, yazmaz; yalnız durumu söyler. Hata olursa sessiz kalır (açık başarısızlık, oturumu bozmaz). Varsayılan değerleri de deterministik hesaplar ve aynı satıra ekler (aşağıda "detect").

## v4 Questionnaire (`harness/agency/onboarding.yml`, ürün yapılandırması, sabit)

Metin İngilizce (model okur); ana oturum kullanıcıya insan diliyle sorar. Varsayılanlar algılayıcının repo taramasından gelir (deterministik dosya varlığı: `*.csproj` → dotnet, `package.json` + react bağımlılığı → react, `pubspec.yaml` → flutter, `Package.swift` → swift, `app.json`/`expo` → rn; TabTab erişilebilir mi ve `~/.config/tabtab/*.token` var mı → backend).

| # | Soru | Seçenekler | Önerilen varsayılan | Yapılandırmaya etkisi |
|---|---|---|---|---|
| 1 | İnsan dili | `tr`, `en`, diğer | İşletim sistemi dili; yoksa `en` | `project.human_language` |
| 2 | Yönetim masası | `tabtab`, `local` | TabTab erişilebilir ve token varsa `tabtab`, yoksa `local` | `desk.backend` |
| 3 | Yığın | Algılananlar + `other` (çoklu seçim) | Algılananlar; boşsa `dotnet, react` (`CLAUDE.md` varsayılanı) | `stacks`, mühendis birimleri |
| 4 | Yüzey | `web`, `mobile`, `both`, `none` | Algılanandan | Mobil birimler açık/kapalı |
| 5 | Ekip | `solo`, `team` | `solo` | Profil seçimi; `delivery-manager` |
| 6 | Profil | En yakın profil, `custom` | 3-5'ten spec 0013 "en yakın profil" kuralıyla hesaplanan | `profile`, `units.*` |
| 7 | Model bütçesi | `low`, `balanced`, `high` | `balanced` (bugünkü `routing.md` "Models") | `models`; `low` doğrulama birimlerini `sonnet` altına indirmez (uyarı tabanı) |
| 8 | Sıkılık | `standard`, `strict` | `standard` | `strict`: `lanes.min: 2`, `envelope.add: [dependency_add]`, lane 2'ye `architecture-board` |

"Hepsini kabul et": ana oturum önce tek soru sorar: "Önerilen kurulum: <8 varsayılanın tek satırlık özeti>. Kabul / Özelleştir." Kabul = tek tık, 8 cevap varsayılandır. Özelleştir = 8 soru, arayüz sınırına göre iki tur (varsayım: soru arayüzü çağrı başına en çok 4 soru ve soru başına 2-4 seçenek; uzun listelerde "diğer" serbest metin). Onboarding soruları masa henüz kurulmadığı için ana oturumun soru arayüzünde sorulur; bu, "CEO soruları masaya yazılır" kuralının adı konmuş istisnasıdır (`.claude/rules/desk.md`'ye yazılır).

## v4 Flow

### Yapılandırması olmayan bir projede ilk oturum nasıl ilerler?

```mermaid
flowchart TD
  A[SessionStart: no project config]:::auto --> B[Ana oturum: Kabul / Özelleştir]:::gate
  B --> C[ops-steward haiku:\nagency-config.js init --answers]:::auto
  C --> D{validate}:::auto
  D -- ret --> B
  D -- geçer --> E[.agency/project.yml\noluşturma-yalnız önyükleme]:::auto
  E --> F{desk.backend}
  F -- local --> G[tt init: desk dalı\nsıfır kurulum]:::auto
  F -- tabtab --> H[tt init: Claude'u bağla\n+ tek passkey]:::gate
  G --> I[≤ 10 satır açıklama]:::auto
  H --> I
  classDef auto fill:#d7f5dd,stroke:#1e7b34
  classDef gate fill:#fbd5d5,stroke:#b42318,stroke-width:3px
```

Description: Algılayıcı eksik yapılandırmayı söyler, ana oturum kullanıcıya varsayılanlarla sorar, `ops-steward` betiği çalıştırıp dosyayı oluşturur; yerel masa ek adım istemez, TabTab bir kerelik bağlantı ve passkey ister. Yeşil = otomatik, kırmızı kalın çerçeve = kullanıcı/CEO adımı.

Text equivalent:
1. `session-start.js` "no project config -> onboarding" satırını ve hesaplanan varsayılanları verir.
2. Ana oturum soru arayüzünde "Kabul / Özelleştir" sorar (gerekirse 8 soru); cevapları sıkıştırılmış JSON olarak (`{"lang":"tr","backend":"local",...}`, ~60 token) `ops-steward`'a verir.
3. `ops-steward` (haiku) `node harness/bin/agency-config.js init --answers <dosya>` çalıştırır: cevap → yapılandırma eşlemesi **betiktedir** (deterministik); LLM yalnız "other" serbest metin cevaplarını katalog adına eşler ya da "katalogda yok" der.
4. `agency-config.js validate`; ret olursa neden tek satır ana oturuma döner, ana oturum yalnız ilgili soruyu yeniden sorar.
5. Geçerse dosya `.agency/project.yml` olarak yazılır (aşağıda önyükleme kuralı).
6. `local`: `tt init` `desk` dalını ve worktree'yi açar, proje olayını yazar (onboarding cevabı onaydır). Ek adım yok.
7. `tabtab`: `tt init` MCP kaydını denetler; yoksa kullanıcıya "Claude'u bağla" adımını (tek komut) beklenen olarak döner; sonra `create_project` isteği, tek passkey.
8. `ops-steward` en çok 10 satır döner: seçilen arka uç, profil, etkin birim sayısı ve adları, lane aralığı, sıkılık, sha12, varsa yapılacak tek kullanıcı adımı. Ana oturum bunu kullanıcıya iletir.

## v4 Bootstrap write rule (K-O2)

| Seçenek | Artı | Eksi | Geri dönüş | Öneri |
|---|---|---|---|---|
| (a) Oluşturma-yalnız önyükleme: ana makine kapısı, `.agency/project.yml` **yoksa** ve yazılacak içerik `agency-config.js validate`'ten geçiyorsa ilk `Write`'a izin verir; dosya varken her değişiklik ürün yapılandırması kuralına (imzalı spec + `Unlocks:`) döner | `local`'de sıfır kurulum; tek tık; taban zaten içerikte denetlenir (gevşetme ifade edilemez) | `gate.js`/`policy.js` değişikliği (zorlama); bir ajan yapılandırması olmayan bir repoda dosya oluşturabilir (yalnız taban üstü bir yapılandırma) | Düşük | **(a)** |
| (b) Taslak + kullanıcı kendi terminalinde `install-project.sh --config` (v3 yolu) | Kapı değişmez | Topluluk kullanıcısına terminal adımı; guard ajan oturumunda reddeder, kullanıcı oturum dışına çıkar | Düşük | Kapı değişikliği reddedilirse geri dönüş |
| (c) İlk yapılandırma için hızlı spec + imza | Mevcut kural | Yeni kullanıcı daha imza anahtarı bile üretmemiştir; en ağır yol | — | Hayır |

`ops-steward`'ın yazma alanına `.agency/project.yml` **yalnız oluşturma** olarak eklenir. Birim bağlarını daraltmak (v3 "yalnız etkin birimler") kurulum betiği ister; o adım isteğe bağlıdır ("daha az token için bir kez çalıştır" satırı açıklamada). Çalıştırılana kadar küresel birimler görünür ve iş yürür.

## v4 Reconfigure

- Komut: kullanıcı "agency setup" / "yeniden yapılandır" der ya da `session-start.js` "invalid" satırı verir. Ana oturum aynı soru dosyasını **mevcut değerler varsayılan** olacak şekilde sorar (`agency-config.js answers <proje>` mevcut dosyadan cevapları geri üretir; "hepsini koru" tek tık).
- Dosya var olduğu için önyükleme geçmez. Seçenek (Q-9): (a) `ops-steward` taslağı `docs/desk/drafts/project.yml` + farkı yazar; kullanıcı kendi terminalinde `node harness/bin/agency-config.js apply docs/desk/drafts/project.yml` çalıştırır (doğrular, yazar; guard ajan oturumunda `apply`'ı imza betiği gibi reddeder); öneri bu, çünkü değişiklik tabana karşı zaten denetlenir ve lane 1 hattından ucuzdur. (b) BA hızlı spec, imza, mühendis (v3 yolu). Ajanın başlattığı değişiklikler her zaman (b).
- Arka uç değişikliği (`local ↔ tabtab`) yeniden yapılandırmada `tt migrate`'i de tetikler (v2).

## v4 Token estimate (once per project, assumption)

| Kalem | Token |
|---|---|
| Algılayıcı satırı (her oturum) | ~15-40 |
| Soru dosyasını okuma (yalnız onboarding'de) | ~500 |
| Ana oturum soru(lar)ı | ~200 (kabul) / ~800 (özelleştir) |
| `ops-steward` spawn (haiku) + betik çıktısı + ≤ 10 satır | ~5.000 |
| **Toplam, proje başına bir kez** | **~6.000-6.500** |

## v4 Risks

| # | Risk | Önlem |
|---|---|---|
| R-24 | Kullanıcı kapsamındaki kanca ajans dışı repolarda satır üretir | Tek satır, sonra vazgeçme işareti repo dışında; git deposu değilse sessiz |
| R-25 | Önyükleme kuralı, yapılandırmasız her repoda ajana dosya oluşturma yolu açar | Yalnız oluşturma, yalnız doğrulayıcıdan geçen içerik, yalnız tam yol `.agency/project.yml`; taban gevşetme ifade edemez |
| R-26 | Algılanan varsayılan yanlış (ör. yığın) | Varsayılanlar "Kabul" özetinde görünür; yeniden yapılandırma tek tık |
| R-27 | Soru arayüzü sınırları (soru/seçenek sayısı) varsayımdan farklı | Soru dosyası 2 tura bölünebilir biçimde; ilk görevde arayüz sınırı ölçülür |
| R-28 | Onboarding soruları masa dışında soruluyor (kural istisnası) | İstisna kural metninde adıyla; cevaplar yapılandırmaya ve (`tabtab`'ta) kurulumdan sonra bir `decision` kaydına yazılır |

## v4 Input for the BA

1. v2/v3 şirket spec'ine: `harness/session-start.js` (algılayıcı + digest + yapılandırma özeti), `harness/agency/onboarding.yml`, `agency-config.js init|answers|apply`, kapıda oluşturma-yalnız önyükleme kuralı (`harness/gate.js`, `harness/policy.js`), `install-global.sh` ile kullanıcı kapsamında SessionStart kaydı, `.claude/rules/desk.md` onboarding istisnası, `ops-steward` yazma alanına `.agency/project.yml` (yalnız oluşturma). `Unlocks:`: `harness/session-start.js`, `harness/gate.js`, `harness/policy.js`, `harness/bin/install-global.sh`, `harness/agency/onboarding.yml`.
2. Kabul: yapılandırmasız boş bir git reposunda ilk oturum → tek satır → "Kabul" tek tık → geçerli `.agency/project.yml` + `local` masa, kullanıcıdan başka adım yok; `tabtab` seçiminde yalnız "Claude'u bağla" + passkey; dosya varken ajan `Write` reddedilir; taban gevşeten bir cevap kümesi betikte üretilemez (test); yeniden yapılandırmada "hepsini koru" fark üretmez.
3. Açık sorular (CEO): Q-9 yeniden yapılandırma kullanıcının terminal komutuyla mı yoksa hızlı spec ile mi (öneri: terminal komutu, ajan başlattığında spec); Q-10 oluşturma-yalnız önyükleme kabul mü (öneri: evet, K-O2 a); Q-11 algılayıcı kullanıcı kapsamında mı (öneri: evet, vazgeçme işaretiyle).
