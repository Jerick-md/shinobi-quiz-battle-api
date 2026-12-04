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
    .get('/api/v1/question-sets?page=1&limit=10')
    .set('Authorization', hostToken);
  expect(list.status).toBe(200);
  expect(list.body.data.some((set) => set.questionSetId === questionSetId)).toBe(true);
  expect(list.body.meta).toMatchObject({ page: 1, limit: 10 });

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
  const missingSet = await request(app)
    .get('/api/v1/question-sets/999999')
    .set('Authorization', hostToken);
  const invalid = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', hostToken)
    .send({ questionSetId: 'bad', title: '', subject: '' });

  expect(noToken.status).toBe(401);
  expect(noToken.body.error.code).toBe('AUTH_REQUIRED');
  expect(playerList.status).toBe(403);
  expect(playerList.body.error.code).toBe('FORBIDDEN');
  expect(otherHost.status).toBe(403);
  expect(otherHost.body.error.code).toBe('FORBIDDEN');
  expect(missingSet.status).toBe(404);
  expect(missingSet.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
});

test('question set lists paginate, search safely, and reject unknown sort columns', async () => {
  const page = await request(app)
    .get('/api/v1/question-sets?page=1&limit=1&sort=title&order=asc')
    .set('Authorization', hostToken);
  expect(page.status).toBe(200);
  expect(page.body.data).toHaveLength(1);
  expect(page.body.meta).toMatchObject({ page: 1, limit: 1, total: 1, pages: 1 });

  const empty = await request(app)
    .get('/api/v1/question-sets?q=no-matching-question-set')
    .set('Authorization', hostToken);
  expect(empty.status).toBe(200);
  expect(empty.body).toEqual({
    data: [],
    meta: { page: 1, limit: 10, total: 0, pages: 0 },
  });

  const badSort = await request(app)
    .get('/api/v1/question-sets?sort=hostId%3Bdrop%20table')
    .set('Authorization', hostToken);
  expect(badSort.status).toBe(400);
  expect(badSort.body.error.code).toBe('VALIDATION_FAILED');
});

test('a host can eagerly read questions and choices with one question-set request', async () => {
  const statements = [];
  const previousLogger = sequelize.options.logging;
  sequelize.options.logging = (statement) => statements.push(statement);
  let response;
  try {
    response = await request(app)
      .get('/api/v1/question-sets/1?include=questions')
      .set('Authorization', hostToken);
  } finally {
    sequelize.options.logging = previousLogger;
  }

  expect(response.status).toBe(200);
  expect(statements.filter((statement) => statement.includes('FROM "QuestionSet"'))).toHaveLength(1);
  expect(response.body.questions).toHaveLength(5);
  expect(response.body.questions[0].position).toBe(1);
  expect(response.body.questions[0].choices).toHaveLength(4);
  expect(response.body.questions[0].choices[0]).toEqual({
    text: 'Kakashi Hatake',
    isCorrect: true,
  });
  expect(response.body.questions[0].choices[1]).toEqual({
    text: 'Might Guy',
    isCorrect: false,
  });
});

test('question creation validates one correct choice and assigns the position', async () => {
  const createdSet = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', hostToken)
    .send({ questionSetId: 9002, title: 'Question Bank', subject: 'Testing' });
  expect(createdSet.status).toBe(201);

  const body = {
    text: 'Which leaf village ninja copies techniques?',
    type: 'multiple-choice',
    choices: [
      { text: 'Kakashi', isCorrect: true },
      { text: 'Guy', isCorrect: false },
    ],
    timeLimit: 20,
  };
  const created = await request(app)
    .post('/api/v1/question-sets/9002/questions')
    .set('Authorization', hostToken)
    .send({ ...body, position: 99 });
  expect(created.status).toBe(400);
  expect(created.body.error.code).toBe('VALIDATION_FAILED');

  const question = await request(app)
    .post('/api/v1/question-sets/9002/questions')
    .set('Authorization', hostToken)
    .send(body);
  expect(question.status).toBe(201);
  expect(question.body.position).toBe(1);
  expect(question.body.choices[0].isCorrect).toBe(true);

  const invalid = await request(app)
    .post('/api/v1/question-sets/9002/questions')
    .set('Authorization', hostToken)
    .send({
      ...body,
      choices: [
        { text: 'Kakashi', isCorrect: true },
        { text: 'Guy', isCorrect: true },
      ],
    });
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');

  const list = await request(app)
    .get('/api/v1/question-sets/9002/questions')
    .set('Authorization', hostToken);
  expect(list.status).toBe(200);
  expect(list.body.data).toHaveLength(1);

  const forbidden = await request(app)
    .post('/api/v1/question-sets/9002/questions')
    .set('Authorization', playerToken)
    .send(body);
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');

  const updated = await request(app)
    .patch(`/api/v1/question-sets/9002/questions/${question.body.questionId}`)
    .set('Authorization', hostToken)
    .send({ text: 'Updated question text' });
  expect(updated.status).toBe(200);
  expect(updated.body.text).toBe('Updated question text');

  const deleted = await request(app)
    .delete(`/api/v1/question-sets/9002/questions/${question.body.questionId}`)
    .set('Authorization', hostToken);
  expect(deleted.status).toBe(204);
});

test('a question set used by a game cannot be edited', async () => {
  const createdSet = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', hostToken)
    .send({ questionSetId: 9003, title: 'Frozen Question Set', subject: 'Testing' });
  expect(createdSet.status).toBe(201);

  const session = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', hostToken)
    .send({ questionSetId: 9003 });
  expect(session.status).toBe(201);

  const updated = await request(app)
    .patch('/api/v1/question-sets/9003')
    .set('Authorization', hostToken)
    .send({ title: 'Cannot update this' });
  expect(updated.status).toBe(409);
  expect(updated.body.error.code).toBe('QUESTION_SET_IN_USE');

  const question = await request(app)
    .post('/api/v1/question-sets/9003/questions')
    .set('Authorization', hostToken)
    .send({
      text: 'Frozen?',
      type: 'multiple-choice',
      choices: [
        { text: 'Yes', isCorrect: true },
        { text: 'No', isCorrect: false },
      ],
      timeLimit: 10,
    });
  expect(question.status).toBe(409);
  expect(question.body.error.code).toBe('QUESTION_SET_IN_USE');
});

test('cover uploads accept PNG, reject other types and reject files over 1 MB', async () => {
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const cover = path.join(__dirname, '..', '..', 'postman', 'fixtures', 'cover.png');
  const otherType = path.join(__dirname, '..', '..', 'postman', 'fixtures', 'not-a-picture.txt');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-cover-'));
  const tooLarge = path.join(tempDir, 'too-large.png');
  fs.writeFileSync(tooLarge, Buffer.alloc(1024 * 1024 + 1));

  try {
    const createdSet = await request(app)
      .post('/api/v1/question-sets')
      .set('Authorization', hostToken)
      .send({ questionSetId: 9004, title: 'Cover Upload Set', subject: 'Testing' });
    expect(createdSet.status).toBe(201);

    const uploaded = await request(app)
      .put('/api/v1/question-sets/9004/cover')
      .set('Authorization', hostToken)
      .attach('cover', cover);
    expect(uploaded.status).toBe(200);
    expect(uploaded.body.coverImage).toMatch(/^\/uploads\/covers\/set-9004-[\da-f-]+\.png$/);

    const publicFile = await request(app).get(uploaded.body.coverImage);
    expect(publicFile.status).toBe(200);

    const wrongType = await request(app)
      .put('/api/v1/question-sets/9004/cover')
      .set('Authorization', hostToken)
      .attach('cover', otherType);
    expect(wrongType.status).toBe(400);
    expect(wrongType.body.error.code).toBe('INVALID_FILE_TYPE');

    const spoofedType = await request(app)
      .put('/api/v1/question-sets/9004/cover')
      .set('Authorization', hostToken)
      .attach('cover', otherType, { contentType: 'image/png' });
    expect(spoofedType.status).toBe(400);
    expect(spoofedType.body.error.code).toBe('INVALID_FILE_TYPE');

    const oversized = await request(app)
      .put('/api/v1/question-sets/9004/cover')
      .set('Authorization', hostToken)
      .attach('cover', tooLarge);
    expect(oversized.status).toBe(413);
    expect(oversized.body.error.code).toBe('FILE_TOO_LARGE');

    const uploadedFile = path.join(__dirname, '..', '..', 'uploads', 'covers', path.basename(uploaded.body.coverImage));
    fs.unlinkSync(uploadedFile);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
