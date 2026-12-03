'use strict';

const { body, param, query } = require('express-validator');
const validate = require('../middlewares/validate');
const { pageRules, sortRules } = require('./list.validator');
const { badRequest } = require('../errors/app-error');

const validateQuestionSetId = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Question set ID must be a positive integer.')
    .toInt(),
];

const validateQuestionId = [
  ...validateQuestionSetId,
  param('questionId')
    .isInt({ min: 1 })
    .withMessage('Question ID must be a positive integer.')
    .toInt(),
];

function validateChoiceList(choices) {
  if (!Array.isArray(choices) || choices.length < 2) {
    throw new Error('choices must contain at least two choices.');
  }

  if (choices.some((choice) => (
    !choice ||
    typeof choice !== 'object' ||
    Array.isArray(choice) ||
    Object.keys(choice).some((key) => !['text', 'isCorrect'].includes(key)) ||
    typeof choice.text !== 'string' ||
    !choice.text.trim() ||
    choice.text.length > 200 ||
    typeof choice.isCorrect !== 'boolean'
  ))) {
    throw new Error('Each choice needs non-empty text and a boolean isCorrect value.');
  }

  if (choices.filter((choice) => choice.isCorrect).length !== 1) {
    throw new Error('Exactly one choice must be correct.');
  }

  return true;
}

function validateFields(allowed, requireField) {
  return (req, res, next) => {
    const value = req.body;
    const keys = value && typeof value === 'object' && !Array.isArray(value)
      ? Object.keys(value)
      : [];
    const invalidBody = !value || typeof value !== 'object' || Array.isArray(value);
    const unsupportedField = keys.some((key) => !allowed.includes(key));
    const emptyUpdate = requireField && keys.length === 0;

    if (invalidBody || unsupportedField || emptyUpdate) {
      throw badRequest('VALIDATION_FAILED', 'Please check the submitted data.', [
        { path: 'body', msg: 'Provide only supported question fields.' },
      ]);
    }

    return next();
  };
}

const validateCreateQuestion = [
  body('text')
    .isString()
    .withMessage('text must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('text is required.')
    .bail()
    .isLength({ max: 2000 })
    .withMessage('text must not exceed 2000 characters.'),
  body('type')
    .isString()
    .withMessage('type must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('type is required.')
    .bail()
    .isLength({ max: 30 })
    .withMessage('type must not exceed 30 characters.'),
  body('choices')
    .isArray()
    .withMessage('choices must be an array.')
    .bail()
    .custom(validateChoiceList),
  body('timeLimit')
    .isInt({ min: 1, max: 600 })
    .withMessage('timeLimit must be between 1 and 600 seconds.')
    .toInt(),
];

const validateUpdateQuestion = [
  body('text')
    .optional()
    .isString()
    .withMessage('text must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('text cannot be empty.')
    .bail()
    .isLength({ max: 2000 })
    .withMessage('text must not exceed 2000 characters.'),
  body('type')
    .optional()
    .isString()
    .withMessage('type must be a string.')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('type cannot be empty.')
    .bail()
    .isLength({ max: 30 })
    .withMessage('type must not exceed 30 characters.'),
  body('choices')
    .optional()
    .isArray()
    .withMessage('choices must be an array.')
    .bail()
    .custom(validateChoiceList),
  body('timeLimit')
    .optional()
    .isInt({ min: 1, max: 600 })
    .withMessage('timeLimit must be between 1 and 600 seconds.')
    .toInt(),
];

const validateQuestionList = [
  ...validateQuestionSetId,
  ...pageRules,
  ...sortRules(['position', 'text', 'type']),
  query('q')
    .optional()
    .isString()
    .withMessage('q must be a search string.')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('q must not exceed 100 characters.'),
];

module.exports = {
  validateQuestionSetId,
  validateQuestionId,
  validateCreateQuestion,
  validateUpdateQuestion,
  validateQuestionList,
  validateCreateFields: validateFields(['text', 'type', 'choices', 'timeLimit'], false),
  validateUpdateFields: validateFields(['text', 'type', 'choices', 'timeLimit'], true),
  validate,
};
