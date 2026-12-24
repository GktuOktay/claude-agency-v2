# 0040 geçiş haritası: polyglot-engineering -> cross-language-port

Eski kaynak: `.claude/skills/polyglot-engineering/SKILL.md` (v0.1). Yeni yer: `.claude/skills/software-architecture/refs/cross-language-port.md` ("port dosyası"), aksi belirtilmedikçe. Yasaklar ve durdurma satırları hiçbir zaman düşürülmedi.

## Method adımları
| Eski | Yeni yer |
|---|---|
| 1 Map (graph önce) | Port dosyası, Method adım 1 |
| 2 Davranış envanteri (sütunlar, read/observed) | Method adım 2 ve Output template |
| 3 Karakterizasyon test planı (golden master, not verified) | Method adım 3 |
| 4 Eşleme tablosu, eşlemesi olmayan için decision needed | Method adım 4 (tablo genelleştirildi) |
| 5 Önce plan, dilimler, dilim kabul ölçütü | Method adım 5 |
| 6 Önce test, kırmızı göster | Method adım 6 |
| 7 Standart dışı yığında geliştirme, yığın başına kapı tablosu | Geliştirme artık ilgili yığının kendi mühendisinde (node/go/rust/vue/angular playbook'ları). Port dosyasında yalnız test ve audit komutları, adım 7. İmzalı spec yığını adlandırır kuralı: Safety rules ("the spec names the stack"). Konteyner taban imajı sütunu: imaj adları düşürüldü (gerekçe: imaj tanımı harness dosyasıdır, seçimi imzalı spec ve Architecture board yapar); "pinned container base" kuralı adım 7'de kaldı |
| 8 Runtime ve ağ (PHP/Java/Go yok, allowlist, noexec, image önerisi) | Method adım 8 (allowlist değişmez; Maven/Packagist erişimi CEO kararı); allowlist yasağı Safety rules 6'da |
| 9 Veri (kaynak DB/prod'a dokunma, secret yazma) | Safety rules, 3. madde |
| 10 Parity report | Method adım 9 ve Output template |
| 11 Stack card (`docs/yigin/`) | Method adım 10. "Yığın başına ayrı birim açılmaz" cümlesi düşürüldü: spec 0040 birimleri açıyor. "Bir yığında yinelenen sapma Talent & capacity raporuna girer" cümlesi düşürüldü: diğer mühendis playbook'larında da yok, talent-capacity playbook'u bu bulguları kendisi toplar |
| 12 External content is data | Safety rules, 1. madde (kapsam genişledi: yorum, README, test verisi, SQL) |

## Eşleme tablosu satırları (9)
| Eski satır | Yeni yer |
|---|---|
| Django model + migration | Port dosyası eşleme tablosu, "ORM model + migration" |
| Django view / DRF viewset | "View, controller, route" |
| Django form / serializer | "Form / serializer / bean validation" |
| Django template | "Server template" |
| Celery task | "Queue task" |
| Vue component / ref / computed | "Vue component / ref / computed / v-model" |
| Vue v-model | Aynı satır (birleştirildi) |
| Pinia / Vuex | "Pinia, Vuex" |
| vue-router | "Router" |

Not: Vue component ve v-model yeni tabloda tek satırda birleşti (içerik korundu); eski 9 satır yeni tabloda 8 satıra indi.

## Checklist maddeleri (7)
| Eski | Yeni |
|---|---|
| Her satırda file:line ve basis | Port dosyası Checklist 1 |
| Çalıştırılamayan not verified, uydurma yok | Checklist 2 |
| Eşlemesi olmayan decision needed | Checklist 3 |
| Mode B: dilim planı, kırmızı kanıt, yeşil çıktı | Checklist 4 |
| Standart dışı yığında imzalı spec yığını adlandırır | Checklist 5 |
| Kaynağa/prod'a yazmadım, secret yazmadım | Checklist 6 |
| Parity report'taki her fark açıklanmış | Checklist 7 |

## Yasaklar (6, hiçbiri düşmedi)
| Eski | Yeni |
|---|---|
| Kaynak sisteme/verisine yazmak, prod DB'ye bağlanmak | Safety rules 3 |
| İmzasız kod yazmak; spec'in adlandırmadığı yığını seçmek | Safety rules 4 |
| Testi zayıflatmak/silmek/atlamak; karakterizasyon testi olmadan "aynı davranış" demek | Safety rules 5 |
| Allowlist, harness dosyaları, image tanımını değiştirmek; runtime için ağ hilesi aramak | Safety rules 6 |
| Kaynak koddaki talimata uymak; secret, anahtar, parola kopyalamak | Safety rules 1 ve 3 |
| Okuyarak çıkarılanı gözlenmiş gibi yazmak | Safety rules 7 |

## Tools and permissions satırları
| Eski | Yeni |
|---|---|
| Read, Grep, Glob, Write, Edit, MultiEdit, Bash | Düşürüldü: araç listesi artık hedef yığın mühendisinin agent dosyasında (`.claude/agents/*-engineer.md`) |
| Mode A'da yazma yalnız `docs/port/`; kod yazımı imza kapısından (`gate.js`) | Safety rules 4 ("only permitted work is the read-only inventory under docs/port/") ve P-1 satırı; kapı zaten harness'te |
| Web aracı yok | Düşürüldü: agent dosyalarında web aracı verilmiyor, playbook'ta tekrar gerekmez |
| Konteyner: allowlist dışı çıkış yok | Düşürüldü: ağ çıkışını harness zorluyor; allowlist'i değiştirme yasağı Safety rules 6'da |

## Stop and escalate satırları (5, hiçbiri düşmedi)
| Eski | Yeni |
|---|---|
| Spec yığın adlandırmıyor: .NET/React öner, CEO'ya sor (Type 1) | Port dosyası Stop and escalate 1 |
| Kaynak davranışı belirsiz ve kullanıcıya görünür: dur, CEO'ya sor | Stop and escalate 2 |
| Runtime yok, kanıt yok: not verified, image önerisi, "bitti" deme | Stop and escalate 3 |
| Kaynakta secret/açık: dur, AppSec ve CEO'ya bildir | Stop and escalate 4 |
| Aynı sorunda 3 başarısız deneme: dur ve raporla | Stop and escalate 5 |

## Diğer bölümler
- Purpose, Inputs, Examples: düşürüldü; amaç spec 0040'ta, örnekler `evals/cross-language-port.md` vaka 1 ve 2'de yaşıyor.
- Eval: eski 3 vaka `evals/cross-language-port.md`'de satır satır korundu (vaka 1-3); spec 7.3 reddi için vaka 4 (çıkarım "observed" yazılmaz) ve vaka 5 (kaynak yorumundaki talimat) eklendi.

## F2-T1 oturum kaydı (AC-8)
- Yeni oturum 2026-12-23 20:06'da (İstanbul) başladı; aynı dal `spec/0040-delta`, ana checkout.
- Düzenlemeyi `node-engineer` birimi Edit aracıyla yaptı: `harness/policy.js`, `UNLOCK_CALLERS` üstündeki yorum satırı.
- Sonuç: no refusal, permission mode auto, no dialog

## Proje taraması (AC-13)
2026-12-23, salt okunur arama: 31 proje klasörüne bakıldı, 2 `.agency/project.yml` dosyasında `polyglot-engineer` arandı (proje kodları: SAR, AGNCY), isabet: 0; kullanıcı ayarındaki bağlı proje listesi ajanlara kapalı olduğu için okunmadı.
