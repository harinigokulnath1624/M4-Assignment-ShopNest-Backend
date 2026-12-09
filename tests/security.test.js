const request = require('supertest');
const app = require('../app');
const errorHandler = require('../middleware/errorHandler');

 describe('API security and error handling', () => {
  test('sets security headers and a request correlation ID', async () => {
    const response = await request(app).get('/api/unknown-route').expect(404);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(response.body.requestId).toBe(response.headers['x-request-id']);
  });

  test('returns a consistent 400 response for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(expect.objectContaining({
      success: false,
      message: 'Request body contains invalid JSON.',
    }));
    expect(response.body.requestId).toBeTruthy();
  });

  test('rejects browser origins outside the configured allowlist', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example');

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('This origin is not allowed to access the API.');
  });

  test('does not expose internal server error details', () => {
    const req = { requestId: 'request-test-id', method: 'GET', originalUrl: '/api/test' };
    const res = {
      headersSent: false,
      status: jest.fn(function status(code) { this.statusCode = code; return this; }),
      json: jest.fn(function json(body) { this.body = body; return this; }),
    };

    errorHandler(new Error('private database connection string'), req, res, jest.fn());

    expect(res.statusCode).toBe(500);
    expect(res.body.message).toBe('An unexpected server error occurred.');
    expect(JSON.stringify(res.body)).not.toContain('private database connection string');
    expect(res.body.requestId).toBe('request-test-id');
  });
});
