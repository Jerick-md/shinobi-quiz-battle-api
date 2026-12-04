'use strict';

const configKeys = [
  'NODE_ENV',
  'HUB_API_KEY',
  'JWT_SECRET',
  'CORS_ORIGINS',
  'DATABASE_URL',
  'DB_SSL',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
];
let originalEnv;

beforeEach(() => {
  originalEnv = Object.fromEntries(configKeys.map((key) => [key, process.env[key]]));
  Object.assign(process.env, {
    NODE_ENV: 'test',
    HUB_API_KEY: 'test-hub-key',
    JWT_SECRET: 'test-jwt-secret',
    CORS_ORIGINS: 'http://localhost:5173',
    DATABASE_URL: 'postgres://test:test@localhost/app',
    DB_SSL: 'true',
    DB_HOST: 'localhost',
    DB_PORT: '5432',
    DB_NAME: 'quiz',
    DB_USER: 'test',
    DB_PASSWORD: 'test',
  });
  jest.resetModules();
});

afterEach(() => {
  for (const key of configKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

test('test mode uses the isolated DB_NAME_test database, never DATABASE_URL', () => {
  const config = require('../../src/config/database');

  expect(config.test.database).toBe('quiz_test');
  expect(config.test).not.toHaveProperty('use_env_variable');
});

test('production uses DATABASE_URL and enables SSL only when DB_SSL is true', () => {
  process.env.NODE_ENV = 'production';
  jest.resetModules();
  const config = require('../../src/config/database');

  expect(config.production.use_env_variable).toBe('DATABASE_URL');
  expect(config.production.dialectOptions.ssl).toEqual({
    require: true,
    rejectUnauthorized: false,
  });
});
