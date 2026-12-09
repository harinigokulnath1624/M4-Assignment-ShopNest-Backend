const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const { ensureAdminAccount } = require('../scripts/seedAdmin');

let mongoServer;

beforeAll(async () => {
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

describe('Admin initialization', () => {
  test('creates an admin account and hashes its password', async () => {
    const result = await ensureAdminAccount({ email: 'ADMIN@shopnest.example', password: 'SecureAdmin123!' });
    expect(result.created).toBe(true);
    expect(result.user.email).toBe('admin@shopnest.example');
    expect(result.user.role).toBe('admin');

    const stored = await User.findOne({ email: 'admin@shopnest.example' }).select('+password');
    expect(stored.password).not.toBe('SecureAdmin123!');
    expect(await stored.comparePassword('SecureAdmin123!')).toBe(true);
  });

  test('is idempotent and does not reset an existing admin password', async () => {
    await ensureAdminAccount({ email: 'admin@shopnest.example', password: 'SecureAdmin123!' });
    const result = await ensureAdminAccount({ email: 'admin@shopnest.example', password: 'DifferentPass456!' });
    expect(result.created).toBe(false);
    const stored = await User.findOne({ email: 'admin@shopnest.example' }).select('+password');
    expect(await stored.comparePassword('SecureAdmin123!')).toBe(true);
    expect(await stored.comparePassword('DifferentPass456!')).toBe(false);
  });

  test('does not silently promote an existing regular user', async () => {
    await User.create({ name: 'Existing User', email: 'existing@shopnest.example', password: 'UserPass123!' });
    await expect(ensureAdminAccount({ email: 'existing@shopnest.example', password: 'SecureAdmin123!' }))
      .rejects.toThrow(/does not promote existing users/i);
  });

  test('validates missing or weak credentials', async () => {
    await expect(ensureAdminAccount({ email: '', password: 'SecureAdmin123!' })).rejects.toThrow(/ADMIN_EMAIL/);
    await expect(ensureAdminAccount({ email: 'admin@shopnest.example', password: 'short' })).rejects.toThrow(/ADMIN_PASSWORD/);
  });
});
