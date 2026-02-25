# ─────────────────────────────────────────────
# Stage 1: build frontend (Node.js)
# ─────────────────────────────────────────────
FROM node:20-alpine AS frontend-build

WORKDIR /frontend

# Kopiuj package.json dla cache warstw npm
COPY frontend/package*.json ./
RUN npm ci --silent

# Kopiuj resztę frontendu
COPY frontend/ ./

# Nadpisz outDir żeby w Dockerze budował do /static (nie do ../src/...)
RUN npx vite build --outDir /static --emptyOutDir

# ─────────────────────────────────────────────
# Stage 2: build backend (Maven + Java)
# ─────────────────────────────────────────────
FROM maven:3.9-eclipse-temurin-21 AS backend-build

WORKDIR /app

# Kopiuj pom.xml i pobierz zależności Maven (cache)
COPY pom.xml ./
RUN mvn dependency:go-offline -B \
    -Dmaven.test.skip=true \
    --no-transfer-progress 2>&1 | tail -5 || true

# Kopiuj źródła backendu
COPY src/ ./src/

# Wstaw zbudowany frontend do zasobów statycznych Spring Boot
COPY --from=frontend-build /static/ ./src/main/resources/static/

# Zbuduj fat JAR - frontend już skopiowany, pomijamy frontend-maven-plugin
RUN mvn package -B \
    -Dmaven.test.skip=true \
    -Dfrontend.skip=true \
    --no-transfer-progress

# ─────────────────────────────────────────────
# Stage 3: runtime (minimalne JRE Alpine)
# ─────────────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine

LABEL org.opencontainers.image.title="myBarMenago" \
      org.opencontainers.image.description="Bar management system — Spring Boot + React" \
      org.opencontainers.image.version="0.0.1"

# Uruchamiaj jako użytkownik bez root
RUN addgroup -S app && adduser -S app -G app
WORKDIR /app

# Skopiuj zbudowany JAR
COPY --from=backend-build /app/target/myBarMenago-*.jar app.jar
RUN chown app:app app.jar

USER app
EXPOSE 8080

# Health check przez /api/health
HEALTHCHECK --interval=30s --timeout=10s --start-period=90s --retries=3 \
  CMD wget -qO- http://localhost:8080/api/health || exit 1

ENTRYPOINT ["java", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-Dfile.encoding=UTF-8", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-jar", "app.jar"]

