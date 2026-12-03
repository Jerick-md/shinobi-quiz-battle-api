'use strict';

const { sequelize } = require('../models');
const questionRepository = require('../repositories/question.repository');
const questionSetService = require('./question-set.service');
const { notFound } = require('../errors/app-error');

function toQuestionData(data) {
  const { choices, ...fields } = data;
  return {
    ...fields,
    options: choices.map((choice) => choice.text.trim()),
    correctIndex: choices.findIndex((choice) => choice.isCorrect),
  };
}

async function listQuestions(questionSetId, filters, user) {
  await questionSetService.getQuestionSetById(questionSetId, user);
  return questionRepository.findAndCountBySet(questionSetId, filters);
}

async function createQuestion(questionSetId, data, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await questionSetService.getQuestionSetById(
      questionSetId,
      user,
      { transaction, lock: transaction.LOCK.UPDATE }
    );
    await questionSetService.ensureEditable(questionSet, transaction);
    const position = await questionRepository.nextPosition(questionSetId, transaction);
    return questionRepository.create({
      ...toQuestionData(data),
      questionSetId,
      position,
    }, transaction);
  });
}

async function updateQuestion(questionSetId, questionId, changes, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await questionSetService.getQuestionSetById(
      questionSetId,
      user,
      { transaction, lock: transaction.LOCK.UPDATE }
    );
    await questionSetService.ensureEditable(questionSet, transaction);

    const question = await questionRepository.findById(
      questionSetId,
      questionId,
      transaction
    );
    if (!question) throw notFound('QUESTION_NOT_FOUND', 'Question not found.');

    const { choices, ...fields } = changes;
    const updateData = { ...fields };
    if (choices) {
      updateData.options = choices.map((choice) => choice.text.trim());
      updateData.correctIndex = choices.findIndex((choice) => choice.isCorrect);
    }

    return questionRepository.update(question, updateData, transaction);
  });
}

async function deleteQuestion(questionSetId, questionId, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await questionSetService.getQuestionSetById(
      questionSetId,
      user,
      { transaction, lock: transaction.LOCK.UPDATE }
    );
    await questionSetService.ensureEditable(questionSet, transaction);

    const question = await questionRepository.findById(
      questionSetId,
      questionId,
      transaction
    );
    if (!question) throw notFound('QUESTION_NOT_FOUND', 'Question not found.');

    await questionRepository.remove(question, transaction);
  });
}

module.exports = {
  listQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
