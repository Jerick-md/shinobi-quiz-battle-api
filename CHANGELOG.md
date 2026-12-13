# Changelog

All notable changes, newest first.

## 1.0.0 (Weeks 15 to 16): release portfolio and deployment
- Published the live Render API and Swagger documentation.
- Completed the SE1 technical specification, role-based user guide, SE2 handoff, generated API reference, data dictionary, changelog and six updated diagrams.
- Added the M4 automated-test and server-preparation release work, including coverage reporting and the course CI check.

## 1.0.0 (Week 14): gameplay and server timing
- Added server-opened question positions, the shared question timer, server-calculated correctness and scoring, one-answer-per-player enforcement, leaderboards and final results.
- Added transaction and lock handling for concurrent gameplay updates.

## 1.0.0 (Week 13): question bank
- Added searchable, sortable and paginated question sets and nested questions.
- Added ownership checks, used-set protection, cover uploads and atomic question position updates.

## 1.0.0 (Week 12): accounts and authorization
- Added bcrypt passwords, JWT login, reloadable current users and PLAYER/HOST/ADMIN authorization.
- Added account and role-management endpoints and database migrations for password and role state.

## 1.0.0 (Weeks 10 to 11): foundation
- Established the Express API, PostgreSQL/Sequelize models, migrations and seed data.
- Added health/game information routes and the initial session, question-set, player, answer and reward structure.
