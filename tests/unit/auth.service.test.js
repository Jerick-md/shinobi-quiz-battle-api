'use strict';

jest.mock('../../src/repositories/user.repository');

const userRepository = require('../../src/repositories/user.repository');
const authService = require('../../src/services/auth.service');
const password = require('../../src/security/password');

const account = {
  user_id: 12,
  school_id: '1234-5678',
  full_name: 'Sample User',
  email: 'sample@example.test',
  role: 'PLAYER',
  password_hash: '$2b$10$stored-hash',
};

beforeEach(() => {
  jest.clearAllMocks();
});

test('public user JSON never includes the stored password hash', () => {
  expect(authService.toJson(account)).toEqual({
    user_id: 12,
    school_id: '1234-5678',
    full_name: 'Sample User',
    email: 'sample@example.test',
    role: 'PLAYER',
  });
});

test('registration hashes the password and always assigns PLAYER', async () => {
  jest.spyOn(password, 'hash').mockResolvedValue('bcrypt-hash');
  userRepository.findBySchoolId.mockResolvedValue(null);
  userRepository.create.mockResolvedValue({ ...account, password_hash: 'bcrypt-hash' });

  const result = await authService.register({
    school_id: account.school_id,
    full_name: account.full_name,
    email: account.email,
    password: 'Pass1234word',
    role: 'ADMIN',
  });

  expect(password.hash).toHaveBeenCalledWith('Pass1234word');
  expect(userRepository.create).toHaveBeenCalledWith(expect.objectContaining({
    role: 'PLAYER',
    password_hash: 'bcrypt-hash',
  }));
  expect(result).not.toHaveProperty('password_hash');
});

test('registration rejects an already registered school ID', async () => {
  userRepository.findBySchoolId.mockResolvedValue(account);

  await expect(authService.register({
    school_id: account.school_id,
    full_name: account.full_name,
    email: account.email,
    password: 'Pass1234word',
  })).rejects.toMatchObject({ status: 409, code: 'SCHOOL_ID_ALREADY_EXISTS' });

  expect(userRepository.create).not.toHaveBeenCalled();
});

test('registration maps a concurrent unique email conflict', async () => {
  userRepository.findBySchoolId.mockResolvedValue(null);
  jest.spyOn(password, 'hash').mockResolvedValue('bcrypt-hash');
  const error = new Error('duplicate');
  error.name = 'SequelizeUniqueConstraintError';
  error.errors = [{ path: 'email' }];
  userRepository.create.mockRejectedValue(error);

  await expect(authService.register({
    school_id: account.school_id,
    full_name: account.full_name,
    email: account.email,
    password: 'Pass1234word',
  })).rejects.toMatchObject({ status: 409, code: 'EMAIL_ALREADY_EXISTS' });
});

test('login returns a bearer token without the hash for matching credentials', async () => {
  userRepository.findForLogin.mockResolvedValue(account);
  jest.spyOn(password, 'matches').mockResolvedValue(true);

  const result = await authService.login({
    school_id: account.school_id,
    password: 'Pass1234word',
  });

  expect(result.token_type).toBe('Bearer');
  expect(result.token.split('.')).toHaveLength(3);
  expect(result.user).not.toHaveProperty('password_hash');
});

test('login uses the same unauthorized error for unknown users and wrong passwords', async () => {
  userRepository.findForLogin
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(account);
  jest.spyOn(password, 'matches').mockResolvedValue(false);

  const failures = await Promise.all([
    authService.login({
      school_id: '0000-0000',
      password: 'Wrong-Pass-2026',
    }).then(() => null, (error) => error),
    authService.login({
      school_id: account.school_id,
      password: 'Wrong-Pass-2026',
    }).then(() => null, (error) => error),
  ]);

  expect(failures.map(({ status, code, message }) => ({ status, code, message })))
    .toEqual([
      { status: 401, code: 'INVALID_CREDENTIALS', message: 'Wrong school ID or password.' },
      { status: 401, code: 'INVALID_CREDENTIALS', message: 'Wrong school ID or password.' },
    ]);
});

test('me returns unauthorized for an account that no longer exists', async () => {
  userRepository.findById.mockResolvedValue(null);

  await expect(authService.getMe(12))
    .rejects.toMatchObject({ status: 401, code: 'AUTH_REQUIRED' });
});
