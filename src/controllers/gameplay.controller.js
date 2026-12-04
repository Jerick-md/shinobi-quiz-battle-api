'use strict';

const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');

async function getCurrentQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const question = await gameplayService.getCurrentQuestion(code, req.user);
  return res.status(200).json({
    question_id: question.questionId,
    position: question.position,
    text: question.text,
    type: question.type,
    time_limit: question.timeLimit,
    choices: (question.options || []).map((text, index) => ({
      choice_id: index + 1,
      text,
    })),
  });
}

async function submitAnswer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const result = await gameplayService.submitAnswer(code, data, req.user);
  return res.status(201).json(result);
}

async function leaderboard(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { limit = 10 } = matchedData(req, { locations: ['query'] });
  const result = await gameplayService.getLeaderboard(code, limit);
  return res.status(200).json(result);
}

module.exports = { getCurrentQuestion, submitAnswer, leaderboard };
