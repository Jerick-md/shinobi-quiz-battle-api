'use strict';

const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

let hostToken;
let playerToken;
let otherPlayerToken;
let joinCode;
let questions;
const startedAt = new Date();

beforeAll(async () => {
  hostToken = await bearer('24179712');
  playerToken = await bearer('24179723');
  otherPlayerToken = await bearer('24179795');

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
    .patch(`/api/v1/sessions/${joinCode}`)
    .set('Authorization', hostToken)
    .send({ status: 'ACTIVE' });
});

afterAll(() => sequelize.close());

test('active players can read questions but not correct answers', async () => {
  const res = await request(app)
    .get(`/api/v1/sessions/${joinCode}/questions`)
    .set('Authorization', playerToken);

  expect(res.status).toBe(200);
  expect(res.body.questions).toHaveLength(5);
  expect(res.body.questions[0].options).toHaveLength(4);
  expect(res.body.questions[0]).not.toHaveProperty('correctIndex');
  questions = res.body.questions;
});

test('only joined players can load or answer session questions', async () => {
  const notJoined = await request(app)
    .get(`/api/v1/sessions/${joinCode}/questions`)
    .set('Authorization', otherPlayerToken);
  const noToken = await request(app).get(`/api/v1/sessions/${joinCode}/questions`);

  expect(notJoined.status).toBe(403);
  expect(noToken.status).toBe(401);
});

test('answer validation and unknown questions return client errors', async () => {
  const invalid = await request(app)
    .post(`/api/v1/sessions/${joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ questionId: 1, selectedIndex: -1 });
  const unknown = await request(app)
    .post(`/api/v1/sessions/${joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ questionId: 999, selectedIndex: 0 });
  const invalidOption = await request(app)
    .post(`/api/v1/sessions/${joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ questionId: 1, selectedIndex: 99 });

  expect(invalid.status).toBe(400);
  expect(unknown.status).toBe(404);
  expect(invalidOption.status).toBe(400);
});

test('one answer is accepted per question and completion is calculated from all questions', async () => {
  let last;
  for (const [index, question] of questions.entries()) {
    last = await request(app)
      .post(`/api/v1/sessions/${joinCode}/answers`)
      .set('Authorization', playerToken)
      .send({ questionId: question.questionId, selectedIndex: index === 0 ? 1 : 0 });
    expect(last.status).toBe(201);
    expect(last.body.completed).toBe(index === questions.length - 1);
  }

  const duplicate = await request(app)
    .post(`/api/v1/sessions/${joinCode}/answers`)
    .set('Authorization', playerToken)
    .send({ questionId: questions[0].questionId, selectedIndex: 0 });
  expect(duplicate.status).toBe(409);
  expect(duplicate.body.error.code).toBe('ANSWER_ALREADY_SUBMITTED');
});

test('closing a completed session makes it available in Hub results', async () => {
  const closed = await request(app)
    .patch(`/api/v1/sessions/${joinCode}`)
    .set('Authorization', hostToken)
    .send({ status: 'CLOSED' });
  expect(closed.status).toBe(200);

  const results = await request(app)
    .get(`/api/v1/results?since=${startedAt.toISOString()}`)
    .set('X-Hub-Key', process.env.HUB_API_KEY);
  const game = results.body.results.find((item) => item.session_code === joinCode);

  expect(results.status).toBe(200);
  expect(game.players.some((player) => player.completed)).toBe(true);
});
