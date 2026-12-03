# User guide: Shinobi Quiz Battle API

For local development, use `http://localhost:3001/api/v1`. The production base URL is published in the README after deployment. Browse the contract and try endpoints in Swagger UI at `/api/v1/docs/`.

## Players

1. Register with `POST /auth/register`, providing an eight-digit school ID (with an optional hyphen), full name, email, and a strong password. New accounts are always PLAYER.
2. Log in with `POST /auth/login`. Keep the returned token securely and send it as `Authorization: Bearer <token>` on protected requests.
3. Join a WAITING session with `POST /sessions/{code}/players`, choosing a nickname and optional avatar. Rejoining with the same account returns the existing player seat.
4. Once the host activates the session, load its questions from `GET /sessions/{code}/questions` and submit each choice to `POST /sessions/{code}/answers`.
5. The host can list participants at `GET /sessions/{code}/players`. The Library Game Hub receives final rankings through `/results`.

A player completes a game after submitting one answer for every question in its question set. Answers can be right or wrong; only the server calculates correctness and score.

## Hosts

1. Create a question set with `POST /question-sets`; the seeded demo question set can also be used locally.
2. Create a waiting session with `POST /sessions` and share the six-digit `joinCode`.
3. Activate the game with `PATCH /sessions/{code}` and status `ACTIVE`. Close it with status `CLOSED` after play so its results are published.

## Admins

An ADMIN can list accounts with `GET /users` and change another account's role with `PATCH /users/{id}/role`. The local demo admin is Tsunade (`24179444`); the demo password is `Shinobi2026Demo`. Configure an administrator account for a new deployment before opening admin workflows.

## The Library Game Hub

Call `GET /results` with `X-Hub-Key`. The optional `?since=<ISO timestamp>` filter returns only sessions that ended after that time. Each result includes the join code, start/end timestamps, player scores, completion flags, and podium ranks.

## When something goes wrong

Errors use `{ "error": { "code": "...", "message": "..." } }`, with optional validation details. Common statuses are 400 for invalid input, 401 for missing/invalid authentication, 403 for insufficient role or ownership, 404 for missing resources, and 409 for duplicate data or an invalid game-state transition.
