# Standart yığın kaydı

Tutan: Architecture board (GOV-02). Durumlar: **benimse** (varsayılan seçim), **dene** (küçük denemede), **değerlendir** (karar bekliyor), **çıkar** (yenisinde kullanma).
**Tercih kısıt değildir:** gerekçe aksini göstermedikçe seçim .NET ve React'tır (derin uzmanlık buradan gelir). Başka yığın yasak veya "ikinci sınıf" değildir: spec yığını adlandırıyorsa (imzalı spec CEO kararıdır) o yığında tam geliştirme yapılır; Architecture board görüş verir, engellemez.
Yeni teknoloji veya bağımlılık bu kayda ancak gerekçeyle ve CEO bilgisiyle girer (anayasa).

| Teknoloji | Durum | Gerekçe | Tarih | ADR |
|---|---|---|---|---|
| .NET 10 (ASP.NET Core, EF Core) | benimse | Öncelikli backend yığını (CEO'nun uzmanlık alanı) | 2026-11-02 | - |
| React + TypeScript + Vite | benimse | Öncelikli ön yüz yığını | 2026-11-02 | - |
| Docker (yerel geliştirme) | benimse | Yerel geliştirme her zaman Docker | 2026-11-02 | - |
| Plesk / iç sunucu, önde Cloudflare | benimse | Canlı hedef | 2026-11-02 | - |
| GitHub Actions (`harness/bin/check`) | benimse | Tek doğrulama komutu CI'da (PR #11) | 2026-11-02 | - |
| Playwright + axe (yalnız izole konteynerde) | benimse | Görsel ve erişilebilirlik doğrulaması (B15, CEO onayladı) | 2026-11-02 | - |
| graphify | benimse | Kod tabanı grafiği (anayasa kural 8) | 2026-11-02 | - |
| Python / Django | benimse (ikincil) | Mevcut sistemlerin kaynağı ve uygun işlerde hedefi; okuma, port ve yeni kod (polyglot-engineer). Ajan imajında Python 3.12 ve PyPI erişimi hazır | 2026-11-04 | - |
| Vue | benimse (ikincil) | Mevcut arayüzlerde ve spec adlandırırsa yeni işte kullanılır; yeni arayüzde tercih React | 2026-11-04 | - |
| PHP (Laravel), Java (Spring), Go | benimse (ikincil) | Okuma, port ve spec adlandırırsa geliştirme; çalıştırmak için ajan imajında ilgili çalışma zamanı gerekir | 2026-11-04 | - |
| k6 (yük testi) | değerlendir | Performans kriterlerini ölçmek için aday; henüz kurulu veya denenmiş değil, Scout raporu ve CEO bilgisi gerekir | 2026-11-04 | - |
| OWASP ZAP baseline (DAST) | değerlendir | Test ortamına karşı pasif güvenlik taraması için aday; henüz kurulu veya denenmiş değil | 2026-11-04 | - |
| Trivy (imaj ve bağımlılık tarama) | değerlendir | CI'da imaj taraması için aday; henüz kurulu veya denenmiş değil | 2026-11-04 | - |
| Mesaj kuyruğu, ikinci veritabanı, mikroservis ayrımı | değerlendir | Kabul kriteri gerektirmedikçe eklenmez | 2026-11-02 | - |
| SQLite (EF Core Sqlite sağlayıcısı) | değerlendir | Proje Masası Portalı: kullanıcı ve ekle-yalnız onay denetimi için gömülü depo (ek konteyner yok). Board koşullu onay; lisans/bakım Scout T-09, CEO bilgisi bekliyor. Docker Desktop'ta bind mount değil named volume | 2026-11-07 | ADR-P05 (taslak bekleniyor) |
| HtmlSanitizer (mganss, NuGet) | değerlendir | Proje Masası Portalı: BookStack HTML'inin sunucuda allowlist temizliği (REQ-11). Tek bakımcı riski; geçmiş XSS advisory'leri var (AppSec/Scout doğrulasın); sürüm sabitlenir, zafiyet taraması CI'da | 2026-11-07 | - |
| three (Three.js, çalışma zamanı) | dene | Agency Tower 3D vitrini (spec 0001, `showcase/agency-tower/`): tek çalışma zamanı bağımlılığı, vanilla + DOM katmanı. Board koşullu onay; Scout: MIT, güncel, advisory yok (`docs/scout/0001-agency-tower-deps.md`). CEO onayı 2026-11-14. Sürüm 0.187.0 sabit; `@types/three` aynı sürüm | 2026-11-14 | - |
| vitest + jsdom (yalnız dev) | dene | Agency Tower 3D birim ve DOM testleri; dev-only, dist'e girmez. Scout: MIT, güncel. CEO onayı 2026-11-14. vitest 5.1.0, jsdom 31.0.1 sabit | 2026-11-14 | - |
| Playwright (showcase, host koşusu) | değerlendir | Faz 2'ye ertelendi (spec 0001 kapsam dışı). Agency Tower 3D tarayıcı testleri; mevcut "yalnız izole konteynerde" kapsamı dışında, ya imajda koşar ya CEO kapsamı genişletir (görüş C2). Tarayıcı indirmesi `npm ci` dışında | 2026-11-13 | - |
| TanStack Query, React Router | değerlendir | React SPA veri önbelleği ve yönlendirme; SR.IMS ön yüzünde kullanılıyor (tasarım iddiası), kayda alınıyor; lisans MIT (Scout doğrulasın) | 2026-11-07 | - |
| React Native + Expo (TypeScript), yerel derleme (`prebuild`, `run:*`, Gradle, xcodebuild) | dene | Mobil aday: TS/React örtüşmesi, MIT. CEO deneme onayı 2026-11-21. Gerekçe eksik: ihtiyaç ve alternatifler (Flutter, Capacitor/PWA, MAUI, native) doğrulanmadı; deneme kontrol listesi ve Scout uzatması bekliyor. EAS ve OTA standart değil. Spec 0008 (Revizyon 49) `rn-engineer` birimini 1b'de açar; birim açmak satırı "benimse" yapmaz, "benimse" için deneme geçmeli ve ADR yazılmalı. Görüş: `docs/architecture/gorus-mobil-rn-expo-2026-11-21.md`; Scout: `docs/scout/0002-mobile-stack-rn-expo.md` | 2026-11-21 | - (benimse'de ADR zorunlu) |
| Jest + jest-expo, React Native Testing Library, Maestro (mobil test) | dene | Mobil birim/bileşen/E2E adayı; Maestro Apache-2.0, diğerleri MIT (Jest lisansı doğrulanmadı). Detox kayda alınmaz (RN 0.88 desteği doğrulanmadı). Birim açmak satırı "benimse" yapmaz (spec 0008 REQ-18) | 2026-11-21 | - |
| Flutter (Dart) | değerlendir | Mobil alternatif; CEO'nun adlandırdığı iki yığından biri. Lisans BSD (spec 0008, Scout doğrulasın). Birim açıldı, doğrulanmadı: deneme yok (spec 0012). Bu makinede Flutter SDK yok; iş 'araç zinciri kurulu değil' diye durur. Deneme spec'i geçince ADR ile yeniden değerlendirilir | 2026-11-28 | - |
| TabTab (şirket içi yönetim masası; MCP, HTTP JSON-RPC, yerel Docker) | değerlendir | Spec 0016 masa portunun `tabtab` arka ucu; CEO'nun kendi ürünü (Node 22 + Fastify + SQLite, tasarım `docs/architecture/tasarim/tabtab-koprusu-2026-12-02.md`). Yeni npm bağımlılığı yok: `tt.js` yerleşik Node ile konuşur. Zorunlu değil: `local` arka uç (git dalı, olay dosyaları) tam yedek. "dene" için Pilot B (spec 0016 AC-35..37) ve TabTab D-5 gerekir; "benimse"de ADR zorunlu. Board görüşü 2026-12-02: koşullu onay, CEO bilgisi bekliyor | 2026-12-02 | - (ADR önerildi) |
| Swift (SwiftUI, Xcode) | değerlendir | Mobil alternatif; CEO'nun adlandırdığı iki yığından biri. Lisans doğrulanmadı. Birim açıldı, doğrulanmadı: deneme yok (spec 0012). Bu makinede Xcode etkin geliştirici dizini değil; iş 'araç zinciri kurulu değil' diye durur. Deneme spec'i geçince ADR ile yeniden değerlendirilir | 2026-11-28 | - |
