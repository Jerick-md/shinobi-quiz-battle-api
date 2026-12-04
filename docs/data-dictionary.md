# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-04, then described by hand.

### `Answer`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answerId` | integer | no |  | ; PK | Unique identifier for a submitted answer. |
| `playerId` | integer | no |  | ; FK FOREIGN KEY ("playerId") REFERENCES "Player"("playerId") ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_answer_player_question) | Player who submitted this answer. |
| `questionId` | integer | no |  | ; FK FOREIGN KEY ("questionId") REFERENCES "Question"("questionId") ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_answer_player_question) | Question answered by the player. |
| `selectedIndex` | integer | no |  |  | Zero-based index of the selected option. |
| `isCorrect` | boolean | no |  |  | Server-calculated correctness of the submitted option. |
| `submittedAt` | timestamp with time zone | no |  |  | Time the server accepted the answer. |

### `GameSession`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `sessionId` | integer | no |  | ; PK | Unique identifier for a game session. |
| `hostId` | integer | no |  | ; FK FOREIGN KEY ("hostId") REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE | Host account running the session. |
| `questionSetId` | integer | no |  | ; FK FOREIGN KEY ("questionSetId") REFERENCES "QuestionSet"("questionSetId") ON UPDATE CASCADE ON DELETE RESTRICT | Question set used by this session. |
| `joinCode` | character varying(20) | no |  | ; UNIQUE (uq_game_session_join_code) | Unique code players enter to join the session. |
| `status` | character varying(20) | no |  |  | Session lifecycle state: WAITING, RUNNING, or CLOSED. |
| `timeLimit` | integer | no |  |  | Default time limit for the session, in seconds. |
| `startTime` | timestamp with time zone | yes |  |  | Time the host activated the session. |
| `endTime` | timestamp with time zone | yes |  |  | Time the host closed the session. |
| `current_position` | integer | yes |  |  | Position of the question currently open in the session. |
| `question_started_at` | timestamp with time zone | yes |  |  | Server timestamp when the current question opened. |

### `Player`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `playerId` | integer | no |  | ; PK | Unique identifier for a player's seat in a session. |
| `sessionId` | integer | no |  | ; FK FOREIGN KEY ("sessionId") REFERENCES "GameSession"("sessionId") ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_player_session_nickname); UNIQUE (uq_player_session_user) | Session this player joined. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_player_session_user) | Account occupying this player seat. |
| `nickname` | character varying(50) | no |  | ; UNIQUE (uq_player_session_nickname) | Name displayed to other players in this session. |
| `avatar` | character varying(100) | no |  |  | Player-selected avatar identifier. |
| `chakra` | integer | no | `0` |  | Score earned by answering questions and rewards. |

### `Question`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `questionId` | integer | no |  | ; PK | Unique identifier for a question. |
| `questionSetId` | integer | no |  | ; FK FOREIGN KEY ("questionSetId") REFERENCES "QuestionSet"("questionSetId") ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_question_set_position) | Set that contains this question. |
| `text` | text | no |  |  | Question prompt shown to players. |
| `type` | character varying(30) | no |  |  | Question format, such as multiple-choice. |
| `correctIndex` | integer | no |  |  | Zero-based index of the correct option; never sent to players. |
| `timeLimit` | integer | no |  |  | Time allowed for this question, in seconds. |
| `options` | ARRAY | yes |  |  | Ordered answer choices shown without the correct index. |
| `position` | integer | no |  | ; UNIQUE (uq_question_set_position) | Server-assigned display order within the question set. |

### `QuestionSet`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `questionSetId` | integer | no |  | ; PK | Host-assigned identifier for a question set. |
| `hostId` | integer | no |  | ; FK FOREIGN KEY ("hostId") REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE | Host account that owns the set. |
| `title` | character varying(100) | no |  |  | Display title for the quiz. |
| `subject` | character varying(100) | no |  |  | Topic covered by the quiz. |
| `coverImage` | character varying(255) | yes |  |  | Public path to the uploaded cover image, when present. |

### `RewardObject`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `rewardId` | integer | no |  | ; PK | Unique identifier for a reward object. |
| `rewardRoundId` | integer | no |  | ; FK FOREIGN KEY ("rewardRoundId") REFERENCES "RewardRound"("rewardRoundId") ON UPDATE CASCADE ON DELETE CASCADE | Reward round in which this object appeared. |
| `objectType` | character varying(20) | no |  |  | Kind of reward or hazard displayed in a round. |
| `chakraChange` | integer | no |  |  | Score change when the player collects this object. |

### `RewardRound`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `rewardRoundId` | integer | no |  | ; PK | Unique identifier for a reward round. |
| `playerId` | integer | no |  | ; FK FOREIGN KEY ("playerId") REFERENCES "Player"("playerId") ON UPDATE CASCADE ON DELETE CASCADE | Player who completed the reward round. |
| `duration` | integer | no |  |  | Time taken to finish the round, in seconds. |
| `chakraEarned` | integer | no |  |  | Net score earned during the reward round. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Database-generated account identifier. |
| `school_id` | character varying(30) | no |  | ; UNIQUE (users_school_id_key) | Unique school identifier used to log in. |
| `full_name` | character varying(100) | no |  |  | Account holder's display name. |
| `email` | character varying(100) | no |  | ; UNIQUE (users_email_key) | Unique email address for the account. |
| `role` | character varying(20) | no |  |  | Authorization role: PLAYER, HOST, or ADMIN. |
| `password_hash` | character varying(60) | yes |  |  | bcrypt hash used only to verify login passwords. |

