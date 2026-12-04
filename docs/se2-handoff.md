# SE2 handoff: building the Shinobi Quiz Battle frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | Use the Live API address in the repository README after deployment. |
| Base URL (local) | http://localhost:3001/api/v1 |
| Contract | Hub Contract v1.3; Swagger UI at `/docs/`, `src/docs/openapi.yaml` |
| CORS | Add the frontend origin to the Render `CORS_ORIGINS` environment variable. |
| Login | Send `Authorization: Bearer <token>`; discard the token and log in again after a 401. |
| First request | A free web service may sleep; the first health or API request can take longer while it starts. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Account and profile | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Host dashboard and quiz setup | `GET/POST /question-sets`, `PATCH/DELETE /question-sets/{id}`, `POST /sessions` |
| Player lobby and quiz | `POST /sessions/{code}/players`, `GET /sessions/{code}/question`, `POST /sessions/{code}/answers`, `GET /sessions/{code}/leaderboard` |

## Known limits and the SE2 backlog

1. Build frontend screens for the lobby, server-timed questions, scores, and account administration.
2. Display the current question only; use the `choice_id` returned with each choice when submitting an answer.
3. Configure the production API address and frontend origin before public launch.
