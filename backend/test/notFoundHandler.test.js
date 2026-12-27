const test = require('node:test');
const assert = require('node:assert/strict');
const notFoundHandler = require('../src/middleware/notFoundHandler');

function mockResponse() {
  const res = {
    statusCode: 200,
    contentType: null,
    jsonBody: null,
    sentBody: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    type(mime) {
      this.contentType = mime;
      return this;
    },
    json(payload) {
      this.jsonBody = payload;
      return this;
    },
    send(payload) {
      this.sentBody = payload;
      return this;
    },
  };
  return res;
}

test('unmatched /api requests return HTTP 404 with structured JSON error', () => {
  const req = {
    method: 'GET',
    originalUrl: '/api/nonexistent',
    accepts: () => 'html',
  };
  const res = mockResponse();

  notFoundHandler(req, res);

  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.jsonBody, {
    error: { message: 'Resource not found', code: 'NOT_FOUND' },
  });
});

test('missing /uploads files return HTTP 404 JSON', () => {
  const req = {
    method: 'GET',
    originalUrl: '/uploads/missing.png',
    accepts: () => 'html',
  };
  const res = mockResponse();

  notFoundHandler(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.jsonBody.error.code, 'NOT_FOUND');
});

test('browser HTML requests to unknown routes return HTTP 404 with HTML body', () => {
  const req = {
    method: 'GET',
    originalUrl: '/does-not-exist',
    accepts: () => 'html',
  };
  const res = mockResponse();

  notFoundHandler(req, res);

  assert.equal(res.statusCode, 404);
  assert.equal(res.contentType, 'html');
  assert.match(res.sentBody, /404/);
});
