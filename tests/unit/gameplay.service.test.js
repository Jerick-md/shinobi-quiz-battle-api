'use strict';

const { pointsFor } = require('../../src/services/gameplay.service');

const question = { timeLimit: 20 };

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
