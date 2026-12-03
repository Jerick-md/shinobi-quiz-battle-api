'use strict';

const { GameSession, Player, sequelize } = require('../models');
const gameplayRepository = require('../repositories/gameplay.repository');
const { constraintOf } = require('../errors/db-errors');
const {
  badRequest,
  conflict,
  forbidden,
  notFound,
} = require('../errors/app-error');

async function findSession(code, transaction) {
  const session = await GameSession.findOne({
    where: { joinCode: code },
    transaction,
  });

  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Game session not found.');
  }

  if (session.status !== 'ACTIVE') {
    throw conflict('SESSION_NOT_ACTIVE', 'Questions are available only while the game is active.');
  }

  return session;
}

async function findPlayer(sessionId, userId, transaction) {
  const player = await Player.findOne({
    where: { sessionId, user_id: userId },
    transaction,
  });

  if (!player) {
    throw forbidden('Join this game before viewing or answering questions.');
  }

  return player;
}

async function listQuestions(code, user) {
  const session = await findSession(code);
  await findPlayer(session.sessionId, user.user_id);
  return gameplayRepository.findQuestions(session.questionSetId);
}

async function submitAnswer(code, data, user) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const session = await findSession(code, transaction);
      const player = await Player.findOne({
        where: { sessionId: session.sessionId, user_id: user.user_id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!player) {
        throw forbidden('Join this game before viewing or answering questions.');
      }

      const question = await gameplayRepository.findQuestion(
        session.questionSetId,
        data.questionId,
        transaction
      );
      if (!question) {
        throw notFound('QUESTION_NOT_FOUND', 'Question not found in this game.');
      }

      const previousAnswer = await gameplayRepository.findAnswer(
        player.playerId,
        question.questionId,
        transaction
      );
      if (previousAnswer) {
        throw conflict(
          'ANSWER_ALREADY_SUBMITTED',
          'An answer for this question has already been submitted.'
        );
      }

      if (Array.isArray(question.options) && question.options.length > 0 &&
          data.selectedIndex >= question.options.length) {
        throw badRequest('ANSWER_OPTION_NOT_FOUND', 'That answer option does not exist.');
      }

      const isCorrect = data.selectedIndex === question.correctIndex;
      await gameplayRepository.createAnswer(
        {
          playerId: player.playerId,
          questionId: question.questionId,
          selectedIndex: data.selectedIndex,
          isCorrect,
          submittedAt: new Date(),
        },
        transaction
      );

      if (isCorrect) {
        await player.update({ chakra: player.chakra + 10 }, { transaction });
      }

      const [answerCount, questionCount] = await Promise.all([
        gameplayRepository.countAnswers(player.playerId, transaction),
        gameplayRepository.countQuestions(session.questionSetId, transaction),
      ]);

      return {
        questionId: question.questionId,
        accepted: true,
        completed: questionCount > 0 && answerCount >= questionCount,
      };
    });
  } catch (error) {
    if (constraintOf(error) === 'uq_answer_player_question') {
      throw conflict(
        'ANSWER_ALREADY_SUBMITTED',
        'An answer for this question has already been submitted.'
      );
    }
    throw error;
  }
}

module.exports = { listQuestions, submitAnswer };
