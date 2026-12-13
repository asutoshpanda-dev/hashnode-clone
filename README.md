# FlowSuite

FlowSuite is a multi-tenant project and task management app. Users sign up, work inside workspaces with Owner, Admin and Member roles, manage projects and tasks, review an audit log, and choose a subscription plan that limits members and projects.

**Live app:** https://flowsuite-eight.vercel.app
**API docs (Swagger UI):** https://flowsuite-api-64oy.onrender.com/swagger-ui/index.html

[![CI](https://github.com/asutoshpanda-dev/flowsuite/actions/workflows/ci.yml/badge.svg)](https://github.com/asutoshpanda-dev/flowsuite/actions/workflows/ci.yml)

> **Free-tier note:** The backend runs on Render's free plan, which sleeps after about 15 minutes without traffic. The first request after a sleep can take about 50 seconds. The database runs on Aiven's free plan, which can also pause when idle.

## Features

- **Accounts:** sign up, log in, refresh tokens and log out (JWT access and refresh tokens)
- **Workspaces:** a user can belong to several workspaces. Roles are Owner, Admin and Member.
- **Projects:** create, rename and archive. Archived projects can't be changed.
- **Tasks:** create, change status (todo, in progress, done), assign to a member, and set a due date
- **Audit log:** Owners and Admins can review recorded project changes
- **Plans:** Free (3 members, 2 projects), Pro (10 and 10) and Business (50 and 100). The API enforces the limits.

## Architecture

The browser talks to the Next.js app. Next.js forwards `/api/*` requests to the Spring Boot API, using the `API_URL` setting. The API stores data in MySQL, and Flyway applies the database migrations when the API starts.

## Tech stack

| Area | Technology |
|---|---|
| Backend | Java 25, Spring Boot 4.1, Spring Security with JWT, Spring Data JPA, Flyway, springdoc-openapi |
| Database | MySQL 8 (Aiven in production) |
| Frontend | Next.js 16 (App Router), React, Tailwind CSS 4 |
| Tests | JUnit 5 with H2 in MySQL mode |
| CI | GitHub Actions: backend tests and frontend build |
| Hosting | Vercel (frontend), Render with Docker (backend), Aiven (database) |

## Run locally

**Backend**

1. Create an empty MySQL database named `flowsuite`.
2. Create `backend/src/main/resources/application.properties`. This file is git-ignored, so keep your secrets there and never commit them. It needs:
   - `spring.datasource.url`, `spring.datasource.username`, `spring.datasource.password`
   - `app.jwt.secret`, `app.jwt.access-token-minutes`, `app.jwt.refresh-token-days`
   - `app.frontend-url` (for local runs, `http://localhost:3000`)
3. Start the API:

```bash
cd backend
./mvnw spring-boot:run
```

On Windows, use `mvnw.cmd spring-boot:run`. The API runs at http://localhost:8080.

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. If `API_URL` isn't set, the frontend forwards `/api` to http://localhost:8080.

## Production setup

Backend environment variables (Render):

| Variable | Purpose |
|---|---|
| `SPRING_DATASOURCE_URL` | JDBC URL of the Aiven database, including `sslMode=REQUIRED` |
| `SPRING_DATASOURCE_USERNAME` | Database user |
| `SPRING_DATASOURCE_PASSWORD` | Database password |
| `APP_JWT_SECRET` | Secret used to sign tokens. Keep it private. |
| `APP_JWT_ACCESS_TOKEN_MINUTES` | Access token lifetime in minutes |
| `APP_JWT_REFRESH_TOKEN_DAYS` | Refresh token lifetime in days |
| `APP_FRONTEND_URL` | Public URL of the frontend |
| `SERVER_PORT` | Port the API listens on (`10000` on Render) |

Frontend environment variable (Vercel):

| Variable | Purpose |
|---|---|
| `API_URL` | Backend base URL, with no trailing slash and no `/api` |

## Tests and CI

```bash
cd backend
./mvnw test
```

The backend has 16 service-level tests covering workspace isolation, plan limits, and project and task rules. They run against an in-memory H2 database, so no MySQL server is needed.

The workflow in `.github/workflows/ci.yml` runs the backend tests on Java 25 and the frontend production build on Node 22.

## Deployment

Render (backend) and Vercel (frontend) deploy from the `main` branch.

## Known limits

- Free hosting causes cold starts (see the note at the top).
- Plan changes are recorded without a payment provider.

## Author

Asutosh Panda
