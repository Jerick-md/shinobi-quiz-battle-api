'use strict';

module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  globalSetup: '<rootDir>/tests/setup/global-setup.js',
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
};
