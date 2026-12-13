# SHINOBI QUIZ BATTLE API

[![CS 313 check](https://github.com/Jerick-md/shinobi-quiz-battle-api/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/Jerick-md/shinobi-quiz-battle-api/actions/workflows/check.yml)

Backend API for ** Shinobi Quiz Battle **, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

Live API: https://shinobi-quiz-battle-api.onrender.com/api/v1

Interactive API documentation: [Swagger UI](https://shinobi-quiz-battle-api.onrender.com/api/v1/docs/)

- Developer: Jerick T.  Comedia (Jerick-md), BSCS 3-1
- Group and game concept: Group 2

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## API documentation

The OpenAPI contract is available at `/api/v1/openapi.json`; interactive Swagger UI is at `/api/v1/docs/`. The generated [API reference](docs/api-reference.md) and [data dictionary](docs/data-dictionary.md) are in `docs/`.

## SE1 portfolio

- [Technical specification](docs/technical-spec.md)
- [User guide](docs/user-guide.md)
- [SE2 handoff](docs/se2-handoff.md)
- [Development journey](docs/development-journey.md)
- [Architecture and system diagrams](docs/diagrams/README.md)

## Setup

```
git clone https://github.com/Jerick-md/shinobi-quiz-battle-api.git
cd shinobi-quiz-battle-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| DATABASE_URL | (provider URL) | Optional PostgreSQL connection URL; when set, the `DB_*` values are not needed outside tests. |
| DB_SSL | false | Set to `true` to require TLS when connecting with `DATABASE_URL`. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | a long random value | Secret used to sign account bearer tokens. |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated browser origins allowed to call the API. |

## Endpoints

Base URL: `http://localhost:3001/api/v1`

### Hub Contract Endpoints

| Method | URL | Who may call | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Check API and database status |
| GET | `/game-info` | Public | Get game information |
| GET | `/results` | Library Game Hub (`X-Hub-Key` required) | Get finished games and player results |

### Accounts and administration

Register and log in at `/auth/register` and `/auth/login`. Send the returned token on protected endpoints as `Authorization: Bearer <token>`; `X-Demo-User` is not accepted as authentication. `GET /auth/me` returns the signed-in account. ADMIN users can list accounts and change other users' roles at `/users`.

### Module 1 — Question Sets

| Method | URL | Who may call | Purpose |
|---|---|---|---|
| GET | `/question-sets?page=1&limit=10&sort=title&order=asc&q=naruto` | HOST | Search, sort, and page through question sets |
| POST | `/question-sets` | HOST | Create a question set |
| GET | `/question-sets/:id?include=questions` | HOST | Get a set and optionally eager-load its questions and choices |
| PATCH | `/question-sets/:id` | HOST | Update a question set |
| DELETE | `/question-sets/:id` | HOST | Delete a question set |
| GET | `/question-sets/:id/questions` | HOST owner | List the set's questions |
| POST | `/question-sets/:id/questions` | HOST owner | Add a question and its choices |
| PATCH | `/question-sets/:id/questions/:questionId` | HOST owner | Edit a question and its choices |
| DELETE | `/question-sets/:id/questions/:questionId` | HOST owner | Delete a question |
| PUT | `/question-sets/:id/cover` | HOST owner | Upload one PNG/JPEG cover image (maximum 1 MB) |

Question-set and question lists return `{ data, meta }`, where `meta` contains
`page`, `limit`, `total`, and `pages`. Sort columns are allow-listed; invalid
sorts return 400, and `q` searches titles/subjects or question text. A question
requires at least two choices and exactly one `isCorrect: true` choice. The
server assigns question positions. Sets with a game session cannot be edited.

### Module 2 — Sessions and Joining

| Method | URL | Who may call | Purpose |
|---|---|---|---|
| POST | `/sessions` | HOST | Create a game session |
| GET | `/sessions/:code` | Public | Read a game session using its join code |
| GET | `/sessions/:code/players` | Public | List players in a game session |
| POST | `/sessions/:code/players` | Authenticated user | Join or rejoin a game session |
| PATCH | `/sessions/:code` | HOST | Start/close the game or advance to the next question |
| GET | `/sessions/:code/question` | Joined player | Read only the current question and its choices |
| POST | `/sessions/:code/answers` | Joined player | Submit `question_id` and `choice_id`; the server checks correctness and score |
| GET | `/sessions/:code/leaderboard?limit=10` | Public | Read ranked player scores |

**Note:** `:id` is the question set ID. `:code` is the six-digit game session join code.

When a host changes a session to `RUNNING`, the server opens question position 1
and records `question_started_at`. The host advances with
`PATCH /sessions/:code` and `{ "current_position": 2 }`; only the next position
is accepted. A `choice_id` is the 1-based position of a choice in the current
question's `choices` array. The answer body contains only `question_id` and
`choice_id`; the server measures elapsed time and determines correctness.

Each correct answer is worth up to 1000 points:
`round(1000 × (1 − elapsed_ms / (2 × time_limit_ms)))`. Wrong or late answers
earn 0. Tied scores share competition ranks (1, 2, 2, 4).

## What "completed" means in my game

A player is considered to have completed the game after answering every question in the session, whether their answers are right or wrong. Players who leave the game or fail to answer all questions are marked as incomplete.

## Tables

1. `users`
2. `QuestionSet`
3. `GameSession`
4. `Player`
5. `Question`
6. `Answer`
7. `RewardRound`
8. `RewardObject`

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm test | Runs Jest unit and HTTP tests against a separate test database |
| npm run test:coverage | Runs the test suite and reports source-line coverage |
| npm run docs:api | Regenerates the API reference from the OpenAPI contract |
| npm run docs:dictionary | Regenerates the database dictionary from PostgreSQL |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## How to run the tests

Install PostgreSQL locally and configure the `DB_*` values in `.env`. Jest sets
`NODE_ENV=test`; the test database is `${DB_NAME}_test`, and each run rebuilds
it with migrations and seed data. Tests never use `DATABASE_URL`, even when it
is present, so test configuration must include the local `DB_*` settings.
Running the tests drops and recreates the test database; do not set `DB_NAME`
to a database containing data you need to keep.

Run `npm test` for the unit and HTTP tests, or `npm run test:coverage` to include
the coverage report. HTTP tests use the seeded demo accounts and password
`Shinobi2026Demo`; they do not need the development database's demo data.

## Deploying to Render

The [Render Blueprint](render.yaml) creates the web service and PostgreSQL
database. In Render, choose **New → Blueprint** and select this repository.
Supply `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD`
when prompted; use a long random Hub key and an admin password of at least 12
characters. Keep these values in Render's environment settings, not in this
repository. Render generates `JWT_SECRET`.

The service runs migrations and creates the admin account at startup; it does
not load demo seed data. Check
[`/health`](https://shinobi-quiz-battle-api.onrender.com/api/v1/health) after
deployment and confirm the database is up. To use the Postman collection,
import `postman/Render.postman_environment.json` and enter the Hub key in that
environment. The free PostgreSQL database expires 30 days after creation, and
uploaded cover images may disappear when the service restarts because the free
service has no persistent disk.

## Demo accounts

All demo accounts share one password: `Shinobi2026Demo`

| School ID | Name | Role |
|---|---|---|
| 24179444 | Tsunade | ADMIN |
| 24179712 | Itachi Uchiha | HOST |
| 24179333 | Jiraiya | HOST |
| 24179723 | Shikamaru Nara | PLAYER |