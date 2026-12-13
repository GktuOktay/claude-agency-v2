# 0030 — Folds

Fold: F-1 — docs/kanit/0030-qa.md — (LOW) `harness/test/agency.sh`'ye ayrı ve yeni bir test durumu eklenir: onboarding cevapları stacks ["python"] ile effective.units içinde python-engineer bulunduğunu, dotnet cevapları ise bulunmadığını doğrular. Mevcut hiçbir test satırı değişmez. Bu fold 0030 ile TESLİM EDİLMEZ: imzalı 0030'un AC-13 (a) maddesi harness/test içinde başka değişikliği yasaklar. agency.sh'i açan bir sonraki imzalı spec ekler. — AC-10 / REQ-7

Fold: F-2 ve F-3 — docs/kanit/0030-qa.md — (INFO) polyglot skill satır 42 ve adım 8 ile polyglot agent'taki "port or develop in the named stack" ifadesi için metin değişikliği yok; kabul edilen kalıntı risk. Python bu yerlerde port kaynağı olarak kalır; internal audit bunu kabul etti. — AC-7

Fold: IA-1 — internal audit, head 45204398e622e25de91657896a09f983b5e76710 (sohbet devri; rapor dosyası yok) — (LOW) plan ve delta dosyalarındaki mutlak ev yolları ve oturum scratch yolları kapatıldı: plan'da proje-göreli yollar ve `<scratchpad>`; delta'da bu tür yol yoktu. — AC-13 (c)

Denetim sonucu: internal audit, head 45204398e622e25de91657896a09f983b5e76710 üzerinde "pass with conditions"; tek koşul IA-1.
