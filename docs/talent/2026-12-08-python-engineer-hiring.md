Capacity report: python-engineer hiring | Date: 2026-12-08 | Data: n=0 scorecards (kaynak: dosya taraması)

Not: talent-capacity yazma alanı yalnız `docs/talent/`. İstenen yol `docs/kanit/0030-python-engineer-hiring.md` alan dışı; bu dosya oraya taşınmak üzere ana oturuma bırakıldı. Öneri belgesidir, uygulama değildir; karar CEO'nun.

## 1. Boşluk (Gap)
Kaynaklar: `.claude/agents/polyglot-engineer.md`, `.claude/skills/polyglot-engineering/SKILL.md`, `.claude/rules/routing.md:10`.

| Olgu | Sayı / referans |
|---|---|
| Python/Django anılan spec dosyası | 7 (`specs/`; çoğu tesadüfi, tek başına 3+ alan-anahtarı eşiğini "Intent/header" olarak kanıtlamaz) |
| polyglot skill'de Python/Django geçen satır | 9 (hepsi eşleme tablosu ve port bağlamı: Django -> EF Core/React; satır 42 test/audit aracı) |
| Python'a ayrılmış agent/skill description'ı | 0 (kapsam: kısmi) |
| Python 3.12 imajda hazır | polyglot-engineer.md satır 13 |

- Polyglot iki iş yapar: (A) kaynak sistemi okuyup davranış envanteri, (B) port veya adlandırılmış yığında geliştirme. Odağı envanter, parite testi ve .NET'e port. Python'u hedef yığın olarak sürdürme (FastAPI/Django servis, script, veri işi, ruff/mypy/uv standartları) playbook'ta yok: tek satırlık test/audit tablosu var (satır 42).
- Kaldırılacak örtüşme: routing.md:10 "other stack" satırındaki `Django`, polyglot description'ındaki `Django` ve polyglot-engineering description'ındaki `Django`. Polyglot'ta kalır: Vue, PHP, Java, Go, ve Python kaynaklı port/envanter (kip A, kip B port).
- Net kural önerisi: Python hedef yığınsa yeni geliştirme `python-engineer`; Python kaynak sistem okuma/port `polyglot-engineer`; mimari `software-architect`.

## 2. Birim tanımı taslağı (`.claude/agents/python-engineer.md`)
dotnet-engineer.md ile aynı kalıp:
```
name: python-engineer
description: Python (FastAPI/Django/scripts/data) implementation of a signed spec, test first.
tools: Read, Grep, Glob, Write, Edit, MultiEdit, Bash
model: sonnet
effort: medium
maxTurns: 60
skills: [python-engineering, graph-usage]
```
- Gövde (taslak, 1.500 B altında): şirketin Python geliştirici birimi; playbook yüklü; yalnız imzalı spec'ten çalışır, spec'i değiştirmez; önce plan, tarif probe; "bitti" için taze tam-profil test+lint çıktısı.
- Model: lane 1 `sonnet`; lane 2 `sonnet` (takılırsa 2 denemeden sonra `opus`); lane 3 `sonnet`. `opus` yalnız routing.md Models kuralındaki istisna. `haiku` yok (üretim işi).
- Kapsam: FastAPI, Django/DRF, script/CLI, veri işleme (pandas/polars yalnız spec adlandırırsa). Araçlar: `uv` (ya da pip), `pytest`, `ruff` (lint+format), `mypy` (strict yeni kodda), `pip-audit`.
- Test-first: her AC için önce başarısız pytest, sonra asgari kod; davranış doğrulaması (yalnız status kodu değil).
- Docker yerel geliştirme: pinned `python:<sürüm>-slim`; ağ allowlist'i değişmez; yeni paket kaynağı CEO'ya sorulur. Bağımlılık eklemek Architecture board kaydı ister.
- Zarf (envelope): push/merge main, deploy, silme, para yok; `docker`, `rm`, `mv`, `curl`, `ssh`, `sudo` kapalı (dotnet playbook'taki gibi). Ağ gerektiren işlem (pip install) için container içinde, spec'in tarif ettiği yolla.

## 3. Playbook taslağı (`.claude/skills/python-engineering/SKILL.md`)
dotnet-engineering yapısı (Purpose, Inputs, Method, Output template, Checklist, Prohibitions, Tools and permissions, Stop and escalate, Examples); 10.000 B altında.
- Method 3 "Standards (Python)":
  - zaman UTC, `datetime.now(timezone.utc)`; naive datetime yasak.
  - tip ipuçları + `mypy --strict` yeni kodda; `ruff check` ve `ruff format --check` temiz.
  - FastAPI: async uçtan uca, bloklayan çağrı yok; Pydantic doğrulama; hata cevabı `ProblemDetails` benzeri sabit şema, istisna mesajı sızmaz; bağımlılık enjeksiyonu (`Depends`).
  - Django: her şema değişikliği için geri alınabilir migration; N+1 ölç sonra iddia et (`select_related`/`prefetch_related`); `DEBUG` kapalı, `ALLOWED_HOSTS` açık.
  - `Decimal` para için; secret koda/config dosyasına girmez, ortamdan gelir; yapısal log + correlation id; kişisel veri loglanmaz.
  - `uv.lock`/`requirements` kilitli ve sabit sürüm; `pip-audit` çıktısı kanıt.
  - Yetkilendirme sunucuda, varsayılan red; `eval`, `pickle` güvenilmeyen girdide, `subprocess(shell=True)` yasak.
- Kanıt işaret satırı: `CHECK GREEN (full, <n> tests; ruff, mypy clean) @<commit>`.
- Checklist: AC başına önce-kırmızı test; ruff+mypy+pytest tam çıktı; naive datetime yok; secret yok; yeni bağımlılık için board kaydı; test zayıflatılmadı.
- Tools: Bash içinde `uv/pip`, `pytest`, `ruff`, `mypy`, `python -m`, `git add/commit/status/diff/log/switch/branch`.
- Eval seti: `evals/python-engineering.md` (evals/dotnet-engineering.md biçimi).

## 4. Değişecek dosyalar (grep: `dotnet-engineer` 59 dosya; yalnız roster/yönlendirme olanlar)
| Dosya | Değişiklik |
|---|---|
| `.claude/agents/python-engineer.md` | yeni |
| `.claude/skills/python-engineering/SKILL.md` | yeni |
| `evals/python-engineering.md` | yeni eval seti |
| `.claude/rules/routing.md:10` | satır: `other stack (Vue, PHP, Java, Go)` -> polyglot; yeni satır `Python (FastAPI, Django, scripts, data)` -> `python-engineer`; satır 23 etkilenmez |
| `.claude/rules/routing.md:59` | "Known blocker" ve enforcement-yazan birim listesi: `python-engineer` eklenmez (aşağıya bak) |
| `.claude/agents/polyglot-engineer.md`, `.claude/skills/polyglot-engineering/SKILL.md` | description'dan Django çıkar, "Python hedef -> python-engineer" notu |
| `README.md:69-79` | birim tablosuna satır |
| `harness/agency/core.yml:6` | `units:` listesine `python-engineer` |
| `harness/bin/agency-config.js:499` | `STACK_UNIT` içine `python: 'python-engineer'` (onboarding yığın seçenekleri de eklenmeli) |
| `harness/bin/site-data.js:36-38, 86-114` | birim kartı, akış kenarları (spec, gate, plan, qa-engineer), yazma-alanı satırı |
| `site/index.html:572` | site-data'dan üretilen satır; yeniden üret |
| `profiles/solo-web.{yml,md}`, `profiles/audit-heavy.{yml,md}` | `enable` listesine; `mobile-studio.{yml,md}` `disable` listesine (dotnet/polyglot gibi) |
| `harness/README.md:67` | yalnız UNLOCK_CALLERS değişirse |
| `harness/policy.js:417`, `harness/test/host-gate.sh:308`, `harness/test/policy-driver.js:407` | ÖNERİ: değişmesin |
- `UNLOCK_CALLERS` önerisi: HAYIR. Python işi enforcement dosyalarına (`harness/`, `CLAUDE.md`, hook'lar) yazmaz; `harness/` yazan paketler dotnet/react/polyglot/devops-sre'de kalır. Eklemek harness/test'e dokunur ve lane 3 + appsec ister.
- `harness/desk-policy.json`: engineer birimleri orada yok (0 eşleşme); değişiklik beklenmez, lint ile doğrula.
- `harness/**`, `.claude/**`, `profiles/**`, `site/**`, `README.md` dosyaları protected/enforcement olabilir: `Unlocks:` listesi kesin yolları adlandırmalı; `harness/test/**` değişirse tüm PR CEO'ya gider (CLAUDE.md rule 4, istisna 1).
- Birim sayısı sabit kodlanmış mı: `units.length|24 unit` taramasında 0 eşleşme (README/site/lint).

## 5. Lane önerisi
Lane 2 yerine Lane 3 değil: **Lane 2**.
- Neden: yeni birim = kural/yönlendirme/harness config değişikliği ama yeni güven sınırı yok; enforcement yazma yetkisi verilmiyor (UNLOCK_CALLERS dokunulmaz); LLM çağrısı, auth, secret yok.
- Lane 3'e çıkar eğer spec `UNLOCK_CALLERS`, `harness/test/**` veya hook değiştirirse (protected set, appsec şart). Emin değilsek alt lane + Assumptions kuralı geçerli, ama protected path dokunuşu otomatik lane 3'tür.
- Gate: spec-critic (lane 2); appsec yalnız bash allowlist/araç ekseni (tools satırı dotnet ile aynı olduğu için gerekmez); `architecture-board` gerekmez (birim bağımlılığı değil; runtime bağımlılığı yok).
- Paketler: (1) agent+skill+eval (docs-benzeri, paralel), (2) routing/README/profiles, (3) harness `core.yml`, `agency-config.js`, `site-data.js` (sıralı, ana checkout; G-14). Toplam ~12 dosya: büyük iş eşiğini (8 dosya) aşar, delivery-manager planı.

## 6. CEO sorusu (tek)
Soru: `python-engineer` Python'u hedef yığın olarak sahiplensin mi, polyglot yalnız Python kaynaklı port/envanter ile mi kalsın?
Öneri: Evet, bu bölünmeyle. Kanıt: polyglot'ta Python için tek test/audit satırı (satır 42), 0 Python description'ı; spec'lerde Python anımı 7 dosya ama yalnız n>=3 Intent kanıtı yok: "insufficient data" yaklaşımı ile talep sinyali zayıf. Alternatif: hiring yerine polyglot-engineering'e Python hedef bölümü eklemek (daha ucuz, tek dosya, lane 1-2). Öneri yine yeni birim, çünkü CEO talebi var ve python+ruff+mypy standardı ayrı playbook ister; ama gerçek bir Python işi gelene kadar bekleme maliyeti sıfır.

## Not verified / insufficient data
- Scorecard ve kullanım çıkarımı yok (n=0): polyglot'un Python işlerindeki tur/bulgu sayısı ölçülemedi.
- `harness/bin/lint.js` ve `evals/` kontrollerinin yeni birim için ek kayıt isteyip istemediği okunmadı (yalnız `core.yml` ve `agency-config.js` eşleşmeleri sayıldı).
- Python 3.12 imaj sürümü ve `uv` varlığı container'da doğrulanmadı.
