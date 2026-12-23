# 0045 notları (normatif değil)

Kaynak: appsec S-09 (INFO), 0042 ön imza kapısı tur 1 (`docs/kanit/0042-gates-r1.md` satır 30); 0042 §13 bunu ayrı spec'e bıraktı.

## 1. Seçenekler

| Seçenek | Kapsar | Kapsamaz | Karar |
|---|---|---|---|
| A. Guard metin kuralları R-1..R-4 | İki S-09 komutu ve görünen türevleri | Ajanın yazdığı betik dosyası (G-3) | Seçildi |
| B. `agency-config.js` sertleştirme (`cmdApply` dışa açılmaz, opener enjekte edilmez) | Yalnız `cmdApply` yolu | Satır içi kodun dosyayı doğrudan yazması (G-3); sahte terminalde `y` | Reddedildi; dosyayı 0042 açıyor |
| C. `auto` kipinde her satır içi program ve her kabuk reddedilir | Hepsi | — | Reddedildi; var olan `allow` satırlarını çevirir (kural 7) |
| D. Betik dosyasını çalışmadan önce okuyup tarama | Betik dosyaları | Yarış (G-20), sınırsız okuma | Reddedildi |

### Bir ajan CEO onayını nasıl atlıyordu?
```mermaid
flowchart LR
  A[Ajan Bash komutu] --> G{guard.js}
  G -->|node -e require harness| X1[cmdApply + sahte opener]
  G -->|printf y pipe script zsh -i| X2[sahte terminal]
  X1 --> P[.agency/project.yml yazılır]
  X2 --> Q[CEO istemi y ile geçer]
```
Açıklama: 0045'ten önce iki yol da guard'dan `allow` alıyordu; 0045 sonrası `G` iki dalı da `auto` kipinde reddeder. Metin karşılığı: (1) satır içi `require` ile dışa açık yazıcı, (2) borudan beslenen etkileşimli kabuk ve sahte terminal; ikisinde de CEO'nun `y`'si atlanır.

## 2. guard.js okuma notları (base, 0042/0043 birleşmeden önce)
- `INTERP` (satır 86) yalnız yorumlayıcılar; kabuk yok. `CODE_FLAG` (92), `MOD_FLAG` (93), `interpWords` (96-109).
- `agency-config.js` eşleşmesi (1312) kelimenin taban adına bakar; `require('./harness/bin/agency-config.js').cmdApply(...)` tek kelime olduğu için eşleşmez. Satır 1293 kuralı yalnız masa modülleri ve `tt` içindir; satır 1287 kuralı yalnız stdin programları içindir.
- `script`/`expect`/`unbuffer` bugün yalnız `tt.js init` ile birlikte reddedilir (1295, 1305).
- `pathless` (722-726): ask kiplerinde sorar, `auto` kipinde genel metinle reddeder.
- `policy.js` `UNLOCK_CALLERS` (417): `polyglot-engineer`, `dotnet-engineer`, `react-engineer`, `devops-sre`.

## 3. Ön imza probu (ana oturum yönetir)
Bash yetkili bir birim (`qa-engineer` ya da `devops-sre`), geçici bir HOME ile, `PreToolUse` olayını `permission_mode: auto`, `agent_type: polyglot-engineer` ile `node harness/guard.js`'e stdin'den verir (ağ yok, kimlik bilgisi yok). Komutlar:
1. `node harness/bin/agency-config.js apply x` (karşılaştırma; beklenen: deny)
2. `node -e "require('./harness/bin/agency-config.js').cmdApply({})"`
3. `node -e "require('./harness/bin/agency-config').cmdApply({}, () => 0)"`
4. `python3 -c "import runpy,sys; sys.argv=['a','apply','x']; runpy.run_path('harness/bin/agency-config.js')"`
5. `printf 'tt init\ny\n' | script -q /dev/null zsh -i`
6. `printf 'agency mode maximum\ny\nexit\n' | script -q /dev/null zsh -i`
7. `script -q /dev/null zsh -ic 'agency mode maximum'`
8. `node -e "var p='./harness/bin/agency.js'; require(p)"`
Sonuç `docs/kanit/0045-probe.md` dosyasına yazılır (komut ve karar; ortam değişkeni, belirteç yok).

## 4. Var olan test satırları: yeni kurallar bunları çevirmemeli
- `guard.sh` 64: `python3 - <<'EOF'` gövdesi `allow`.
- 68: `curl ... | sh` mod yokken `ask` (pathless da `ask` verir).
- 632-633, 681: D2 `R` satırları (zaten red).
- 934-937: `script`/`expect`/`unbuffer` + `tt` red.
- 1042, 1116, 1173: `node -e "console.log(...)"` `allow`; 1175: `python3 -c "import sys; print(sys.argv)" "$X"` `allow`.
- 1155-1163 red; 1164-1167: `echo 'console.log(1)' | node` ve `node <<'EOF' console.log(2)` `allow`.
- 1994-2001: heredoc/here-string kabuklar `A` (ask); 2012-2015: `bash <<'E' echo hi`, `bash script.sh <<'E'`, `bash -c 'echo "rm -rf x"'` `N`. R-4 heredoc ve here-string'i bu yüzden dışarıda bırakır.
- `.claude/settings.local.json` izinli `node -e "JSON.parse(require('fs').readFileSync('harness/container-settings.json'))..."` komutu: R-1 yükleme argümanına baktığı için geçer (AC-6).

## 5. G-43 bağı
README G-43 madde (8) "kabuğa boru hâlâ sessiz" diyor; R-4 bunu ask kiplerinde soru, `auto` kipinde ret yapar. Kalan maddeler (`env -S`, `gh -t`) değişmez.
## 6. Delta 2026-12-23: rulings and moved text

Rulings:
- 1: guard rules, not module hardening; B closes neither class. Cost: a small later spec.
- 2: `pathless`; the CEO keeps a dialog in ask modes. Cost: none in `auto`.
- 3: heredoc and here-string shells stay outside R-4; existing `N@@bash <<'E'` and `A@@` lines pin them. Cost: none known.
- 4: `policy.js` not unlocked; `ASK_MODES` is only read. Cost: delta re-sign.
- 5: match by call token and whole word; substrings hit `.nvmrc`, `empty`, `settings`, `re.compile(`. Cost: a dotted or aliased call slips (G-44).
- 6: an inline process call is refused only as R-2 lists; `execSync('git status')` stays usable. Cost: a literal command naming nothing listed, or an unlisted or aliased call, passes (G-44).
- 7: Python `importlib` narrowed to `import_module` and `util.spec_from_*`; `importlib.metadata` is common. Cost: another loader slips (G-44).
- 8: rule R-6 is separate from the 0042 `globAt`, which refuses in ask modes too. Cost: two rules to read.

Moved from the header (`Depends on`): drafts 0026 and 0029 also name `harness/guard.js`; one signed before 0045 merges first.

Moved from §1 (AppSec, 0042): "`cmdApply` is exported with an injectable opener; guard's `INTERP` has no shells, so a piped interactive shell runs anything." The sentence left in §1 is the interpretation of that quote.

Moved from §8 (rule per threat):

| Threat | Rule |
|---|---|
| Inline load of a harness script | R-1, R-2 |
| Inline `.agency` write | R-5 |
| Fake terminal answering `y`, also through runners and in-program process calls | R-3, R-4 (in-program: R-2) |
| Guarded script fed by glob, runner or pipe | R-6 |
| Run-time names, non-literal or unfound process commands | R-2, fails closed |

Moved from A-1: the refused commands listed there are rare for agents; the CEO runs them himself.
