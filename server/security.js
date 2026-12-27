import crypto from 'node:crypto';

const SECRET = process.env.AUTH_SECRET || 'xingangcheng-local-secret-key-2026';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  const [algo, salt, hash] = String(stored || '').split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  const current = crypto.scryptSync(String(password), salt, 32);
  const saved = Buffer.from(hash, 'hex');
  return current.length === saved.length && crypto.timingSafeEqual(current, saved);
}

function fingerprint(stored) {
  return crypto.createHash('sha256').update(String(stored)).digest('hex').slice(0, 16);
}

export function signToken(user) {
  const payload = {
    uid: user.id,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
    fp: fingerprint(user.passwordHash),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function readToken(token) {
  try {
    const [body, sig] = String(token || '').split('.');
    if (!body || !sig) return null;
    const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
    if (expected.length !== sig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.uid || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function hashFingerprint(stored) {
  return fingerprint(stored);
}

export function randomCode(length = 6) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return out;
}
