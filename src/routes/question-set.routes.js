'use strict';

const { Router } = require('express');

const controller = require('../controllers/question-set.controller');
const rules = require('../validators/question-set.validator');
const requireUser = require('../middlewares/require-user');

const router = Router();

// GET all question sets (any logged-in account).
router.get('/', requireUser(), controller.list);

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
  rules.checkValidation,
  controller.get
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