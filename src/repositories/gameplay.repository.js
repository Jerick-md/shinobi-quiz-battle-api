'use strict';

const { Answer, Question } = require('../models');

function findQuestions(questionSetId) {
  return Question.findAll({
    where: { questionSetId },
    attributes: ['questionId', 'text', 'type', 'options', 'timeLimit'],
    order: [['questionId', 'ASC']],
  });
}

function findQuestion(questionSetId, questionId, transaction) {
  return Question.findOne({
    where: { questionSetId, questionId },
    transaction,
  });
}

function findAnswer(playerId, questionId, transaction) {
  return Answer.findOne({
    where: { playerId, questionId },
    transaction,
  });
}

function createAnswer(data, transaction) {
  return Answer.create(data, { transaction });
}

function countAnswers(playerId, transaction) {
  return Answer.count({ where: { playerId }, transaction });
}

function countQuestions(questionSetId, transaction) {
  return Question.count({ where: { questionSetId }, transaction });
}

module.exports = {
  findQuestions,
  findQuestion,
  findAnswer,
  createAnswer,
  countAnswers,
  countQuestions,
};
