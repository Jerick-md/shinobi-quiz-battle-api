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
Jest and Supertest contain 54 test cases across 9 test files: unit tests cover authentication, gameplay, results and database configuration, while HTTP tests cover accounts, question sets, gameplay, documentation and the Hub contract. The course check measured 91.12% line coverage.

Postman contains the ordered full-game workflow and API collection. It covers registration, login, authorization, question-set authoring, two-player joining, server-timed answers, question progression, leaderboards, session completion and Hub results. `npm run test:coverage` regenerates the coverage report; `npm run check` rebuilds and verifies the database, starts the API, calls the Hub contract, and runs the course scorecard.

## 6. Deployment
The repository includes a Render Blueprint in `render.yaml` for a Node web service and PostgreSQL database. Production runs at `https://shinobi-quiz-battle-api.onrender.com/api/v1`, with Swagger at `https://shinobi-quiz-battle-api.onrender.com/api/v1/docs/`. The start command runs migrations and creates the configured administrator before listening.

Deployment must set `HUB_API_KEY`, `JWT_SECRET`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD`. Database credentials come from `DATABASE_URL`; demo seed data is not loaded in production. Uploaded cover images use ephemeral local disk, and the free database and web service have provider restarts and sleep limits.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Store answer correctness on the server | Clients must not award themselves points or mark answers correct. | Accepting a client-supplied score. |
| Start a server-side timer for each current question | Clients cannot change elapsed time, and all players answer the same open question. | Letting each answer request supply its own timer. |
| Identify choices by their 1-based position in the question | The existing ordered options array already gives each choice a stable position for that question. | Adding a separate choices table solely for gameplay IDs. |
| Use bearer JWTs for accounts | Requests identify the account without trusting a caller-supplied user ID. | The legacy `X-Demo-User` header. |
| Derive completion from submitted answers | Completion remains consistent with the number of questions in the session. | A client-controlled completion flag. |
| Use PostgreSQL transactions and row locks for gameplay | Prevent lost score updates and duplicate answers when requests arrive concurrently. | Unlocked read-then-write operations; the accepted cost is more database round trips and rollback handling. |
| Keep answer options in a PostgreSQL array | The options stay ordered and no separate choices table or join is needed. | A normalized choices table; the accepted cost is weaker per-choice SQL constraints and positional API identifiers. |
| Use CORS allow-listing and Helmet in Express | Browser clients are restricted to configured origins and receive baseline security headers. | Permissive `*` CORS or no security middleware; the accepted cost is an explicit origin configuration step for each frontend. |
| Use local file storage for cover uploads | Implementation stays small and the upload endpoint works on a single service instance. | Object storage or a CDN; the accepted cost is losing files on ephemeral Render disks and limited multi-instance consistency. |
