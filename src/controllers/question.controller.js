'use strict';

const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const { envelope } = require('../utils/paginate');

function toJson(question) {
  return {
    questionId: question.questionId,
    position: question.position,
    text: question.text,
    type: question.type,
    choices: (question.options || []).map((text, index) => ({
      text,
      isCorrect: index === question.correctIndex,
    })),
    timeLimit: question.timeLimit,
  };
}

async function list(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const filters = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionService.listQuestions(id, {
    page: filters.page || 1,
    limit: filters.limit || 10,
    sort: filters.sort || 'position',
    order: (filters.order || 'asc').toUpperCase(),
    q: filters.q,
  }, req.user);

  res.status(200).json(envelope(rows.map(toJson), count, filters));
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.createQuestion(id, data, req.user);

  res.status(201).json(toJson(question));
}

async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const question = await questionService.updateQuestion(id, questionId, changes, req.user);

  res.status(200).json(toJson(question));
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.deleteQuestion(id, questionId, req.user);

  res.status(204).end();
}

module.exports = { list, create, update, remove };
