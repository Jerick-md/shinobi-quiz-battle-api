# SE2 handoff: building the Shinobi Quiz Battle frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | https://shinobi-quiz-battle-api.onrender.com/api/v1 |
| Swagger and API contract | https://shinobi-quiz-battle-api.onrender.com/api/v1/docs/ |
| Documentation | [SE1 portfolio](../technical-spec.md), [API reference](../api-reference.md), [user guide](../user-guide.md) |
| Base URL (local) | http://localhost:3001/api/v1 |
| Contract | Hub Contract v1.3; Swagger UI at `/docs/`, `src/docs/openapi.yaml` |
| CORS | Add the frontend origin to the Render `CORS_ORIGINS` environment variable. |
| Login | Send `Authorization: Bearer <token>`; discard the token and log in again after a 401. |
| First request | A free web service may sleep; the first health or API request can take longer while it starts. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Landing and account profile | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Admin account management | `GET /users`, `PATCH /users/{id}/role` |
| Host dashboard and quiz setup | `GET /question-sets`, `POST /question-sets`, `GET/PATCH/DELETE /question-sets/{id}`, `GET/POST /question-sets/{id}/questions`, `PATCH/DELETE /question-sets/{id}/questions/{questionId}`, `PUT /question-sets/{id}/cover` |
| Session host controls | `POST /sessions`, `GET /sessions/{code}`, `GET /sessions/{code}/players`, `PATCH /sessions/{code}` |
| Player lobby and quiz | `POST /sessions/{code}/players`, `GET /sessions/{code}/question`, `POST /sessions/{code}/answers`, `GET /sessions/{code}/leaderboard` |
| Results/Hub integration | `GET /game-info`, `GET /results` |

## Known limits

- The production service may sleep and the first request may take longer.
- Cover uploads use ephemeral disk on Render; a restart or redeployment can remove files.
- Reward objects and reward rounds exist in the data model, but no dedicated reward API is exposed.
- The API has no WebSocket or push channel; frontend clients must poll or refresh lobby/game state.
- Answers cannot be changed after submission, and only the host may advance or close the session.

## Priority backlog

| Priority | Work |
|---|---|
| 1 | Build login/registration and role-aware navigation, storing the JWT securely and handling 401 responses. |
| 2 | Build the host dashboard: question-set/cover management and session creation/start/advance/close controls. |
| 3 | Build the player lobby and server-timed question screen using the returned current question and choice IDs. |
| 4 | Build leaderboard, session-complete, and admin account-role screens. |
| 5 | Configure the deployed frontend origin in `CORS_ORIGINS` and add loading, retry, and error-state handling. |
