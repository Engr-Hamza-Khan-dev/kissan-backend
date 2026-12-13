process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret-key';

jest.setTimeout(30000);

const request = require('supertest');
const app = require('../src/app');
const Admin = require('../src/models/Admin');
const Category = require('../src/models/Category');
const Product = require('../src/models/Product');
const { hashPassword } = require('../src/utils/helpers');
const { connectTestDB, closeTestDB, clearTestDB } = require('./setup');

describe('Khaity Backend Integration Tests', () => {
  let adminToken;
  let testCategory;
  let testProduct;

  beforeAll(async () => {
    await connectTestDB();
  }, 120000);

  afterAll(async () => {
    await closeTestDB();
  }, 30000);

  beforeEach(async () => {
    await clearTestDB();
    await Admin.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});

    const hashedPassword = await hashPassword('admin123');
    await Admin.create({
      name: 'Test Admin',
      email: 'admin@khaity.com',
      password: hashedPassword,
      role: 'super_admin',
    });

    testCategory = await Category.create({
      name: 'Dairy Cattle',
      description: 'Test category',
    });

    testProduct = await Product.create({
      name: 'Premium Dairy Feed',
      description: 'High quality feed',
      price: 2500,
      categoryId: testCategory._id,
      stock: 50,
    });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@khaity.com', password: 'admin123' });

    adminToken = loginRes.body.accessToken || loginRes.body.token;
  });

  describe('Auth API', () => {
    it('logs in admin with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@khaity.com', password: 'admin123' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.accessToken || res.body.token).toBeDefined();
    });

    it('rejects invalid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@khaity.com', password: 'wrong' });

      expect(res.statusCode).toBe(401);
    });

    it('allows admin to change password', async () => {
      const res = await request(app)
        .post('/api/auth/change-password')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ currentPassword: 'admin123', newPassword: 'newpassword123' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('Orders API', () => {
    it('creates a guest order and lists it for admin', async () => {
      const orderRes = await request(app)
        .post('/api/orders/create')
        .send({
          customerInfo: {
            fullName: 'Ali Khan',
            phone: '03001234567',
            email: 'ali@example.com',
          },
          deliveryAddress: {
            street: '123 Farm Road',
            city: 'Lahore',
          },
          items: [
            {
              productId: testProduct._id,
              quantity: 2,
              price: 2500,
            },
          ],
          paymentMethod: 'COD',
        });

      expect([200, 201]).toContain(orderRes.statusCode);
      expect(orderRes.body.order || orderRes.body.orderId).toBeDefined();

      const listRes = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(listRes.statusCode).toBe(200);
      expect(Array.isArray(listRes.body.orders)).toBe(true);
      expect(listRes.body.orders.length).toBe(1);
    });
  });

  describe('Payments API', () => {
    it('returns all payments for authenticated admin', async () => {
      const res = await request(app)
        .get('/api/payments')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.payments)).toBe(true);
    });

    it('rejects unauthenticated access to payments', async () => {
      const res = await request(app).get('/api/payments');
      expect(res.statusCode).toBe(401);
    });
  });

  describe('Reviews API', () => {
    it('creates and fetches product reviews, and allows admin deletion', async () => {
      const createRes = await request(app)
        .post(`/api/reviews/product/${testProduct._id}`)
        .send({
          authorName: 'Usman',
          rating: 5,
          comment: 'Great feed quality!',
        });

      expect(createRes.statusCode).toBe(201);
      expect(createRes.body.review.authorName).toBe('Usman');

      const getRes = await request(app).get(`/api/reviews/product/${testProduct._id}`);
      expect(getRes.statusCode).toBe(200);
      expect(getRes.body.reviews.length).toBe(1);

      const reviewId = createRes.body.review._id;
      const delRes = await request(app)
        .delete(`/api/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.statusCode).toBe(200);
    });
  });
});
