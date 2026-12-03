# ieu-gpa-planner

[![CI](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml)

İzmir Ekonomi Üniversitesi öğrencileri için GNO (genel not ortalaması) planlayıcı.

- Dönem ekle (ör. 2025-2026 Güz), derslerini ve harf notlarını gir.
- Dönem ortalamanı (DNO) ve genel ortalamanı (GNO) İEÜ kurallarıyla anında gör.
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
- **NA** (devamsızlıktan kalma) 0 sayılır ve ortalamaya girer.
- **W** (çekilme), **S** (yeterli), **U** (yetersiz), **EX** (muaf), **I** (eksik) ortalamaya girmez. Notu henüz girilmemiş dersler de girmez.
- Bir ders **tekrar alındıysa** GNO'da yalnızca **en son alınışın notu** sayılır (daha düşük olsa bile). Dersler ders koduyla eşleştirilir (`se 115` = `SE 115`).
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
| GET    | `/api/terms` | Dönemlerim (eskiden yeniye, dersleri ve DNO ile) |
| GET    | `/api/terms/{id}` | Tek dönem |
| POST   | `/api/terms` | Dönem ekle (201) |
| PUT    | `/api/terms/{id}` | Dönemi güncelle |
| DELETE | `/api/terms/{id}` | Dönemi ve derslerini sil (204) |
| POST   | `/api/terms/{id}/grades` | Döneme ders/not ekle (201) |
| PUT    | `/api/terms/{id}/grades/{gradeId}` | Ders/notu güncelle |
| DELETE | `/api/terms/{id}/grades/{gradeId}` | Dersi sil (204) |
| GET    | `/api/gpa` | GNO özeti: genel GNO + her dönemin DNO'su ve o döneme kadarki GNO |
| POST   | `/api/gpa/simulate` | "Ya şu notları alırsam?" (kaydetmez) |

İstek gövdeleri:

```jsonc
// POST /api/auth/register, /api/auth/login  (şifre 8–72 karakter)
{ "email": "ogrenci@std.ieu.edu.tr", "password": "gizli-sifre" }

// POST /api/terms  (season: FALL | SPRING | SUMMER; 2025 → 2025-2026)
{ "academicYear": 2025, "season": "FALL" }

// POST /api/terms/{id}/grades  (ects 1–30; grade boş bırakılabilir = ders devam ediyor)
{ "courseCode": "SE 115", "courseName": "Introduction to Programming I", "ects": 7, "grade": "BA" }

// POST /api/gpa/simulate  (daha önce alınmış bir ders girilirse tekrar sayılır)
{ "courses": [ { "courseCode": "MATH 153", "ects": 6, "grade": "BB" } ] }
```

Simülasyon cevabı:

```json
{ "currentGpa": 2.35, "currentEcts": 13, "simulatedGpa": 3.27, "simulatedEcts": 13, "difference": 0.92 }
```

Hata cevapları: geçersiz veri → `400` (alan bazlı hatalar `errors` içinde), giriş yok/hatalı → `401`, kayıt yok ya da başkasına ait → `404`, çakışma (aynı e-posta, aynı dönem, dönemde aynı ders) → `409`.

Örnek:

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"ogrenci@std.ieu.edu.tr","password":"gizli-sifre"}' | jq -r .token)

curl -X POST http://localhost:8080/api/terms \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"academicYear":2025,"season":"FALL"}'

curl http://localhost:8080/api/gpa -H "Authorization: Bearer $TOKEN"
```
