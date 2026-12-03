'use strict';

const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');

async function listQuestions(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const questions = await gameplayService.listQuestions(code, req.user);
  res.status(200).json({
    questions: questions.map((question) => ({
      questionId: question.questionId,
      text: question.text,
      type: question.type,
      options: question.options || [],
      timeLimit: question.timeLimit,
    })),
  });
}

async function submitAnswer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const result = await gameplayService.submitAnswer(code, data, req.user);
  res.status(201).json(result);
}

module.exports = { listQuestions, submitAnswer };
