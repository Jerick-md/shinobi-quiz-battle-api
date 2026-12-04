
'use strict';

const questionSetRepository = require('../repositories/question-set.repository');
const { sequelize } = require('../models');
const {
  unauthorized,
  forbidden,
  notFound,
  conflict,
} = require('../errors/app-error');

function requireHost(user) {
  if (!user) {
    throw unauthorized();
  }

  if (String(user.role).toUpperCase() !== 'HOST') {
    throw forbidden('Only hosts can manage question sets.');
  }
}

async function listQuestionSets(user, filters) {
  requireHost(user);

  return questionSetRepository.findAllByHost(user.user_id, filters);
}

async function getQuestionSetById(id, user, options) {
  requireHost(user);

  const questionSet = await questionSetRepository.findById(id, options);

  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found.');
  }

  if (questionSet.hostId !== user.user_id) {
    throw forbidden('You do not own this question set.');
  }

  return questionSet;
}

async function createQuestionSet(data, user) {
  requireHost(user);

  return questionSetRepository.create({
    ...data,
    hostId: user.user_id,
  });
}

async function updateQuestionSet(id, changes, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await getQuestionSetById(id, user, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    await ensureEditable(questionSet, transaction);
    return questionSetRepository.update(questionSet, changes, transaction);
  });
}

async function deleteQuestionSet(id, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await getQuestionSetById(id, user, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    await ensureEditable(questionSet, transaction);
    await questionSetRepository.remove(questionSet, transaction);
  });
}

async function ensureEditable(questionSet, transaction) {
  if (await questionSetRepository.isUsedByGame(questionSet.questionSetId, transaction)) {
    throw conflict('QUESTION_SET_IN_USE', 'A question set used by a game cannot be changed.');
  }
}

async function ensureEditableById(id, user) {
  const questionSet = await getQuestionSetById(id, user);
  await ensureEditable(questionSet);
  return questionSet;
}

async function updateCover(id, coverImage, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await getQuestionSetById(id, user, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    await ensureEditable(questionSet, transaction);
    return questionSetRepository.update(questionSet, { coverImage }, transaction);
  });
}

module.exports = {
  listQuestionSets,
  getQuestionSetById,
  createQuestionSet,
  updateQuestionSet,
  deleteQuestionSet,
  ensureEditable,
  ensureEditableById,
  updateCover,
};
