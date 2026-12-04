'use strict';

const { app, request, bearer } = require('../setup/helpers');
const { sequelize, Question } = require('../../src/models');

let hostToken;
let playerToken;
let secondPlayerToken;
let otherPlayerToken;
let joinCode;
const startedAt = new Date();

beforeAll(async () => {
  hostToken = await bearer('24179712');
  playerToken = await bearer('24179723');
  secondPlayerToken = await bearer('24179795');
  otherPlayerToken = await bearer('24179221');

  const created = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ questionSetId: 1 });
  joinCode = created.body.joinCode;

  await request(app)
    .post(`/api/v1/sessions/${joinCode}/players`)
    .set('Authorization', playerToken)
    .send({ nickname: 'Test Player', avatar: 'test' });

  await request(app)
    .post(`/api/v1/sessions/${joinCode}/players`)
    .set('Authorization', secondPlayerToken)
    .send({ nickname: 'Second Player', avatar: 'second' });

  await request(app)
    .patch(`/api/v1/sessions/${joinCode}`)
    .set('Authorization', hostToken)
    .send({ status: 'RUNNING' });
});

afterAll(() => sequelize.close());

test('only a running game exposes its current question to seated players', async () => {
  const waiting = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ questionSetId: 1 });
  const notRunning = await request(app)
    .get(`/api/v1/sessions/${waiting.body.joinCode}/question`)
    .set('Authorization', playerToken);
  const res = await request(app)
    .get(`/api/v1/sessions/${joinCode}/question`)
    .set('Authorization', playerToken);

  expect(notRunning.status).toBe(409);
  expect(notRunning.body.error.code).toBe('SESSION_NOT_RUNNING');
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({
    position: 1,
    question_id: expect.any(Number),
    choices: expect.arrayContaining([
      expect.objectContaining({ choice_id: 1, text: expect.any(String) }),
    ]),
  });
  expect(res.body).not.toHaveProperty('correctIndex');
  expect(res.body.choices[0]).not.toHaveProperty('is_correct');
  expect(res.body.choices[0]).not.toHaveProperty('isCorrect');
});

test('only joined players can load the current question', async () => {
  const notJoined = await request(app)
    .get(`/api/v1/sessions/${joinCode}/question`)
    .set('Authorization', otherPlayerToken);
  const noToken = await request(app).get(`/api/v1/sessions/${joinCode}/question`);

  expect(notJoined.status).toBe(403);
  expect(notJoined.body.error.code).toBe('FORBIDDEN');
  expect(noToken.status).toBe(401);
  expect(noToken.body.error.code).toBe('AUTH_REQUIRED');
});

test('answer requests accept only the current question and one of its choices', async () => {
  const { body: current } = await request(app)
    .get(`/api/v1/sessions/${joinCode}/question`)
    .set('Authorization', playerToken);
  const invalid = await request(app)
    .post(`/api/v1/sessions/${joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: current.question_id, choice_id: 1, elapsed_ms: 0 });
  const wrongQuestion = await request(app)
    .post(`/api/v1/sessions/${joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: 999, choice_id: 1 });
  const invalidOption = await request(app)
    .post(`/api/v1/sessions/${joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ question_id: current.question_id, choice_id: 99 });
  const missingSession = await request(app)
    .get('/api/v1/sessions/999999/question')
    .set('Authorization', playerToken);

  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
  expect(wrongQuestion.status).toBe(409);
  expect(wrongQuestion.body.error.code).toBe('NOT_CURRENT_QUESTION');
  expect(invalidOption.status).toBe(400);
  expect(invalidOption.body.error.code).toBe('CHOICE_NOT_FOUND');
  expect(missingSession.status).toBe(404);
  expect(missingSession.body.error.code).toBe('SESSION_NOT_FOUND');
});

test('the host cannot skip a question and only advances to the next position', async () => {
  const skipped = await request(app)
    .patch(`/api/v1/sessions/${joinCode}`)
    .set('Authorization', hostToken)
    .send({ current_position: 3 });
  expect(skipped.status).toBe(409);
  expect(skipped.body.error.code).toBe('NOT_NEXT_QUESTION');
});

test('each player answers every question once and receives server-calculated points', async () => {
  const questionCount = await Question.count({ where: { questionSetId: 1 } });
  let finalAnswer;

  for (let position = 1; position <= questionCount; position += 1) {
    const currentResponse = await request(app)
      .get(`/api/v1/sessions/${joinCode}/question`)
      .set('Authorization', playerToken);
    expect(currentResponse.status).toBe(200);
    const questionId = currentResponse.body.question_id;
    const answerBody = { question_id: questionId, choice_id: 1 };

    const firstAnswer = await request(app)
      .post(`/api/v1/sessions/${joinCode}/answers`)
      .set('Authorization', playerToken)
      .send(answerBody);
    expect(firstAnswer.status).toBe(201);
    expect(firstAnswer.body).toMatchObject({
      question_id: questionId,
      points_awarded: expect.any(Number),
      completed: position === questionCount,
    });

    if (position === 1) {
      const duplicate = await request(app)
        .post(`/api/v1/sessions/${joinCode}/answers`)
        .set('Authorization', playerToken)
        .send(answerBody);
      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error.code).toBe('ANSWER_ALREADY_SUBMITTED');
    }

    const secondQuestion = await request(app)
      .get(`/api/v1/sessions/${joinCode}/question`)
      .set('Authorization', secondPlayerToken);
    expect(secondQuestion.body.question_id).toBe(questionId);
    finalAnswer = await request(app)
      .post(`/api/v1/sessions/${joinCode}/answers`)
      .set('Authorization', secondPlayerToken)
      .send({ question_id: questionId, choice_id: 1 });
    expect(finalAnswer.status).toBe(201);
    expect(finalAnswer.body.completed).toBe(position === questionCount);

    if (position < questionCount) {
      const advanced = await request(app)
        .patch(`/api/v1/sessions/${joinCode}`)
        .set('Authorization', hostToken)
        .send({ current_position: position + 1 });
      expect(advanced.status).toBe(200);
      expect(advanced.body.currentPosition).toBe(position + 1);
    }
  }

  const noMore = await request(app)
    .patch(`/api/v1/sessions/${joinCode}`)
    .set('Authorization', hostToken)
    .send({ current_position: questionCount + 1 });
  expect(noMore.status).toBe(409);
  expect(noMore.body.error.code).toBe('NO_MORE_QUESTIONS');
});

test('leaderboard ranks players and closing the game makes it available in Hub results', async () => {
  const closed = await request(app)
    .patch(`/api/v1/sessions/${joinCode}`)
    .set('Authorization', hostToken)
    .send({ status: 'CLOSED' });
  expect(closed.status).toBe(200);

  const leaderboard = await request(app)
    .get(`/api/v1/sessions/${joinCode}/leaderboard?limit=10`);
  expect(leaderboard.status).toBe(200);
  expect(leaderboard.body.data).toHaveLength(2);
  expect(leaderboard.body.data.every((player) => player.completed)).toBe(true);
  expect(leaderboard.body.data[0].rank).toBe(1);

  const noLongerRunning = await request(app)
    .get(`/api/v1/sessions/${joinCode}/question`)
    .set('Authorization', playerToken);
  expect(noLongerRunning.status).toBe(409);
  expect(noLongerRunning.body.error.code).toBe('SESSION_NOT_RUNNING');

  const results = await request(app)
    .get(`/api/v1/results?since=${startedAt.toISOString()}`)
    .set('X-Hub-Key', process.env.HUB_API_KEY);
  const game = results.body.results.find((item) => item.session_code === joinCode);

  expect(results.status).toBe(200);
  expect(game.players.some((player) => player.completed)).toBe(true);
});
