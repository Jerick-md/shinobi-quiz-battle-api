# Technical specification: Shinobi Quiz Battle API

Version 1.0.0. Developer: Jerick T. Comedia (Jerick-md), BSCS 3-1. Group: 2.

## 1. Purpose and scope

Shinobi Quiz Battle is a multiplayer quiz game for the SorSU Bulan Campus library. Hosts create question sets and run sessions; players join by code, answer questions, and earn Chakra. The API also exposes finished-game results to the Library Game Hub. This SE1 project implements the backend; an SE2 frontend can use the documented REST endpoints.

## 2. Architecture

![Architecture](diagrams/architecture.svg)

Requests pass through CORS and JSON middleware, route-level authentication and validation, controllers, domain services, repositories, and Sequelize models backed by PostgreSQL.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Map HTTP paths, methods, and middleware. | Contain database queries. |
| Validators | `src/validators` | Reject malformed fields before business logic. | Decide ownership or roles. |
| Controllers | `src/controllers` | Translate validated requests and service results into HTTP responses. | Implement domain rules or SQL. |
| Services | `src/services` | Enforce ownership, game state transitions, and scoring. | Read raw request bodies. |
| Repositories | `src/repositories` | Encapsulate Sequelize reads and writes. | Construct HTTP responses. |
| Models | `src/models` | Describe database entities and relations. | Validate user-facing request formats. |

## 3. Data

The database contains eight domain tables. The [data dictionary](data-dictionary.md) documents their columns and constraints.

![Entity relationship diagram](diagrams/erd.svg)

Foreign keys keep sessions, players, answers, and rewards attached to their parents. Unique constraints protect school IDs, email addresses, join codes, player seats and nicknames, and one answer per player per question. Named database conflicts are translated in `src/errors/constraint-map.js`.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | bcrypt hashes are stored; plaintext passwords and hashes are never returned. |
| Login and tokens | Login issues signed JWT bearer tokens; the server reloads the account and current role for each request. |
| Roles | Registration always creates PLAYER; ADMIN-only routes manage accounts and roles; HOST-only routes manage quiz content and sessions. |
| Input | Express validators check request data and controllers consume only matched fields. |
| Trust boundary | The server decides question correctness, score changes, ownership, session state, and completion. |
| Browsers (CORS) | Only origins listed in `CORS_ORIGINS` receive cross-origin access. |
| The Hub | `/results` requires the shared `X-Hub-Key`, separate from user login. |

## 5. Quality

Jest and Supertest cover HTTP behavior and unit-level service behavior. Postman exercises 84 ordered requests, including registration, authorization, two-player gameplay, server-timed answers, question progression, leaderboard, and session completion. `npm run check` runs the course scorecard and collection.

## 6. Deployment

The repository includes a Render Blueprint in `render.yaml` for a Node web service and PostgreSQL database. The service must run migrations before serving traffic, set `HUB_API_KEY`, `JWT_SECRET`, and `CORS_ORIGINS`, and use the deployment's public `/api/v1` URL. The live address is recorded in the README after deployment.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Store answer correctness on the server | Clients must not award themselves points or mark answers correct. | Accepting a client-supplied score. |
| Start a server-side timer for each current question | Clients cannot change elapsed time, and all players answer the same open question. | Letting each answer request supply its own timer. |
| Identify choices by their 1-based position in the question | The existing ordered options array already gives each choice a stable position for that question. | Adding a separate choices table solely for gameplay IDs. |
| Use bearer JWTs for accounts | Requests identify the account without trusting a caller-supplied user ID. | The legacy `X-Demo-User` header. |
| Derive completion from submitted answers | Completion remains consistent with the number of questions in the session. | A client-controlled completion flag. |
