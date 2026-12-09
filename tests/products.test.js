const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const User = require('../models/User');
const Product = require('../models/Product');
const generateToken = require('../utils/generateToken');

let mongoServer;
let userToken;
let adminToken;
let product;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough';
  process.env.JWT_EXPIRES_IN = '1h';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  const user = await User.create({ name: 'Regular User', email: 'user@example.com', password: 'ExamplePass123' });
  const admin = await User.create({ name: 'Admin User', email: 'admin@example.com', password: 'ExamplePass123', role: 'admin' });
  userToken = generateToken(user);
  adminToken = generateToken(admin);
  product = await Product.create({
    name: 'Wireless Headphones', category: 'Electronics', price: 2974,
    originalPrice: 3499, rating: 4.6, imageUrl: 'images/products/headphones.jpg', description: 'Test product',
  });
});

afterEach(async () => {
  await Promise.all([User.deleteMany({}), Product.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Product read APIs', () => {
  test('returns products from MongoDB', async () => {
    const response = await request(app).get('/api/products').expect(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.data.products[0].name).toBe('Wireless Headphones');
  });

  test('filters by category and maximum price together', async () => {
    await Product.create({ name: 'Smart Watch', category: 'Electronics', price: 4099 });
    await Product.create({ name: 'Book', category: 'Books', price: 599 });
    const response = await request(app).get('/api/products?category=Electronics&maxPrice=3000').expect(200);
    expect(response.body.count).toBe(1);
    expect(response.body.data.products[0].name).toBe('Wireless Headphones');
  });

  test('rejects invalid maxPrice', async () => {
    await request(app).get('/api/products?maxPrice=-5').expect(400);
  });

  test('returns one product and handles invalid or missing IDs', async () => {
    const found = await request(app).get(`/api/products/${product.id}`).expect(200);
    expect(found.body.data.product._id).toBe(product.id);
    await request(app).get('/api/products/not-an-object-id').expect(400);
    await request(app).get(`/api/products/${new mongoose.Types.ObjectId()}`).expect(404);
  });
});

describe('Product admin operations', () => {
  test('requires authentication and admin role for product writes', async () => {
    await request(app).post('/api/products').send({ name: 'New Item', category: 'Books', price: 100 }).expect(401);
    await request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`).send({ name: 'New Item', category: 'Books', price: 100 }).expect(403);
  });

  test('admin can create, update and delete products', async () => {
    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'New Book', category: 'Books', price: 250 })
      .expect(201);

    const id = created.body.data.product._id;
    const updated = await request(app)
      .put(`/api/products/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 200 })
      .expect(200);
    expect(updated.body.data.product.price).toBe(200);

    await request(app).delete(`/api/products/${id}`).set('Authorization', `Bearer ${adminToken}`).expect(200);
    await request(app).get(`/api/products/${id}`).expect(404);
  });

  test('rejects invalid product data and empty updates', async () => {
    await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad Item', category: 'Books', price: -1 })
      .expect(400);

    await request(app)
      .put(`/api/products/${product.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ unknownField: 'ignored' })
      .expect(400);
  });
});
