'use strict';

const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

let hostToken;
let playerToken;
const questionSetId = 9001;

beforeAll(async () => {
  hostToken = await bearer('24179712');
  playerToken = await bearer('24179723');
});

afterAll(() => sequelize.close());

test('host can create, read, update, list, and delete an owned question set', async () => {
  const created = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', hostToken)
    .send({ questionSetId, title: 'Test Quiz Set', subject: 'Testing' });
  expect(created.status).toBe(201);

  const read = await request(app)
    .get(`/api/v1/question-sets/${questionSetId}`)
    .set('Authorization', hostToken);
  expect(read.status).toBe(200);
  expect(read.body.title).toBe('Test Quiz Set');

  const updated = await request(app)
    .patch(`/api/v1/question-sets/${questionSetId}`)
    .set('Authorization', hostToken)
    .send({ title: 'Updated Quiz Set' });
  expect(updated.status).toBe(200);
  expect(updated.body.title).toBe('Updated Quiz Set');

  const list = await request(app)
    .get('/api/v1/question-sets')
    .set('Authorization', hostToken);
  expect(list.status).toBe(200);
  expect(list.body.some((set) => set.questionSetId === questionSetId)).toBe(true);

  const removed = await request(app)
    .delete(`/api/v1/question-sets/${questionSetId}`)
    .set('Authorization', hostToken);
  expect(removed.status).toBe(204);
});

test('question set routes enforce login, role, ownership, and input validation', async () => {
  const noToken = await request(app).get('/api/v1/question-sets');
  const playerList = await request(app)
    .get('/api/v1/question-sets')
    .set('Authorization', playerToken);
  const otherHost = await request(app)
    .get('/api/v1/question-sets/1')
    .set('Authorization', await bearer('24179333'));
  const invalid = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', hostToken)
    .send({ questionSetId: 'bad', title: '', subject: '' });

  expect(noToken.status).toBe(401);
  expect(playerList.status).toBe(403);
  expect(otherHost.status).toBe(403);
  expect(invalid.status).toBe(400);
});
