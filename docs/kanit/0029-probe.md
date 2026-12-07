# 0029 kaynak ve probe kayıtları (2026-12-07)

Kapsam: spec 0029'un dayandığı dış sistem ve depo gerçekleri. Ana oturum 2026-12-07'de K-1..K-3'ü yerel dosyaları okuyarak doğruladı: salt okuma, token yok, ağ yok. Hiçbir ortam değişkeni, `.env`, yapılandırma dosyası, token veya çerez okunmadı ya da bu dosyaya yazılmadı. Bu dosyayı `business-analyst` yazdı; kendisi komut çalıştırmadı.

Etiketler:
- `(source)`: yerel kaynak dosyası okundu; `dosya:satır@commit` verilir.
- `(reported)`: başka bir oturumun bildirdiği, burada yeniden çalıştırılmamış gözlem.

## K-1 Sunucu taşıması (source)
- TabTab deposu `apps/server/src/mcp/route.ts:113@d6e8094`: `new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })`.
- Aynı handler'da kimlik doğrulama ve hız sınırı taşımadan önce çalışır (`route.ts:110-111@d6e8094`, yaklaşık). Sonuç: geçersiz bearer, Accept denetimine gelmeden 401 alır; 406 yalnız geçerli bir token ile görülür.
- `enableJsonResponse: true`: başarılı yanıt tek bir JSON gövdedir, olay akışı (SSE) değil. Spec'in "SSE ayrıştırıcı yok" kararı (§6 seçenek 3, R-1) buna dayanır; bu ayar değişirse karar yeniden açılır.

## K-2 SDK Accept denetimi (source)
- `@modelcontextprotocol/sdk` 1.32.2, `dist/cjs/server/webStandardStreamableHttp.js:473-475`: `Accept` başlığında `application/json` ya da `text/event-stream` yoksa yanıt `createJsonErrorResponse(406, -32000, 'Not Acceptable: Client must accept both application/json and text/event-stream')` olur.
- 406 gövdesinin tam biçimi (`jsonrpc`, `error.code`, `error.message`, `id: null`) bu kaynaktan çıkarıldı; canlı gözlenmedi (spec A-2). Adaptör yalnız HTTP durum koduna göre eşler, gövdeye bakmaz.

## K-3 TabTab'ın kendi istemcisi (source)
- TabTab deposu `e2e/support/mcp.ts:35@d6e8094`: `accept: 'application/json, text/event-stream'`. Spec'in gönderdiği değer bununla birebir aynıdır.

## K-4 Accept'siz POST, geçersiz bearer, 401 (reported)
- Pilot oturum bildirdi: loopback'teki TabTab sunucusuna `Accept` başlığı olmadan, geçersiz bearer ile POST, yanıt 401. Burada yeniden çalıştırılmadı ve çalıştırılmayacak.
- Sapma: routing kuralı ön-imza probe'unda yalnız GET'e izin verir; bu istek bir POST'tu. 0025 denetimi F-2 ile aynı sınıf. CEO'ya varsayım olarak bildirilir (spec A-6).
- Spec bu gözleme yalnız "406 neden gözden kaçtı" açıklamasında dayanır; hiçbir kabul ölçütü buna dayanmaz.

## K-5 Depo içi gerçekler (source, bu worktree)
- `harness/bin/desk/tabtab.js:77@8e27a5f`: `HELPER` başlıkları yalnız `content-type`, `authorization`, `content-length`; `Accept` yok.
- `harness/bin/desk/tabtab.js:161-166@8e27a5f`: `failFor` 406'yı `ERR validation_failed <key>` olarak bildirir (yanlış neden).
- `harness/bin/desk/tabtab.js:96@8e27a5f`: helper `spawnSync` ile en çok 20 s (`limit`) yaşar; `timeout: 10000` Node'da yalnız boşta kalma süresidir, akan bir yanıt onu sıfırlar. Boş stdout `Unreachable` olur (yazma kuyruğa girer).
- `harness/bin/tt.js:73-87@8e27a5f`: `flush` yalnız `Unreachable`'da durup kaydı tutar; başka bir `DeskError` yukarı fırlar ve kayıt dosyası silinmez (406 kaydı tutulur).
- `harness/bin/desk-parity.js:71@8e27a5f`: `listTools()` da `Accept` göndermiyor; gerçek sunucuya karşı `parity: live_bad_answer status=406` ile kapalı kalır (`desk-parity.js:89@8e27a5f`). 0030 adayı.
- `harness/policy.js:215@8e27a5f`: `harness/` altı satır 4 (product-config). `harness/policy.js:546-548@8e27a5f`: satır 4 yazımı, ana checkout'taki tek etkin spec imzalı ve `Unlocks:` yolu adlandırıyorsa her çağırana açıktır. 0025'teki ret, 0025'in ana checkout'ta tek etkin spec olmamasındandı (spec-critic SC-3'ün okuması; burada yeniden denenmedi).
- `harness/test/fake-tabtab.js:32-34@8e27a5f`: `send()` her yanıta `content-type: application/json` koyar; ham gövde adımı yanıtı kendisi yazmalıdır.
