# API reference: Shinobi Quiz Battle API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check API and database health | nothing | 200, 503 |
| GET | `/game-info` | Return the public game metadata | nothing | 200 |
| GET | `/results` | List finished games and player standings | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register a player account | nothing | 201, 400, 409 |
| POST | `/auth/login` | Exchange school ID and password for a bearer token | nothing | 200, 400, 401 |
| PATCH | `/auth/password` | Change the authenticated account's password | login | 204, 400, 401, 409 |
| GET | `/auth/me` | Get the account associated with the bearer token | login | 200, 401 |

## Users

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/users` | List accounts (admin only) | login | 200, 401, 403 |
| PATCH | `/users/{id}/role` | Change an account role (admin only) | login | 200, 400, 401, 403, 404, 409 |

## Question Sets

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | Search, sort, and paginate the current host's question sets | login | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a question set | login | 201, 400, 401, 403, 409 |
| GET | `/question-sets/{id}` | Read a question set owned by the current host | login | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Update a question set title or subject | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}` | Delete a question set | login | 204, 401, 403, 404, 409 |
| GET | `/question-sets/{id}/questions` | List a question set's questions | login | 200, 400, 401, 403, 404 |
| POST | `/question-sets/{id}/questions` | Add a question and its choices | login | 201, 400, 401, 403, 404, 409 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Update a question and its choices | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question | login | 204, 401, 403, 404, 409 |
| PUT | `/question-sets/{id}/cover` | Upload a question set cover | login | 200, 400, 401, 403, 404, 409, 413 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Start a waiting game session | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Read a game session by its join code | nothing | 200, 400, 404 |
| PATCH | `/sessions/{code}` | Start or close a game, or open the next question (host only) | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/players` | List players in a session | nothing | 200, 400, 404 |
| POST | `/sessions/{code}/players` | Join or rejoin a session | login | 200, 201, 400, 401, 404, 409 |
| GET | `/sessions/{code}/question` | Get the current question for a seated player | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/answers` | Submit one answer for a question | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | Get a session leaderboard | nothing | 200, 400, 404 |

