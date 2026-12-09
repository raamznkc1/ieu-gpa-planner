# İEÜ GNO Planlayıcı

**Transkriptini yükle, GNO'nu saniyede gör.** İzmir Ekonomi Üniversitesi öğrencileri için GNO (genel not ortalaması) planlayıcı: dönem ortalamaları, hedef GNO ve mezuniyete kalan dersler, bölümün resmi müfredatı ve İEÜ not kurallarıyla.

[![CI](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4-6DB33F?logo=springboot&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-y%C3%BCklenebilir-5A0FC8?logo=pwa&logoColor=white)

**Canlı site:** yayına alınınca burada olacak. · **[English README](README.en.md)**

![Genel Bakış ekranı: GNO, son dönemin DNO'su, tamamlanan ve kalan AKTS, ortalama gelişimi grafiği ve mezuniyet ilerlemesi](frontend/public/screens/genel-bakis.jpg)

<table>
  <tr>
    <td width="40%"><img src="frontend/public/screens/hedef-gno.jpg" alt="Hedef GNO ekranı"></td>
    <td width="40%"><img src="frontend/public/screens/mezuniyet.jpg" alt="Mezuniyet Takibi ekranı"></td>
    <td width="20%" rowspan="2"><img src="frontend/public/screens/mobil.jpg" alt="Telefonda Genel Bakış ekranı"></td>
  </tr>
  <tr>
    <td align="center"><b>Hedef GNO</b>: hedefe ulaşmak için gereken ortalama</td>
    <td align="center"><b>Mezuniyet Takibi</b>: eksik dersler ve tahmini mezuniyet</td>
  </tr>
</table>

<!-- Ekran görüntüleri uydurma bir örnek hesaptan; yenilemek için: cd frontend && npm run screenshots -->

## Neden yaptım?

Bilgisayar Mühendisliği'nde 3. sınıftayım. Her dönem sonu aynı şeyi yaşıyordum: OBS notlarımı gösteriyor ama gelecek dönem alacağım dersleri ekleyip "bunlardan şu notları alırsam GNO'm kaç olur?" diye hesaplayamıyordum. İnternetteki GNO hesaplayıcılar da bölümümün müfredatını, seçmeli havuzlarını ya da tekrar alınan derste son notun sayıldığını bilmiyordu. Her seferinde her şeyi elle tek tek girmek zorunda kalıyordum.

Bu yüzden kendi aracımı yapmaya karar verdim. Artık OBS'den indirdiğim transkripti yüklüyorum, bütün notlarım saniyeler içinde müfredattaki yerlerine oturuyor. Hedef GNO'ma ulaşmak için bu dönem kaç ortalama yapmam gerektiğini ve mezuniyete kaç AKTS kaldığını tek ekranda görüyorum.

Bu proje benim için aynı zamanda baştan sona bir web uygulaması geliştirmenin nasıl bir şey olduğunu öğrendiğim ilk proje oldu. Spring Boot ile backend'i ve React ile arayüzü bir araya getirmeyi, Docker ile uygulamayı çalıştırmayı, e-posta doğrulamalı bir giriş sistemi kurmayı, her değişiklikte testlerin otomatik çalıştığı bir CI süreci oluşturmayı ve bir projeyi Git ile adım adım yönetmeyi burada öğrendim.

## Özellikler

- **Bölümünü ve müfredat yılını seç** (Mühendislik Fakültesi'nin 11 bölümü, 2025 ve sonrası / 2025 öncesi): 8 dönemlik dersler resmi müfredattan otomatik gelir.
- Her ders için **Aldım / Alıyorum / Almadım** seç, aldığın derslerin harf notunu gir.
- **Seçmeli ve GEC/GED satırlarında** asıl aldığın dersi o satırın havuzunda arayarak seç (listede yoksa elle yaz).
- Her dönemin altındaki **"Ders ekle"** satırıyla alttan/üstten aldığın ya da müfredat dışı bir dersi müfredatta arayarak veya elle ekle. Müfredat dersleri silinmez (yalnızca "Almadım" yapılır); eklediğin dersler silinebilir.
- FF, FD, NA ya da W aldığın derste (not yükseltmek için DD ve DC'de de) **"Tekrar al"**: ders seçtiğin sonraki döneme eklenir, GNO'da yeni alınış sayılır, eski satırda "X. dönemde tekrar alındı" yazar.
- Dönem ortalamanı (DNO) ve genel ortalamanı (GNO) İEÜ kurallarıyla anında gör.
- **Genel Bakış**: GNO ve önceki dönem sonuna göre değişimi, son dönemin DNO'su, tamamlanan/kalan AKTS, GNO/DNO gelişim grafiği, mezuniyet ilerlemesi ve dönem kartları tek ekranda.
- **Hedef GNO**: ulaşmak istediğin GNO'yu yaz; bu dönem aldığın derslerden ve mezuniyete kadar kalan derslerden hangi ortalamayı (ve yaklaşık hangi harf notunu) tutturman gerektiğini gör.
- **Mezuniyet Takibi**: geçtiğin derslerin AKTS'si (her dersin son alınışı AA–DD, S ya da EX ise), 240 AKTS'ye kalan miktar, tahmini mezuniyet dönemi ve müfredatta henüz tamamlanmamış dersler (alınmadı / alıyorsun / tekrar alınmalı).
- **Ctrl K araması**: üst bardaki aramayla ders kodu, ders adı ya da sayfa bul; derse tıklayınca o dönemine gidilir.
- **Transkriptten notları al**: OBS transkript PDF'ini yükle; dersler, notlar ve dönemler önizlenir, onaylarsan plana işlenir. PDF yalnızca tarayıcında okunur, sunucuya gönderilmez.
- **"Ya şu notları alırsam?"**: alacağın/tekrar alacağın dersler için not tahmini gir, GNO'nun ne olacağını gör. Hiçbir şey kaydedilmez.
- Altbilgideki **"💬 Öneri / Hata bildir"** formuyla giriş yapmadan da öneri ya da hata bildirilebilir; mesajlar yönetici sayfasında okunur.
- **Gizliliğe saygılı kullanım sayacı**: dış servis ve çerez yok; yalnızca günlük toplam sayılar tutulur, yönetici sayfasında son 30 günün grafiğiyle görünür (bkz. [Kullanım istatistikleri](#kullanım-istatistikleri)).
- Her kullanıcı kendi hesabıyla giriş yapar ve yalnızca kendi verisini görür. Hesap, e-postaya gelen **6 haneli kodla doğrulanır**; **şifremi unuttum**, **profilde şifre değiştirme** ve **tüm cihazlardan çıkış** vardır.
- **Türkçe ve İngilizce arayüz**: üst bardaki TR/EN düğmesiyle dil değişir; tercih tarayıcıda saklanır, ilk açılışta tarayıcının diline bakılır (bkz. [Dil desteği](#dil-desteği)).
- **Telefona yüklenebilir (PWA)**: tarayıcının "Uygulamayı yükle" ya da Safari'nin "Ana Ekrana Ekle" seçeneğiyle simge ana ekrana gelir, uygulama tam ekran açılır; bağlantı yokken de arayüz açılır (bkz. [Telefona yükleme](#telefona-yükleme-pwa)).

## Sayfalar

Giriş yapmamış ziyaretçi `/` adresinde **tanıtım sayfasını** görür: başlık, uygulamanın ekran görüntüleri, özellik kartları (transkript yükleme, hedef GNO, mezuniyet takibi, gizlilik) ve "Ücretsiz başla" / "Giriş yap" düğmeleri. Giriş formu `/giris`, kayıt formu `/kayit` adresindedir. Uygulama içi bir adrese (ör. `/yonetim`) giriş yapmadan gelinirse giriş formu açılır ve giriş yapınca aynı sayfada kalınır. Sayfanın başlığı, açıklaması ve Open Graph etiketleri `frontend/index.html`'de; ekran görüntüleri `frontend/public/screens/` altında, uydurma bir örnek hesaptan alınmıştır (bkz. [Tanıtım sayfasının ekran görüntüleri](#tanıtım-sayfasının-ekran-görüntüleri)).

Giriş yapınca solda bir menü (mobilde ☰ ile açılan çekmece), üstte arama (Ctrl K), bölüm/müfredat kutusu ve açık/koyu mod anahtarı vardır. Her sayfanın kendi adresi olduğundan yenileme, geri tuşu ve yer imleri çalışır; sunucu bu adreslerin hepsinde arayüzü döndürür.

| Adres | Sayfa |
|-------|-------|
| `/` | Genel Bakış (giriş yapılmamışsa tanıtım sayfası) |
| `/giris`, `/kayit` | Giriş ve kayıt formları |
| `/donemler` | Dönemlerim: dönem dönem dersler, durumlar ve notlar (`/donemler#donem-3` o döneme kaydırır) |
| `/hedef` | Hedef GNO |
| `/simulasyon` | Not Simülasyonu |
| `/mezuniyet` | Mezuniyet Takibi |
| `/transkript` | Transkript Yükle |
| `/ayarlar` | Ayarlar: bölüm, müfredat ve başlangıç yılı |
| `/profil` | Profil |
| `/yonetim` | Yönetim: son 30 günün kullanım sayıları ve geri bildirimler (yalnızca yöneticiler) |

Başlangıç yılı biliniyorsa dönemlerin yanında akademik dönem yazar (1. dönem "2023-24 Güz", 2. dönem "2023-24 Bahar"…) ve tahmini mezuniyet "2027 Bahar" gibi gösterilir. Tahmini mezuniyet kaba bir hesaptır: bu dönem alınan dersler geçilirse kalan AKTS, dönem başına 30 AKTS ile tamamlanır; ön koşullar ve dersin hangi dönemde açıldığı hesaba katılmaz.

## GNO kuralları

| Not | Katsayı | | Not | Katsayı |
|-----|---------|-|-----|---------|
| AA  | 4.00    | | DC  | 1.50    |
| BA  | 3.50    | | DD  | 1.00    |
| BB  | 3.00    | | FD  | 0.50    |
| CB  | 2.50    | | FF  | 0.00    |
| CC  | 2.00    | | NA  | 0.00    |

- Ortalama **AKTS ağırlıklıdır**: Σ(katsayı × AKTS) / Σ(AKTS), iki ondalığa yuvarlanır.
- Yalnızca **"Aldım"** durumundaki notlu dersler ortalamaya girer; "Alıyorum" ve "Almadım" girmez.
- **NA** (devamsızlıktan kalma) 0 sayılır ve ortalamaya girer.
- **W** (çekilme), **S** (yeterli), **U** (yetersiz), **EX** (muaf), **I** (eksik) ortalamaya girmez. Notu henüz girilmemiş dersler de girmez.
- Bir ders **tekrar alındıysa** GNO'da yalnızca **en son alınışın notu** sayılır (daha düşük olsa bile). "En son", dönem numarası en büyük olan alınıştır (1–8, ek dönemler 9–12). Dersler ders koduyla eşleştirilir (`se 115` = `SE 115`).
- Dönem ortalamasında (DNO) o dönem alınan bütün dersler sayılır.

## Teknolojiler

- Backend: Java 21, Spring Boot 4 (Web MVC, Data JPA, Validation, Security, OAuth2 Resource Server / JWT)
- Frontend: React 19, TypeScript, Vite, Tailwind CSS 4; PWA (web app manifest + service worker)
- Veritabanı: geliştirmede H2 (bellek içi), Docker'da PostgreSQL
- Testler: JUnit 5 + MockMvc, Vitest + Testing Library
- Docker, Docker Compose, GitHub Actions

## Yerelde çalıştırma (geliştirme)

Gerekenler: Java 21, Node.js 24+.

```bash
# 1) Backend (http://localhost:8080)
./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run

# 2) Arayüz, başka bir terminalde (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Arayüz `/api` isteklerini otomatik olarak 8080'deki backend'e yönlendirir.

E-postaları (doğrulama ve şifre sıfırlama kodları) görmek için Mailpit'i de başlatın; backend varsayılan olarak `localhost:1025`'e gönderir:

```bash
docker compose up -d mailpit    # gelen kutusu: http://localhost:8025
```

> Arayüzü Vite ile (5173) çalıştırıyorsanız, e-postadaki sıfırlama bağlantısı doğru sayfayı açsın diye backend'i `APP_BASE_URL=http://localhost:5173` ile başlatın.

> Geliştirmede veritabanı bellekte tutulur; backend kapanınca veriler (kullanıcılar dahil) silinir.
> H2 konsolu: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:gpadb`, kullanıcı: `sa`, şifre boş).

## Docker ile çalıştırma

Uygulama + PostgreSQL + Mailpit birlikte başlar, veriler kalıcıdır.

```bash
cp .env.example .env            # sonra .env içindeki JWT_SECRET'ı değiştirin
docker compose up --build
```

Uygulama: `http://localhost:8080`, gönderilen e-postalar: `http://localhost:8025` (Mailpit). Durdurmak için `docker compose down` (verileri de silmek için `docker compose down -v`).

> Windows'ta Docker Desktop için WSL2 gerekir: yönetici olarak `wsl --install` çalıştırıp bilgisayarı yeniden başlatın.

### Ortam değişkenleri

| Değişken | Açıklama | Varsayılan |
|----------|----------|------------|
| `JWT_SECRET` | Token imzalama anahtarı, **en az 32 karakter**. Docker'da zorunlu. | Geliştirmede sabit bir deneme anahtarı |
| `JWT_EXPIRATION` | Token geçerlilik süresi (ör. `24h`, `30m`) | `24h` |
| `POSTGRES_PASSWORD` | PostgreSQL şifresi (Docker Compose) | `gpa` |
| `SPRING_PROFILES_ACTIVE` | `prod` → PostgreSQL ayarları (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) kullanılır | — |
| `DATABASE_URL` | `postgres://kullanıcı:şifre@host:port/db` (Heroku Postgres verir). `DB_URL` yoksa JDBC adresine çevrilir, `sslmode=require` eklenir | — |
| `PORT` | Uygulamanın dinlediği port (Heroku verir) | `8080` |
| `REQUIRE_HTTPS` | `true` → HTTP istekleri HTTPS'e yönlendirilir, HSTS gönderilir (`prod` profilinde) | `false` |
| `DB_POOL_SIZE` | Veritabanı bağlantı havuzu boyutu (`prod`) | `5` |
| `MAIL_HOST` / `MAIL_PORT` | SMTP sunucusu | `localhost` / `1025` (Docker'da `mailpit`) |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | SMTP kullanıcı adı ve şifresi | boş |
| `MAIL_SMTP_AUTH` / `MAIL_STARTTLS` | Gerçek SMTP sağlayıcısında genelde ikisi de `true` | `false` |
| `MAIL_FROM` | Gönderen adı ve adresi | `GNO Planlayıcı <no-reply@ieugpa.local>` |
| `APP_BASE_URL` | E-postadaki bağlantıların başı (ör. `https://ieugpa.app`) | `http://localhost:8080` |
| `LINKEDIN_URL` | Altbilgideki LinkedIn bağlantısı; yalnızca `https://…linkedin.com/…` kabul edilir. Boşsa simge gizlenir | boş |
| `FEEDBACK_NOTIFY_EMAIL` | Her yeni geri bildirimde bildirim e-postasının gideceği adres. Yalnızca sunucuda tutulur, sitede gösterilmez. Boşsa e-posta gitmez | boş |
| `ADMIN_EMAILS` | Yönetici sayfasına girebilecek hesapların e-postaları, virgülle ayrılmış (hesap doğrulanmış olmalı). Boşsa kimse giremez | boş |
| `CLIENT_IP_SOURCE` | İstemci IP'sinin nereden okunacağı (geri bildirim sınırı; IP hiçbir yerde saklanmaz). `remote`: doğrudan bağlantı adresi. `forwarded-last`: `X-Forwarded-For` başlığının son değeri; Heroku yönlendiricisi bunu kendisi ekler, istemci taklit edemez | `remote` (`prod` profilinde `forwarded-last`) |

## Transkriptten içe aktarma

**Transkript Yükle** sayfasında (`/transkript`) OBS'den indirilen transkript PDF'i seçilir ya da sürüklenir.

- **Gizlilik:** PDF tarayıcıda [pdf.js](https://mozilla.github.io/pdf.js/) ile okunur; sunucuya gönderilmez, hiçbir yerde (localStorage dahil) saklanmaz. Sunucuya yalnızca her dersin kodu, adı, AKTS'si, plan dönemi ve notu gider. Ad, numara gibi kimlik alanları okunmaz; yalnızca bölüm kontrolü için "Program" satırı okunur.
- **Okuma:** her akademik dönem tablosundan Kodu, Dersin Adı, Y. Ders Kod, AKTS ve Başarı Notu sütunları alınır. Tekrar işareti (`*`) atılır; notu boş olan ders "Alıyorum" olur. Okunamayan satırlar önizlemede uyarı olarak listelenir.
- **Dönemler:** dönemler sırayla 1, 2, 3… plan dönemlerine yazılır; hazırlık atlanır. Yaz okulu dersleri bir önceki döneme eklenir; aynı ders o dönemde zaten varsa bir sonraki döneme yazılır.
- **Eşleştirme**, sırayla:
  1. **Tekrar:** daha önceki bir dönemde de alınmış ders yeni dönemde ekstra satır olur; GNO'da son not sayılır.
  2. **Zorunlu ders:** müfredattaki satırına yazılır ("Y. Ders Kod" doluysa önce o koda bakılır). Satır gerekirse transkriptteki döneme taşınır, böylece DNO'lar transkriptle aynı çıkar.
  3. **İkinci yabancı dil:** seviyesine göre müfredattaki SFL satırına gider: 101 → `SFL 1013`, 102 → `SFL 1024`, 201 → `SFL 201`, 202 → `SFL 202` (ör. `SPN 202` → `SFL 202`). Satırın kodu ve adı gerçek dersle değişir. İlgili SFL satırı yoksa ya da başka bir dersle doluysa ders ekstra olur.
  4. **Seçmeli / GEC:** dersin bulunduğu havuzun boş bir satırına yazılır (önce aynı dönemdeki satır).
  5. **Diğer:** müfredatta yeri olmayan ders o dönemde ekstra satır olur.
- **Önizleme:** dönem dönem bulunan dersler, notları ve plana nereye yerleşecekleri gösterilir; **Plana işle** ya da **İptal** seçilir. Plan birleştirilir: transkriptte olmayan satırlar olduğu gibi kalır. Mevcut bir not ya da durum değişecekse uyarılır ve satır "BB → AA" diye işaretlenir. Transkriptteki program seçili bölümle uyuşmazsa da uyarılır.
- **Başlangıç yılı:** transkriptin ilk (hazırlık dışı) dönemi Güz ise o akademik yıl planın başlangıç yılı olarak kaydedilir (Ayarlar'dan değiştirilebilir).
- **GNO kontrolü:** transkriptin GNO'su, önizlemede ve plana işlendikten sonra uygulamanın hesabıyla (iki hanede) karşılaştırılır; aynıysa "GNO tutuyor", farklıysa iki değer uyarıyla gösterilir.

Testler, `frontend/scripts/make-sample-transcript.mjs` ile üretilen **uydurma** bir transkript kullanır (`frontend/src/transcript/__fixtures__/ornek-transkript.pdf`; `npm run make:sample-transcript` ile yeniden üretilir). Arayüz testi PDF'ten çıkan ders listesini `ornek-transkript-import.json` ile karşılaştırır; backend testi aynı listeyi içe aktarır.

## Hesap ve güvenlik

E-posta adresiyle kayıt olunur:

- **Şifre:** 8–72 karakter, en az bir harf ve bir rakam içermeli. Kayıt ekranında şifre gücü gösterilir.
- **Doğrulama:** kayıttan sonra e-postaya **6 haneli kod** gider ve kod girilene kadar hesap açılmaz. Kod 10 dakika geçerlidir ve veritabanında yalnızca özeti (BCrypt) tutulur. 5 yanlış denemeden sonra kod geçersiz olur. "Kodu tekrar gönder" en az 60 saniye arayla çalışır; yeni kod eskisini geçersiz kılar.
- **Şifremi unuttum:** e-posta kayıtlıysa sıfırlama kodu ve formu dolduran bir bağlantı gider; ekranda her durumda aynı mesaj görünür. Şifre değişince açık oturumların hepsi kapanır.
- **Profil:** sol menünün altındaki profil kartından açılır. İsteğe bağlı ad (en fazla 50 karakter; selamlamada ve menüde görünür, yalnızca kullanıcının kendisine), şifre değiştirme (diğer cihazlardaki oturumlar kapanır), çıkış ve "tüm cihazlardan çık" buradadır.
- **Deneme sınırı:** aynı e-postayla 15 dakikada 5 hatalı girişten sonra giriş geçici olarak kapanır (`429` ve `Retry-After`). Şifre e-postayla sıfırlanınca sayaç da sıfırlanır. Sayaçlar bellekte tutulur; tek sunuculu kurulum için yeterlidir ve uygulama yeniden başlayınca sıfırlanır.
- **Bilgi sızdırmama:** giriş hatası her zaman "E-posta veya şifre hatalı"dır. Kayıt, "kodu tekrar gönder" ve "şifremi unuttum" bir e-postanın kayıtlı olup olmadığını cevapta ya da cevap süresinde belli etmez. Kayıtlı bir e-postayla tekrar kayıt olunursa sahibine "zaten hesabın var" e-postası gider. Doğrulanmamış bir hesaba tekrar kayıt olunursa şifre değişmez, yalnızca yeni kod gider. Kod girilirken şifre de gönderilir ve hesabın şifresi bu olur: e-postayı başkası önceden kendi şifresiyle kaydetmişse, hesap kodu alan e-posta sahibinin şifresiyle açılır.
- **Oturumlar:** JWT içinde bir oturum sürümü (`ver`) taşınır. Şifre değişince ya da "tüm cihazlardan çık" denince sürüm artar ve eski token'lar `401` alır.

## Geri bildirim ve yönetici sayfası

- **Form:** altbilgideki "💬 Öneri / Hata bildir" bağlantısı açar. Alanlar: tür (öneri, hata, diğer), mesaj (en fazla 2000 karakter) ve isteğe bağlı iletişim e-postası. Giriş gerekmez; istek token'sız gönderilir.
- **Spam koruması:** aynı IP adresinden saatte en fazla 5 gönderim (`429` ve `Retry-After`; sayaç bellekte, IP veritabanına yazılmaz). IP, `CLIENT_IP_SOURCE`'a göre okunur: Heroku'da `X-Forwarded-For` başlığının yönlendiricinin eklediği son değeri kullanılır, bu yüzden başlığın başına sahte adres yazmak sınırı aşmaya yetmez. Formda ekranda ve ekran okuyucularda görünmeyen bir bal küpü (honeypot) alanı vardır; doluysa gönderim normalmiş gibi cevaplanır ama kaydedilmez.
- **Bildirim:** mesaj veritabanına kaydedilir ve `FEEDBACK_NOTIFY_EMAIL` ayarlıysa o adrese bildirim e-postası gider (geliştirmede Mailpit'e düşer). E-postada yönetici sayfasının bağlantısı (`/yonetim`) vardır. Bildirim adresi ve yönetici listesi hiçbir cevapta ya da sayfada görünmez.
- **Yönetici sayfası:** `ADMIN_EMAILS`'teki hesaplar sol menüdeki "Yönetim" bağlantısıyla ya da `/yonetim` adresiyle açar (eski `/?yonetim=1` bağlantıları da buraya yönlenir). Mesajlar en yeniler önce listelenir, türe göre süzülür ve silinebilir. Diğer hesaplar `403` alır.

Yönetici sayfasının üstünde son 30 günün kullanım sayıları da vardır (bkz. [Kullanım istatistikleri](#kullanım-istatistikleri)).

Yerelde denemek için `.env`'e örneğin `FEEDBACK_NOTIFY_EMAIL=bildirim@ornek.test` ve `ADMIN_EMAILS=kendi-hesabin@std.ieu.edu.tr` yazıp `docker compose up --build` ile başlatın.

## Kullanım istatistikleri

Sitenin ne kadar kullanıldığını görmek için kendi yazdığımız basit bir sayaç var; dış servis, ücretli araç ya da çerez kullanılmaz. Altbilgideki "Gizlilik" notu aynı bilgiyi kullanıcıya gösterir.

- **Ne tutulur:** yalnızca günlük toplam sayılar, `daily_stat` tablosunda (sütunlar: gün, metrik, sayfa adı, sayı). Günler İstanbul saatine göre ayrılır. Metrikler:
  - `UNIQUE_VISITOR`: günlük tekil ziyaretçi; aynı kişi hangi sayfaları gezerse gezsin günde bir kez.
  - `PAGE_VIEW`: sayfa görüntüleme, sayfa adına göre (`landing`, `login`, `register` ve giriş sonrası sayfaların adları); aynı kişi aynı sayfada günde bir kez.
  - `SIGNUP`: e-postası doğrulanan yeni hesap.
  - `TRANSCRIPT_IMPORT`: plana uygulanan transkript (önizleme sayılmaz); kullanıcı başına günde bir kez.
  - `TARGET_SET`: hedef GNO belirleme; ön yüz son değişiklikten 2 saniye sonra bir kez bildirir, sunucu kullanıcı başına günde bir kez sayar.
- **Ne tutulmaz:** IP adresi, tarayıcı kimliği (User-Agent), kullanıcı numarası ya da e-posta istatistik tablosuna yazılmaz.
- **Tekrar sayımı:** "Aynı kişi" anlamak için IP + tarayıcı kimliği (ve sayfa adı) ya da kullanıcı numarası, her gün rastgele üretilen ve hiçbir yere yazılmayan bir anahtarla HMAC'lanır. Yalnızca bu özetler bellekte tutulur; gün değişince anahtar ve özetler silinir, sunucu yeniden başlayınca da gider. Böylece günler arasında kimse eşleştirilemez. Bir ziyaretçinin saatte en fazla 60 görüntüleme isteği işlenir.
- **Botlar:** sayaç JavaScript ile gönderilir, JS çalıştırmayan botlar hiç gelmez. Sunucu boş ya da "Mozilla/" içermeyen tarayıcı kimliklerini ve bilinen bot/betik imlerini (`bot`, `crawl`, `spider`, `headless`, `curl`, `python` vb.) saymaz. Ön yüz otomasyonla (`navigator.webdriver`) çalışan tarayıcılardan hiç göndermez.
- **Kullanıcının tercihi:** tarayıcıda "Do Not Track" ya da Global Privacy Control açıksa ön yüz sayaca hiçbir şey göndermez.
- **Yönetici sayfası:** `/yonetim`'in üstünde beş toplam kutusu (günlük tekil ziyaretçi ilk sırada), seçilen metriğin 30 günlük sütun grafiği, "Tablo olarak göster" ve en çok görüntülenen sayfalar. 30 günden eski satırlar silinmez; yalnızca toplam sayı oldukları için kişisel veri değildir.

### E-posta akışını Mailpit ile denemek

1. `docker compose up --build` (ya da yalnızca `docker compose up -d mailpit` + `./mvnw spring-boot:run`).
2. `http://localhost:8080` → **Kayıt ol** → e-posta ve şifre.
3. `http://localhost:8025` (Mailpit) → gelen e-postayı aç, 6 haneli kodu doğrulama ekranına gir.
4. Şifre sıfırlama: giriş ekranında **Şifremi unuttum** → Mailpit'teki e-postada **Yeni şifre belirle** düğmesine tıkla; kod ve e-posta dolu gelir, yeni şifreyi gir.

Geliştirmede hiçbir e-posta gerçek alıcıya gitmez; hepsi Mailpit'te kalır. Yayında gerçek bir SMTP sağlayıcısının bilgileri `MAIL_*` değişkenleriyle verilir.

## Yayına alma (Heroku)

Uygulama Heroku'ya Docker imajı olarak gider (`heroku.yml` → `Dockerfile`). Veritabanı Heroku Postgres'tir; bağlantı `DATABASE_URL`'den otomatik okunur. HTTPS'i Heroku karşılar; uygulama `X-Forwarded-Proto` başlığına bakarak HTTP'yi HTTPS'e yönlendirir.

```bash
heroku login
heroku create ieugpa                      # uygulama adı boştaysa
heroku stack:set container -a ieugpa      # Dockerfile ile kur
heroku addons:create heroku-postgresql:essential-0 -a ieugpa   # DATABASE_URL'i ekler
heroku config:set -a ieugpa   SPRING_PROFILES_ACTIVE=prod   REQUIRE_HTTPS=true   JWT_SECRET="$(openssl rand -base64 48)"
heroku config:set -a ieugpa   APP_BASE_URL=https://ieugpa.app   MAIL_HOST=...   MAIL_PORT=587   MAIL_USERNAME=...   MAIL_PASSWORD=...   MAIL_SMTP_AUTH=true   MAIL_STARTTLS=true   MAIL_FROM="GNO Planlayıcı <no-reply@ieugpa.app>"
git push heroku main                      # imajı kurar ve başlatır
heroku logs --tail -a ieugpa
```

Kendi alan adın için (ör. `ieugpa.app`):

```bash
heroku domains:add ieugpa.app -a ieugpa
heroku domains:add www.ieugpa.app -a ieugpa
heroku certs:auto:enable -a ieugpa        # ücretsiz, otomatik yenilenen sertifika (ücretli dyno gerekir)
heroku domains -a ieugpa                  # alan adı panelinde girilecek "DNS target" değerleri
```

Alan adı panelinde: `www` için **CNAME** → Heroku'nun verdiği DNS target; kök alan (`ieugpa.app`) için sağlayıcı destekliyorsa **ALIAS/ANAME** (ya da "CNAME flattening") → aynı target. Desteklemiyorsa kök alanı `www`'ye yönlendir.

> Notlar: `JWT_SECRET` değişirse herkesin oturumu kapanır. Veritabanı tabloları açılışta otomatik oluşur/güncellenir; müfredat verisi de açılışta yüklenir.


## Müfredat verisi

Bölüm öğretim programları İEÜ'nün resmi ECTS sayfalarından ([ects.ieu.edu.tr](https://ects.ieu.edu.tr/new/firstCycle.php)) bir kere çekilip projede JSON olarak saklanır: `src/main/resources/curriculum/<bölüm>.json`. Uygulama çalışırken siteye gitmez.

- **Bölümler:** Mühendislik Fakültesi'nin 11 bölümü: Bilgisayar (`ce`), Yazılım (`se`), Endüstri (`ie`), Elektrik-Elektronik (`eee`), Gıda (`fe`), İnşaat (`cive`), Makine (`me`), Genetik ve Biyomühendislik (`gbe`), Biyomedikal (`bme`), Mekatronik (`mce`), Havacılık ve Uzay (`ae`).
- **Programlar:** Her bölüm için iki öğretim programı ayrı tutulur: `2025` (2025 ve sonrası girişliler) ve `2020` (2025 öncesi, 2020–2024 girişliler).
- **Dersler:** Her ders için kod, ad, AKTS, dönem (1–8) ve tür: `COMPULSORY` (zorunlu), `ELECTIVE` (seçmeli: `ELEC 001`, tamamlayıcı mühendislik: `TMD 001`), `POOL` (GEC/GED havuzu: `POOL 003`).
- **Havuzlar:** Seçmeli ve havuz satırlarının yerine alınabilecek derslerin listeleri `pools` altında tutulur (`ELECTIVE`, `COMPLEMENTARY`, `POOL 003` ...).

Açılışta `CurriculumLoader` bu dosyaları veritabanına yükler. Her dosyanın SHA-256 özeti saklanır: dosya değişmediyse bir şey yapılmaz, değiştiyse o bölüm silinip yeniden yazılır.

### Güncelleme

Üniversite programları değiştirdiğinde (Node.js 18+ gerekir):

```bash
node scripts/fetch-curriculum.mjs          # tüm bölümleri yeniden çek
node scripts/fetch-curriculum.mjs ce se    # yalnızca seçilen bölümler
git diff src/main/resources/curriculum     # neyin değiştiğine bakın
./mvnw test                                # veri testleri (8 dönem, AKTS toplamları, havuzlar)
```

Sonra değişen JSON dosyalarını commit'leyin; uygulama bir sonraki açılışta yeni veriyi kendisi yükler.

- **Uyarılar:** Betik her dönemin AKTS toplamını sayfadaki "Toplam" satırıyla karşılaştırır. Okuyamadığı satırları ve boş havuzları uyarı olarak yazar.
- **Yeni bölüm:** `DEPARTMENTS` listesine eklenir; `section`, sitedeki `akademik.php?section=...` değeridir.
- **Sertifika:** Site sertifika zincirindeki ara sertifikayı göndermiyor. Betik bu yüzden GoDaddy G2 ara sertifikasını (`scripts/godaddy-g2-intermediate.pem`) kullanır; TLS doğrulaması kapatılmaz.

Sitedeki veriyle ilgili bilinen durumlar (veri olduğu gibi alınmıştır):
- Gıda Mühendisliği'nin iki programı sitede aynıdır.
- 2020 programlarında Elektrik-Elektronik 239, Makine ve Havacılık 241 AKTS'dir (birer dönem 29/31).
- 2013–2019 girişlilerin programları alınmamıştır.

## Dil desteği

Arayüz Türkçe ve İngilizcedir. Metinler kodda Türkçe yazılır ve `t()` ile sarılır (`frontend/src/i18n.ts`); İngilizce karşılıkları `frontend/src/i18n.en.ts` sözlüğündedir. Değişkenler `t('{n}. dönem', { n: 3 })` biçiminde, İngilizce tekil/çoğul `{n|course|courses}` biçiminde yazılır.

- Dil, üst bardaki **TR/EN** düğmesiyle değişir ve `localStorage`'da (`ieu-gpa-lang`) saklanır; kayıtlı tercih yoksa tarayıcının dili Türkçeyse Türkçe, değilse İngilizce açılır.
- İngilizcede ondalık nokta (3.20), yüzde işareti sonda (38%) ve dönem adları "Fall 2023-24" biçimindedir; bölüm adları müfredat verisindeki İngilizce adlardır (ders adları zaten İngilizce).
- Sunucunun Türkçe hata ve bilgi mesajları tarayıcıda çevrilir (değişken içerenler kalıpla).
- `i18n.test.tsx`, kodda kullanılan her metnin sözlükte olduğunu ve İngilizce sayfalarda Türkçe metin kalmadığını denetler: yeni bir `t('...')` eklediğinde İngilizcesini sözlüğe yazmazsan test kırılır.

## Telefona yükleme (PWA)

Site bir Progressive Web App'tir: Android'de ve bilgisayarda Chrome/Edge'in **Uygulamayı yükle** seçeneğiyle, iPhone'da Safari'de **Paylaş → Ana Ekrana Ekle** ile ana ekrana eklenir ve tarayıcı çubuğu olmadan açılır. Tarayıcı destekliyorsa menüde ve tanıtım sayfasında **"Uygulamayı yükle"** düğmesi çıkar.

- `frontend/public/manifest.webmanifest`: ad, renkler, simgeler ve kısayollar (Dönemlerim, Hedef GNO, Mezuniyet Takibi).
- `frontend/public/sw.js` (hizmet çalışanı, yalnızca derlenmiş sürümde kaydedilir): arayüz dosyalarını önbelleğe alır, böylece bağlantı yokken de uygulama açılır. **API isteklerine dokunmaz**; notlar ve GNO her zaman sunucudan gelir, hiçbir kişisel veri önbelleğe yazılmaz.
- Simgeler `frontend/public/icons/` altında; `frontend/scripts/make-icons.mjs` ile üretilir (`cd frontend && npm run make:icons`). Sekme simgesi `frontend/public/favicon.svg`.

## Tanıtım sayfasının ekran görüntüleri

Tanıtım sayfasındaki görüntüler (`frontend/public/screens/*.jpg`, İngilizce arayüzdekiler `screens/en/`) betikle yeniden üretilir; tasarım değişince çalıştırın:

```bash
docker compose up --build -d      # uygulama (http://localhost:8080) ve Mailpit (http://localhost:8025)
cd frontend
npm run screenshots
```

- **Yalnızca uydurma örnek hesap:** betik her çalıştırmada `ornek-<zaman>@ornek.test` adresiyle yeni bir hesap açar (`.test` hiçbir zaman gerçek bir adres değildir). Doğrulama kodunu Mailpit'ten okur, "Yiğit Koç" adını, Bilgisayar Mühendisliği 2020 müfredatını, 2023 başlangıç yılını ve sabit notları girer. Görüntüler yalnızca bu hesapla, her biri boş bir tarayıcı bağlamında alınır. Tarayıcınızdaki oturumlara ya da başka hesaplara dokunulmaz.
- **Yalnızca yerelde çalışır:** `APP_URL` ve `MAILPIT_URL` yerel değilse (`localhost`, `127.0.0.1`) betik hiçbir şey yapmadan durur. Böylece yayındaki sitede örnek hesap açılmaz.
- **Tarayıcı:** [Playwright](https://playwright.dev/) (`playwright-core`) bilgisayardaki Edge'i kullanır, ayrıca tarayıcı indirmez. Chrome için `SCREENSHOT_BROWSER=chrome npm run screenshots`.
- **Çıktı:** masaüstü (1280×800, 1,5 kat) açık ve koyu Genel Bakış, Hedef GNO, Mezuniyet Takibi; telefon (390×844, 2 kat) Genel Bakış. Üst bardaki "2026-2027 Güz" gibi dönem yazısı çalıştırıldığı tarihe göre değişir.
- Örnek hesaplar yerel veritabanında kalır; `docker compose down -v` ile veritabanı sıfırlanınca silinir.

## Testler

```bash
./mvnw test                     # backend
cd frontend && npm test         # arayüz
```

GitHub Actions her push'ta backend ve arayüz testlerini çalıştırır, Docker imajını derler ve `docker compose` ile ayağa kaldırıp kayıt → Mailpit'ten kodu okuyup doğrulama → not girişi → GNO akışını dener.

## API

`/api/auth/register`, `/login`, `/verify`, `/resend-code`, `/forgot-password` ve `/reset-password` dışındaki tüm adresler `Authorization: Bearer <token>` başlığı ister; yoksa `401` döner.

| Metot  | Adres | Açıklama |
|--------|-------|----------|
| POST   | `/api/auth/register` | Kayıt ol; e-postaya doğrulama kodu gider → `{ message }` (202, her durumda aynı) |
| POST   | `/api/auth/verify` | E-postayı kodla doğrula; hesabın şifresi istekteki şifre olur → `{ token, email }` |
| POST   | `/api/auth/resend-code` | Yeni doğrulama kodu (en az 60 sn arayla) → `{ message }` (202) |
| POST   | `/api/auth/login` | Giriş yap → `{ token, email }`; doğrulanmamış hesapta `403` (`reason: EMAIL_NOT_VERIFIED`) |
| POST   | `/api/auth/forgot-password` | Kayıtlıysa sıfırlama kodu gönder → `{ message }` (202, her durumda aynı) |
| POST   | `/api/auth/reset-password` | Kodla yeni şifre; eski oturumlar kapanır → `{ token, email }` |
| POST   | `/api/auth/change-password` | Şifre değiştir; diğer oturumlar kapanır → `{ token, email }` (yanlış mevcut şifre `400`) |
| POST   | `/api/auth/logout-all` | Bütün cihazlardaki oturumları kapat (204) |
| GET    | `/api/auth/me` | Giriş yapan kullanıcı: `email`, `displayName`, `admin` (yönetici sayfasına girebilir mi) |
| PUT    | `/api/auth/profile` | İsteğe bağlı adı kaydet; boş ad siler → `/api/auth/me` cevabı |
| GET    | `/api/site` | Herkese açık site bilgileri (`linkedinUrl`) |
| POST   | `/api/feedback` | Geri bildirim gönder, giriş gerekmez (202); IP başına saatte 5 |
| GET    | `/api/admin/feedback` | Yönetici: geri bildirimler, en yeniler önce (en fazla 500) |
| DELETE | `/api/admin/feedback/{id}` | Yönetici: geri bildirimi sil (204) |
| POST   | `/api/stats/view` | Sayfa görüntüleme sayacı, giriş gerekmez; her durumda 204 (`{"page": "overview"}`) |
| POST   | `/api/stats/target` | Hedef belirlendi; kullanıcı başına günde bir sayılır (204) |
| GET    | `/api/admin/stats` | Yönetici: son 30 günün günlük sayıları, toplamlar ve sayfalara göre görüntülemeler |
| GET    | `/api/curricula` | Bölümler ve öğretim programları |
| GET    | `/api/curricula/{bölüm}/{program}` | Programın dönem dersleri ve seçmeli/GEC havuzları (ör. `/api/curricula/ce/2025`) |
| GET    | `/api/plan` | Planım: seçili bölüm/program ve tüm dersler (henüz seçilmediyse `404`) |
| PUT    | `/api/plan` | Bölüm ve program seç; plan müfredattan kurulur (program değişirse dersler sıfırlanır) |
| PUT    | `/api/plan/start-year` | Planın başlangıç yılı (1. dönemin akademik yılı); `null` siler → güncel plan |
| POST   | `/api/plan/courses` | Bir döneme ekstra ders ekle (201) |
| PUT    | `/api/plan/courses/{id}` | Durum/not; seçmeli/GEC yerinde ve ekstra derste kod/ad/AKTS |
| POST   | `/api/plan/courses/{id}/retake` | FF/FD/NA/W notlu dersi sonraki bir döneme ekle (201) |
| DELETE | `/api/plan/courses/{id}` | Ekstra dersi sil (204); müfredat derslerinde `409` |
| POST   | `/api/plan/import/preview` | Transkript dersleri plana nasıl yerleşir: yerleşimler, üzerine yazılacaklar, sonuç GNO'su (hiçbir şey kaydedilmez) |
| POST   | `/api/plan/import` | Transkript derslerini plana işler, güncel planı döner |
| GET    | `/api/gpa` | GNO özeti: genel GNO + plandaki her dönemin DNO'su ve o döneme kadarki GNO |
| POST   | `/api/gpa/simulate` | "Ya şu notları alırsam?" (kaydetmez) |

İstek gövdeleri:

```jsonc
// POST /api/auth/register, /api/auth/login  (şifre 8–72 karakter, en az bir harf ve bir rakam)
{ "email": "ogrenci@std.ieu.edu.tr", "password": "gizli-sifre-1" }

// POST /api/auth/verify  (kod doğruysa hesabın şifresi bu şifre olur)
{ "email": "ogrenci@std.ieu.edu.tr", "code": "123456", "password": "gizli-sifre-1" }

// POST /api/auth/resend-code, /api/auth/forgot-password
{ "email": "ogrenci@std.ieu.edu.tr" }

// POST /api/auth/reset-password
{ "email": "ogrenci@std.ieu.edu.tr", "code": "123456", "newPassword": "yeni-sifre-2" }

// POST /api/auth/change-password
{ "currentPassword": "gizli-sifre-1", "newPassword": "yeni-sifre-2" }

// PUT /api/plan  (bölüm: ce, se, ie, eee, fe, cive, me, gbe, bme, mce, ae; program: 2025 | 2020)
{ "department": "ce", "curriculum": "2025" }

// PUT /api/plan/courses/{id}  (status: TAKEN | IN_PROGRESS | NOT_TAKEN; not yalnızca TAKEN'da tutulur)
{ "status": "TAKEN", "grade": "BA" }
// seçmeli/GEC yerine asıl alınan ders:
{ "status": "TAKEN", "grade": "BB", "courseCode": "CE 477", "courseName": "Data Science", "ects": 5 }

// POST /api/plan/courses  (semester 1–12, ects 1–30; status verilmezse IN_PROGRESS)
{ "semester": 3, "courseCode": "MATH 153", "courseName": "Calculus I", "ects": 6, "status": "TAKEN", "grade": "CC" }

// PUT /api/auth/profile  (en fazla 50 karakter; boşluklar sadeleşir, boş ya da null ad siler)
{ "displayName": "Ayşe Kaya" }

// PUT /api/plan/start-year  (1990–2100; null siler)
{ "startYear": 2023 }

// POST /api/plan/courses/{id}/retake  (dersin döneminden sonraki bir dönem)
{ "semester": 3 }

// POST /api/plan/import/preview ve /api/plan/import  (en fazla 150 ders; semester 1–12, ects 1–30;
// grade boşsa ders IN_PROGRESS olur; replacesCode = transkriptteki "Y. Ders Kod";
// startYear yalnızca /api/plan/import'ta, isteğe bağlı: verilirse planın başlangıç yılı olur)
{ "courses": [ { "semester": 4, "courseCode": "SE 216", "courseName": "Fundamental Topics in Programming",
                 "ects": 6, "grade": "CB", "replacesCode": "CE 216" } ],
  "startYear": 2023 }

// POST /api/feedback  (type: SUGGESTION | BUG | OTHER; message en fazla 2000 karakter; contactEmail isteğe bağlı)
{ "type": "BUG", "message": "Grafik mobilde taşıyor", "contactEmail": null }

// POST /api/gpa/simulate  (daha önce alınmış bir ders girilirse tekrar sayılır)
{ "courses": [ { "courseCode": "MATH 153", "ects": 6, "grade": "BB" } ] }
```

Simülasyon cevabı:

```json
{ "currentGpa": 2.35, "currentEcts": 13, "simulatedGpa": 3.27, "simulatedEcts": 13, "difference": 0.92 }
```

Hata cevapları: geçersiz veri ya da hatalı/süresi dolmuş kod → `400` (alan bazlı hatalar `errors` içinde), giriş yok/hatalı → `401`, e-posta doğrulanmamış ya da yönetici değil → `403`, kayıt yok ya da başkasına ait → `404`, çok fazla hatalı giriş ya da geri bildirim → `429`, çakışma (dönemde aynı ders, müfredat dersini silme/değiştirme, geçer notlu dersi tekrar alma) → `409`.

Örnek:

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"ogrenci@std.ieu.edu.tr","password":"gizli-sifre-1"}'

# Kodu Mailpit'ten (http://localhost:8025) al:
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/verify \
  -H "Content-Type: application/json" \
  -d '{"email":"ogrenci@std.ieu.edu.tr","code":"123456","password":"gizli-sifre-1"}' | jq -r .token)

curl -X PUT http://localhost:8080/api/plan \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"department":"ce","curriculum":"2025"}'

curl http://localhost:8080/api/gpa -H "Authorization: Bearer $TOKEN"
```
