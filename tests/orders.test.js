const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const generateToken = require('../utils/generateToken');

let mongoServer;
let userToken;
let otherUserToken;
let adminToken;
let user;
let product;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough';
  process.env.JWT_EXPIRES_IN = '1h';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  user = await User.create({ name: 'Order User', email: 'order-user@example.com', password: 'ExamplePass123' });
  const otherUser = await User.create({ name: 'Other User', email: 'other-user@example.com', password: 'ExamplePass123' });
  const admin = await User.create({ name: 'Order Admin', email: 'order-admin@example.com', password: 'ExamplePass123', role: 'admin' });
  userToken = generateToken(user);
  otherUserToken = generateToken(otherUser);
  adminToken = generateToken(admin);
  product = await Product.create({ name: 'Test Headphones', category: 'Electronics', price: 1250, originalPrice: 1500 });
});

afterEach(async () => {
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Order.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Order creation', () => {
  test('requires authentication', async () => {
    await request(app).post('/api/orders').send({ items: [{ productId: product.id, quantity: 1 }] }).expect(401);
  });

  test('creates an order using database prices and excludes GST', async () => {
    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ items: [{ productId: product.id, quantity: 2 }] })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.order.userId).toBe(user.id);
    expect(response.body.data.order.items).toEqual([
      expect.objectContaining({ productId: product.id, name: 'Test Headphones', quantity: 2, price: 1250 }),
    ]);
    expect(response.body.data.order.totalAmount).toBe(2500);
    expect(response.body.data.order.status).toBe('pending');

    const saved = await Order.findById(response.body.data.order._id);
    expect(saved.totalAmount).toBe(2500);
  });

  test('ignores client-supplied price and total fields', async () => {
    const response = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{ productId: product.id, quantity: 1, price: 1 }],
        totalAmount: 1,
      })
      .expect(201);

    expect(response.body.data.order.items[0].price).toBe(1250);
    expect(response.body.data.order.totalAmount).toBe(1250);
  });

  test('rejects missing products, invalid quantities and duplicate product IDs', async () => {
    const endpoint = () => request(app).post('/api/orders').set('Authorization', `Bearer ${userToken}`);
    await endpoint().send({ items: [{ productId: new mongoose.Types.ObjectId().toString(), quantity: 1 }] }).expect(400);
    await endpoint().send({ items: [{ productId: product.id, quantity: 0 }] }).expect(400);
    await endpoint().send({ items: [
      { productId: product.id, quantity: 1 },
      { productId: product.id, quantity: 2 },
    ] }).expect(400);
    await endpoint().send({ items: [] }).expect(400);
  });
});

describe('Order retrieval and administration', () => {
  let order;

  beforeEach(async () => {
    order = await Order.create({
      userId: user.id,
      items: [{ productId: product.id, name: product.name, quantity: 2, price: product.price }],
      totalAmount: 2500,
    });
  });

  test('returns only the authenticated user\'s orders and populates product details', async () => {
    await Order.create({
      userId: new mongoose.Types.ObjectId(),
      items: [{ productId: product.id, name: product.name, quantity: 1, price: product.price }],
      totalAmount: product.price,
    });

    const response = await request(app)
      .get('/api/orders/my')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(response.body.count).toBe(1);
    expect(response.body.data.orders[0]._id).toBe(order.id);
    expect(response.body.data.orders[0].items[0].productId.name).toBe('Test Headphones');
  });

  test('regular users cannot update order status; admins can', async () => {
    await request(app)
      .put(`/api/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ status: 'shipped' })
      .expect(403);

    const updated = await request(app)
      .put(`/api/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'shipped' })
      .expect(200);

    expect(updated.body.data.order.status).toBe('shipped');
  });

  test('rejects invalid statuses and returns 404 for unknown orders', async () => {
    await request(app)
      .put(`/api/orders/${order.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'cancelled' })
      .expect(400);

    await request(app)
      .put(`/${new mongoose.Types.ObjectId()}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'shipped' })
      .expect(404);
  });

  test('another user cannot see the owner\'s orders', async () => {
    const response = await request(app)
      .get('/api/orders/my')
      .set('Authorization', `Bearer ${otherUserToken}`)
      .expect(200);
    expect(response.body.count).toBe(0);
  });
});
