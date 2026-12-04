'use strict';

const { Answer, Player, Question, sequelize } = require('../models');
const { Op } = require('sequelize');

function findCurrentQuestion(questionSetId, position, transaction) {
  return Question.findOne({
    where: { questionSetId, position },
    transaction,
  });
}

function findPlayer(sessionId, userId, transaction, lock) {
  return Player.findOne({
    where: { sessionId, user_id: userId },
    transaction,
    lock,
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

async function findLeaderboardPlayers(sessionId) {
  const players = await Player.findAll({
    where: { sessionId },
    attributes: ['playerId', 'nickname', 'avatar', 'chakra'],
    order: [['chakra', 'DESC'], ['nickname', 'ASC']],
  });
  if (players.length === 0) return [];

  const counts = await Answer.findAll({
    attributes: [
      'playerId',
      [sequelize.fn('COUNT', sequelize.fn('DISTINCT', sequelize.col('questionId'))), 'answeredCount'],
    ],
    where: {
      playerId: { [Op.in]: players.map((player) => player.playerId) },
    },
    group: ['playerId'],
    raw: true,
  });
  const answeredByPlayer = new Map(
    counts.map((row) => [Number(row.playerId), Number(row.answeredCount)])
  );

  return players.map((player) => ({
    playerId: player.playerId,
    nickname: player.nickname,
    avatar: player.avatar,
    score: player.chakra,
    answeredCount: answeredByPlayer.get(player.playerId) || 0,
  }));
}

module.exports = {
  findCurrentQuestion,
  findPlayer,
  findAnswer,
  createAnswer,
  countAnswers,
  countQuestions,
  findLeaderboardPlayers,
};
