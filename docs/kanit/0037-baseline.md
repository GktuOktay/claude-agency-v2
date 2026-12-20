# Token taban çizgisi (kural değişikliğinden önce)

Tarih: 2026-12-20. Kaynak: bu projenin Claude Code transkriptleri, alt ajan dosyaları (687 alt ajan çalışması). Betik: /private/tmp/claude-501/s/590573289285/scratchpad/measure/baseline.js

Yeniden çalıştırma: `node /private/tmp/claude-501/s/590573289285/scratchpad/measure/baseline.js <transkript-dizini> <repo-dizini> | node <scratchpad>/measure/report.js <çıktı.md>`

Etiketler: ÖLÇÜLDÜ = transkriptten sayıldı. TAHMİN = hesap. ÖLÇÜLMEDİ = veri yok.

## Yöntem
- Her alt ajanın subagents/agent-*.jsonl dosyası ve .meta.json (agentType, description) okundu. Ana oturum dosyaları bu tablolara girmedi.
- Mükerrer kayıt: bir API mesajı, içerik bloğu başına birden çok assistant kaydına bölünüyor (örnek: 81 kayıt, 42 benzersiz mesaj kimliği). Kayıtlar message.id ile birleştirildi, her alanın en büyük değeri alındı, sonra mesajlar toplandı.
- Dört sütun ayrı tutuldu: input, cache-creation, cache-read, output. Bir çalışmanın değeri = benzersiz mesajların toplamı. Medyan ve p90 çalışmalar üzerinden (nearest-rank).
- cache-read, her istekte tüm bağlamı yeniden saydığı için en büyük sütundur; "okuma maliyeti" budur.

## 1. Ajan tipi başına token (ÖLÇÜLDÜ; çalışma başına toplam, medyan/p90)
| Tip | Çalışma | input | cache-creation | cache-read | output | 1. istek bağlamı |
|---|---|---|---|---|---|---|
| Explore | 4 | 16/20 | 60696/66749 | 374055/471648 | 5871/18172 | 34912/43205 |
| appsec | 92 | 22/52 | 64882/163704 | 453915/1441765 | 16927/44395 | 19664/23497 |
| architecture-board | 17 | 16/34 | 95632/210535 | 424232/1877541 | 22045/52605 | 14849/21608 |
| business-analyst | 139 | 24/68 | 85322/228737 | 637455/3020951 | 30980/81399 | 21077/23431 |
| claude-code-guide | 4 | 12/16 | 60815/90453 | 205547/344553 | 3779/7827 | 31042/38917 |
| delivery-manager | 13 | 14/22 | 37178/94499 | 158661/631421 | 6311/22832 | 20376/25367 |
| devops-sre | 61 | 48/98 | 73458/223362 | 779481/3369716 | 8500/58274 | 21124/24569 |
| general-purpose | 63 | 10/32 | 71726/106450 | 302966/1209836 | 2710/16659 | 63790/64580 |
| internal-auditor | 28 | 24/66 | 50056/136489 | 354456/1955185 | 8070/18944 | 18540/22594 |
| ops-steward | 11 | 10/20 | 27675/34592 | 95545/248028 | 2176/2990 | 19717/21685 |
| polyglot-engineer | 83 | 44/90 | 90164/347786 | 1013969/4710261 | 22614/61438 | 19519/23394 |
| qa-engineer | 64 | 32/86 | 57055/188277 | 440293/2267827 | 7632/24339 | 17868/21861 |
| quality-office | 15 | 10/20 | 36987/60057 | 125429/570262 | 5655/13192 | 18956/23197 |
| react-engineer | 6 | 24/40 | 39436/53267 | 372420/882982 | 6366/10830 | 17891/18561 |
| scout | 3 | 18/28 | 56324/135261 | 270000/884078 | 14298/31966 | 15614/15683 |
| software-architect | 6 | 36/118 | 101298/548736 | 1067501/6816648 | 36841/119616 | 18031/23682 |
| spec-critic | 61 | 16/34 | 61923/115045 | 323635/966882 | 15134/34250 | 16418/20081 |
| t1-probe | 5 | 4/4 | 8798/9195 | 8826/11318 | 308/318 | 8789/8828 |
| t1-probe-crash | 1 | 4/4 | 9153/9153 | 8787/8787 | 307/307 | 8789/8789 |
| talent-capacity | 5 | 16/18 | 59603/76307 | 268429/362316 | 14414/19548 | 23354/23980 |
| tech-comms | 1 | 20/20 | 43885/43885 | 294782/294782 | 9703/9703 | 15803/15803 |
| ux-writer | 1 | 14/14 | 42171/42171 | 170491/170491 | 8776/8776 | 16965/16965 |
| web-fetch | 4 | 4/8 | 28642/93775 | 4658/123750 | 3156/5976 | 4660/4706 |

Not: 5'ten az çalışması olan tiplerde (Explore, claude-code-guide, scout, talent-capacity, tech-comms, ux-writer, web-fetch, t1-*, react-engineer) medyan/p90 zayıf. Tanımlı ama hiç çalışmayan tipler: dotnet-engineer, flutter-engineer, marketing, product-designer, product-manager, python-engineer, rn-engineer, swift-engineer.

## 2. İlk istek bağlamı = sabit açılış maliyeti (ÖLÇÜLDÜ)
Tanım: ilk benzersiz mesajın input + cache-creation + cache-read toplamı (tablo 1, son sütun, medyan/p90).
- Özel tiplerin çoğu medyan yaklaşık 15k-24k token; en küçük gözlenen değerler 12k-18k.
- general-purpose yaklaşık 64k, Explore yaklaşık 35k, claude-code-guide yaklaşık 31k: yerleşik tipler.
- t1-probe yaklaşık 8.8k: en küçük gözlenen açılış.
- Bu sayı brief'i de içerir (ilk istekte brief vardır); saf sistem+araç maliyeti ile brief'in ayrımı ÖLÇÜLMEDİ.

## 3. Spec 0030-0035: aşama başına çalışma ve token (toplamlar ÖLÇÜLDÜ; sınıflama TAHMİN)
Seçim: description içinde 0030-0035 geçen çalışmalar. Numarasız description'lı 169 çalışma bu analizin dışında.
Sınıflama kuralı (betikte cls):
- spec-writing: business-analyst, description "write/draft/BA spec/refresh". fold/spec-fix: aynı tip, description fold/delta/fix/folds/teslim/notes/residual/resolved içeriyor.
- first-pass: spec-critic, appsec, architecture-board, qa-engineer, internal-auditor, quality-office için aynı spec ve tipte ilk çalışma (re-check anahtar kelimesi yoksa).
- re-check: description "re-check / round 2-3 / delta / final / diff check / finish" içeriyor. Anahtar kelimesiz ama aynı spec+tip için 2. ve sonraki çalışma: "re-check (uncertain)".
- first-pass hem imza öncesi kapıları (spec-critic, appsec, board) hem teslim kapılarını (QA, audit, quality-office) kapsar; ayrılmadı.
- Sınıflama yalnız description metnine dayanır; yanlış sınıf mümkün.

| Aşama | Çalışma | input | cache-creation | cache-read | output | çalışma başına input+cc+cr (ortalama) |
|---|---|---|---|---|---|---|
| delivery | 4 | 62 | 188881 | 1254797 | 32504 | 360935 |
| first-pass | 22 | 724 | 1888576 | 18538396 | 385433 | 928532 |
| fold/spec-fix | 26 | 530 | 2171578 | 18277876 | 661670 | 786538 |
| implementation | 11 | 650 | 1865322 | 25244969 | 383701 | 2464631 |
| re-check | 20 | 886 | 4882803 | 24147700 | 507942 | 1451569 |
| spec-writing | 7 | 232 | 649304 | 7806884 | 215935 | 1208060 |
| probe | 2 | 28 | 111715 | 383279 | 9452 | 247511 |
| re-check (uncertain) | 5 | 124 | 426180 | 4550506 | 133107 | 995362 |
| other | 5 | 204 | 451467 | 8906233 | 86331 | 1871581 |

Spec başına dağılım (aşama:çalışma):

| Spec | Dağılım |
|---|---|
| 0030 | delivery:1, first-pass:3, fold/spec-fix:4, implementation:4, re-check:1, spec-writing:3 |
| 0031 | first-pass:6, fold/spec-fix:3, probe:2, re-check:3, re-check (uncertain):2, spec-writing:1 |
| 0032 | delivery:1, first-pass:5, fold/spec-fix:13, implementation:7, re-check:11, re-check (uncertain):1 |
| 0033 | first-pass:2, fold/spec-fix:1, re-check:1, spec-writing:1 |
| 0034 | delivery:2, first-pass:5, fold/spec-fix:4, other:3, re-check:4, re-check (uncertain):2 |
| 0035 | first-pass:1, fold/spec-fix:1, other:2, spec-writing:2 |

Diff-only re-check iddiası için taban: sure re-check çalışması, first-pass çalışmasının 1.56 katı (çalışma başına ortalama). Brief'in diff mi tam spec mi olduğu ÖLÇÜLMEDİ; yalnız toplam hacim var.
Derlenmiş brief iddiası (okuma token'ı %55-70): okuma/yazma ayrımı (araç sonucu türüne göre) ÖLÇÜLMEDİ; ölçülen yalnız cache-read toplamlarıdır.

## 4. Açılış bağlamında ajan ve skill listesi (TAHMİN, 4 bayt/token)
- .claude/agents: 25 dosya, name+description satırları yaklaşık 3407 bayt, yaklaşık 852 token.
- .claude/skills: 30 dosya, name+description satırları yaklaşık 4266 bayt, yaklaşık 1067 token.
- Toplam yaklaşık 1918 token; Tools satırları, yerleşik ajanlar ve küresel skill listesi dahil değil, gerçek liste daha büyük.
- Ölçülen açılış medyanı 15k-24k ile kıyas: bu kalem birkaç yüzde. Alt ajanın isteminde bu listelerin bulunup bulunmadığı ÖLÇÜLMEDİ.
- "Kullanılmayan ajan/skill 0 token": tanımlı ama hiç çalışmayan 8/25 ajan var. Listede kalmalarının ana oturumdaki maliyeti ÖLÇÜLMEDİ (ana oturum ilk isteği bu betikte yok). Ajan sayısı oranıyla pay: yaklaşık %32 (TAHMİN).

## Sınırlar
- Yalnız alt ajan transkriptleri; ana oturum (koordinatör) maliyeti dahil değil.
- Numarasız 169 çalışma spec analizine girmedi; sınıflama description'a dayanır.
- Ücret hesabı yok; ham token.
- Her .meta.json bir çalışma sayıldı; devam ettirilen (resume) ajan ayrı sayılmış olabilir.
- Prompt/konuşma içeriği, gizli bilgi ve ev dizini yolu rapora alınmadı.
