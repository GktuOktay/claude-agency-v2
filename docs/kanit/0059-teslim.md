# Delivery record: spec 0059

- `<base>`: c11532e09bcd8880113c456406ef09a84d0816a7 (merge base of `spec/0059-delivery` with `origin/dev`). If `dev` is merged in later, record the new merge base here and use it.
- Signed spec: sha256 prefix 19ce2417553d (commit 834304e); `harness/approval.js verify` in the main checkout: `APPROVED`.

## Kapı turu 1 (code head 096719e3dbf7f3130434458dbad33e96e7d43414)

- Kapı sonuçları: `qa-engineer` pass (3 INFO), `appsec` pass (0059 olmadan da var olan 1 MEDIUM, 1 LOW, 1 INFO). Katlamalar `docs/kanit/0059-folds.md` içinde. S-02 ve S-01 açık kalıyor, spec 0060'a gidiyor; CEO'ya `main` onayında söylenecek.
- Kapı sonuçları (head 97dd39bed62ff5c9f0e9e4b543495d36a1623897): `internal-auditor` pass (`docs/kanit/0059-audit.md`), `quality-office` pass (`docs/kanit/0059-quality.md`). Açık ve taşınan: S-02 MEDIUM, S-01 LOW (ikisi de spec 0060'a); kalanlar INFO.
- AC-4, AC-5 (QA-03): canlı guard, ölçütteki komutu ajanlara reddetti. CEO iki komutu aynen kendi terminalinde cd40776 üzerinde çalıştırdı, ikisi de çıktı vermedi; metin dosyaları o zamandan beri değişmedi. Bu bir spec kusuru: kanıt düz komutlarla istenmeliydi.
- AC-13: 096719e üzerinde CI koşusu 51971893546; 1-3 parçaları ve `check` sonucu success, satır `CHECK GREEN (full)`. Ana oturum okudu.
- Süreç notu: F1-T1 mühendisinin `harness/test/guard.sh` için Bash heredoc'u canlı guard tarafından reddedildi; aynı düzenleme Edit aracıyla yapıldı. `appsec`: amaçlanan yol, bulgu yok.
- `appsec` "okunmadı" maddesi: ana oturum canlı PR gövdesini `appsec`'in okuduğu taslakla karşılaştırdı; sondaki bir boş satır dışında aynı.
- Ruling: başarısız her CI sorgusu soru soruyor, bu yüzden var olan üç beklenti sıkılaştı (allow yerine ask). Type 1, ana oturumun kararı.
- Spec'in Type 3 varsayımları (bölüm Assumptions): AC-3'ün bozma durumları imzalı test dosyasında durur, çünkü kapı bir ajanın `guard.js` kopyasını düzenlemesini reddeder (0051 AC-12 gibi); `adopt.md` sınırı 13.312 bayt, beklenen boyut yaklaşık 13.150.
- 0059-qa.md: tek değişiklik, 20. satırdaki günlük yolu dosya adına kısaltıldı (kişisel yol); ana oturumun kararı.
- Yerel `check --fast` bir hatayla bitti: tool-watch testinin 50 ms'lik süre sınırı. Aynı test tek başına geçti (32 ms); tam CI koşusu 51971893546 içinde de geçti.

## 0052-0058 katlamalarından bu spec'in kapattıkları (spec bölüm 13)

Kapanış, bu teslim `main`'e girince geçerli olur. Numaralar `docs/kanit/<spec>-folds.md` dosyalarında tek tek arandı; orada bu numarayla bulunmayanlar ayrıca belirtildi. Katlama dosyaları değiştirilmedi. Kapatılmayanların gerekçeleri: `docs/kanit/0059-notes.md`, bölüm 4.

- **0052**
  - Kapanan: spec notu 3 (`file:///`; denetimdeki adı A-2, katlama dosyasında bu numara geçmez): `harness/bin/graph-digest.js`, AC-11.
  - Bilerek kapatılmayan: spec notu 2 (sembolik bağlı klasör; denetimdeki adı A-1, katlama dosyasında bu numara geçmez), R2-1.
- **0053**
  - Kapanan: Q-2, Q-3, Q-7: `api-realtime.md`, AC-4. Q-5: `templates/spec-hizli.md`, AC-4.
  - Bilerek kapatılmayan: Q-1 ve Q-4 (kuralı gevşetir; katlama değil, CEO'ya öneri), Q-6 (kapanmış plan).
- **0054**
  - Kapanan: Q-1, Q-2, Q-3, Q-4: `local-infra.md`, AC-4 (Q-1 ve Q-3 için AC-5 de).
  - Bilerek kapatılmayan: Q-5, Q-6, Q-7.
- **0055**
  - Kapanan: yok.
  - Bilerek kapatılmayan: Q-4 (yalnız `core.fsmonitor=false` kısmı açıktı), Q-6, Q-7.
- **0056**
  - Kapanan: QA-4, QA-6, QA-7, QA-8: `adopt.md`, AC-4 (QA-6 için AC-5 de). S-13: `adopt.md`, AC-4 ve AC-8. S-14: `adopt.md`, AC-4.
  - Bilerek kapatılmayan: QA-5 (yalnız kayıt).
- **0057**
  - Kapanan: yok. F1, F2 ve F3 bu spec'in kapsamında değildi; 0057 kendi tesliminde kapattı (`docs/kanit/0057-audit.md`). F4, F5: kabul edilmiş INFO, değişiklik yok.
- **0058**
  - Kapanan: S-10: `harness/guard.js`, AC-1; katlamadaki `ENOBUFS` koşulu yerine başarısız her CI sorgusu soru soruyor. QA-04: `harness/test/guard.sh`, AC-3.
  - Bilerek kapatılmayan: QA-03, S-08, D-05, D-06, D-07, D-08 (kabul edilmiş artık risk).

Kendi tesliminde zaten kapanmış olanlar bu listeye girmez: 0052 Q-1 ile Q-4 arası ve spec notu 1; 0055 Q-1, Q-2, Q-3, Q-5, Q-8, Q-9; 0058 QA-01, QA-02, S-09, D-01 ile D-04 arası.

Katlama dosyalarında olmayan, yine de bu spec'e alınan iki madde: 0054 denetim bulgusu A-2 (LOC-3 cümlesi, `local-infra.md`, AC-4) ve 0058 kapanış raporunun 3. önerisi (`usage-report.js --desc`, AC-9 ve AC-10).
