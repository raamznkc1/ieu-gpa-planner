<div align="center">

<img src="frontend/public/favicon.svg" width="72" alt="">

# İEÜ GNO Planlayıcı

**Transkriptini yükle, GNO'nu saniyede gör.**<br>
İzmir Ekonomi Üniversitesi öğrencileri için dönem ortalaması, hedef GNO ve mezuniyet takibi.

### [🚀 ieugpa.app adresinden hemen dene](https://ieugpa.app)

Hesap açmadan da denenebilir · Ücretsiz · Telefona yüklenebilir

[![CI](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4-6DB33F?logo=springboot&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

[English README](README.en.md)

</div>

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

Bilgisayar Mühendisliği'nde 3. sınıftayım. OBS notlarımı gösteriyordu ama "gelecek dönem şu notları alırsam GNO'm kaç olur?" sorusunu cevaplamıyordu. İnternetteki hesaplayıcılar da bölümümün müfredatını, seçmeli havuzlarını ya da tekrar alınan derste son notun sayıldığını bilmiyordu. Ben de kendi aracımı yaptım: transkripti yüklüyorum, notlarım müfredattaki yerlerine oturuyor; hedefime ulaşmak için kaç ortalama yapmam gerektiğini ve mezuniyete kaç AKTS kaldığını tek ekranda görüyorum.

## Özellikler

| | |
|---|---|
| 📄 **Transkriptten içe aktar** | OBS transkript PDF'ini yükle; dersler ve notlar müfredattaki yerlerine oturur. PDF yalnızca tarayıcında okunur, sunucuya gönderilmez. |
| 🎓 **Resmi müfredat** | Mühendislik, İşletme, Güzel Sanatlar ve Tasarım, Fen-Edebiyat, İletişim, Sağlık Bilimleri, Hukuk ve Uygulamalı Yönetim Bilimleri'nden 35 lisans programı ile Meslek Yüksekokulu, Sağlık Hizmetleri MYO ve SQA ortak programlarından 28 ön lisans programı, giriş yılına göre müfredatlarıyla; seçmeli ve GEC/GED havuzları dahil. |
| 📊 **İEÜ kurallarıyla GNO** | DNO ve GNO anında; tekrar alınan derste son not sayılır. |
| 🎯 **Hedef GNO** | Hedefine ulaşmak için bu dönem ve mezuniyete kadar hangi ortalamayı tutturman gerektiğini gör. |
| 🧮 **"Ya şu notları alırsam?"** | Not tahmini gir, GNO'nun ne olacağını gör; hiçbir şey kaydedilmez. |
| ✅ **Mezuniyet takibi** | Tamamlanan / kalan AKTS, eksik dersler ve tahmini mezuniyet dönemi. |
| 🧮 **Not hesaplayıcı** | “Finalden kaç almalıyım?”: vize, quiz, ödev ağırlıklarını gir; sabit tablo, çan ya da hocanın sınırlarıyla her harf için gereken puanı gör. |
| ⏰ **Sınav takvimi** | Vize, quiz, final ve proje teslimlerini geri sayımla gör; .ics olarak indir ya da telefon takvimine abone ol (Google, iPhone, Outlook). |
| 🔔 **Bildirimler** | Ders, devamsızlık, sınav ve not girme hatırlatmaları telefonuna ya da bilgisayarına gelsin (Web Push; iPhone’da ana ekrana eklenen uygulamada). Her tür ayrı kapatılır, sessiz saatler ayarlanır. |
| 📅 **Devamsızlık takibi** | Her derste kaç saat devamsızlık hakkın kaldığını gör; kaçırdığın saati hemen işaretle, kayıtlarını düzenle. |
| ⚡ **Hızlı komut çubuğu** | `ce323 gitmedim`, `ce323 vize 75`, `final 20 ocak 10:00 D101`, `ce323 BA`, `hedef 3.5` yaz; anlaşılanı gör, Enter ile kaydet, istersen geri al. Ctrl K ya da mobilde yüzen düğme; `?` örnekleri listeler. Yapay zekâ yok, kurallar tarayıcıda çalışır. |
| 🔑 **Passkey ile giriş** | Parmak izi, yüz tanıma ya da cihaz PIN'iyle, e-posta ve şifre yazmadan giriş (WebAuthn). |
| 👤 **Hesapsız dene** | Misafir olarak başla; kayıt olunca planın yeni hesabına taşınır. |
| 🌐 **TR / EN, açık / koyu mod, PWA** | Telefona yüklenir, tam ekran açılır. |
| 🔒 **Gizliliğe saygılı** | Çerez ve dış analiz servisi yok; yalnızca günlük toplam sayılar tutulur. |

## GNO kuralları

| Not | Katsayı | | Not | Katsayı |
|-----|---------|-|-----|---------|
| AA  | 4.00    | | DC  | 1.50    |
| BA  | 3.50    | | DD  | 1.00    |
| BB  | 3.00    | | FD  | 0.50    |
| CB  | 2.50    | | FF  | 0.00    |
| CC  | 2.00    | | NA  | 0.00    |

- Ortalama **AKTS ağırlıklıdır**: Σ(katsayı × AKTS) / Σ(AKTS), iki ondalığa yuvarlanır.
- Yalnızca **"Aldım"** durumundaki notlu dersler ortalamaya girer. **W, S, U, EX, I** girmez; **NA** 0 sayılır.
- Tekrar alınan derste GNO'da yalnızca **en son alınışın notu** sayılır (daha düşük olsa bile). DNO'da o dönemin bütün dersleri sayılır.

## Teknolojiler

- **Backend:** Java 21, Spring Boot 4 (Web MVC, Data JPA, Security, JWT), PostgreSQL
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, PWA
- **Test ve CI:** JUnit 5 + MockMvc, Vitest + Testing Library, Playwright, GitHub Actions
- **Yayın:** GitHub Actions → Heroku (Docker)

## Yerelde çalıştırma

Docker ile (uygulama + PostgreSQL + Mailpit):

```bash
cp .env.example .env            # .env içindeki JWT_SECRET'ı değiştirin
docker compose up --build
```

Uygulama `http://localhost:8080`, e-postalar (doğrulama kodları) `http://localhost:8025` adresinde.

Docker'sız geliştirme (Java 21, Node.js 24+):

```bash
./mvnw spring-boot:run                       # backend, http://localhost:8080 (H2, bellek içi)
cd frontend && npm install && npm run dev    # arayüz, http://localhost:5173
docker compose up -d mailpit                 # isteğe bağlı: e-postaları görmek için
```

Testler:

```bash
./mvnw test                     # backend
cd frontend && npm test         # arayüz
```

## Yayına alma

`main`'e push yeterli: GitHub Actions testleri, Docker imajını ve uçtan uca testleri (telefon ve masaüstü, Playwright) paralel çalıştırır; hepsi geçerse imaj Heroku Container Registry'den yayına alınır. Pull request'lerde yayın yapılmaz. Ekran görüntüleri her çalışmanın `ekran-goruntuleri` artifact'inde durur.

Gerekenler: `HEROKU_API_KEY` (secret) ve `HEROKU_APP` (variable).

Yedek yöntem (yalnızca Actions çalışmıyorsa):

```bash
git push heroku main
```

## Müfredat verisi

Öğretim programları İEÜ'nün resmi ECTS sayfalarından ([ects.ieu.edu.tr](https://ects.ieu.edu.tr/new/firstCycle.php)) çekilip `src/main/resources/curriculum/<bölüm>.json` olarak saklanır; uygulama açılışta yükler, çalışırken siteye gitmez. Güncellemek için:

```bash
node scripts/fetch-curriculum.mjs          # tüm bölümler (ya da: ... ce se)
./mvnw test                                # veri testleri
```

## Syllabus verisi

Not hesaplayıcı, dersin syllabus'undaki değerlendirme yüzdelerini (vize, quiz, ödev, proje, final) hazır getirir. Yüzdeler ECTS sayfalarındaki "Evaluation System" tablosundan çekilip `frontend/src/data/syllabus.json` olarak saklanır (yaklaşık bir saat sürer; dosyada olan dersleri atlar, hepsini yenilemek için `--refresh`):

```bash
node scripts/fetch-syllabi.mjs             # yeni dersler (ya da: ... "CE 221" "MATH 153")
node --test scripts/fetch-syllabi.test.mjs
```

Ağırlıkları %100 etmeyen ya da boş bırakılmış derslerde veri tutulmaz; hesaplayıcı orada hazır şablonlarla açılır.

<details>
<summary><b>Ortam değişkenleri</b></summary>

| Değişken | Açıklama | Varsayılan |
|----------|----------|------------|
| `JWT_SECRET` | Token imzalama anahtarı, **en az 32 karakter**. Docker'da zorunlu. | Geliştirmede sabit bir deneme anahtarı |
| `JWT_EXPIRATION` | Token geçerlilik süresi (ör. `24h`, `30m`) | `24h` |
| `JWT_REMEMBER_EXPIRATION` | "Beni hatırla" işaretliyken token geçerlilik süresi | `30d` |
| `WEBAUTHN_RP_ID` | Passkey için alan adı (ör. `ieugpa.app`); sonradan değişirse eski passkey'ler çalışmaz | `localhost` |
| `WEBAUTHN_RP_NAME` | Passkey penceresinde görünen site adı | `GNO Planlayıcı` |
| `WEBAUTHN_ORIGINS` | Passkey kabul edilen adresler, virgülle | `http://localhost:5173,http://localhost:8080` |
| `POSTGRES_PASSWORD` | PostgreSQL şifresi (Docker Compose) | `gpa` |
| `SPRING_PROFILES_ACTIVE` | `prod` → PostgreSQL ayarları (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) | — |
| `DATABASE_URL` | `postgres://…` (Heroku verir); `DB_URL` yoksa JDBC adresine çevrilir | — |
| `PORT` | Dinlenen port | `8080` |
| `REQUIRE_HTTPS` | `true` → HTTP'yi HTTPS'e yönlendir, HSTS gönder (`prod`) | `false` |
| `DB_POOL_SIZE` | Bağlantı havuzu boyutu (`prod`) | `5` |
| `MAIL_HOST` / `MAIL_PORT` | SMTP sunucusu | `localhost` / `1025` |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | SMTP kullanıcı adı ve şifresi | boş |
| `MAIL_SMTP_AUTH` / `MAIL_STARTTLS` | Gerçek SMTP'de genelde ikisi de `true` | `false` |
| `MAIL_FROM` | Gönderen adı ve adresi | `GNO Planlayıcı <no-reply@ieugpa.local>` |
| `APP_BASE_URL` | E-postadaki bağlantıların başı (ör. `https://ieugpa.app`) | `http://localhost:8080` |
| `LINKEDIN_URL` | Altbilgideki LinkedIn bağlantısı; boşsa gizlenir | boş |
| `FEEDBACK_NOTIFY_EMAIL` | Yeni geri bildirimde bildirim gidecek adres | boş |
| `ADMIN_EMAILS` | Yönetici sayfasına girebilecek e-postalar, virgülle | boş |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Web Push anahtar çifti (base64url; ör. `npx web-push generate-vapid-keys`). Özel anahtar gizli kalmalı; boşsa bildirimler kapalı | boş |
| `VAPID_SUBJECT` | Bildirim servislerine verilen iletişim adresi (`mailto:…`) | boş |
| `CLIENT_IP_SOURCE` | `remote` ya da `forwarded-last` (Heroku) | `remote` (`prod`: `forwarded-last`) |

</details>

<details>
<summary><b>API</b></summary>

Giriş, kayıt, doğrulama, şifre sıfırlama, misafir girişi ve herkese açık adresler dışında hepsi `Authorization: Bearer <token>` ister.

| Metot  | Adres | Açıklama |
|--------|-------|----------|
| POST   | `/api/auth/register` · `/verify` · `/resend-code` · `/login` | Kayıt, 6 haneli kodla doğrulama, giriş |
| POST   | `/api/auth/forgot-password` · `/reset-password` · `/change-password` | Şifre işlemleri |
| POST   | `/api/auth/guest` | Misafir oturumu (IP başına sınırlı) |
| POST   | `/api/auth/guest/end` | Misafirin sekmesi kapandı (gövdede token); veriler silinir |
| POST   | `/api/auth/logout-all` | Bütün cihazlardan çık |
| GET/PUT | `/api/auth/me` · `/api/auth/profile` | Kullanıcı bilgisi, ad |
| GET    | `/api/curricula` · `/api/curricula/{bölüm}/{program}` | Bölümler, dersler ve havuzlar |
| GET/PUT | `/api/plan` | Plan; bölüm ve program seçimi |
| PUT    | `/api/plan/start-year` | Başlangıç yılı |
| POST/PUT/DELETE | `/api/plan/courses[/{id}]` | Ders ekle, güncelle, sil |
| POST   | `/api/plan/courses/{id}/retake` | Dersi sonraki bir dönemde tekrar al |
| POST   | `/api/plan/import/preview` · `/api/plan/import` | Transkript önizleme ve içe aktarma |
| DELETE | `/api/plan/import` | Transkript verisini kaldır |
| POST   | `/api/plan/reset` | Planı sıfırla |
| GET    | `/api/gpa` | GNO ve dönem ortalamaları |
| POST   | `/api/gpa/simulate` | "Ya şu notları alırsam?" (kaydetmez) |
| POST   | `/api/feedback` | Geri bildirim (giriş gerekmez) |
| POST   | `/api/stats/view` · `/api/stats/target` | Anonim kullanım sayacı |
| GET/DELETE | `/api/admin/feedback[/{id}]` · `/api/admin/stats` | Yönetici sayfası |

</details>
