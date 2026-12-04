'use strict';

const { Op } = require('sequelize');
const { Question } = require('../models');
const { toOffset } = require('../utils/paginate');

function findAndCountBySet(questionSetId, { page = 1, limit = 10, sort = 'position', order = 'ASC', q } = {}) {
  const where = { questionSetId };
  if (q) where.text = { [Op.iLike]: `%${q}%` };

  return Question.findAndCountAll({
    where,
    order: [[sort, order]],
    ...toOffset({ page, limit }),
  });
}

function findById(questionSetId, questionId, transaction) {
  return Question.findOne({
    where: { questionSetId, questionId },
    transaction,
  });
}

async function nextPosition(questionSetId, transaction) {
  const current = await Question.max('position', {
    where: { questionSetId },
    transaction,
  });
  return (current || 0) + 1;
}

function create(data, transaction) {
  return Question.create(data, { transaction });
}

function update(question, changes, transaction) {
  return question.update(changes, { transaction });
}

function remove(question, transaction) {
  return question.destroy({ transaction });
}

module.exports = {
  findAndCountBySet,
  findById,
  nextPosition,
  create,
  update,
  remove,
};
