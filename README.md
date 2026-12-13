# Hashnode Clone

A full-stack blogging platform inspired by Hashnode. Write and publish posts, browse a public feed, search by title or tag, like and comment, and read author pages. The home page also has a day and night theme.

## Live demo

- Site: https://hashnode-clone-ashen.vercel.app
- API docs (Swagger UI): https://hashnode-clone-0dyz.onrender.com/swagger-ui/index.html

The API runs on Render's free plan. After about 15 minutes without traffic, the first request can take around a minute.

## Screenshots

![Home page, day theme](docs/screenshots/home-day.png)
![Home page, night theme](docs/screenshots/home-night.png)
![Post with likes and comments](docs/screenshots/post.png)
![Author page](docs/screenshots/author.png)
![My posts dashboard](docs/screenshots/dashboard.png)
![Swagger UI](docs/screenshots/swagger.png)

## Features

- Sign up, log in and log out. Sessions use JWT access tokens and refresh tokens.
- Write posts with a title, a plain-text body and up to 5 tags. Save drafts, then publish, unpublish, edit or delete them.
- Public feed of published posts, with title search, tag filter and pagination.
- Post pages with likes and comments. A comment can be deleted by its author or by the post's author.
- Author pages that list each author's published posts.
- Day and night theme. Click the sun to switch to night and the moon to switch back.

## Tech stack

- **Backend:** Java 25, Spring Boot 4.1.2, Spring Security with stateless JWT, Spring Data JPA, Flyway, MySQL, springdoc OpenAPI (Swagger UI), JUnit 5 with H2 for tests.
- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS 4.
- **Hosting:** Render (API, Docker), Vercel (frontend), Aiven (MySQL).
- **CI:** GitHub Actions runs the backend tests and the frontend build on every push.

## API overview

| Method | Path | Login | Purpose |
|---|---|---|---|
| POST | `/api/auth/signup` | No | Create an account |
| POST | `/api/auth/login` | No | Log in and get tokens |
| POST | `/api/auth/refresh` | No | Get new tokens |
| POST | `/api/auth/logout` | No | Revoke a refresh token |
| GET | `/api/me` | Yes | Current user |
| POST | `/api/posts` | Yes | Create a draft |
| GET | `/api/posts/mine` | Yes | List your posts |
| GET | `/api/posts/mine/{postId}` | Yes | Read your post |
| PUT / DELETE | `/api/posts/{postId}` | Yes | Edit or delete your post |
| POST | `/api/posts/{postId}/publish`, `/unpublish` | Yes | Change post status |
| PUT / DELETE | `/api/posts/{postId}/like` | Yes | Like or unlike a published post |
| POST | `/api/posts/{postId}/comments` | Yes | Comment on a published post |
| DELETE | `/api/comments/{commentId}` | Yes | Delete a comment you wrote or that is on your post |
| GET | `/api/blog/posts?tag=&q=&page=&size=` | No | Public feed |
| GET | `/api/blog/posts/{slug}` | No | Published post |
| GET | `/api/blog/posts/{slug}/comments` | No | Comments on a published post |
| GET | `/api/blog/authors/{authorId}` | No | Author profile |
| GET | `/api/blog/authors/{authorId}/posts` | No | Author's published posts |

Limits: title up to 200 characters, body up to 10,000, up to 5 tags of 30 characters each, comments up to 1,000, search text up to 100.

## Run locally

### Backend

You need JDK 25 and MySQL 8 with an empty database named `hashnode`.

Set these variables, either as environment variables or in `backend/src/main/resources/application.properties`. That file is git-ignored, so keep secrets there.

| Variable | Example |
|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:mysql://localhost:3306/hashnode` |
| `SPRING_DATASOURCE_USERNAME` | your MySQL user |
| `SPRING_DATASOURCE_PASSWORD` | your MySQL password |
| `APP_JWT_SECRET` | a Base64 string of at least 32 random bytes |
| `APP_JWT_ACCESS_TOKEN_MINUTES` | `15` |
| `APP_JWT_REFRESH_TOKEN_DAYS` | `14` |
| `APP_FRONTEND_URL` | `http://localhost:3000` |

Then start the API from the `backend` folder:

```bash
./mvnw spring-boot:run          # Windows: .\mvnw.cmd spring-boot:run
```

Flyway creates the tables on the first start. The API runs on http://localhost:8080.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. The frontend forwards `/api` requests to `API_URL`, which defaults to `http://localhost:8080`.

## Tests

From the `backend` folder:

```bash
./mvnw test                     # Windows: .\mvnw.cmd test
```

The tests use an in-memory H2 database, so MySQL is not needed. There are 14 tests covering post rules, feed filters, likes and comment permissions.

## Smoke test

After each deploy, this PowerShell script runs 19 checks against the live API and site. It creates a test user and post, then deletes the post.

```powershell
.\scripts\smoke-test.ps1 -ApiBase "https://hashnode-clone-0dyz.onrender.com" -FrontendUrl "https://hashnode-clone-ashen.vercel.app"
```

## Deployment

- **Render:** a Web Service built from this repository. Root directory `backend`, runtime Docker. Environment variables: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `APP_JWT_SECRET`, `APP_JWT_ACCESS_TOKEN_MINUTES`, `APP_JWT_REFRESH_TOKEN_DAYS`, `APP_FRONTEND_URL`.
- **Vercel:** a project built from this repository. Root directory `frontend`. Environment variable `API_URL` set to the Render URL.
- **Aiven:** a MySQL service with a database named `hashnode`.

Secrets are set in each hosting dashboard and are never committed.

## Known limitations

- Free hosting sleeps when idle, so the first request after a pause can be slow.
- Post bodies are plain text. There is no Markdown and no image upload.
- There is no email verification and no password reset.
- The Geist font loads from Google, so the first page load can be slow on a slow connection.
- Accounts cannot be deleted from the UI.

## Project structure

```
backend/      Spring Boot API, Flyway migrations, tests
frontend/     Next.js app (App Router)
scripts/      smoke-test.ps1
docs/         Test checklist, demo script and screenshots
.github/      CI workflow
```

## Author

Built by [asutoshpanda-dev](https://github.com/asutoshpanda-dev).
