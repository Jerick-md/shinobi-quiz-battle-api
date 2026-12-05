'use strict';

const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

const newUser = {
  school_id: String(Date.now()).slice(-8),
  full_name: 'Postman Test Player',
  email: `test-${Date.now()}@example.test`,
  password: 'Pass1234word',
};
let userId;
let token;
let adminToken;
let adminId;

afterAll(() => sequelize.close());

test('registration creates a player without exposing its password hash', async () => {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ ...newUser, role: 'ADMIN' });

  expect(res.status).toBe(201);
  expect(res.body.user.role).toBe('PLAYER');
  expect(res.text).not.toMatch(/password_hash|Pass1234word/);
  userId = res.body.user.user_id;

  const [rows] = await sequelize.query(
    'SELECT password_hash FROM users WHERE user_id = :userId',
    { replacements: { userId } }
  );
  expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
});

test('registration accepts a school ID with the documented hyphen', async () => {
  const res = await request(app).post('/api/v1/auth/register').send({
    school_id: '9988-7766',
    full_name: 'Hyphenated ID',
    email: `hyphen-${Date.now()}@example.test`,
    password: 'Password123',
  });

  expect(res.status).toBe(201);
  expect(res.body.user.school_id).toBe('9988-7766');
});

test('duplicate school ID returns a conflict', async () => {
  const res = await request(app).post('/api/v1/auth/register').send({
    ...newUser,
    email: `different-${Date.now()}@example.test`,
  });

  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('SCHOOL_ID_ALREADY_EXISTS');
});

test('duplicate email returns a conflict', async () => {
  const res = await request(app).post('/api/v1/auth/register').send({
    ...newUser,
    school_id: '9988-7765',
  });

  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
});

test('invalid school ID and weak password are rejected', async () => {
  const invalidId = await request(app).post('/api/v1/auth/register').send({
    ...newUser,
    school_id: '12345',
  });
  const weakPassword = await request(app).post('/api/v1/auth/register').send({
    ...newUser,
    school_id: '87654321',
    email: `weak-${Date.now()}@example.test`,
    password: 'abc',
  });

  expect(invalidId.status).toBe(400);
  expect(invalidId.body.error.code).toBe('VALIDATION_FAILED');
  expect(weakPassword.status).toBe(400);
  expect(weakPassword.body.error.code).toBe('VALIDATION_FAILED');
});

test('registered account can log in and the same credentials identify the user', async () => {
  const res = await request(app).post('/api/v1/auth/login').send({
    school_id: newUser.school_id,
    password: newUser.password,
  });

  expect(res.status).toBe(200);
  expect(res.body.token.split('.')).toHaveLength(3);
  expect(res.body.user.user_id).toBe(userId);
  expect(res.text).not.toMatch(/password_hash|Pass1234word/);
  token = `Bearer ${res.body.token}`;
});

test('wrong password and unknown school ID return the same unauthorized error', async () => {
  const wrong = await request(app).post('/api/v1/auth/login').send({
    school_id: newUser.school_id,
    password: 'Wrong-Pass-2026',
  });
  const unknown = await request(app).post('/api/v1/auth/login').send({
    school_id: '0000-0000',
    password: 'Wrong-Pass-2026',
  });

  expect(wrong.status).toBe(401);
  expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
  expect(unknown.status).toBe(401);
  expect(unknown.body.error.code).toBe('INVALID_CREDENTIALS');
  expect(wrong.body).toEqual(unknown.body);
});

test('me returns the account for a valid bearer token', async () => {
  const res = await request(app).get('/api/v1/auth/me').set('Authorization', token);

  expect(res.status).toBe(200);
  expect(res.body.user.user_id).toBe(userId);
});

test.each([
  ['missing token', undefined, undefined, 'AUTH_REQUIRED'],
  ['changed token', 'Authorization', 'Bearer invalid.changed.token', 'INVALID_TOKEN'],
  ['legacy demo header', 'X-Demo-User', '24179723', 'AUTH_REQUIRED'],
])('me rejects %s', async (_label, header, value, code) => {
  let req = request(app).get('/api/v1/auth/me');
  if (header) req = req.set(header, value);

  const res = await req;
  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe(code);
});

test('players cannot list accounts', async () => {
  const playerToken = await bearer('24179723');
  const res = await request(app).get('/api/v1/users').set('Authorization', playerToken);

  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
});

test('admins can list accounts without password hashes', async () => {
  adminToken = await bearer('24179444');
  const res = await request(app).get('/api/v1/users').set('Authorization', adminToken);

  expect(res.status).toBe(200);
  expect(res.body.users.length).toBeGreaterThanOrEqual(7);
  expect(res.text).not.toContain('password_hash');

  const me = await request(app).get('/api/v1/auth/me').set('Authorization', adminToken);
  adminId = me.body.user.user_id;
});

test('admins can promote another account', async () => {
  const res = await request(app)
    .patch(`/api/v1/users/${userId}/role`)
    .set('Authorization', adminToken)
    .send({ role: 'HOST' });

  expect(res.status).toBe(200);
  expect(res.body.user.role).toBe('HOST');
});

test('admins cannot change their own role', async () => {
  const res = await request(app)
    .patch(`/api/v1/users/${adminId}/role`)
    .set('Authorization', adminToken)
    .send({ role: 'PLAYER' });

  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
});

test('admins receive a not-found error for an unknown account', async () => {
  const res = await request(app)
    .patch('/api/v1/users/99999999/role')
    .set('Authorization', adminToken)
    .send({ role: 'HOST' });

  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('USER_NOT_FOUND');
});

test('a signed-in user can change their password only after verifying the current one', async () => {
  const invalidCurrentPassword = await request(app)
    .patch('/api/v1/auth/password')
    .set('Authorization', token)
    .send({
      current_password: 'WrongCurrent123',
      new_password: 'ChangedPassword123!',
    });

  expect(invalidCurrentPassword.status).toBe(401);
  expect(invalidCurrentPassword.body.error.code).toBe('INVALID_CREDENTIALS');

  const changed = await request(app)
    .patch('/api/v1/auth/password')
    .set('Authorization', token)
    .send({
      current_password: newUser.password,
      new_password: 'ChangedPassword123!',
    });

  expect(changed.status).toBe(204);
  expect(changed.text).toBe('');

  const oldLogin = await request(app).post('/api/v1/auth/login').send({
    school_id: newUser.school_id,
    password: newUser.password,
  });
  const newLogin = await request(app).post('/api/v1/auth/login').send({
    school_id: newUser.school_id,
    password: 'ChangedPassword123!',
  });

  expect(oldLogin.status).toBe(401);
  expect(newLogin.status).toBe(200);
  expect(newLogin.body.user.user_id).toBe(userId);
  expect(newLogin.text).not.toContain('password_hash');
});

test('password changes require authentication and a valid new password', async () => {
  const unauthenticated = await request(app)
    .patch('/api/v1/auth/password')
    .send({
      current_password: newUser.password,
      new_password: 'ChangedPassword123!',
    });
  const weakPassword = await request(app)
    .patch('/api/v1/auth/password')
    .set('Authorization', token)
    .send({
      current_password: newUser.password,
      new_password: 'weak',
    });

  expect(unauthenticated.status).toBe(401);
  expect(unauthenticated.body.error.code).toBe('AUTH_REQUIRED');
  expect(weakPassword.status).toBe(400);
  expect(weakPassword.body.error.code).toBe('VALIDATION_FAILED');
});
