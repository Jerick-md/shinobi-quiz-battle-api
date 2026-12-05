'use strict';

const { app, request } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('GET /openapi.json is an OpenAPI 3 document with the package version', async () => {
  const res = await request(app).get('/api/v1/openapi.json');
  expect(res.status).toBe(200);
  expect(res.body.openapi).toMatch(/^3\./);
  expect(res.body.info.version).toBe(require('../../package.json').version);
});

test('documented operations have summaries and responses', async () => {
  const { body } = await request(app).get('/api/v1/openapi.json');
  const operations = Object.entries(body.paths).flatMap(([url, item]) =>
    Object.entries(item)
      .filter(([verb]) => ['get', 'post', 'put', 'patch', 'delete'].includes(verb))
      .map(([verb, op]) => ({ name: `${verb.toUpperCase()} ${url}`, op }))
  );

  expect(operations.length).toBeGreaterThanOrEqual(15);
  for (const { op } of operations) {
    expect(op.tags?.length).toBeGreaterThan(0);
    expect(op.summary).toBeTruthy();
    expect(Array.isArray(op.security)).toBe(true);
    expect(Object.keys(op.responses || {}).length).toBeGreaterThan(0);
    for (const [status, response] of Object.entries(op.responses)) {
      expect(response.$ref || response.description).toBeTruthy();
      if (status.startsWith('2') && status !== '204') {
        expect(response.content).toBeDefined();
      }
      if (status.startsWith('4') || status.startsWith('5')) {
        expect(response.$ref || response.content).toBeTruthy();
      }
    }

    if (op.requestBody) {
      const requestExamples = Object.values(op.requestBody.content || {});
      expect(requestExamples.some((mediaType) => mediaType.example || mediaType.examples))
        .toBe(true);
    }

  }

  const choices = body.components.schemas.AuthoredQuestion.properties.choices.example;
  expect(choices.filter((choice) => choice.isCorrect)).toHaveLength(1);
});

test('GET /docs serves Swagger UI', async () => {
  const res = await request(app).get('/api/v1/docs/');
  expect(res.status).toBe(200);
  expect(res.text).toMatch(/swagger/i);
});
