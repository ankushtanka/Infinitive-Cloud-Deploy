import { createServer } from 'node:http';
import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const PORT = Number(process.env.PORT || 3001);
const MAX_BODY_BYTES = 1024 * 1024;
const TOKEN_TTL_SECONDS = 8 * 60 * 60;

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body is too large'), { status: 413 }));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function base64url(value) {
  return Buffer.from(value).toString('base64url');
}

function signToken(payload) {
  const secret = process.env.ADMIN_JWT_SECRET;
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(JSON.stringify(payload));
  const unsigned = `${header}.${body}`;
  const signature = createHmac('sha256', secret).update(unsigned).digest('base64url');
  return `${unsigned}.${signature}`;
}

function verifyToken(token) {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const unsigned = `${parts[0]}.${parts[1]}`;
  const expected = createHmac('sha256', secret).update(unsigned).digest();
  let actual;
  try {
    actual = Buffer.from(parts[2], 'base64url');
  } catch {
    return false;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return payload.exp > Math.floor(Date.now() / 1000) ? payload : false;
  } catch {
    return false;
  }
}

async function checkPassword(password, encodedHash) {
  const [scheme, saltHex, hashHex] = (encodedHash || '').split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  if (!expected.length) return false;
  const actual = Buffer.from(await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function insertSubmission(kind, payload) {
  const projectUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!projectUrl || !serviceKey) throw Object.assign(new Error('Backend database is not configured'), { status: 503 });

  const response = await fetch(`${projectUrl}/rest/v1/site_submissions`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      'content-type': 'application/json',
      prefer: 'return=minimal',
    },
    body: JSON.stringify({ kind, payload }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    console.error(`Supabase insert failed (${response.status})`);
    throw Object.assign(new Error('Could not save submission'), { status: 502 });
  }
}

async function route(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  const path = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': process.env.CORS_ORIGIN || 'https://new.infinitivecloud.com',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'access-control-allow-headers': 'Authorization,Content-Type',
      'access-control-max-age': '600',
      'vary': 'Origin',
    });
    return res.end();
  }

  if (path === '/healthz' && req.method === 'GET') return send(res, 200, { ok: true });
  if (path === '/api/health' && req.method === 'GET') {
    const configured = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.ADMIN_JWT_SECRET);
    return send(res, configured ? 200 : 503, { ok: configured, databaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) });
  }

  if (path === '/api/auth/login' && req.method === 'POST') {
    const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
    const loginId = process.env.ADMIN_LOGIN_ID || '';
    const passwordHash = process.env.ADMIN_PASSWORD_HASH || '';
    if (!loginId || !passwordHash || !process.env.ADMIN_JWT_SECRET) {
      return send(res, 503, { message: 'Admin authentication is not configured' });
    }
    const suppliedId = String(body.username ?? body.adminId ?? '').trim();
    const suppliedPassword = String(body.password ?? '');
    const suppliedIdBytes = Buffer.from(suppliedId);
    const loginIdBytes = Buffer.from(loginId);
    const validId = suppliedIdBytes.length === loginIdBytes.length && timingSafeEqual(suppliedIdBytes, loginIdBytes);
    const validPassword = await checkPassword(suppliedPassword, passwordHash);
    if (!validId || !validPassword) return send(res, 401, { message: 'Invalid admin ID or password' });
    const now = Math.floor(Date.now() / 1000);
    const token = signToken({ sub: loginId, role: 'admin', iat: now, exp: now + TOKEN_TTL_SECONDS, jti: randomBytes(12).toString('hex') });
    return send(res, 200, { token });
  }

  if (path.startsWith('/api/forms/') && req.method === 'POST') {
    const kind = path.slice('/api/forms/'.length);
    if (!['contact', 'internship', 'expert-callback'].includes(kind)) return send(res, 404, { message: 'Form endpoint not found' });
    const contentType = req.headers['content-type'] || '';
    if (!contentType.toLowerCase().startsWith('application/json')) {
      return send(res, 415, { message: 'This form currently accepts JSON only' });
    }
    const payload = JSON.parse((await readBody(req)).toString('utf8') || '{}');
    if (!payload || Array.isArray(payload) || typeof payload !== 'object') return send(res, 400, { message: 'Invalid form payload' });
    await insertSubmission(kind, payload);
    return send(res, 201, { success: true });
  }

  if (path.startsWith('/api/')) return send(res, 501, { message: 'This API feature is not implemented yet' });
  return send(res, 404, { message: 'Not found' });
}

const server = createServer((req, res) => {
  const allowedOrigin = process.env.CORS_ORIGIN || 'https://new.infinitivecloud.com';
  const origin = req.headers.origin;
  if (origin === allowedOrigin) {
    res.setHeader('access-control-allow-origin', allowedOrigin);
    res.setHeader('vary', 'Origin');
  }
  route(req, res).catch((error) => {
    if (!res.headersSent) send(res, error.status || 400, { message: error.status ? error.message : 'Invalid request' });
    else res.destroy();
  });
});

server.listen(PORT, '0.0.0.0', () => console.log(`Infinitive API listening on ${PORT}`));
