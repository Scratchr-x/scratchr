# Scratchr blockchain kurulum rehberi

Bu rehber arayüzü hosting'e (scratchr.io, cPanel Node.js uygulaması) koymaktan sonraki blockchain işlemlerini anlatır. Henüz senin adına zincire kontrat deploy edilmedi, para yatırılmadı veya cüzdan imzası alınmadı.

## Önce üç çalışma biçimini ayırt et

**Yerel demo:** `NEXT_PUBLIC_SCRATCHR_ADDRESS` boşsa kartlar tarayıcıda tutulur. Gerçek NFT, ETH veya oracle kullanılmaz. Tasarımı, kazımayı ve admin hesaplarını hemen deneyebilirsin.

**Kapalı testnet:** Gerçek kontrat ve oracle çalışır, ödeme test ETH'sidir. Test oyuncularıyla bu ortamda tüm süreci dene.

**Mainnet:** Ayrı kontrat, ayrı oracle/router, ayrı relayer yapılandırması ve gerçek ETH kullanılır. Test NFT'leri veya bakiyeler kendiliğinden mainnet'e taşınmaz.

Önemli: %50 başlangıç fonu tüm ödüllerin anında ödenmesini garanti etmez. Büyük ödül erken çıkarsa claim bekler. Kullanıcının hakkı silinmez; `Fund` ile bakiye tamamlandıktan sonra claim tekrar edilir. Kasa payı ödülden kesilmez. Kontrat, potansiyel ödül yükümlülüğü karşılanmadan kasa payı çekilmesine izin vermez.

## Ağ ve cüzdan

| Bilgi | Testnet | Mainnet |
|---|---|---|
| Chain ID | 46630 | 4663 |
| RPC | https://rpc.testnet.chain.robinhood.com | https://rpc.mainnet.chain.robinhood.com |
| Para birimi | ETH (test) | ETH |
| Explorer | https://explorer.testnet.chain.robinhood.com | https://explorer.mainnet.chain.robinhood.com |

Ağ değerlerini işlemden önce [Robinhood resmi ağ belgesinden](https://docs.robinhood.com/chain/connecting/) tekrar kontrol et. RPC anahtarı içeren bir bağlantıyı `NEXT_PUBLIC_` değişkenine koyma; bu alanlar herkese açıktır.

MetaMask gibi bir EVM cüzdanı kullan. Uygulama `Connect wallet` ile adres erişimi ister; işlem yaparken yapılandırılan ağa geçiş veya ağ ekleme isteği gönderir. Test ETH'sini [resmi faucet](https://faucet.testnet.chain.robinhood.com/) üzerinden al. Faucet koşulları değişebilir; sitedeki güncel adımları uygula.

Üç ayrı cüzdanı ayır:

- **Admin/deployer:** ilk owner `0x21807c26Bbc2D525e00Ae076c69b0EA3A59C2db0`. Seri oluşturur ve fonlar.
- **Relayer:** ayrı, düşük bakiyeli operasyon cüzdanı. Oracle proof işlemleri için gas öder. Admin cüzdanını relayer olarak kullanma.
- **Oyuncu:** satın alma ve claim testleri için başka cüzdan.

Özel anahtarı veya seed phrase'i bu sohbete, repoya, hosting paneline veya `NEXT_PUBLIC_` alanlarına koyma. Aşağıdaki komutlarda adresler herkese açık değerlerdir. İmza anahtarı Foundry'nin şifreli keystore'unda kalır.

## Gerekli araçları kur

Next.js için Node ve npm yeterlidir. OpenVRF relayer için Node 22 veya üstü, Docker Compose ve Foundry gerekir. Node 22+ kullanarak her iki projeyi çalıştırabilirsin.

Foundry'yi [resmi kurulum belgesine](https://getfoundry.sh/introduction/installation/) göre kur. `forge --version`, `cast --version` ve `docker compose version` komutlarının çalıştığını doğrula. Kurulumu rastgele bir kaynaktan kopyalama.

Admin anahtarını kendi terminalinde şifreli keystore'a aktar:

```bash
cast wallet import scratchr-deployer --interactive
```

Araç gizli anahtarı ve keystore parolasını etkileşimli ister. Anahtarı komut satırına argüman olarak yazma; shell history'de kalabilir. Keystore'un temsil ettiği adresi kontrol et:

```bash
cast wallet address --account scratchr-deployer
```

Bu adres ilk admin adresiyle eşleşmeli. Farklı bir deployer kullanacaksan bu projenin deploy yardımcısını değiştirmeden önce admin/deployer ayrımını bilinçli olarak düzenle; mevcut yardımcı aynı admin cüzdanıyla imza bekler. [Foundry keystore belgesi](https://getfoundry.sh/cast/reference/wallet/import/)

## Oracle'ı hazırla

Scratchr, OpenVRF'nin `requestFee()`, `requestRandomness(uint32)` ve authenticated `rawFulfillRandomness(uint256,uint256)` arabirimini kullanır. Bu sadece bir adres alanı değildir: zincirde gerçek router ve sürekli çalışan bir relayer gerekir. `MockRouter.sol` yalnızca yerel test içindir; testnet ödüllerinde ve mainnet'te kullanma.

Bu rehber hazırlanırken incelenen resmi kaynak revizyonu:

```text
Robinhood-OSS/OpenVRF
9fb960cfc4d41e38f9d3057bf547e0d9cdcd4cc2
```

[OpenVRF kaynak deposu](https://github.com/Robinhood-OSS/OpenVRF) proof, relayer ve güvenlik sınırlarını açıklar. Oracle bağımsız üretim denetimi gerektirir. Kullanılan revizyonu değiştirdiğinde entegrasyonu tekrar test et.

Ayrı bir klasörde indir:

```bash
git clone https://github.com/Robinhood-OSS/OpenVRF.git
cd OpenVRF
git checkout 9fb960cfc4d41e38f9d3057bf547e0d9cdcd4cc2
git submodule update --init --recursive
npm ci --ignore-scripts
forge test
npm test
cp .env.example .env
```

`.env` içinde testnet RPC, owner ve ayrı relayer adresini doldur. Başlangıç kapalı testinde `REQUEST_FEE_WEI=0` olabilir; bu durumda relayer gas'ı sen ödersin. Sıfır olmayan ücret kullandığında Scratchr oyuncudan kart fiyatına ek olarak router'ın güncel ücretini alır.

Router deploy için bu değerleri terminalde tanımla:

```bash
export OWNER_ADDRESS=0x21807c26Bbc2D525e00Ae076c69b0EA3A59C2db0
export RELAYER_ADDRESS=0xBURAYA_AYRI_RELAYER_ADRESI
export REQUEST_FEE_WEI=0
forge script script/Deploy.s.sol:Deploy \
  --rpc-url https://rpc.testnet.chain.robinhood.com \
  --account scratchr-deployer
```

`RELAYER_ADDRESS` örneğini gerçek adresle değiştir. Önce simülasyon çıktısını incele; doğruysa aynı komuta `--broadcast` ekleyerek router'ı deploy et. Çıktıdaki router adresini ve deployment block numarasını not al. Bu işlem Scratchr kontratını henüz oluşturmaz.

## Scratchr kontratını deploy et

Scratchr proje klasörüne dön:

```bash
cd ~/PROJECTS/ScratchApp
npm ci
npm run typecheck
npm test
npm run contracts:compile
```

Compile, `artifacts/Scratchr.json` ve arayüzün kullandığı `lib/abi.ts` dosyasını üretir. `npm test` yerel, geçici EVM'de çalışır; gerçek ağ işlemi değildir.

Router adresini kendi gerçek deploy adresinle doldur:

```bash
export RPC_URL=https://rpc.testnet.chain.robinhood.com
export ADMIN_ADDRESS=0x21807c26Bbc2D525e00Ae076c69b0EA3A59C2db0
export ROUTER_ADDRESS=0xBURAYA_DEPLOY_EDILEN_ROUTER_ADRESI
npm run deploy:contract
```

Bu ilk komut sadece simülasyon yapar: chain ID, router kodu, gas tahmini ve admin bakiyesini kontrol eder. `ROUTER_ADDRESS` cüzdan adresi değil, oracle kontratının adresidir.

Simülasyon doğruysa:

```bash
npm run deploy:contract -- --broadcast
```

Yardımcı `cast` üzerinden `scratchr-deployer` keystore'unu kullanır; şifre prompt'una kendin cevap ver. Deploy receipt'indeki Scratchr kontrat adresini kaydet. Bu adres frontend yapılandırmasına yazılacak.

Router sahibinin yeni Scratchr kontratını yetkilendirmesi gerekir:

```bash
cast send "$ROUTER_ADDRESS" \
  'setConsumerAuthorization(address,bool)' \
  0xBURAYA_SCRATCHR_KONTRAT_ADRESI true \
  --rpc-url "$RPC_URL" --account scratchr-deployer
```

Adres örneğini gerçek adresle değiştir. Yetkilendirme yapılmazsa `buy` revert eder.

## Relayer'ı çalıştır

OpenVRF klasöründeki `.env` içinde şu değerleri doldur:

```dotenv
RPC_URL=https://rpc.testnet.chain.robinhood.com
WS_URL=wss://BURAYA_WEBSOCKET_DESTEKLEYEN_RPC
CHAIN_ID=46630
ROUTER_ADDRESS=0xGERCEK_ROUTER
CONSUMER_ADDRESS=0xGERCEK_SCRATCHR
RELAY_ALL_CONSUMERS=false
START_BLOCK=ROUTERIN_DEPLOY_EDILDIGI_BLOK
POSTGRES_PASSWORD=GUCLU_RASTGELE_PAROLA
```

`WS_URL` için gerçekten çalışan Robinhood testnet WebSocket endpoint'i gerekir. HTTP adresini yalnızca `wss` yaparak çalışacağını varsayma. Kullandığın RPC sağlayıcısının Robinhood Chain destekli WSS adresini al. Kamu RPC'sinde WSS yoksa uygun sağlayıcı veya node gerekir.

OpenVRF `secrets/relayer-key` dosyasında relayer anahtarı bekler. Bu, admin anahtarı değildir. Kendi terminalinde ekrana/historiye yazdırmadan dosyaya gir:

```bash
mkdir -p secrets
chmod 700 secrets
python3 - <<'PY'
from getpass import getpass
from pathlib import Path
p = Path('secrets/relayer-key')
p.write_text(getpass('Dedicated relayer private key: ').strip() + '\n')
p.chmod(0o600)
PY
docker compose up -d --build
docker compose logs -f relayer
```

Relayer cüzdanına test ETH'si gönder. Yeni blok, request ve fulfillment kayıtlarını izle. `unauthorized consumer/relayer` mesajı varsa router izinlerini düzelt. Bütçe veya gas tavanı aşıldıysa upstream runbook'a göre sınırları değerlendir. Şimdilik sınırsız bütçe verme.

Relayer bir VPS veya sürekli açık sunucuda çalışmalıdır. Sitenin çalıştığı cPanel Node.js uygulaması bu uzun süreli işlemi çalıştırmaz. Mac'in uyursa yerel relayer durabilir ve satın alınan kartların ataması bekler.

Kapatırken:

```bash
docker compose down
```

`-v` ekleme: PostgreSQL volume'u request ve transaction recovery verisini tutar. Rastgele sonucu değiştiren yeni bir request oluşturma; aynı fulfillment/proof sonucunu yeniden teslim et. [Operasyon runbook'u](https://github.com/Robinhood-OSS/OpenVRF/blob/9fb960cfc4d41e38f9d3057bf547e0d9cdcd4cc2/docs/operator-runbook.md)

## Uygulamayı zincire bağla

Scratchr içinde `.env.local` oluştur:

```dotenv
NEXT_PUBLIC_NETWORK=testnet
NEXT_PUBLIC_SCRATCHR_ADDRESS=0xGERCEK_SCRATCHR_KONTRATI
```

Gerekirse herkese açık bir `NEXT_PUBLIC_RPC_URL` ekle. Dev server'ı yeniden başlat. Canlı site için aynı değişkenlerle yeniden build al ve hosting'e yeniden yükle; `NEXT_PUBLIC_` değerler build sırasında frontend'e yazılır.

Kontrat adresi yazıldığında demo modu kapanır. Artık kartlar localStorage'dan değil gerçek kontrattan okunur. Bir hata veya boş seri varsa demo kartlarıyla gizlenmez.

## İlk seriyi oluştur

Admin cüzdanıyla bağlan; Administration → Create series sekmesini aç.

- Kart ve arkaplan görsellerini IPFS veya kalıcı HTTPS depolamaya yükle. Kart görseli tam 1080 × 1920 px (9:16), arka plan tam 2560 × 1440 px (16:9) olmalı. Admin upload alanı yalnızca yerel önizleme yapar; dosyayı otomatik barındırmaz.
- `NEXT_PUBLIC_SITE_URL` değişkenine sabit HTTPS site adresini gir. NFT metadata, statik SVG ve etkileşimli HTML kart adresleri otomatik oluşturulur; elle JSON hazırlaman gerekmez. [NFT medya kurulumu](NFT-MEDIA-TR.md).

- Seri adı, supply, ETH fiyatı, satıştan kasa yüzdesi, her ödülün miktarı ve kazanan kart adetlerini yaz.
- Kazıma alanını yüzde olarak konumlandır; preview'de kontrol et.
- Finans bölümünde toplam ödül, kasa payı, net gelir ve ilk fonu incele.
- `Create series` ile kontrat çağrısını imzala. İlk ödül fonu bu işlemle kontrata gönderilir; ayrıca gas gerekir.

Örnek: 400 kart × 0.002 ETH = 0.8 ETH brüt. %10 kasa payı = 0.08 ETH. Bir adet 0.1 ETH, 12 adet 0.01 ETH ve 100 adet 0.001 ETH toplam 0.32 ETH ödül demektir. İlk %50 fon 0.16 ETH'dir. 113 kazanan, 287 kaybeden kart vardır. Net satışlar ödülleri karşılar; ancak bu, satışın başında havuzun tamamının yatırıldığı anlamına gelmez.

## Test oyuncusunu davet et

Testnet kontratı satın almaları davetle sınırlar. Admin panelindeki `Test player access` alanına oyuncu adresini yazıp `Allow player` işlemini imzala. `Revoke` sonraki satın almaları kapatır; mevcut NFT/claim hakları korunur. Mainnet chain ID 4663 ile deploy edilen kontratta satın almalar halka açıktır.

## Oyuncu akışını doğrula

Oyuncu cüzdanıyla:

1. `Buy a card`: kart bedeli + oracle ücreti gönderilir, gas ayrıca ödenir.
2. Receipt sonrası `My cards`: oracle fulfillment beklenir. Bu süreçte aynı serinin yeni satın alması kilitlidir. Başka seriler kullanılabilir.
3. Oracle ataması: ödül kalan sonlu desteden seçilir ve NFT oyuncuya mint edilir.
4. Kazıma: fare veya dokunma ile kaplamayı sil. Alt çubuk ilerlemeyi gösterir. Toplam alanın %80’i kazınınca kalan kaplama açılır ve sonuç görünür. Klavye için `Auto scratch` vardır; işlem tamamlandığında buton görünür kalır ve devre dışı olur.
5. Reveal işlemini cüzdanda onayla. Sonuç ve claim durumu NFT üzerinde kalır.
6. Kazandıysan `Claim reward` veya `Claim all rewards` kullan. Tek batch en fazla 50 karttır. Yetersiz fonlu bir kart batch'in tamamını revert ettirir; fonlu kartları tek tek claim edebilirsin.
7. Başka cüzdana transfer et. Eski sahibin claim'i başarısız, yeni sahibin claim'i başarılı olmalı. Önce claimed edilmiş kart ikinci ödül vermez.

Tam test kanıtını explorer linkleriyle sakla. Oracle sonucunu ayrıca bağımsız doğrula:

```bash
cd OpenVRF
node scripts/verify-request.mjs \
  --rpc "$RPC_URL" --router "$ROUTER_ADDRESS" \
  --request-id GERCEK_REQUEST_ID --from-block ROUTER_DEPLOYMENT_BLOCK
```

Purchase receipt'indeki `PurchaseRequested` event'inden request ID'yi al. Upstream verifier'da proof, random word ve callback delivery durumunu kontrol et. Oracle doğrulaması oyunun rezerv hesabının denetimi yerine geçmez.

## Yönetim ve düzeltme

Owner cüzdanıyla bağlandığında header altında **Administration** alanı görünür. **Create series** yeni seri ve tamamen düzenlenebilir yerel taslak içindir. **Manage series** mevcut serilerin görsellerini, rezervlerini ve erişim ayarlarını yönetir. Demo modunda da bu yönetim alanı yalnızca demo owner cüzdanı bağlıyken görünür; Demo studio herkese yönetim yetkisi vermez.

### Satılmış bir serinin görsellerini değiştirme

1. Yeni kart görselini tam 1080 × 1920 px, arka planı tam 2560 × 1440 px hazırla. Karttaki kazıma alanını mevcut yerleşimle aynı konumda tut. Arka plan görseli ayrı olabilir.
2. Görselleri kalıcı depolamaya yükle. Yeni dosya adresleri kullanmak eski önbelleklerin karışmasını önler. IPFS kullanıyorsan HTTPS gateway bağlantısını gir.
3. Metadata adresi otomatik oluşur; statik önizleme ve HTML kart yeni arka planı kullanır. Elle JSON yüklemen gerekmez.
4. **Manage series → Edit artwork** alanına iki görselin HTTPS adreslerini gir. Her adres en fazla 2.048 karakter olmalı; kontrat sınırı bayt cinsindedir. Dosya seçimi yalnızca önizleme yapar, otomatik yükleme yapmaz.
5. **Save artwork on-chain** düğmesiyle owner cüzdanından işlemi onayla; gas ödenir. Bu değişiklik serinin önceden satın alınmış NFT'lerinin görünümüne de uygulanır. Arşivlenmiş ve tümü satılmış serilerin görselleri de güncellenebilir; iptal edilenler güncellenemez.

Kart fiyatı, ödül tutarları ve adetleri, kasa payı, kazıma geometrisi, atanmış sonuçlar ve claim hakları değişmez. Cüzdanların ve NFT pazar yerlerinin görseli yenilemesi önbellek nedeniyle zaman alabilir. Kontrat ERC-4906 yenileme bildirimi gönderir; sınırsız token döngüsünden kaçınmak için bildirim tüm basılmış token aralığını kapsar.

**Dağıtım notu:** Bu işlev yeni kontrat kaynak kodunda bulunur. Önceki sürümü zincire dağıttıysan onu yerinde güncelleyemezsin; yeni kontratı derleyip dağıtman ve uygulamanın kontrat adresini güncellemen gerekir. Eski kontrattaki NFT'ler ve claim hakları eski kontratta kalır. Bu değişiklik hazırlanırken derleme veya test çalıştırılmadı.

### Diğer işlemler

- **Save draft / Delete local draft:** yalnızca tarayıcıdaki taslağı kaydeder/siler.
- **Cancel:** sıfır satış ve sıfır pending request olan hatalı seriyi iptal eder, ilk fonu owner'a döndürür. Zincir geçmişi kalır.
- **Archive:** satışları durdurur; pending draw bitmeden uygulanamaz. Satılmış NFT'ler açılabilir ve claim edilebilir. Satılmamış ödüller yükümlülükten çıkarılır.
- **Recover excess:** arşivlenmiş serinin satılmış NFT ödüllerini karşılayan fonu bırakıp fazlasını owner'a gönderir.
- **Sold out:** tüm kartlar atanınca seri otomatik arşivlenir ve Sold out görünür.
- **Fund:** eksik rezervi tamamlar; top-up cüzdan imzası ve ETH gönderimi gerektirir.
- **Withdraw:** sadece kazanılmış kasa payının rezerv üstündeki çekilebilir kısmıdır. Claim haklarını azaltmaz.
- **Admin ownership:** mevcut owner yeni adresi nominate eder; yeni cüzdan `Accept ownership` yapar. `.env` içindeki admin adresini değiştirmek mevcut kontratın owner'ını değiştirmez.

Admin değiştirdikten sonra bağlı relayer'ın çalıştığını doğrula. Scratchr owner değişimi oracle router owner'ını otomatik değiştirmez; bunlar ayrı kontratlardır.

## Mainnet'e geçiş

Mainnet'e geçiş bir ayarı değiştirip test NFT'lerini dönüştürmek değildir.

- Önce Scratchr kontratı, oracle/verifier ve ekonomik model için bağımsız review/audit yaptır. %50 fon modelinde ödemelerin bekleme ihtimalini ürün kararına dahil et; tam fonlamayı değerlendir.
- Testnet'te gerçek wallet ve proof ile yukarıdaki akışın tümünü, relayer durması ve eksik fon senaryolarını doğrula.
- Mainnet router ve Scratchr'ı ayrı deploy et. Mainnet relayer, RPC/WSS, chain ID ve deployment block değerlerini ayrı tut. Yeni finansman gerçek ETH'dir.
- Yardımcı script'te `RPC_URL` mainnet olur. Simülasyon için `npm run deploy:contract -- --mainnet`, imzalı deploy için `npm run deploy:contract -- --mainnet --broadcast` kullanılır.
- Frontend için `NEXT_PUBLIC_NETWORK=mainnet` ve yeni mainnet kontrat adresini yazıp yeniden deploy et. Önce küçük, tamamen fonlanmış bir seriyle receipt ve claim'i doğrula.
- Eski testnet ortamını farklı URL/deployment olarak sakla. Aktif yükümlülükleri olan eski mainnet kontratını yeni adresle gizleme.
- Source verification yap: explorer'ın contract verification ekranında standart JSON input, solc sürümü, optimizer 200, viaIR=true ve EVM Paris ayarlarını kullan. Compile script `artifacts/standard-input.json` üretir; imported source'lar da bu dosyada bulunur. Constructor owner/router argümanları gerçek deploy değerleri olmalı. [Robinhood deploy/verify belgesi](https://docs.robinhood.com/chain/deploy-smart-contracts/)

NFT sonucu oracle fulfillment sonrası zincirde herkese açıktır. Bu nedenle “kazınmamış NFT'nin sonucu alıcı tarafından öğrenilemez” iddiasında bulunma. Gerçek kör ikinci el satış için ayrı şifreleme/reveal mimarisi gerekir.

## Hata durumlarını hızlı ayırt et

| Mesaj / durum | Yapılacak işlem |
|---|---|
| No series has been published | Doğru kontrat/ağ kontrolü; admin ile ilk seriyi oluştur |
| Another draw is pending | Aynı request'in oracle delivery/log durumuna bak; redraw yapma |
| Unauthorized consumer | Router'da Scratchr adresini yetkilendir |
| Prize funding pending | İlgili seriye Fund ile ETH ekle; claim yeniden dene |
| Fees locked by prize reserve | Kasa çekimine izin verecek kadar tüm potansiyel ödülleri karşıla |
| Only ticket owner | NFT'nin güncel sahibi olan wallet ile bağlan |
| Incorrect price plus oracle fee | Oracle ücreti değişmiş olabilir; yenile ve tekrar simüle et |
| Wallet rejected / network mismatch | Cüzdanda doğru ağa geç ve ilgili işlemi onayla |
| Relayer manual_intervention / bütçe sınırı | Upstream runbook'taki nonce, receipt ve harcama recovery adımlarını uygula |
| RPC read error | Endpoint erişimi, chain ID, rate limit ve contract adresini kontrol et |

Frontend build başarısı, blockchain deployment veya oracle'ın çalıştığını kanıtlamaz. Bu rehberdeki canlı işlem/proof testleri ayrıca yapılmalıdır.

## Görselleri public klasöründen elle yayınlama

Yönetim panelindeki URL alanı ve dosya seçimi iki ayrı zorunlu yükleme değildir:

- **URL:** Canlı serinin kullanacağı, herkese açık ve kalıcı HTTPS görsel adresi. Metadata adresi otomatik oluşur.
- **Dosya seçimi:** Bilgisayardaki görseli tarayıcıda önizler. Dosyayı sunucuya veya public klasörüne kaydetmez. Demo yerel dosyayla kaydedilebilir; canlı kayıt için önizleme yerine yayınlanmış URL girilmelidir. Dosya seçmek mevcut görsel alanını yerel önizlemeyle değiştirir; sonrasında HTTPS adresini tekrar gir.

Kart görseli **1080 × 1920 px**, arka plan **2560 × 1440 px** olmak zorundadır. Yerel önizlemede PNG, JPEG veya WebP ve dosya başına en fazla 2 MB kabul edilir. Arka plan farklı ekranlarda kırpılacağından önemli detayları ortaya yakın yerleştir. Panel hem yerel dosyanın hem de kaydedilen görsel URL'sinin piksel ölçüsünü doğrular; otomatik boyutlandırma yapmaz. Zincir bu ölçüleri doğrulamaz, admin arayüzü uygular.

Örnek dosya yerleşimi:

- `public/decks/green-room/card.webp`
- `public/decks/green-room/background.webp`

Dosyaları yayın paketine ekle ve kullandığın sunucuda yeniden yayınla; üretim sunucusu çalışırken yalnızca klasöre dosya kopyalamak yeterli olmayabilir. URL'de `public` yazılmaz: `https://senin-domainin.com/decks/green-room/card.webp`. Panelde canlı kayıt için bu tam HTTPS adresini kullan. Metadata ve birleşik NFT görseli uygulama tarafından üretilir; ayrıca JSON dosyası hazırlama. Değişikliklerde yeni dosya adları kullanmak önbellek sorunlarını azaltır. Blob veya başka bir yükleme servisi gerekmez. Bu dosyaları sonraki yayınlardan kaldırma; mevcut NFT'ler bu adresleri kullanabilir.

## HTML NFT medyası

Yeni token bazlı SVG/HTML çıktıları, hosting gereksinimleri ve demo önizlemesi için [NFT-MEDIA-TR.md](NFT-MEDIA-TR.md) dosyasını izle. Bu özellik eklenirken test veya derleme çalıştırılmadı.
