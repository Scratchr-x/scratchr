# HTML kart ve statik NFT önizlemesi

Scratchr NFT'si sahiplik, atanmış ödül, reveal ve claim kayıtlarını kontratta tutar. Görselleri ve HTML içeriğini uygulamanın Node.js sunucusu üretir. Bunlar zincire gömülü medya değildir; sunucunun ve görsel dosyalarının erişilebilir kalması gerekir. Blob veya başka bir yükleme servisi kullanılmaz.

## Kurulum

1. `.env.local` ve yayın ortamına `NEXT_PUBLIC_SITE_URL=https://senin-domainin.com` ekle. Bu, yalnızca alan adıdır; sonuna `/api` gibi bir yol ekleme. Canlı seri oluştururken herkese açık HTTPS adresi gerekir.
2. Yeni kontratı normal dağıtım rehberindeki adımlarla dağıt ve adresini `NEXT_PUBLIC_SCRATCHR_ADDRESS` olarak ayarla. Bu değişiklik sırasında derleme/test çalıştırılmadı; önceki bytecode yeni kaynak kodunu içermez.
3. Siteyi Node.js üzerinde çalışan Next.js olarak yayınla. Saf statik export bu API'leri çalıştıramaz. Proje dosyalarıyla beraber `public` klasörü de sunucuda bulunmalı. Standalone paket kullanıyorsan `public` dosyalarını da pakete kopyala.
4. Kart arka planını `public/decks/...` içine koyup yayınla. Admin formuna `https://senin-domainin.com/decks/...` adresini gir. Kart 1080 × 1920 px, tema arka planı 2560 × 1440 px olmalı. Yerel dosya seçimi önizlemedir.
5. Metadata adresi panelde otomatik oluşur. JSON hazırlaman gerekmez. Seriyi oluşturduğunda kontrata `{id}.json` ile biten adres şablonu kaydedilir.

Örnek şablon:

`https://senin-domainin.com/api/nft/46630/0xKONTRAT_ADRESI/{id}.json`

`tokenURI(12)` bu şablondaki kısmı `12.json` olarak döndürür. Metadata şu adresleri içerir:

- `image`: aynı yolun `12.svg` çıktısı. Arka plan, Scratchr logosu, seri adı, üst ödül, folyo ve kart numarası birlikte render edilir. Zincirde reveal edilmiş kartta numaralar görünür.
- `animation_url`: `12.html`. Logo ve metinlerle birlikte kazınabilir karttır. Dokunma, fare ve Auto scratch desteklenir; yüzde 80'de görsel tamamen açılır.
- `external_url`: doğru kontrat/ağ ve kart numarasıyla Scratchr bağlantısı. Cüzdan bağlanınca bu NFT bağlı cüzdandaysa kart açılır.

## Görseller ve eski kontratlar

Aynı domain üzerindeki dosyalar doğrudan sunucunun `public` klasöründen okunup SVG içine gömülür. Logo ve font da gömülür; üçüncü taraf görüntüleyicinin görselin içinden harici dosya yüklemesine gerek kalmaz. Aynı domainli kart dosyalarını bu yüzden `public` altında tut.

Başka bir görsel sunucusu veya IPFS gateway kullanacaksan hostunu sunucu ortam değişkeni `NFT_ASSET_HOSTS` içine ekle. Örnek: `gateway.example.com,images.example.com`. Protokol/yol yazma; joker karakter kullanma. Yalnızca güvendiğin herkese açık hostları ekle, localhost veya özel ağ adreslerini ekleme. Yönlendirmeler takip edilmez; kart görseli PNG/JPEG/WebP ve en fazla 2 MB olmalıdır.

Aynı ağdaki önceki kontratların medya adreslerini çalışır tutmak için adreslerini `NFT_ADDITIONAL_CONTRACTS` içine virgülle ayırarak ekle. Şablonda kontrat adresi bulunduğu için farklı dağıtımlarda aynı token numarası karışmaz. Testnet ve mainnet ayrı ağlardır; eski testnet içerikleri için testnet ayarlarıyla çalışan ayrı bir yayın adresini koru. Domain değişikliği eski kontrat kayıtlarını otomatik değiştirmez.

Mevcut kontratlar yükseltilebilir değildir. Yeni tokenURI şablon desteği yeni dağıtım gerektirir. Güncel kontrat, `{id}.json` ile bitmeyen eski statik JSON adreslerini de aynen döndürür. Eski NFT'leri silme veya taşımayı varsayma.

## Etkileşim ve ödüller

HTML sayfası gerçek sonucu kontrattan okunan bir anlık görüntüyle gösterir. HTML içinde kazımak zincirde reveal işlemi yapmaz ve ödül ödemez. Open Scratchr bağlantısıyla uygulamaya dönülür; reveal ve claim'i mevcut NFT sahibi cüzdanıyla onaylar. Pazar yeri içindeki HTML, cüzdan eklentisi veya imza istemez.

Reveal ve claim işlemleri metadata güncelleme olayı yayınlar. Pazar yerlerinin önbelleği yüzünden görüntünün yenilenmesi gecikebilir. HTML yeniden yüklendiğinde güncel zincir durumu okunur. SVG/HTML çıktıları ve metadata aynı bloktaki kontrat verilerinden hazırlanır; bir RPC veya dosya hatası demo sonucuyla gizlenmez.

HTML çalıştırmayan görüntüleyiciler statik SVG'yi kullanabilir; destek platforma göre değişir. OpenSea'nin HTML medya biçimi desteği Robinhood Chain desteği anlamına gelmez. [Medya alanları](https://docs.opensea.io/docs/media-and-traits).

## Demo

My cards içindeki Interactive NFT preview bağlantısı demo kartını ayrı sekmede açar. Bu çıktı tarayıcıda oluşturulur; zincire yazılmaz ve başka ziyaretçilere yayınlanmaz. Yerel dosyadan seçilmiş görseller kullanılabilir. Harici bir görselin demo önizlemesine gömülebilmesi için görsel sunucusunun CORS izni vermesi gerekir; kendi sitendeki dosyalarda bu gereksinim yoktur.

Önizleme kazıma durumu yalnızca o sekmenin görünümüdür; demo envanterindeki reveal kaydını değiştirmez.
