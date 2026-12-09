const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

let mongoServer;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough';
  process.env.JWT_EXPIRES_IN = '1h';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Authentication API', () => {
  test('registers a user, hashes the password and never returns the hash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Asha Kumar',
      email: 'ASHA@example.com',
      password: 'ExamplePass123',
      role: 'admin',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe('asha@example.com');
    expect(response.body.data.user.role).toBe('user');
    expect(response.body.data.token).toBeTruthy();
    expect(response.body.data.user.password).toBeUndefined();

    const savedUser = await User.findOne({ email: 'asha@example.com' }).select('+password');
    expect(savedUser.password).not.toBe('ExamplePass123');
    expect(await savedUser.comparePassword('ExamplePass123')).toBe(true);
  });

  test('rejects duplicate email registration', async () => {
    const payload = { name: 'Asha Kumar', email: 'asha@example.com', password: 'ExamplePass123' };
    await request(app).post('/api/auth/register').send(payload).expect(201);
    await request(app).post('/api/auth/register').send(payload).expect(409);
  });

  test('rejects invalid registration input', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'A', email: 'not-an-email', password: 'short',
    }).expect(400);
  });

  test('logs in with valid credentials and rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha Kumar', email: 'asha@example.com', password: 'ExamplePass123',
    }).expect(201);

    const login = await request(app).post('/api/auth/login').send({
      email: 'ASHA@example.com', password: 'ExamplePass123',
    }).expect(200);
    expect(login.body.data.token).toBeTruthy();

    await request(app).post('/api/auth/login').send({
      email: 'asha@example.com', password: 'WrongPassword123',
    }).expect(401);
  });
});

describe('Authentication and role middleware', () => {
  const mockResponse = () => {
    const res = { statusCode: 200, body: null };
    res.status = jest.fn((code) => { res.statusCode = code; return res; });
    res.json = jest.fn((body) => { res.body = body; return res; });
    return res;
  };

  test('protect rejects a missing bearer token', async () => {
    const req = { headers: {} };
    const res = mockResponse();
    const next = jest.fn();
    await protect(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('protect rejects an expired token', async () => {
    const user = await User.create({ name: 'Test User', email: 'test@example.com', password: 'ExamplePass123' });
    const token = require('jsonwebtoken').sign(
      { id: user.id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: -1 }
    );
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockResponse();
    const next = jest.fn();
    await protect(req, res, next);
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
  });

  test('protect reloads current user from database and role middleware denies regular users', async () => {
    const user = await User.create({ name: 'Test User', email: 'test@example.com', password: 'ExamplePass123' });
    const token = generateToken(user);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockResponse();
    const next = jest.fn();
    await protect(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(req.user.role).toBe('user');

    const roleRes = mockResponse();
    authorize('admin')(req, roleRes, jest.fn());
    expect(roleRes.statusCode).toBe(403);
  });
});
