# Development journey: Shinobi Quiz Battle API

Student: Jerick T. Comedia · Section: BSCS 3-1 · Group: 2

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Nov 20 to Dec 4, 2026 · Time spent: Development recorded per milestone
- Goal: Add real accounts to my API: register, login, JWT tokens and roles.
- What I built: I installed the Weeks 12-18 kit, merged its
  src/models/user.js and src/repositories/user.repository.js with my Week 11 versions,
  and added JWT_SECRET and CORS_ORIGINS to src/config/env.js.
  I completed the password migration and role migration, account validator, auth service,
  controllers, bearer-token middleware and protected routes.
- Evidence: Account migrations and auth implementation: commits `384ab6f`, `5115ccc`, and the
  feature branch history on GitHub.
- Problem I hit: My users seed data used lowercase roles ('host', 'player'), but the
  module uses uppercase PLAYER, HOST and ADMIN (for example requireUser('ADMIN')).
  The kit's User model also expected a created_at column that my users table does not have.
- How I solved it: I compared the kit's files with my model and migration. I kept my
  column sizes and timestamps: false, and set the default role to 'PLAYER'.
  The role migration uppercased existing values and the model/repository used uppercase constants.
- Decision I made and why: I did not edit my Week 10 seeder (demo-users.js). I will add a
  new migration and seeder instead. The cost is two extra files to maintain.
- Changes to my design set: role values become uppercase; the users table gets
  password_hash (STRING 60, nullable).
- What I would explain to a classmate: Unknown accounts and wrong passwords should return
  the same 401 response so an attacker cannot discover whether a school ID exists.
- AI tools: I used Copilot to compare the kit files with my existing account model and
  implementation, explain the migration differences, and draft focused changes. I reviewed
  and tested every submitted line.

## M2 · The question bank
- Date worked: Dec 4, 2026
- Goal: Let hosts manage reusable question sets and their questions, and upload covers safely.
- What I built: Added paginated and searchable question-set and question lists with allow-listed
  sorting; eager loading of questions and choices; question create, update and delete endpoints;
  ownership and used-set protections; server-assigned question positions; and PNG/JPEG cover
  uploads limited to 1 MB. Added a migration, API documentation, tests, and Question bank
  examples to the Postman collection.
- Evidence: [PR #5](https://github.com/Jerick-md/shinobi-quiz-battle-api/pull/5)
- Problem I hit: Postman could not resolve uploaded fixture files when Newman ran the collection
  from the repository root.
- How I solved it: Updated the collection's file sources to use paths from the repository root,
  then verified all 65 requests and 111 assertions passed.
- Decision I made and why: Keep questions nested under their question set and save each
  question's choices in the existing options and correctIndex fields, avoiding a separate
  choices table and keeping gameplay's existing data shape.
- What I would explain to a classmate: Database transactions keep question changes atomic, while
  locking the question set and checking whether it is used prevents authoring changes racing
  with a game starting.
- AI tools: I used Copilot to implement and test the feature, investigate the Postman fixture
  path failure, and document the work. I reviewed the changes and verified them with the API
  tests and the repository's automatic check.

## M3 · Gameplay
- Date worked: Dec 4, 2026
- Goal: Make question order, answer timing, score, and the leaderboard server-controlled.
- What I built: Added a migration for `current_position` and `question_started_at`;
  starting a game opens question 1, and hosts can advance only one position at a time.
  Players see only the current question and can submit its `question_id` and `choice_id`.
  The server records answer time, calculates speed-based points, enforces one answer per
  player per question, and returns a ranked leaderboard. `/results` continues to mark a
  player complete only after every question has been answered.
- Evidence: [Gameplay PR #6](https://github.com/Jerick-md/shinobi-quiz-battle-api/pull/6)
- Problem I hit: The previous gameplay API returned every question at once and accepted
  a selected index, while the new flow needs one shared question and timer for the session.
- How I solved it: Store the current position and its server timestamp on the game session,
  lock the session while accepting an answer or advancing, and use an atomic score increment
  in the same transaction as the answer insert.
- Decision I made and why: Keep choices in the existing options array and define `choice_id`
  as the choice's 1-based position within that question, avoiding a new choices table while
  giving the gameplay API an explicit choice identifier.
- Changes to my Week 7 endpoint table: Replaced `GET /sessions/:code/questions` with
  `GET /sessions/:code/question` so players cannot load future questions; changed
  `POST /sessions/:code/answers` from `questionId`/`selectedIndex` to
  `question_id`/`choice_id` and removed client-controlled timing or scoring; expanded
  `PATCH /sessions/:code` to open only the next `current_position` and start the game as
  `RUNNING`; added `GET /sessions/:code/leaderboard?limit=10`.
- What I would explain to a classmate: Store answer time on the server and increment score
  in a transaction, because request fields can be edited and concurrent updates can lose points.
- AI tools: I used Copilot to implement the gameplay flow, write focused tests, and update
  the API contract, README, Postman collection, and this entry. I verified the behavior with
  the Jest suite and the collection's full-game workflow.

## M4 · Automated tests and server preparation
- Date worked: Dec 4, 2026
- Goal: Prepare the API for production and verify behavior with unit and HTTP tests.
- What I built: Added proxy awareness, Helmet security headers, and an allow-listed CORS
  callback. Added `DATABASE_URL` support with optional PostgreSQL TLS, while ensuring
  Jest uses `${DB_NAME}_test` instead of a configured URL. Added focused tests for
  gameplay scoring and seated-player authorization, consistent login failures, database
  configuration, and HTTP/CORS behavior with API error-code assertions. Added the coverage
  command and test instructions.
- Evidence: [Deployment prep commit](https://github.com/Jerick-md/shinobi-quiz-battle-api/commit/4a2118f)
  · [Tests commit](https://github.com/Jerick-md/shinobi-quiz-battle-api/commit/039d426)
  · Merged PRs #7–#9.
- Problem I hit: A test environment with `DATABASE_URL` could otherwise direct tests
  at a non-test database.
- How I solved it: Test mode requires the local `DB_*` settings and explicitly selects
  `${DB_NAME}_test`; a configuration unit test verifies that it ignores `DATABASE_URL`.
- Decision I made and why: Keep server startup free of demo seeders and create the
  production admin from dashboard-only variables. Keep SSL opt-in through `DB_SSL`
  so providers that require TLS can use it without changing local development.
- What I would explain to a classmate: Unit tests isolate one function with mocked
  repositories; HTTP tests pass through the real app against a disposable test database.
  Coverage reports executed lines, not whether the behavior is correct.
- Verification: `npm run test:coverage` passed 54 tests with 91.12% line coverage.
  `npm run check` passed 55/55 criteria. A production rehearsal on an empty scratch
  database returned `/health` with the database up and accepted the temporary admin login;
  the scratch database was dropped afterward.
- AI tools: I used Copilot to implement and test the deployment and test setup, review
  coverage results, and document the work. I reviewed the changes and ran the full
  repository check.

## M5 · API documentation and deployment
- Date worked: Dec 4-5, 2026
- Goal: Document every API operation and make the deployed service easy to use.
- What I built: Completed the OpenAPI contract with request examples and response
  schemas, checked the Swagger UI route, regenerated the API reference, and added
  the Render Postman environment, README deployment instructions, docs link, and
  GitHub Actions check badge.
- Evidence: `feature/api-docs` and `feature/deploy` branches; PRs pending.
- Problem I hit: The live Postman game flow creates accounts and a game in the
  production database.
- How I handled it: Added an environment template without secrets and checked
  the live health endpoint. The data-changing live flow remains unrun because
  the production admin and Hub credentials are not available in this workspace.
- Decision I made and why: Keep deployment secrets out of the repository and
  document that free Render PostgreSQL expires after 30 days and uploaded
  images are not persistent. The exact expiry date still needs confirmation
  from the Render database creation date.
- What I would explain to a classmate: OpenAPI describes requests and responses
  in a machine-readable contract; Swagger UI renders that contract into an
  interactive API page.
- Verification: `npm test` passed all 54 tests. `npm run check` passed all
  criteria, including M (26 documented operations and Swagger UI) and N (live
  API and database health). `/api/v1/health` reported the database up on
  Dec 5, 2026.
- AI tools: I used Copilot to complete the contract, generate the reference,
  and prepare the deployment documentation. I reviewed the changes and ran the
  repository checks.

## M6 · The SE1 portfolio and the release
- Date worked: Dec 13, 2026
- Goal: Publish documentation that describes the system as built and prepare the Week 16 release.
- What I built: Updated the technical specification, role-based user guide, SE2 handoff,
  changelog and README portfolio links. Regenerated the API reference and data dictionary
  from the OpenAPI contract and database. Exported the six system diagrams as PNG files.
- Evidence: The `feature/portfolio` branch and this documentation set.
- Problem I hit: Several source documents were still templates or described earlier design
  choices rather than the final implementation.
- How I solved it: Checked the routes, models, migrations, tests and Render configuration,
  then replaced placeholders with measured implementation details and the live URL.
- Decision I made and why: Kept generated API and data-dictionary files generated from
  scripts, with hand-written descriptions preserved in the data dictionary. This prevents
  contract and schema documentation from drifting from source.
- What I would explain to a classmate: Documentation is part of the release; it should match
  code and deployment rather than only the Week 6 design.
- Verification: `npm run docs:dictionary` and `npm run docs:api` generated the reference
  documents, and the portfolio was checked for placeholders and diagram filenames.
- AI tools: I used Copilot to audit source files and fill the portfolio consistently. I reviewed
  factual claims and ran the repository scripts before release.

## M7 · The Test Report
- Date worked: Dec 13, 2026
- Goal: Record the release verification evidence for the SE1 portfolio.
- What I built: Added the Week 16 portfolio verification, documentation generation commands,
  coverage measurements and the six exported diagrams.
- Evidence: [Test report](../../coverage/index.html) and [CI badge](https://github.com/Jerick-md/shinobi-quiz-battle-api/actions/workflows/check.yml).
- Verification: The Jest suite contains 54 test cases; the course check measured 91.12% line
  coverage. The data-dictionary and API-reference scripts
  generated 8 table descriptions and 26 operations.
