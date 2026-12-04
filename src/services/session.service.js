
'use strict';

const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const { sequelize, Question } = require('../models');

const {
  unauthorized,
  forbidden,
  notFound,
  conflict,
} = require('../errors/app-error');

const { constraintOf } = require('../errors/db-errors');

// Allowed game status transitions.
const NEXT_STATUS = {
  WAITING: ['RUNNING', 'CLOSED'],
  RUNNING: ['CLOSED'],
  CLOSED: [],
};

// Server generates a random six-digit session code.
function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function requireUser(user) {
  if (!user) throw unauthorized();
}

function requireHost(user) {
  requireUser(user);

  if (String(user.role).toUpperCase() !== 'HOST') {
    throw forbidden('Only hosts can manage game sessions.');
  }
}

// Find a session or return 404.
async function findOrFail(code, transaction, lock) {
  const session = await sessionRepository.findByCode(code, transaction, lock);

  if (!session) {
    throw notFound('SESSION_NOT_FOUND', 'Game session not found.');
  }

  return session;
}

// Create a game session.
async function create(questionSetId, user) {
  requireHost(user);

  const questionSet = await questionSetRepository.findById(questionSetId);

  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', 'Question set not found.');
  }

  if (questionSet.hostId !== user.user_id) {
    throw forbidden('This question set belongs to another host.');
  }

  // Retry only when the generated join code is already taken.
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        sessionId: await sessionRepository.nextSessionId(),
        hostId: user.user_id,
        questionSetId,
        joinCode: randomCode(),
        status: 'WAITING',
        timeLimit: 600,
        startTime: null,
        endTime: null,
      });
    } catch (error) {
      if (constraintOf(error) !== 'uq_game_session_join_code') {
        throw error;
      }
    }
  }

  throw new Error('Could not find a free join code after 5 attempts.');
}

// Get a session using its join code.
async function getByCode(code) {
  return findOrFail(code);
}

// Change the game status according to allowed transitions.
async function changeStatus(code, changes, user) {
  requireHost(user);

  return sequelize.transaction(async (transaction) => {
    const session = await findOrFail(
      code,
      transaction,
      transaction.LOCK.UPDATE
    );

    if (session.hostId !== user.user_id) {
      throw forbidden('This game belongs to another host.');
    }

    if (changes.currentPosition !== undefined) {
      if (session.status !== 'RUNNING') {
        throw conflict('SESSION_NOT_RUNNING', 'Questions can advance only while the game is running.');
      }

      const questionCount = await Question.count({
        where: { questionSetId: session.questionSetId },
        transaction,
      });

      if (session.currentPosition >= questionCount) {
        throw conflict('NO_MORE_QUESTIONS', 'The game has no more questions.');
      }

      if (changes.currentPosition !== session.currentPosition + 1) {
        throw conflict('NOT_NEXT_QUESTION', 'Only the next question can be opened.');
      }

      return sessionRepository.update(session, {
        currentPosition: changes.currentPosition,
        questionStartedAt: new Date(),
      }, transaction);
    }

    const { status } = changes;
    if (!NEXT_STATUS[session.status]?.includes(status)) {
      throw conflict(
        'INVALID_STATUS_CHANGE',
        `A ${session.status} game cannot become ${status}.`
      );
    }

    const update = { status };
    if (status === 'RUNNING') {
      const questionCount = await Question.count({
        where: { questionSetId: session.questionSetId },
        transaction,
      });
      if (questionCount === 0) {
        throw conflict('NO_QUESTIONS', 'Add at least one question before starting the game.');
      }

      update.startTime = new Date();
      update.currentPosition = 1;
      update.questionStartedAt = update.startTime;
    }
    if (status === 'CLOSED') update.endTime = new Date();

    return sessionRepository.update(session, update, transaction);
  });
}

module.exports = {
  create,
  getByCode,
  changeStatus,
  findOrFail,
};
