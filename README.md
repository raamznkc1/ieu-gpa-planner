# ieu-gpa-planner

İzmir Ekonomi Üniversitesi öğrencileri için ders ve GNO (genel not ortalaması) planlayıcı — backend.

Şu an yalnızca **ders (Course)** yönetimi var: ders kodu, ders adı ve AKTS.

## Teknolojiler

- Java 21
- Spring Boot 4 (Web MVC, Data JPA, Validation)
- H2 bellek içi veritabanı
- Maven

## Çalıştırma

```bash
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

Uygulama `http://localhost:8080` adresinde açılır.
H2 konsolu: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:gpadb`, kullanıcı: `sa`, şifre boş).

> Veritabanı bellekte tutulur; uygulama kapanınca veriler silinir.

## Testler

```bash
./mvnw test
```

## API

| Metot  | Adres                | Açıklama           | Başarılı cevap |
|--------|----------------------|--------------------|----------------|
| GET    | `/api/courses`       | Tüm dersleri listele | 200          |
| GET    | `/api/courses/{id}`  | Tek dersi getir    | 200            |
| POST   | `/api/courses`       | Yeni ders ekle     | 201            |
| PUT    | `/api/courses/{id}`  | Dersi güncelle     | 200            |
| DELETE | `/api/courses/{id}`  | Dersi sil          | 204            |

Örnek istek gövdesi:

```json
{ "code": "SE 115", "name": "Introduction to Programming I", "ects": 7 }
```

Kurallar:

- `code` boş olamaz, en fazla 20 karakter, benzersiz olmalı (büyük harfe çevrilerek saklanır).
- `name` boş olamaz, en fazla 150 karakter.
- `ects` 1 ile 30 arasında olmalı.

Hata cevapları: geçersiz veri → `400`, ders yok → `404`, aynı kodlu ders zaten var → `409`.

Örnek:

```bash
curl -X POST http://localhost:8080/api/courses \
  -H "Content-Type: application/json" \
  -d '{"code":"SE 115","name":"Introduction to Programming I","ects":7}'
```
