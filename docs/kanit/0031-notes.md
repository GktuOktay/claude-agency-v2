# 0031 — notlar (normatif değil)

Spec: `specs/draft/0031-agency-tower-split.md`. Kaynak tasarım: `docs/architecture/tasarim/0031-agency-tower-split.md`.

## P0 probe komutları (imza öncesi; host: yok, ağ yok, `git fetch` yok)
Yalnız yerel, salt okuma; çıktı yalnız sayım. E-posta adresi, ortam değişkeni, `.env` ya da yapılandırma dosyası yazılmaz. Sonuç `docs/kanit/0031-probe.md`'ye (business-analyst yazar) işlenir; spec'te `(probe)` diye işaretlenir.

1. `git subtree -h; echo $?` (129 = kurulu; "not a git command" = yok → D-1 (b), board)
2. `git rev-parse origin/main origin/dev origin/test`
3. `git rev-parse origin/main:showcase/agency-tower origin/dev:showcase/agency-tower origin/test:showcase/agency-tower` (üç ağaç eşit mi)
4. `git rev-list --count origin/main -- showcase/agency-tower` ve `--no-merges` ile
5. `git log --format=%ae origin/main -- showcase/agency-tower | sort -u | wc -l` ve `... | sort -u | grep -vc users.noreply.github.com`
6. `git log -p origin/main -- showcase/agency-tower | grep -cE 'sk-ant-|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_|github_pat_|AKIA[0-9A-Z]{16}|xox[abp]-'`
7. `git log --name-only --format= origin/main -- showcase/agency-tower | grep -cE '(^|/)\.env|\.pem$|\.key$'`
8. `git ls-tree -r -l origin/main showcase/agency-tower | wc -l` ve `awk '{s+=$4} END {print s}'` ile toplam bayt

Yerel ref'ler `fetch` olmadan bayat olabilir; P2 `<base>`'i imza sonrası taze `origin/main`'den alır.

## Seçenek gerekçeleri (spec §6'nın uzun hali)
- D-1 (b) `git filter-repo`: yeni Python aracı (pip), board ve CEO gerekçe tablosu ister; e-posta yeniden yazımı gerekirse tek yol. (c) geçmişsiz kopya CEO kararına aykırı.
- D-2 (T2) anlık görüntü + tower CI: tasarımın önerisiydi; CEO "as-is, hiçbir şey ekleme" dedi (2026-12-12). Sonuç: tower testleri hiçbir CI'da koşmaz (bugünkü durumla aynı, `check.yml:31-32`).
- D-3 (L2) kardeş klasör: `tests/film.test.ts:183,197` ENOENT; `scripts/build-roster.mjs:10` varsayılan yolu klonun iki üstüne çözülür, klon `~/<x>/agency-tower` ise `~/.claude/agents` okunur. (L3) submodule: `160000` modu her ajans PR'ını CEO'ya gönderir (`CLAUDE.md` rule 4).
- D-4 (W2): satırlar `where` olmadan kalırsa yine test tablosu değişir; ajans başka reponun pin'ini izler.

## Öz eleştiri (spec yazarı, karşıt okuma)
1. `<base>` P2'den sonra `dev`'de tower değişirse kayar: AC-6 yakalar, split yeniden yapılır.
2. AC-5 ve AC-14 özel repo okumak için host'taki mevcut git/gh oturumunu kullanır: salt okuma, adı konmuş komutlar, imza sonrası. AppSec onaylasın.
3. AC-14 ajan oturumundan npm registry erişimi ister (önceki tower QA koşuları böyle yapıldı, `docs/qa/0001-agency-tower-final.md`); erişilemezse spec boşluğu: dur, bildir.
4. `docs/architecture/STACK.md` bugün çalışma ağacında `M`: P5 dal üzerinde çalışır, o düzenlemenin üstüne yazmaz.
5. `harness/test/tool-watch.sh:481,487` "12 tools" etiketi 8 araçla yanlışlaşır; assertion yine doğru (daha az araç, daha kısa süre). Rule 7 gereği etikete dokunulmaz.
6. `git subtree split` orijinal yazar ve committer bilgisini kopyalar; bu yüzden SHA belirlenimci. QA'nın aynı `<split>`'i bulması (AC-1) bunu doğrular.
7. Doğrulanmadı: AC-3'ün iki komutu farklı sayabilir. Yol süzgeçli `git log` geçmişi sadeleştirir (yan dal commit'lerini atabilir), `git subtree split` bazılarını tutar. P0 yalnız sadeleşmiş sayıyı ölçtü (133, probe #4b). §8'in genişletilmiş desenleri ve `Co-authored-by` adresleri de bu tam haliyle koşulmadı. İkisi de imza sonrası P2'yi durdurabilir; öneri: imzadan önce scratch'te kuru koşu (§7.6 satır 1-10, AC-2, AC-3; push yok).
8. §7.6 `${b}:refs` ve `${S}:refs` biçimini kullanır: zsh `"$s:refs/..."` içindeki `:r`'yi değiştirici sayar ve hedef ref'i bozar. Önceki taslağın C-3 komutunda bu hata vardı (koşularak değil, okunarak bulundu).

## Q-1 gerekçesi (spec §14'ün uzun hali)
4 tower satırı (`three`, `@types/three`, `vitest`, `jsdom`) `harness/tools.json`'dan çıkınca CB-10 (`tool-watch.sh:522`, "seed manifest equals the spec table") düşer; beklenen tablo (satır 519-520) aynı satırları bırakmalıdır. Satırlar kalamaz: sapma döngüsü (`:524-526`) `showcase/agency-tower/package.json`'u okur, dosya CI checkout'unda artık yoktur. Test kalan her satır için manifest = tablo ve pin sapmasını denetlemeye devam eder; yalnız kalkan satırların 4 `CB-10 drift` assertion'ı gider. CEO 2026-12-12: seçenek A.
Reddedilen B: ajans kopyası, `tools.json` ve test sonraki bir spec'e kadar donar (açık süreyle iki tower kopyası).

## Kapı turu 1 fold tablosu
| Finding id | Section / AC changed |
|---|---|
| C-1, S-04 | §7.6 (tek clone + fetch + `git cat-file -e` yordamı, `set -e`); AC-1; P2; §10 C-3 |
| C-2 | §5 giriş, §7.1 (`<P4>`, `<P5>`, `<F>`, `<T>`); AC-8, AC-9, AC-11; README satırları içerikle (§7.3) |
| C-3 | REQ-9, AC-14 (karşılaştırma `<P4>^` ile) |
| C-4 | §10 Rollback (`git revert <P5> <P4>`) |
| C-5 | yeni AC-15; Work packets altı (açık yolla stage, temiz worktree) |
| C-6 | AC-6; §7.6 satır 10; §10 "If a check stops" |
| C-7 | REQ-3, AC-4 (fetch sonrası, yalnız `refs/heads` ve `refs/tags`) |
| C-8 | AC-12, §7.5 (sabit başlıklar, `list_issues` ile kanıt) |
| C-9 | Summary, REQ-6, AC-5, §10 C-1/C-2; Assumptions `Type 1` |
| C-10 | AC-3 (iki komut tam; eşitsizlik C-3'ten önce durdurur) |
| C-11 | §5 giriş, §7.1 |
| C-12 | Work packets altı (`git rm -r -q`) |
| C-13, S-05 | AC-2, §8 desenler ve e-posta izin listesi |
| C-14, S-03 | REQ-4, AC-5 (`<T>`'de QA tekrarı), §8, §13, §7.5 issue 4 |
| C-15 | REQ-7, AC-6 |
| C-16 | AC-11, §7.5 (0007 tam alt dize, 0030 raporda) |
| C-17 | §14 (TabTab kararı; `docs/KARARLAR.md` ifadesi kalktı) |
| C-18 | Summary, §6, §8, Assumptions (probe satır numaraları) |
| C-19 | §10 C-4 |
| C-20 | §7.4 (`tool-watch.sh` satır 28 çıktı); A-2 sonucu `.gitignore` eklendi |
| S-01 | §8, §7.3 (`harness/README.md` bilinen boşluk), `Unlocks:`, P4, §13, §7.5 issue 3 |
| S-02 | §7.6 satır 12, §8 |
| S-06 | §7.3 README notu, §8, §10 C-5 |
| S-07 | AC-14 |
| I-01 | §7.5 issue 2, §13 |
| I-02, I-03 | değişiklik gerekmez |
| A-1 | §1, REQ-2 |
| A-2 | REQ-8, AC-7 (`/showcase/agency-tower/`) |
| A-3 | P5a `architecture-board`; worktree kuralı |
| A-4 | değişiklik gerekmez (README cümlesi kaldı) |
| A-5 | §7.3 README notu (worktree'lerde bulunmaz) |
| A-6, A-8 | değişiklik gerekmez |
| A-7 | §6 (probe #1: `git subtree` kurulu) |
| probe R2 (2b, 2d, F1) | AC-2, §8 (`.npmrc` yol isabeti yalnız içerik denetimiyle geçer; beklenen 1 yol, 0 içerik; 158 `Co-authored-by` = `noreply@anthropic.com`) |
