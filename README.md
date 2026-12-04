# ieu-gpa-planner

[![CI](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml)

İzmir Ekonomi Üniversitesi öğrencileri için GNO (genel not ortalaması) planlayıcı.

- **Bölümünü ve müfredat yılını seç** (Mühendislik Fakültesi'nin 11 bölümü, 2025 ve sonrası / 2025 öncesi): 8 dönemlik dersler resmi müfredattan otomatik gelir.
- Her ders için **Aldım / Alıyorum / Almadım** seç, aldığın derslerin harf notunu gir.
- **Seçmeli ve GEC/GED satırlarında** asıl aldığın dersi o satırın havuzunda arayarak seç (listede yoksa elle yaz).
- Her dönemin altındaki **"Ders ekle"** satırıyla alttan/üstten aldığın ya da müfredat dışı bir dersi müfredatta arayarak veya elle ekle. Müfredat dersleri silinmez (yalnızca "Almadım" yapılır); eklediğin dersler silinebilir.
- FF, FD, NA ya da W aldığın derste **"Tekrar al"**: ders seçtiğin sonraki döneme eklenir, GNO'da yeni alınış sayılır, eski satırda "X. dönemde tekrar alındı" yazar.
- Dönem ortalamanı (DNO) ve genel ortalamanı (GNO) İEÜ kurallarıyla anında gör.
- **Mezuniyete ilerleme**: geçtiğin derslerin AKTS'si (her dersin son alınışı AA–DD, S ya da EX ise) ve 240 AKTS'ye kalan miktar.
- **"Ya şu notları alırsam?"**: alacağın/tekrar alacağın dersler için not tahmini gir, GNO'nun ne olacağını gör. Hiçbir şey kaydedilmez.
- Her kullanıcı kendi hesabıyla giriş yapar ve yalnızca kendi verisini görür.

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
- Frontend: React 19, TypeScript, Vite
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

> Geliştirmede veritabanı bellekte tutulur; backend kapanınca veriler (kullanıcılar dahil) silinir.
> H2 konsolu: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:gpadb`, kullanıcı: `sa`, şifre boş).

## Docker ile çalıştırma

Uygulama + PostgreSQL birlikte başlar, veriler kalıcıdır.

```bash
cp .env.example .env            # sonra .env içindeki JWT_SECRET'ı değiştirin
docker compose up --build
```

Uygulama: `http://localhost:8080`. Durdurmak için `docker compose down` (verileri de silmek için `docker compose down -v`).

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

## Yayına alma (Heroku)

Uygulama Heroku'ya Docker imajı olarak gider (`heroku.yml` → `Dockerfile`). Veritabanı Heroku Postgres'tir; bağlantı `DATABASE_URL`'den otomatik okunur. HTTPS'i Heroku karşılar; uygulama `X-Forwarded-Proto` başlığına bakarak HTTP'yi HTTPS'e yönlendirir.

```bash
heroku login
heroku create ieugpa                      # uygulama adı boştaysa
heroku stack:set container -a ieugpa      # Dockerfile ile kur
heroku addons:create heroku-postgresql:essential-0 -a ieugpa   # DATABASE_URL'i ekler
heroku config:set -a ieugpa   SPRING_PROFILES_ACTIVE=prod   REQUIRE_HTTPS=true   JWT_SECRET="$(openssl rand -base64 48)"
git push heroku main                      # imajı kurar ve başlatır
heroku logs --tail -a ieugpa
```

Kendi alan adın için (ör. `ieugpa.com`):

```bash
heroku domains:add ieugpa.com -a ieugpa
heroku domains:add www.ieugpa.com -a ieugpa
heroku certs:auto:enable -a ieugpa        # ücretsiz, otomatik yenilenen sertifika (ücretli dyno gerekir)
heroku domains -a ieugpa                  # alan adı panelinde girilecek "DNS target" değerleri
```

Alan adı panelinde: `www` için **CNAME** → Heroku'nun verdiği DNS target; kök alan (`ieugpa.com`) için sağlayıcı destekliyorsa **ALIAS/ANAME** (ya da "CNAME flattening") → aynı target. Desteklemiyorsa kök alanı `www`'ye yönlendir.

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

## Testler

```bash
./mvnw test                     # backend
cd frontend && npm test         # arayüz
```

GitHub Actions her push'ta backend ve arayüz testlerini çalıştırır, Docker imajını derler ve `docker compose` ile ayağa kaldırıp kayıt → not girişi → GNO akışını dener.

## API

`/api/auth/register` ve `/api/auth/login` dışındaki tüm adresler `Authorization: Bearer <token>` başlığı ister; yoksa `401` döner.

| Metot  | Adres | Açıklama |
|--------|-------|----------|
| POST   | `/api/auth/register` | Kayıt ol → `{ token, email }` (201) |
| POST   | `/api/auth/login` | Giriş yap → `{ token, email }` |
| GET    | `/api/auth/me` | Giriş yapan kullanıcı |
| GET    | `/api/curricula` | Bölümler ve öğretim programları |
| GET    | `/api/curricula/{bölüm}/{program}` | Programın dönem dersleri ve seçmeli/GEC havuzları (ör. `/api/curricula/ce/2025`) |
| GET    | `/api/plan` | Planım: seçili bölüm/program ve tüm dersler (henüz seçilmediyse `404`) |
| PUT    | `/api/plan` | Bölüm ve program seç; plan müfredattan kurulur (program değişirse dersler sıfırlanır) |
| POST   | `/api/plan/courses` | Bir döneme ekstra ders ekle (201) |
| PUT    | `/api/plan/courses/{id}` | Durum/not; seçmeli/GEC yerinde ve ekstra derste kod/ad/AKTS |
| POST   | `/api/plan/courses/{id}/retake` | FF/FD/NA/W notlu dersi sonraki bir döneme ekle (201) |
| DELETE | `/api/plan/courses/{id}` | Ekstra dersi sil (204); müfredat derslerinde `409` |
| GET    | `/api/gpa` | GNO özeti: genel GNO + plandaki her dönemin DNO'su ve o döneme kadarki GNO |
| POST   | `/api/gpa/simulate` | "Ya şu notları alırsam?" (kaydetmez) |

İstek gövdeleri:

```jsonc
// POST /api/auth/register, /api/auth/login  (şifre 8–72 karakter)
{ "email": "ogrenci@std.ieu.edu.tr", "password": "gizli-sifre" }

// PUT /api/plan  (bölüm: ce, se, ie, eee, fe, cive, me, gbe, bme, mce, ae; program: 2025 | 2020)
{ "department": "ce", "curriculum": "2025" }

// PUT /api/plan/courses/{id}  (status: TAKEN | IN_PROGRESS | NOT_TAKEN; not yalnızca TAKEN'da tutulur)
{ "status": "TAKEN", "grade": "BA" }
// seçmeli/GEC yerine asıl alınan ders:
{ "status": "TAKEN", "grade": "BB", "courseCode": "CE 477", "courseName": "Data Science", "ects": 5 }

// POST /api/plan/courses  (semester 1–12, ects 1–30; status verilmezse IN_PROGRESS)
{ "semester": 3, "courseCode": "MATH 153", "courseName": "Calculus I", "ects": 6, "status": "TAKEN", "grade": "CC" }

// POST /api/plan/courses/{id}/retake  (dersin döneminden sonraki bir dönem)
{ "semester": 3 }

// POST /api/gpa/simulate  (daha önce alınmış bir ders girilirse tekrar sayılır)
{ "courses": [ { "courseCode": "MATH 153", "ects": 6, "grade": "BB" } ] }
```

Simülasyon cevabı:

```json
{ "currentGpa": 2.35, "currentEcts": 13, "simulatedGpa": 3.27, "simulatedEcts": 13, "difference": 0.92 }
```

Hata cevapları: geçersiz veri → `400` (alan bazlı hatalar `errors` içinde), giriş yok/hatalı → `401`, kayıt yok ya da başkasına ait → `404`, çakışma (aynı e-posta, dönemde aynı ders, müfredat dersini silme/değiştirme, geçer notlu dersi tekrar alma) → `409`.

Örnek:

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"ogrenci@std.ieu.edu.tr","password":"gizli-sifre"}' | jq -r .token)

curl -X PUT http://localhost:8080/api/plan \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"department":"ce","curriculum":"2025"}'

curl http://localhost:8080/api/gpa -H "Authorization: Bearer $TOKEN"
```
