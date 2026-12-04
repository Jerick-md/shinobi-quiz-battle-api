
'use strict';

const { Op } = require('sequelize');
const { Question, QuestionSet, GameSession } = require('../models');
const { toOffset } = require('../utils/paginate');

function findAll() {
  return QuestionSet.findAll({
    order: [['questionSetId', 'ASC']],
  });
}

function findAllByHost(
  hostId,
  { page = 1, limit = 10, sort = 'questionSetId', order = 'ASC', q } = {}
) {
  const where = { hostId };
  if (q) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${q}%` } },
      { subject: { [Op.iLike]: `%${q}%` } },
    ];
  }

  return QuestionSet.findAndCountAll({
    where,
    order: [[sort, order]],
    ...toOffset({ page, limit }),
  });
}

function findById(id, { transaction, lock, includeQuestions = false } = {}) {
  const options = { transaction, lock };
  if (includeQuestions) {
    options.include = [{
      model: Question,
      as: 'questions',
      attributes: ['questionId', 'text', 'type', 'options', 'correctIndex', 'timeLimit', 'position'],
      required: false,
    }];
    options.order = [[{ model: Question, as: 'questions' }, 'position', 'ASC']];
  }
  return QuestionSet.findByPk(id, options);
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes, transaction) {
  return questionSet.update(changes, { transaction });
}

function remove(questionSet, transaction) {
  return questionSet.destroy({ transaction });
}

function isUsedByGame(questionSetId, transaction) {
  return GameSession.count({ where: { questionSetId }, transaction })
    .then((count) => count > 0);
}

module.exports = {
  findAll,
  findAllByHost,
  findById,
  create,
  update,
  remove,
  isUsedByGame,
};
