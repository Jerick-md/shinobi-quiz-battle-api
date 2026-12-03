
'use strict';

const fs = require('fs');
const { matchedData } = require('express-validator');

const questionSetService = require('../services/question-set.service');
const { envelope } = require('../utils/paginate');

// Fields that the client is allowed to see.
function toJson(questionSet) {
  const result = {
    questionSetId: questionSet.questionSetId,
    title: questionSet.title,
    subject: questionSet.subject,
    hostId: questionSet.hostId,
    coverImage: questionSet.coverImage,
  };

  if (questionSet.questions) {
    result.questions = questionSet.questions.map((question) => ({
      questionId: question.questionId,
      position: question.position,
      text: question.text,
      type: question.type,
      choices: (question.options || []).map((text, index) => ({
        text,
        isCorrect: index === question.correctIndex,
      })),
      timeLimit: question.timeLimit,
    }));
  }

  return result;
}

// GET all question sets owned by the current host
async function list(req, res) {
  const filters = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionSetService.listQuestionSets(req.user, {
    page: filters.page || 1,
    limit: filters.limit || 10,
    sort: filters.sort || 'questionSetId',
    order: (filters.order || 'asc').toUpperCase(),
    q: filters.q,
  });

  res.status(200).json(envelope(rows.map(toJson), count, filters));
}

// GET one question set
async function get(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });

  const query = matchedData(req, { locations: ['query'] });
  const questionSet = await questionSetService.getQuestionSetById(id, req.user, {
    includeQuestions: query.include === 'questions',
  });

  res.status(200).json(toJson(questionSet));
}

// CREATE a question set
async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });

  const questionSet = await questionSetService.createQuestionSet(data, req.user);

  res.status(201).json(toJson(questionSet));
}

// UPDATE a question set
async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });

  const questionSet = await questionSetService.updateQuestionSet(
    id,
    changes,
    req.user
  );

  res.status(200).json(toJson(questionSet));
}

// DELETE a question set
async function remove(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });

  await questionSetService.deleteQuestionSet(id, req.user);

  res.status(204).end();
}

async function authorizeCover(req, res, next) {
  const { id } = matchedData(req, { locations: ['params'] });
  await questionSetService.ensureEditableById(id, req.user);
  return next();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const coverImage = `/uploads/covers/${req.file.filename}`;

  try {
    const questionSet = await questionSetService.updateCover(id, coverImage, req.user);
    return res.status(200).json(toJson(questionSet));
  } catch (error) {
    try {
      await fs.promises.unlink(req.file.path);
    } catch (cleanupError) {
      if (cleanupError.code !== 'ENOENT') {
        console.error('Unable to remove an uncommitted cover upload.', cleanupError);
      }
    }
    throw error;
  }
}

module.exports = {
  list,
  get,
  create,
  update,
  remove,
  authorizeCover,
  uploadCover,
};
