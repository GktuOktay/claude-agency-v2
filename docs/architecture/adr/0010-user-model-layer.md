# ADR 0010 — Kullanıcı model katmanı ve model önceliği (ADR 0008'i genişletir)

- Status: Proposed (spec 0042 imzasıyla kabul sayılır)
- Date: 2026-12-21
- Decider: CEO (spec 0042 imzası bu ADR'yi kabul sayar); yazan: business-analyst
- Spec: `specs/active/0042-modes-and-onboarding.md` §6, §7.1; AC-11. Spec bu ADR'den üstündür.
- Extends: ADR 0008 (`docs/architecture/adr/0008-central-config-layers.md`). 0008'in "kullanıcı kapsamı" katmanını somutlaştırır; zemin, biçim ve bootstrap kararlarını değiştirmez.

## Context (Bağlam)

ADR 0008 üç katman tanımladı: `harness/agency/core.yml`, proje başına `.agency/project.yml` ve depoda olmayan kullanıcı kapsamı. Kullanıcı kapsamının içeriği o zaman yalnız TabTab adresi, token ve rol adlarıydı. Spec 0042 kullanıcıya bir çalışma modu (`economic`, `balanced`, `maximum`, `custom`) ve isteğe bağlı bir plan etiketi verir. Bu seçim hangi birimin hangi modelle çalışacağını etkiler. Modelin aynı birim için dört yerden gelebilmesi (birim frontmatter'ı, mod, adlandırılmış profil, proje) açık bir öncelik sırası gerektirir. Bu repoda `audit-heavy` gibi bir proje ayarı, kullanıcı ne seçerse seçsin `qa-engineer` ve `quality-office` birimlerini `opus`ta tutmalıdır.

## Decision (Karar)

1. **Kullanıcı katmanı:** `~/.config/agency/user-profile.yml` (`schema: 1`, `mode`, isteğe bağlı `plan`, yalnız `custom` ile `models:`). Katı YAML alt kümesi ve kendi ayrıştırıcı (ADR 0008 ile aynı); bilinmeyen anahtar reddedilir. Dosya özel, `O_NOFOLLOW` ile ve 600 izinle yazılır; sembolik bağlantılı profil veya dizin reddedilir. Yol depo dışındadır ve `permissions.deny` ile korunur.
2. **Mod tablosu:** `harness/agency/modes.yml` hangi birimin hangi lane'de `opus` aldığını tutar. Yalnız çözümleyici (resolver) bu dosyayı yükler. `plan` yalnız önerilen modu belirler (`pro` ise `economic`, aksi halde `balanced`); kota iddiası taşımaz.
3. **Öncelik (Type 1 kararı T1-1):** düşükten yükseğe, sonraki öncekini ezer:

   `birim frontmatter'ı` < `mod` < `adlandırılmış profil models:` < `proje models:`

   `custom` modunun `models:` girdileri mod katmanıdır; adlandırılmış profilin ve projenin `models:` değeri onları ezer. `routing.md`'deki lane 2 `opus` istisnaları her modda geçerlidir. Gate birimleri `sonnet` altına inemez (`verifier_model_floor`, zemin 0038).
4. **Sonuç örneği:** proje `audit-heavy` adlı adlandırılmış bir profil (veya kendi `models:` satırı) ile `qa-engineer` ve `quality-office` için `opus` ister. Kullanıcı `economic` seçse bile bu iki birim `opus` kalır, çünkü proje katmanı moddan üstündür.
5. **Komutlar:** yeni `harness/bin/agency.js` (`onboard`, `mode`, `plan`, `models`), izin listesi (allowlist) ile; yazan komutlar yalnız CEO terminalinde çalışır (`guard.js` ve `/dev/tty`). `models` salt okunurdur.
6. **Çalışan oturum:** mod, çalışan bir oturumu veya ajanı değiştiremez; etkisi sonraki çağrılarla başlar. Oturum başında `models:` satırı ana oturuma tavsiye olarak verilir; `usage-report.js` gerçekte neyin çalıştığını gösterir.

## Rejected (Reddedilen seçenekler)

- **Adlandırılmış profil modelleri uygulanmaz:** önceliği basitleştirirdi; ancak `balanced` gibi bir profil `audit-heavy` projede dört birimin modelini düşürürdü. Reddedildi (spec §6).
- **Adlandırılmış profil proje katmanının üstünde:** proje, kullanıcıdan daha çok şey bilir (kapı birimleri, risk); proje ayarını ezmek ADR 0008'in "ayar tabanı gevşetmemeli" ilkesine aykırıdır.
- **`~/.agency/` yolu:** hiçbir deny kuralı veya guard onu kapsamaz.
- **`agency-config.js` alt komutları:** ajan komutları orada kara liste (denylist) kullanır ve satır içi bir boşluk (S-09) vardır; yazan komutlar bunu miras alırdı. Maliyet: korunan bir ad daha.
- **Komut başına iş yerine oturum başı satır:** bağlı bir `routing.md`'den yol bilinmez.

## Consequences (Sonuçlar)

- Artı: model seçimi tek, okunur bir sırayla çözülür; proje, kullanıcının daha ucuz modunu gerektiğinde geçersiz kılabilir; zemin ve ADR 0008 kararları bozulmaz.
- Artı: kullanıcı profili depoda değildir, bir depo token veya model yönlendiremez.
- Eksi: dört kaynak vardır; "bu birim neden bu modelde?" sorusu için `agency.js models` çıktısına bakılır.
- Eksi: `economic` seçen kullanıcı, `models:` koymuş bir projede beklediğinden fazla `opus` harcayabilir; bu bilinçli bir tercihtir (T1-1), `models` komutu görünür kılar.
- Eksi: yeni korunan komut adı (`agency.js`) ve `guard.js` kuralları bakım yükü getirir.
