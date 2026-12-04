# Development journey: [your game title] API

Student: [your name] · Section: [3-1 or 3-2] · Group: [group name]

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Nov 20 to [end date], 2026 · Time spent: [hours so far]
- Goal: Add real accounts to my API: register, login, JWT tokens and roles.
- What I built: So far, the Setup. I installed the Weeks 12-18 kit, merged its
  src/models/user.js and src/repositories/user.repository.js with my Week 11 versions,
  and added JWT_SECRET and CORS_ORIGINS to src/config/env.js.
  [Add the migration, seeder, validators, service, controller and routes as I finish them.]
- Evidence: [pull request link, once it is open] · 384ab6f · [two more commit hashes]
- Problem I hit: My users seed data used lowercase roles ('host', 'player'), but the
  module uses uppercase PLAYER, HOST and ADMIN (for example requireUser('ADMIN')).
  The kit's User model also expected a created_at column that my users table does not have.
- How I solved it: I compared the kit's files with my model and migration. I kept my
  column sizes and timestamps: false, and set the default role to 'PLAYER'.
  [Add how I fixed the existing lowercase roles once I do it.]
- Decision I made and why: I did not edit my Week 10 seeder (demo-users.js). I will add a
  new migration and seeder instead. The cost is two extra files to maintain.
- Changes to my design set: role values become uppercase; the users table gets
  password_hash (STRING 60, nullable).
- What I would explain to a classmate: [one idea from the M1 Learn box in my own words,
  for example why a wrong password and an unknown school ID must give the same 401]
- AI tools: I used Claude to [say exactly what for, for example explain the kit setup,
  compare my files with the kit's, and draft migration code]. I can explain every line I submit.

## M2 · The question bank
- Date worked: Dec 4, 2026
- Goal: Let hosts manage reusable question sets and their questions, and upload covers safely.
- What I built: Added paginated and searchable question-set and question lists with allow-listed
  sorting; eager loading of questions and choices; question create, update and delete endpoints;
  ownership and used-set protections; server-assigned question positions; and PNG/JPEG cover
  uploads limited to 1 MB. Added a migration, API documentation, tests, and Question bank
  examples to the Postman collection.
- Evidence: [Pull request](add-link-after-opening)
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

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
