'use strict';

jest.mock('../../src/models', () => ({
  GameSession: { findOne: jest.fn() },
  sequelize: {
    transaction: jest.fn((callback) => callback({ LOCK: { UPDATE: 'UPDATE' } })),
  },
}));
jest.mock('../../src/repositories/gameplay.repository', () => ({
  findCurrentQuestion: jest.fn(),
  findPlayer: jest.fn(),
  findAnswer: jest.fn(),
  createAnswer: jest.fn(),
  countAnswers: jest.fn(),
  countQuestions: jest.fn(),
  findLeaderboardPlayers: jest.fn(),
}));

const { pointsFor } = require('../../src/services/gameplay.service');
const { GameSession, sequelize } = require('../../src/models');
const gameplayRepository = require('../../src/repositories/gameplay.repository');
const gameplayService = require('../../src/services/gameplay.service');

const question = { timeLimit: 20 };

beforeEach(() => {
  jest.clearAllMocks();
  sequelize.transaction.mockImplementation((callback) => callback({
    LOCK: { UPDATE: 'UPDATE' },
  }));
});

test('awards full points at zero elapsed time and half points at the limit', () => {
  expect(pointsFor(question, true, 0)).toBe(1000);
  expect(pointsFor(question, true, 20_000)).toBe(500);
});

test('awards 750 points for a correct answer halfway through a 20-second limit', () => {
  expect(pointsFor(question, true, 10_000)).toBe(750);
});

test('wrong and late answers earn no points', () => {
  expect(pointsFor(question, false, 1_000)).toBe(0);
  expect(pointsFor(question, true, 20_001)).toBe(0);
});

test('clamps a negative elapsed time and rejects an invalid time limit', () => {
  expect(pointsFor(question, true, -1)).toBe(1000);
  expect(pointsFor({ timeLimit: 0 }, true, 0)).toBe(0);
});

test('does not record an answer from a user who is not seated in the game', async () => {
  GameSession.findOne.mockResolvedValue({
    sessionId: 7,
    status: 'RUNNING',
  });
  gameplayRepository.findPlayer.mockResolvedValue(null);

  await expect(gameplayService.submitAnswer(
    '123456',
    { question_id: 1, choice_id: 1 },
    { user_id: 42 }
  )).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

  expect(gameplayRepository.createAnswer).not.toHaveBeenCalled();
});
