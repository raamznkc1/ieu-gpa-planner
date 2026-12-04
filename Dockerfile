# 1) Arayüzü derle
FROM node:26-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# 2) Arayüzü de içine alan Spring Boot jar'ını derle
FROM eclipse-temurin:21-jdk AS backend
WORKDIR /app
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src src
COPY --from=frontend /app/frontend/dist src/main/resources/static
RUN ./mvnw -B -q package -DskipTests

# 3) Sadece JRE içeren küçük çalışma imajı
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 app
COPY --from=backend /app/target/ieu-gpa-planner-*.jar app.jar
USER app
# Küçük sunucularda (ör. 512 MB Heroku dyno) bellek sınırına göre ayarlansın
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
# Port PORT ortam değişkeninden gelir (Heroku verir); yoksa 8080
EXPOSE 8080
CMD ["java", "-jar", "/app/app.jar"]
