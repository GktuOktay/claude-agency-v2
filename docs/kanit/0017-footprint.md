# 0017 footprint (AC-9, P-6)

Head: e68d68ab379c1027817b01483760bec33996f9ef (branch spec/0017-p5). Ölçüm temiz bir worktree'de, geçici HOME ve CLAUDE_HOME ile yapıldı; gerçek Claude kullanıcı dizinine dokunulmadı. Kaynak: `docs/kanit/0017-qa.md` (AC-9 satırı ve "Handback for the footprint rewrite" bölümü). Önceki sürüm head 7bf326d idi; toplamlar değişmedi (drift yok).
Komut (repo kökünden, repo-göreli): `node harness/test/fixtures/desk/rollout.test.js`. Sonuç: `rollout: 72 passed, 0 failed`; bilgi satırı `info  AC-9 totals full=6340 core=5330`.

| Her zaman yüklenen (tahmini token) | M-6 (0016-baseline B-2) | tam kurulum | --core-only |
|---|---|---|---|
| toplam | 4003 | 6340 | 5330 |

Alt kırılım (7bf326d'de ölçüldü, e68d68a'da yeniden ölçülmedi; toplamlar aynı kaldığı için QA'ya göre drift yok):

| Kalem | M-6 | tam kurulum | --core-only |
|---|---|---|---|
| agent descriptions | 668 | 714 | 279 |
| skill descriptions | 849 | 879 | 304 |
| rules | 2486 | 4747 | 4747 |
| desk.md / questions-bookstack / routing / terse-mode | -/687/1528/271 | 465/735/3276/271 | aynı |

Bağlantılar (7bf326d ölçümü): tam = 24 agent, 29 skill, 4 rule (57 link); core = 9 agent, 11 skill, 4 rule (24 link).

- core <= full: 5330 <= 6340. Tamam (AC-9 koşulu sağlandı); `core < full` de geçti; `full home equals default repo measure` geçti.
- M-6'ya göre (4003): tam +2337, core +1327. Neden: rules (+2261; routing.md 1528 -> 3276, yeni desk.md 465). Tek başına 0017'den kaynaklanmıyor; spec yalnızca kaydı ister, M-6 altında kalmayı istemez.

## Geri alma satırları (e68d68a, 72/0 koşusunda hepsi ok)
- `install-global.sh --uninstall`: `--uninstall removes the links` ok (linkler gitti).
- Yedek geri yükleme: `undo row: cp of the backup restores the bytes` ok (yedek ile kurulum öncesi bayt eşit).
- Proje geri alma: `AC-6 --unlink: exit 0, links gone, exclude restored` ok (linkler gitti, exclude eski haline döndü).
- Ayrıntılı elle koşu (7bf326d, geçici home): `--uninstall` tam kurulumdan sonra 57 link kaldırdı, settings JSON-eşit; `--core-only` sonrası 24 link kaldırıldı; yedek `cmp` ile birebir aynı.

## Digest satır sayısı (CEO-yerel, kriter değil)
Bu bölüm AC-9 kriteri değildir; CEO'nun kendi terminalinde çalıştırdığı bir adımın kaydıdır. Digest 6 satır, 349 bayt, rc=0 (spec 7.2 sınırı: en çok 6 satır, 1.600 bayt). Kanıt dosyaları: `docs/kanit/0017-digest-lines.txt`, `docs/kanit/0017-digest-lines.rc`; CEO tarafından 2026-12-10 tarihinde çalıştırıldı. Çalışma ağacında `.claude/settings.json` içinde `SessionStart` anahtarı yok (hooks anahtarları: PreToolUse, Notification, SubagentStop, Stop); bu silme henüz commitlenmemiş. "Oturumda bir kez basılır" bir dosyadan kanıtlanamaz.

## Kanıtlanmamış
- Alt kırılım satırları ve link sayıları e68d68a'da yeniden ölçülmedi (yalnızca toplamlar).
