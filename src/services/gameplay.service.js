'use strict';

const { GameSession, sequelize } = require('../models');
const gameplayRepository = require('../repositories/gameplay.repository');
const { constraintOf } = require('../errors/db-errors');
const {
  conflict,
  forbidden,
  notFound,
  badRequest,
} = require('../errors/app-error');

const BASE_POINTS = 1000;

function pointsFor(question, isCorrect, elapsedMs) {
  const limitMs = Number(question.timeLimit) * 1000;
  if (
    !isCorrect ||
    !Number.isFinite(elapsedMs) ||
    !Number.isFinite(limitMs) ||
    limitMs <= 0 ||
    elapsedMs > limitMs
  ) {
    return 0;
  }

  return Math.round(BASE_POINTS * (1 - Math.max(0, elapsedMs) / (2 * limitMs)));
}

async function findSession(code, transaction, lock) {
  const session = await GameSession.findOne({
    where: { joinCode: code },
    transaction,
    lock,
  });

  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Game session not found.');
  }

  if (session.status !== 'RUNNING') {
    throw conflict('SESSION_NOT_RUNNING', 'Questions are available only while the game is running.');
  }

  return session;
}

async function findCurrentQuestion(session, transaction) {
  const question = await gameplayRepository.findCurrentQuestion(
    session.questionSetId,
    session.currentPosition,
    transaction
  );
  if (!question) {
    throw conflict('NO_CURRENT_QUESTION', 'The game has no current question.');
  }
  return question;
}

async function getCurrentQuestion(code, user) {
  const session = await findSession(code);
  const player = await gameplayRepository.findPlayer(session.sessionId, user.user_id);
  if (!player) {
    throw forbidden('Join this game before viewing or answering questions.');
  }
  return findCurrentQuestion(session);
}

async function submitAnswer(code, data, user) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const session = await findSession(
        code,
        transaction,
        transaction.LOCK.UPDATE
      );
      const player = await gameplayRepository.findPlayer(
        session.sessionId,
        user.user_id,
        transaction,
        transaction.LOCK.UPDATE
      );
      if (!player) {
        throw forbidden('Join this game before viewing or answering questions.');
      }

      const question = await findCurrentQuestion(session, transaction);
      if (data.question_id !== question.questionId) {
        throw conflict('NOT_CURRENT_QUESTION', 'Only the current question can be answered.');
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

      const choices = question.options || [];
      if (data.choice_id > choices.length) {
        throw badRequest('CHOICE_NOT_FOUND', 'That choice does not belong to this question.');
      }

      const selectedIndex = data.choice_id - 1;
      const isCorrect = selectedIndex === question.correctIndex;
      const submittedAt = new Date();
      const elapsedMs = Math.max(
        0,
        submittedAt.getTime() - new Date(session.questionStartedAt).getTime()
      );
      const points = pointsFor(question, isCorrect, elapsedMs);

      await gameplayRepository.createAnswer({
        playerId: player.playerId,
        questionId: question.questionId,
        selectedIndex,
        isCorrect,
        submittedAt,
      }, transaction);
      await player.increment('chakra', { by: points, transaction });
      await player.reload({ transaction });

      const [answerCount, questionCount] = await Promise.all([
        gameplayRepository.countAnswers(player.playerId, transaction),
        gameplayRepository.countQuestions(session.questionSetId, transaction),
      ]);

      return {
        question_id: question.questionId,
        points_awarded: points,
        score: player.chakra,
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

async function getLeaderboard(code, limit = 10) {
  const session = await GameSession.findOne({ where: { joinCode: code } });
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Game session not found.');
  }

  const questionCount = await gameplayRepository.countQuestions(session.questionSetId);
  const players = await gameplayRepository.findLeaderboardPlayers(session.sessionId);
  let rank = 0;
  let previousScore;

  const data = players.map((player, index) => {
    if (player.score !== previousScore) rank = index + 1;
    previousScore = player.score;
    return {
      playerId: player.playerId,
      nickname: player.nickname,
      avatar: player.avatar,
      score: player.score,
      completed: questionCount > 0 && player.answeredCount >= questionCount,
      rank,
    };
  });

  return {
    data: data.slice(0, limit),
    meta: { limit, total: data.length },
  };
}

module.exports = {
  getCurrentQuestion,
  submitAnswer,
  getLeaderboard,
  pointsFor,
};
