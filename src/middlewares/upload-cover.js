// Week 13 kit: receives ONE picture in a multipart form field. Rename the field, the folder and the
// URL to fit YOUR game (a cover, an avatar, a card image ...). The three rules stay the same.
// The rules a validator cannot check, because the file is not JSON:
//   only PNG or JPEG, at most 1 MB, and a file name WE choose (never the client's).
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const multer = require('multer');
const { badRequest, AppError } = require('../errors/app-error');

const TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg' };
const SIGNATURES = {
  'image/png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  'image/jpeg': Buffer.from([0xff, 0xd8, 0xff]),
};
const COVER_DIRECTORY = path.join(__dirname, '..', '..', 'uploads', 'covers');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (TYPES[file.mimetype]) return cb(null, true);
    return cb(badRequest('INVALID_FILE_TYPE', 'cover must be a PNG or JPEG picture'));
  },
}).single('cover');

// multer reports problems through a callback; we turn them into our own errors.
function uploadCover(req, res, next) {
  upload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') return next(new AppError(413, 'FILE_TOO_LARGE', 'cover must be at most 1 MB'));
      return next(badRequest('INVALID_UPLOAD', 'send one picture in the form field "cover"'));
    }
    if (error) return next(error);          // our own INVALID_FILE_TYPE, or a disk problem
    if (!req.file) return next(badRequest('COVER_REQUIRED', 'send one picture in the form field "cover"'));

    const signature = SIGNATURES[req.file.mimetype];
    if (!req.file.buffer.subarray(0, signature.length).equals(signature)) {
      return next(badRequest('INVALID_FILE_TYPE', 'cover must contain a PNG or JPEG picture'));
    }

    const filename = `set-${req.params.id}-${crypto.randomUUID()}${TYPES[req.file.mimetype]}`;
    const filePath = path.join(COVER_DIRECTORY, filename);
    return fs.promises.writeFile(filePath, req.file.buffer, { flag: 'wx' }).then(() => {
      req.file.filename = filename;
      req.file.path = filePath;
      delete req.file.buffer;
      return next();
    }, next);
  });
}

module.exports = uploadCover;
