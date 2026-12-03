'use strict';

const { Router } = require('express');

const controller = require('../controllers/question-set.controller');
const questionController = require('../controllers/question.controller');
const rules = require('../validators/question-set.validator');
const questionRules = require('../validators/question.validator');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const uploadCover = require('../middlewares/upload-cover');

const router = Router();

// GET all question sets (any logged-in account).
router.get(
  '/',
  requireUser('HOST'),
  rules.validateQuestionSetList,
  rules.checkValidation,
  controller.list
);

// CREATE a question set (HOST only).
router.post(
  '/',
  requireUser('HOST'),
  rules.validateCreateQuestionSet,
  rules.checkValidation,
  controller.create
);

// GET one question set (any logged-in account).
router.get(
  '/:id',
  requireUser(),
  rules.validateQuestionSetId,
  rules.validateIncludeQuestions,
  rules.checkValidation,
  controller.get
);

router.get(
  '/:id/questions',
  requireUser('HOST'),
  questionRules.validateQuestionList,
  questionRules.validate,
  questionController.list
);

router.post(
  '/:id/questions',
  requireUser('HOST'),
  questionRules.validateQuestionSetId,
  questionRules.validateCreateQuestion,
  questionRules.validate,
  questionRules.validateCreateFields,
  questionController.create
);

router.patch(
  '/:id/questions/:questionId',
  requireUser('HOST'),
  questionRules.validateQuestionId,
  questionRules.validateUpdateQuestion,
  questionRules.validate,
  questionRules.validateUpdateFields,
  questionController.update
);

router.delete(
  '/:id/questions/:questionId',
  requireUser('HOST'),
  questionRules.validateQuestionId,
  questionRules.validate,
  questionController.remove
);

router.put(
  '/:id/cover',
  requireUser('HOST'),
  rules.validateQuestionSetId,
  validate,
  controller.authorizeCover,
  uploadCover,
  controller.uploadCover
);

// UPDATE a question set (HOST only).
router.patch(
  '/:id',
  requireUser('HOST'),
  rules.validateQuestionSetId,
  rules.validateUpdateQuestionSet,
  rules.checkValidation,
  controller.update
);

// DELETE a question set (HOST only).
router.delete(
  '/:id',
  requireUser('HOST'),
  rules.validateQuestionSetId,
  rules.checkValidation,
  controller.remove
);

module.exports = router;