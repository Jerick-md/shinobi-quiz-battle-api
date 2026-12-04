
'use strict';

const { body, param, query, validationResult } = require('express-validator');
const { badRequest } = require('../errors/app-error');

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    // Only the field and the message go back. Never the submitted value:
    // for a password field it would send the password back to the caller.
    const details = errors.array().map((e) => ({ path: e.path, msg: e.msg }));
    throw badRequest('VALIDATION_FAILED', 'Please check the submitted data.', details);
  }

  next();
};

const validateCreateSession = [
  body('questionSetId')
    .isInt({ min: 1 })
    .withMessage('Question set ID must be a positive integer.')
    .toInt(),
];

const validateSessionCode = [
  param('code')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Session code must contain exactly 6 digits.'),
];

const validateSessionUpdate = [
  body().custom((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Provide a session status or the next current_position.');
    }

    const keys = Object.keys(value);
    if (
      keys.length !== 1 ||
      !['status', 'current_position'].includes(keys[0])
    ) {
      throw new Error('Provide only status or current_position.');
    }

    return true;
  }),
  body('status')
    .optional()
    .isIn(['RUNNING', 'CLOSED'])
    .withMessage('Status must be RUNNING or CLOSED.'),
  body('current_position')
    .optional()
    .isInt({ min: 1 })
    .withMessage('current_position must be a positive integer.')
    .toInt(),
];

const validateLeaderboardQuery = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100.')
    .toInt(),
];

const validateJoinPlayer = [
  body('nickname')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Nickname must contain 2 to 50 characters.'),

  body('avatar')
    .optional()
    .isString()
    .withMessage('Avatar must be a string.')
    .isLength({ max: 100 })
    .withMessage('Avatar must not exceed 100 characters.'),
];

const validateSubmitAnswer = [
  body().custom((value) => {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      Object.keys(value).length !== 2 ||
      Object.keys(value).some((key) => !['question_id', 'choice_id'].includes(key))
    ) {
      throw new Error('Provide only question_id and choice_id.');
    }

    return true;
  }),
  body('question_id')
    .isInt({ min: 1 })
    .withMessage('question_id must be a positive integer.')
    .toInt(),
  body('choice_id')
    .isInt({ min: 1 })
    .withMessage('choice_id must be a positive integer.')
    .toInt(),
];

module.exports = {
  validate,
  validateCreateSession,
  validateSessionCode,
  validateSessionUpdate,
  validateLeaderboardQuery,
  validateJoinPlayer,
  validateSubmitAnswer,
};
