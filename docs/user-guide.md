# User guide: Shinobi Quiz Battle API

For local development, use `http://localhost:3001/api/v1`. The production base URL is published in the README after deployment. Browse the contract and try endpoints in Swagger UI at `/api/v1/docs/`.

## Players

1. **Register:** Call `POST /auth/register` with `schoolId`, `fullName`, `email`, and `password`. Expect `201` on success; `400` for invalid fields or `409` for an existing school ID/email. New accounts are always PLAYER.
2. **Log in:** Call `POST /auth/login` with `schoolId` and `password`. Expect `200` with a bearer token; `400` for malformed fields or `401` for a wrong password or unknown account.
3. **Confirm the account:** Call `GET /auth/me` with `Authorization: Bearer <token>`. Expect `200`; `401` means the token is missing, expired, or invalid.
4. **Join:** Call `POST /sessions/{code}/players` with `nickname` and optional `avatar`. Expect `201` for a first join or `200` for rejoining the same account. `400` is invalid input, `401` means no login, `404` means the code does not exist, and `409` means the seat/nickname is taken or the session is not WAITING.
5. **Get the question:** After the host starts the session, call `GET /sessions/{code}/question`. Expect `200` with the current question and `choices`; `401` requires login, `403` requires a joined player seat, `404` means no current question, and `409` means the session is not RUNNING.
6. **Submit an answer:** Call `POST /sessions/{code}/answers` with the returned `question_id` and the 1-based `choice_id` of an option. Expect `201` for an accepted answer, `400` for invalid IDs, `401` for no login, `403` for a non-player or unseated account, `404` for an unknown question, `409` for a repeated answer or closed/question mismatch.
7. **Check rankings:** Call `GET /sessions/{code}/leaderboard?limit=10`. Expect `200`; `400` for an invalid limit and `404` for an unknown code.

A choice ID is the 1-based position in the current question's choices. The server records when the question opened and calculates answer correctness and points; the client must not send elapsed time or a score. A player completes a game after submitting one answer for every question, whether right or wrong.

## Hosts

1. **Create a set:** Call `POST /question-sets` as a HOST with `title` and `subject`. Expect `201`, `400` for invalid fields, `401` for missing login, `403` for a non-HOST account, or `409` for a duplicate set.
2. **Add questions:** Call `POST /question-sets/{id}/questions` with `text`, `timeLimit`, and at least two choices containing exactly one `isCorrect: true`. Expect `201`; `400` for malformed choices, `403` for a set owned by someone else, `404` for a missing set, or `409` for an invalid/used set state.
3. **Upload a cover:** Call `PUT /question-sets/{id}/cover` with one PNG or JPEG file no larger than 1 MB. Expect `200`; `400` for a missing, oversized, or unsupported file, `403` for ownership failure, `404` for a missing set, or `409` for a used set.
4. **Create a session:** Call `POST /sessions` with `questionSetId` and `timeLimit`. Expect `201` with a six-digit `joinCode`; `400` for invalid input, `403` for a non-HOST or foreign set, `404` for a missing set, or `409` for an unusable set.
5. **Start:** Call `PATCH /sessions/{code}` with `{ "status": "RUNNING" }`. Expect `200`; `403` for a foreign session, `404` for a missing code, or `409` for an invalid state transition.
6. **Advance:** Send `{ "current_position": 2 }`, then increment by one for each following question. Expect `200`; `400` for skipping/zero positions, `409` if the position is not the next question or the session is not RUNNING.
7. **Close and publish:** Call `{ "status": "CLOSED" }` after play. Expect `200`; closed sessions are available through `GET /results` as complete or incomplete standings.

## Admins

An ADMIN can list accounts with `GET /users` (expect `200`; `401`/`403` for authentication or role failure). Change another account's role with `PATCH /users/{id}/role`; expect `200`, `400` for an invalid role, `404` for a missing account, or `409` for an invalid role transition. The local demo admin is Tsunade (`24179444`) with `Shinobi2026Demo`. Configure an administrator through deployment variables before opening admin workflows.

## The Library Game Hub

Call `GET /results` with `X-Hub-Key`. Expect `200`; `400` for an invalid `since` timestamp and `401` for a missing or incorrect Hub key. The optional `?since=<ISO timestamp>` filter returns sessions ending after that time. Each result includes the join code, timestamps, player scores, completion flags, and competition ranks.

## When something goes wrong

Errors use `{ "error": { "code": "...", "message": "..." } }`, with optional validation details. Common statuses are 400 for invalid input, 401 for missing/invalid authentication, 403 for insufficient role or ownership, 404 for missing resources, and 409 for duplicate data or an invalid game-state transition.
