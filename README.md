# 🍸 myBarMenago

System zarządzania barem — pełna aplikacja webowa do obsługi stolików, zamówień, menu, rezerwacji, płatności, magazynu i raportów.

## Stack technologiczny

| Warstwa | Technologia |
|---|---|
| Backend | Java 21+, Spring Boot 4, Spring Data JDBC, Spring Security, Flyway |
| Baza danych | PostgreSQL 15+ |
| Frontend | React 18 (Vite), React Router v6 |
| Sesja | Spring Session JDBC |
| Build | Maven + frontend-maven-plugin (Node.js embedded) |

---

## Funkcjonalności

### Dla wszystkich zalogowanych (ADMIN i EMPLOYEE)
- 📊 **Dashboard** — podgląd statystyk: przychód dzienny, liczba zamówień, stoliki, rezerwacje
- 🪑 **Stoliki** — lista aktywnych stolików, otwieranie zamówień, podgląd statusu (wolny/zajęty)
- 🍹 **Zamówienia** — zarządzanie zamówieniami, dodawanie pozycji z menu, rozliczanie stolika (gotówka/karta/BLIK), zmiana statusu
- 📅 **Rezerwacje** — lista rezerwacji, filtrowanie po statusie, dodawanie nowych
- 📋 **Menu** — przeglądanie pozycji menu z podziałem na kategorie
- 💳 **Płatności** — historia płatności z filtrowaniem

### Tylko dla ADMIN
- 📋 **Menu (zarządzanie)** — dodawanie, edytowanie i usuwanie pozycji oraz kategorii, zmiana dostępności (hover dropdown z akcjami)
- 📦 **Magazyn** — ewidencja stanów magazynowych, dodawanie produktów
- 📈 **Raporty** — przychody całkowite, zestawienie wg metody płatności, statystyki zamówień i rezerwacji
- 👥 **Użytkownicy** — dodawanie, edytowanie użytkowników, zmiana roli (ADMIN/EMPLOYEE), dezaktywacja kont

---

## Wymagania

- **Java 21** lub wyżej (testowano na Java 25)
- **Maven** (dołączony `mvnw.cmd`)
- **PostgreSQL 15+** (lokalnie lub Docker)
- Node.js **nie jest wymagany** globalnie — embedded Node jest pobierany automatycznie przez Maven

---

## Uruchomienie lokalne

### 1. Uruchom PostgreSQL

```powershell
docker run --name mybarmenago-postgres `
  -e POSTGRES_USER=admin `
  -e POSTGRES_PASSWORD=admin `
  -e POSTGRES_DB=postgres `
  -p 5432:5432 -d postgres:15
```

Lub skonfiguruj istniejącą instancję PostgreSQL.

### 2. Skonfiguruj połączenie z bazą

Edytuj `src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/postgres
spring.datasource.username=admin
spring.datasource.password=admin
```

### 3. Uruchom aplikację

```powershell
.\mvnw.cmd spring-boot:run
```

Maven automatycznie:
- pobierze Node.js (embedded, do katalogu `frontend/node/`)
- zainstaluje zależności npm (`npm install`)
- zbuduje frontend Vite do `src/main/resources/static/`
- uruchomi Spring Boot

### 4. Otwórz przeglądarkę

```
http://localhost:8080
```

Zostaniesz przekierowany na stronę logowania.

---

## Pierwsze logowanie

Baza jest inicjalizowana przez Flyway — migracje tworzą schemat automatycznie.

Aby się zalogować, dodaj użytkownika bezpośrednio do bazy:

```sql
-- Wygeneruj hash bcrypt np. na https://bcrypt-generator.com/ dla hasła "admin123"
INSERT INTO app_user (id, email, password_hash, full_name, role, is_active)
VALUES (
  gen_random_uuid(),
  'admin@bar.pl',
  '$2a$12$...',   -- wstaw tu hash bcrypt
  'Administrator',
  'ADMIN',
  true
);
```

Lub skorzystaj ze skryptu pomocniczego do wygenerowania hasha:

```powershell
# Uruchom jednorazowo, wynik wklej do SQL powyżej
.\mvnw.cmd spring-boot:run -Dspring-boot.run.arguments="--hash-password=admin123"
```

---

## REST API

Wszystkie endpointy wymagają zalogowanej sesji (cookie `SESSION`).

### Auth
| Metoda | Endpoint | Opis |
|---|---|---|
| `POST` | `/api/auth/login` | Logowanie (form: `username`, `password`) |
| `POST` | `/api/auth/logout` | Wylogowanie |
| `GET` | `/api/auth/me` | Dane zalogowanego użytkownika |

### Stoliki
| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/tables` | Lista stolików ze statusem |
| `POST` | `/api/tables` | Dodaj stolik *(ADMIN)* |
| `PUT` | `/api/tables/{id}` | Edytuj stolik *(ADMIN)* |
| `POST` | `/api/tables/{id}/open-order` | Otwórz zamówienie dla stolika |

### Menu
| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/menu` | Lista pozycji menu |
| `GET` | `/api/menu/categories` | Lista kategorii |
| `POST` | `/api/menu` | Dodaj pozycję *(ADMIN)* |
| `PUT` | `/api/menu/{id}` | Edytuj pozycję *(ADMIN)* |
| `DELETE` | `/api/menu/{id}` | Usuń pozycję *(ADMIN)* |
| `PATCH` | `/api/menu/{id}/toggle-available` | Zmień dostępność *(ADMIN)* |

### Zamówienia
| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/orders` | Lista zamówień |
| `GET` | `/api/orders/{id}` | Szczegóły zamówienia z pozycjami |
| `POST` | `/api/orders` | Utwórz zamówienie |
| `PATCH` | `/api/orders/{id}/status` | Zmień status zamówienia |
| `POST` | `/api/orders/{id}/items` | Dodaj pozycję do zamówienia |
| `DELETE` | `/api/orders/{orderId}/items/{itemId}` | Usuń pozycję |
| `PATCH` | `/api/orders/{orderId}/items/{itemId}/decrement` | Zmniejsz ilość o 1 |
| `POST` | `/api/orders/{id}/pay` | Rozlicz zamówienie |

### Rezerwacje
| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/reservations` | Lista rezerwacji |
| `POST` | `/api/reservations` | Nowa rezerwacja |
| `PATCH` | `/api/reservations/{id}/status` | Zmień status |

### Płatności
| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/payments` | Historia płatności |

### Magazyn
| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/inventory` | Stan magazynowy |
| `POST` | `/api/inventory` | Dodaj produkt *(ADMIN)* |

### Użytkownicy *(tylko ADMIN)*
| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/users` | Lista użytkowników |
| `POST` | `/api/users` | Dodaj użytkownika |
| `PUT` | `/api/users/{id}` | Edytuj użytkownika |
| `PATCH` | `/api/users/{id}` | Aktywuj/dezaktywuj |

### Health
| Metoda | Endpoint | Opis |
|---|---|---|
| `GET` | `/api/health` | Status aplikacji |

---

## Struktura projektu

```
myBarMenago/
├── frontend/                  # Aplikacja React (Vite)
│   ├── src/
│   │   ├── pages/             # Strony: Dashboard, Tables, Orders, Menu...
│   │   ├── components/        # Layout, PrivateRoute, AdminRoute
│   │   ├── context/           # AuthContext (sesja użytkownika)
│   │   ├── api.js             # Axios instancja
│   │   └── styles.css         # Globalne style (dark theme)
│   └── vite.config.js
├── src/main/java/
│   └── com/gocompetition/mybarmenago/
│       ├── config/            # SecurityConfig, AppUserDetailsService
│       ├── controller/        # ApiController, AuthController, UserController
│       ├── model/entity/      # Encje JPA: BarOrder, MenuItem, Reservation...
│       └── repository/        # Spring Data JDBC repozytoria
├── src/main/resources/
│   ├── db/migration/          # Migracje Flyway (V1–V9)
│   ├── static/                # Zbudowany frontend (generowany przez Maven)
│   └── application.properties
└── pom.xml
```

---

## Baza danych — główne tabele

| Tabela | Opis |
|---|---|
| `app_user` | Użytkownicy systemu (ADMIN / EMPLOYEE) |
| `bar_table` | Stoliki w barze |
| `menu_category` | Kategorie menu |
| `menu_item` | Pozycje menu z cenami |
| `bar_order` | Zamówienia przy stolikach |
| `bar_order_item` | Pozycje zamówień (snapshot nazwy i ceny) |
| `payment` | Płatności za zamówienia |
| `reservation` | Rezerwacje stolików |
| `inventory_item` | Stany magazynowe |
| `spring_session` | Sesje HTTP (Spring Session JDBC) |

Schemat jest automatycznie tworzony przez **Flyway** przy pierwszym uruchomieniu.

---

## Zmienne środowiskowe / konfiguracja

| Właściwość | Domyślnie | Opis |
|---|---|---|
| `spring.datasource.url` | `jdbc:postgresql://localhost:5432/postgres` | URL bazy danych |
| `spring.datasource.username` | `admin` | Użytkownik bazy |
| `spring.datasource.password` | `admin` | Hasło bazy |
| `server.port` | `8080` | Port serwera |

---

## Budowanie paczki JAR

```powershell
.\mvnw.cmd -DskipTests package
java -jar target\myBarMenago-0.0.1-SNAPSHOT.jar
```

Plik JAR zawiera zbudowany frontend — aplikacja działa jako samodzielny serwer.

---

## 🐳 Docker

### Szybki start (zalecane)

```bash
# 1. Skopiuj plik konfiguracyjny
cp .env.example .env   # lub: copy .env.example .env (Windows)

# 2. (opcjonalnie) edytuj .env - zmień port jeśli 8090 jest zajęty
# APP_PORT=8090

# 3. Uruchom całe środowisko (baza + aplikacja)
docker compose up --build -d

# 4. Otwórz przeglądarkę
# http://localhost:8090
```

> **Uwaga:** Domyślny port to **8090** (nie 8080) żeby nie kolidować z lokalnym Spring Boot uruchamianym przez `mvnw`.

### Zatrzymanie

```bash
docker compose down          # zatrzymaj kontenery
docker compose down -v       # zatrzymaj + usuń dane bazy (!)
```

### Logi

```bash
docker compose logs -f app       # logi aplikacji
docker compose logs -f postgres  # logi bazy danych
```

### Rebuild po zmianach kodu

```bash
docker compose up --build -d
```

---

### Pliki Docker

| Plik | Opis |
|---|---|
| `Dockerfile` | Multi-stage build: Node.js (frontend) → Maven (backend) → JRE Alpine (runtime) |
| `docker-compose.yml` | Orkiestracja: aplikacja + PostgreSQL z health checkami |
| `.env.example` | Przykładowe zmienne środowiskowe — skopiuj do `.env` |
| `.dockerignore` | Pliki wykluczone z kontekstu budowania |

### Zmienne środowiskowe (`.env`)

| Zmienna | Domyślnie | Opis |
|---|---|---|
| `POSTGRES_USER` | `admin` | Użytkownik bazy danych |
| `POSTGRES_PASSWORD` | `admin` | Hasło bazy danych |
| `POSTGRES_DB` | `mybarmenago` | Nazwa bazy danych |
| `APP_PORT` | `8080` | Port na hoście |

### Jak działa multi-stage build

```
Stage 1 (node:20-alpine)
  └── npm ci && vite build → /static/

Stage 2 (maven:3.9-eclipse-temurin-21)
  └── kopiuje /static/ → src/main/resources/static/
  └── mvn package -Dfrontend.skip=true → target/*.jar

Stage 3 (eclipse-temurin:21-jre-alpine)  ← finalny obraz ~200MB
  └── kopiuje tylko *.jar
  └── uruchamia jako użytkownik bez root
```

> **Uwaga:** Lokalnie `mvnw.cmd spring-boot:run` nadal działa bez zmian — `frontend.skip` domyślnie jest `false`.

---

